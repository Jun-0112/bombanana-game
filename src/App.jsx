import React, { useEffect, useRef, useState } from 'react';
import { roomPath, readOnce, writeVal, subscribe, appendMessage } from './game/db';
import { RULES, colorById, buttonAction, freshMeta, buildRound, randCode } from './game/rules';

const playerId = 'p' + Math.random().toString(36).slice(2, 9);

export default function App() {
  const [phase, setPhase] = useState('home'); // home | lobby | playing
  const [code, setCode] = useState(null);
  const [myRole, setMyRole] = useState(null);
  const [meta, setMeta] = useState(null);
  const [err, setErr] = useState('');

  // ---- HOME ----
  async function handleCreate() {
    let c = randCode();
    const exists = await readOnce(roomPath(c, 'meta'));
    if (exists) c = randCode();
    const m = freshMeta();
    await writeVal(roomPath(c, 'meta'), m);
    setCode(c); setMeta(m); setPhase('lobby');
  }
  async function handleJoin(inputCode) {
    const v = inputCode.trim().toUpperCase();
    if (v.length !== 4) { setErr('请输入 4 位房间号'); return; }
    const m = await readOnce(roomPath(v, 'meta'));
    if (!m) { setErr('找不到这个房间，请确认房间号'); return; }
    setCode(v); setMeta(m); setErr(''); setPhase('lobby');
  }

  // ---- subscribe to meta once we're in a room ----
  useEffect(() => {
    if (!code) return;
    const unsub = subscribe(roomPath(code, 'meta'), (m) => {
      if (!m) return;
      setMeta(m);
      if (m.status === 'lobby' && phase !== 'lobby') setPhase('lobby');
      if (m.status !== 'lobby' && phase === 'lobby') setPhase('playing');
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  function backToHome() {
    setPhase('home'); setCode(null); setMyRole(null); setMeta(null); setErr('');
  }

  if (phase === 'home') {
    return (
      <Shell meta={null}>
        <HomeScreen onCreate={handleCreate} onJoin={handleJoin} err={err} />
      </Shell>
    );
  }

  if (phase === 'lobby' && meta) {
    return (
      <Shell meta={meta}>
        <LobbyScreen code={code} meta={meta} myRole={myRole} setMyRole={setMyRole} err={err} setErr={setErr} />
      </Shell>
    );
  }

  if (phase === 'playing' && meta) {
    return (
      <Shell meta={meta}>
        <GameScreen code={code} meta={meta} myRole={myRole} onBackHome={backToHome} />
      </Shell>
    );
  }

  return (
    <Shell meta={null}>
      <div className="waiting-line"><span className="spinner"></span>加载中…</div>
    </Shell>
  );
}

function Shell({ meta, children }) {
  return (
    <div className="app">
      <div className="van-shell" id="vanShell">
        <header className="top">
          <div className="brand"><span className="dot"></span>BOMBANANA · 三人联机</div>
          {meta && meta.status !== 'lobby' && (
            <div className="stats">
              <span>关卡 <b>{meta.level}</b></span>
              <span>分数 <b>{meta.score}</b></span>
              <span>{'🍌'.repeat(Math.max(meta.lives, 0)) + '💀'.repeat(Math.max(3 - meta.lives, 0))}</span>
            </div>
          )}
        </header>
        {children}
      </div>
    </div>
  );
}

function HomeScreen({ onCreate, onJoin, err }) {
  const [joinCode, setJoinCode] = useState('');
  return (
    <div>
      <h1 className="pagetitle">🙈🙉🙊 猴子拆炸弹</h1>
      <p className="sub">找两个人，三部手机各开一个角色。一个人创建房间，把 4 位房间号告诉另外两人加入。</p>
      <div className="field">
        <label>创建新房间</label>
        <button className="btn" onClick={onCreate}>创建房间</button>
      </div>
      <div className="divider">或者</div>
      <div className="field">
        <label>输入房间号加入</label>
        <input type="text" maxLength={4} placeholder="ABCD" value={joinCode}
          onChange={(e) => setJoinCode(e.target.value)} />
      </div>
      <button className="btn secondary" onClick={() => onJoin(joinCode)}>加入房间</button>
      {err && <div className="err">{err}</div>}
    </div>
  );
}

const ROLE_INFO = {
  deaf: { em: '🙉', rn: '聋猴 · 看得到炸弹' },
  mute: { em: '🙊', rn: '哑猴 · 有拆弹手册' },
  blind: { em: '🙈', rn: '瞎猴 · 负责剪线按按钮' },
};

function LobbyScreen({ code, meta, myRole, setMyRole, err, setErr }) {
  const allFilled = meta.roles.deaf && meta.roles.mute && meta.roles.blind;

  async function claimRole(r) {
    const fresh = await readOnce(roomPath(code, 'meta'));
    if (!fresh) return;
    if (fresh.roles[r] && fresh.roles[r] !== playerId) {
      setErr('这个角色已经被选走了，换一个吧');
      return;
    }
    ['deaf', 'mute', 'blind'].forEach((rr) => { if (fresh.roles[rr] === playerId) fresh.roles[rr] = null; });
    fresh.roles[r] = playerId;
    await writeVal(roomPath(code, 'meta'), fresh);
    setMyRole(r);
    setErr('');
  }

  async function startGame() {
    const fresh = await readOnce(roomPath(code, 'meta'));
    if (!fresh) return;
    const started = buildRound(fresh);
    await writeVal(roomPath(code, 'meta'), started);
  }

  return (
    <div>
      <h1 className="pagetitle">房间已就绪</h1>
      <div className="roomcode-box">{code}</div>
      <p className="sub">把这个房间号发给另外两人。三人各选一个角色（一人一个）。</p>
      <div className="roles-grid">
        {['deaf', 'mute', 'blind'].map((r) => {
          const taken = meta.roles[r];
          const mine = taken === playerId;
          return (
            <div key={r} className={'role-card' + (taken ? ' taken' : '') + (mine ? ' mine' : '')} onClick={() => claimRole(r)}>
              <div className="em">{ROLE_INFO[r].em}</div>
              <div className="rn">{ROLE_INFO[r].rn}</div>
              <div className="who">{mine ? '✓ 就是你' : (taken ? '已入座' : '点击选择')}</div>
            </div>
          );
        })}
      </div>
      {myRole && (
        <div className="waiting-line">
          {allFilled ? '三只猴子都到齐了！' : (<><span className="spinner"></span>等待其他猴子入座…</>)}
        </div>
      )}
      {allFilled && <button className="btn" onClick={startGame}>开始拆弹</button>}
      {err && <div className="err">{err}</div>}
    </div>
  );
}

function GameScreen({ code, meta, myRole, onBackHome }) {
  const [d2m, setD2m] = useState([]);
  const [m2d, setM2d] = useState([]);
  const [d2b, setD2b] = useState([]);
  const [pct, setPct] = useState(100);

  useEffect(() => {
    const u1 = subscribe(roomPath(code, 'd2m'), (v) => setD2m(Array.isArray(v) ? v : (v ? Object.values(v) : [])));
    const u2 = subscribe(roomPath(code, 'm2d'), (v) => setM2d(Array.isArray(v) ? v : (v ? Object.values(v) : [])));
    const u3 = subscribe(roomPath(code, 'd2b'), (v) => setD2b(Array.isArray(v) ? v : (v ? Object.values(v) : [])));
    return () => { u1(); u2(); u3(); };
  }, [code]);

  // local timer bar tick
  useEffect(() => {
    if (meta.status !== 'playing') { setPct(0); return; }
    const tick = () => {
      const p = Math.max(0, Math.min(100, ((meta.timeEndAt - Date.now()) / (meta.timeTotal * 1000)) * 100));
      setPct(p);
    };
    tick();
    const iv = setInterval(tick, 200);
    return () => clearInterval(iv);
  }, [meta.status, meta.timeEndAt, meta.timeTotal]);

  // blind role: detect timeout + advance rounds
  useEffect(() => {
    if (myRole !== 'blind') return;
    const iv = setInterval(async () => {
      const fresh = await readOnce(roomPath(code, 'meta'));
      if (!fresh) return;
      if (fresh.status === 'playing' && Date.now() > fresh.timeEndAt) {
        fresh.status = 'exploded'; fresh.statusAt = Date.now(); fresh.lives -= 1;
        fresh.resultMsg = '时间到！炸弹爆炸了';
        await writeVal(roomPath(code, 'meta'), fresh);
        return;
      }
      if ((fresh.status === 'exploded' || fresh.status === 'success') && Date.now() - fresh.statusAt > 2600) {
        if (fresh.lives <= 0) {
          fresh.status = 'gameover';
          await writeVal(roomPath(code, 'meta'), fresh);
        } else {
          let next = { ...fresh };
          if (fresh.status === 'success') { next.level = fresh.level + 1; next.score = fresh.score + next.level * 15; }
          next = buildRound(next);
          await writeVal(roomPath(code, 'meta'), next);
        }
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [myRole, code]);

  if (meta.status === 'gameover') {
    return (
      <div className="overlay">
        <div className="overlay-box bad">
          <div className="big">💥🙈🙉🙊</div>
          <div className="big">三只猴子都阵亡了</div>
          <p>撑到第 {meta.level} 关，最终 {meta.score} 分。</p>
          <button className="btn" onClick={onBackHome}>回到首页</button>
        </div>
      </div>
    );
  }

  return (
    <div className="panel">
      <div className="timerbar-wrap"><div className="timerbar" style={{ width: pct + '%' }}></div></div>

      {myRole === 'deaf' && <DeafView code={code} meta={meta} m2d={m2d} />}
      {myRole === 'mute' && <MuteView code={code} meta={meta} d2m={d2m} />}
      {myRole === 'blind' && <BlindView code={code} meta={meta} d2b={d2b} />}

      {(meta.status === 'exploded' || meta.status === 'success') && (
        <div className="overlay">
          <div className={'overlay-box ' + (meta.status === 'success' ? 'ok' : 'bad')}>
            <div className="big">{meta.status === 'success' ? '✅ 拆弹成功' : '💥 爆炸了'}</div>
            <p>{meta.resultMsg}</p>
            <p style={{ fontSize: 11 }}>即将进入下一关…</p>
          </div>
        </div>
      )}
    </div>
  );
}

function ModuleTicks({ meta }) {
  return <span className="panel-title" style={{ margin: 0, padding: 0 }}>
    {(meta.wiresDone ? '✅剪线' : '⬜剪线') + ' ' + (meta.buttonDone ? '✅按钮' : '⬜按钮')}
  </span>;
}

function Feed({ items, fromLabel }) {
  if (!items || !items.length) return <div className="feed-empty">还没有消息…</div>;
  return <div className="feed">{items.map((m, i) => (
    <div className="bubble" key={i}><span className="from">{fromLabel}</span>{m.text}</div>
  ))}</div>;
}

function DeafView({ code, meta, m2d }) {
  const rule = RULES[meta.wireRuleIdx];
  const [toMute, setToMute] = useState('');
  const [toBlind, setToBlind] = useState('');

  async function sendToMute() {
    if (!toMute.trim()) return;
    await appendMessage(roomPath(code, 'd2m'), { text: toMute.trim(), ts: Date.now() });
    setToMute('');
  }
  async function sendToBlind() {
    if (!toBlind.trim()) return;
    await appendMessage(roomPath(code, 'd2b'), { text: toBlind.trim(), ts: Date.now() });
    setToBlind('');
  }

  return (
    <div>
      <div className="panel-title">🙉 聋猴视角 · 看得到全部信息 <ModuleTicks meta={meta} /></div>
      <div className="marker-box"><div className="sym">{rule.sym}</div><div className="txt">剪线模块标记：{rule.label}</div></div>
      <div className="wire-row">
        {meta.wires.map((cid, i) => {
          const c = colorById(cid);
          return <div className="wire-chip" key={i}><div className="wire-swatch" style={{ background: c.hex }}></div>#{i + 1} {c.name}</div>;
        })}
      </div>
      <div className="quickrow">
        <button className="quickbtn" onClick={() => setToMute(rule.label)}>发送标记 {rule.label} 给哑猴</button>
      </div>
      <Feed items={m2d} fromLabel="哑猴" />
      <div className="compose">
        <input type="text" placeholder="对哑猴说…" value={toMute} onChange={(e) => setToMute(e.target.value)} />
        <button onClick={sendToMute}>发送</button>
      </div>
      <div className="compose" style={{ marginTop: 10 }}>
        <input type="text" placeholder="对瞎猴喊指令，比如「剪第3根」…" value={toBlind} onChange={(e) => setToBlind(e.target.value)} />
        <button onClick={sendToBlind}>喊话</button>
      </div>

      {meta.wiresDone && (
        <>
          <hr style={{ borderColor: 'var(--border)', margin: '14px 0' }} />
          <div className="marker-box"><div className="sym">🔘</div><div className="txt">按钮模块：{colorById(meta.buttonColor).name}色 · 单词 {meta.buttonLabel}</div></div>
          <div className="quickrow">
            <button className="quickbtn" onClick={() => setToMute(`${colorById(meta.buttonColor).name}色，单词是${meta.buttonLabel}（${meta.buttonLabel.length}个字母）`)}>发送按钮信息给哑猴</button>
          </div>
        </>
      )}
    </div>
  );
}

function MuteView({ code, meta, d2m }) {
  async function sendRule(idx) {
    await appendMessage(roomPath(code, 'm2d'), { text: '指示：' + RULES[idx].text, ts: Date.now() });
  }
  async function sendBtn(v) {
    await appendMessage(roomPath(code, 'm2d'), { text: '按钮指示：' + (v === 'hold' ? '长按' : '轻触'), ts: Date.now() });
  }
  return (
    <div>
      <div className="panel-title">🙊 哑猴手册 · 只能发手势，看不到炸弹 <ModuleTicks meta={meta} /></div>
      <Feed items={d2m} fromLabel="聋猴" />
      <div className="manual-list">
        {RULES.map((r, idx) => (
          <div className="rule-row" key={idx}>
            <div className="sym">{r.sym}</div>
            <div className="txt">{r.label}：{r.text}</div>
            <button onClick={() => sendRule(idx)}>比划</button>
          </div>
        ))}
      </div>
      <hr style={{ borderColor: 'var(--border)', margin: '14px 0' }} />
      <div className="panel-title" style={{ marginBottom: 6 }}>按钮规则</div>
      <div className="bubble" style={{ marginBottom: 8 }}>先看颜色：红色 = 规则反转。再数单词字母数：偶数→长按，奇数→轻触（红色则相反）。</div>
      <div className="quickrow">
        <button className="quickbtn" onClick={() => sendBtn('tap')}>比划：轻触</button>
        <button className="quickbtn" onClick={() => sendBtn('hold')}>比划：长按</button>
      </div>
    </div>
  );
}

function BlindView({ code, meta, d2b }) {
  const [locked, setLocked] = useState(false);
  const pressRef = useRef({ start: 0, long: false, timer: null });

  async function cutWire(idx) {
    if (locked || meta.status !== 'playing') return;
    setLocked(true);
    const fresh = await readOnce(roomPath(code, 'meta'));
    if (!fresh || fresh.status !== 'playing') return;
    const correct = RULES[fresh.wireRuleIdx].fn(fresh.wires);
    if (idx === correct) {
      fresh.wiresDone = true;
    } else {
      fresh.status = 'exploded'; fresh.statusAt = Date.now(); fresh.lives -= 1;
      fresh.resultMsg = '剪错线了！正确答案是第 ' + (correct + 1) + ' 根';
    }
    await writeVal(roomPath(code, 'meta'), fresh);
  }

  function startPress() {
    pressRef.current.start = Date.now();
    pressRef.current.long = false;
    pressRef.current.timer = setTimeout(() => { pressRef.current.long = true; }, 900);
  }
  async function endPress() {
    if (locked || meta.status !== 'playing') return;
    clearTimeout(pressRef.current.timer);
    setLocked(true);
    const action = pressRef.current.long ? 'hold' : 'tap';
    const fresh = await readOnce(roomPath(code, 'meta'));
    if (!fresh || fresh.status !== 'playing') return;
    const correct = buttonAction(fresh.buttonColor, fresh.buttonLabel);
    if (action === correct) {
      fresh.buttonDone = true; fresh.status = 'success'; fresh.statusAt = Date.now();
      fresh.resultMsg = '两个模块都解除了！';
    } else {
      fresh.status = 'exploded'; fresh.statusAt = Date.now(); fresh.lives -= 1;
      fresh.resultMsg = '按钮按错了！应该是「' + (correct === 'hold' ? '长按' : '轻触') + '」';
    }
    await writeVal(roomPath(code, 'meta'), fresh);
  }

  // reset lock whenever a new round starts (timeEndAt changes) or a module gets solved
  useEffect(() => { setLocked(false); }, [meta.timeEndAt, meta.wiresDone, meta.buttonDone]);

  return (
    <div>
      <div className="panel-title">🙈 瞎猴视角 · 只能靠耳朵和手 <ModuleTicks meta={meta} /></div>
      <Feed items={d2b} fromLabel="聋猴" />
      {!meta.wiresDone && (
        <div className="blind-wire-row">
          {meta.wires.map((_, i) => (
            <button key={i} className="wire-btn" disabled={locked} onClick={() => cutWire(i)}>#{i + 1}</button>
          ))}
        </div>
      )}
      {meta.wiresDone && !meta.buttonDone && (
        <button
          className="press-btn"
          disabled={locked}
          onPointerDown={startPress}
          onPointerUp={endPress}
          onPointerLeave={() => { if (pressRef.current.start) endPress(); }}
        >
          按住这个按钮：快按=轻触，按住3秒再放=长按
        </button>
      )}
    </div>
  );
}
