export const RULES = [
  { sym: '▲', color: 'red', label: '▲ 红', text: '剪掉唯一的红色线（没有红色就剪最后一根）',
    fn: (w) => { const idxs = []; w.forEach((c, i) => { if (c === 'red') idxs.push(i); }); return idxs.length === 1 ? idxs[0] : w.length - 1; } },
  { sym: '●', color: 'yellow', label: '● 黄', text: '剪掉黄色线后面紧邻的一根（没有就剪第一根）',
    fn: (w) => { const i = w.indexOf('yellow'); return (i >= 0 && i + 1 < w.length) ? i + 1 : 0; } },
  { sym: '■', color: 'blue', label: '■ 蓝', text: '剪掉黄色线前面紧邻的一根（没有就剪最后一根）',
    fn: (w) => { const i = w.indexOf('yellow'); return (i > 0) ? i - 1 : w.length - 1; } },
  { sym: '★', color: 'green', label: '★ 绿', text: '剪掉最左边第一根线',
    fn: () => 0 },
  { sym: '▲', color: 'purple', label: '▲ 紫', text: '剪掉最右边最后一根线',
    fn: (w) => w.length - 1 },
  { sym: '●', color: 'orange', label: '● 橙', text: '剪掉正中间那一根线',
    fn: (w) => Math.floor((w.length - 1) / 2) },
  { sym: '■', color: 'red', label: '■ 红', text: '剪掉从左数第二根线',
    fn: (w) => (w.length > 1 ? 1 : 0) },
  { sym: '★', color: 'yellow', label: '★ 黄', text: '剪掉从右数第二根线',
    fn: (w) => (w.length > 1 ? w.length - 2 : w.length - 1) },
];

export const COLORS = [
  { id: 'red', hex: '#E63946', name: '红' },
  { id: 'yellow', hex: '#F4C542', name: '黄' },
  { id: 'blue', hex: '#5DA9E9', name: '蓝' },
  { id: 'green', hex: '#52B788', name: '绿' },
  { id: 'purple', hex: '#B185F0', name: '紫' },
  { id: 'orange', hex: '#F3722C', name: '橙' },
];

export function colorById(id) {
  return COLORS.find((c) => c.id === id) || COLORS[0];
}

export const WORDS = ['FOON', 'YEW', 'MONKEY', 'BANANA', 'FIRE', 'ALARM', 'ABORT', 'JUNGLE'];

export function buttonAction(color, label) {
  const evenLen = label.length % 2 === 0;
  let hold = evenLen;
  if (color === 'red') hold = !hold;
  return hold ? 'hold' : 'tap';
}

export function wireCountForLevel(lvl) { return Math.min(3 + Math.floor((lvl - 1) / 2), 7); }
export function colorPoolForLevel(lvl) { return Math.min(4 + Math.floor((lvl - 1) / 3), 6); }
export function timeForLevel(lvl) { return Math.max(70 - lvl * 4, 30); }

export function freshMeta() {
  return {
    roles: { deaf: null, mute: null, blind: null },
    status: 'lobby',
    statusAt: Date.now(),
    level: 1,
    score: 0,
    lives: 3,
    wires: [],
    wireRuleIdx: 0,
    buttonColor: '',
    buttonLabel: '',
    wiresDone: false,
    buttonDone: false,
    timeEndAt: 0,
    timeTotal: 0,
    resultMsg: '',
  };
}

export function buildRound(meta) {
  const n = wireCountForLevel(meta.level);
  const pool = COLORS.slice(0, colorPoolForLevel(meta.level));
  const wires = [];
  for (let i = 0; i < n; i++) wires.push(pool[Math.floor(Math.random() * pool.length)].id);
  const next = { ...meta };
  next.wires = wires;
  next.wireRuleIdx = Math.floor(Math.random() * RULES.length);
  next.buttonColor = pool[Math.floor(Math.random() * pool.length)].id;
  next.buttonLabel = WORDS[Math.floor(Math.random() * WORDS.length)];
  next.wiresDone = false;
  next.buttonDone = false;
  next.status = 'playing';
  next.statusAt = Date.now();
  next.timeTotal = timeForLevel(next.level);
  next.timeEndAt = Date.now() + next.timeTotal * 1000;
  next.resultMsg = '';
  return next;
}

export function randCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}
