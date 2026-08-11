import { db } from '../firebase';
import { ref, get, set, onValue, off } from 'firebase/database';

export function roomPath(code, sub) {
  return `rooms/${code}/${sub}`;
}

export async function readOnce(path) {
  try {
    const snap = await get(ref(db, path));
    return snap.exists() ? snap.val() : null;
  } catch (e) {
    console.error('readOnce failed', path, e);
    return null;
  }
}

export async function writeVal(path, val) {
  try {
    await set(ref(db, path), val);
    return true;
  } catch (e) {
    console.error('writeVal failed', path, e);
    return false;
  }
}

// subscribe returns an unsubscribe function
export function subscribe(path, cb) {
  const r = ref(db, path);
  const listener = onValue(r, (snap) => {
    cb(snap.exists() ? snap.val() : null);
  });
  return () => off(r, 'value', listener);
}

export async function appendMessage(path, entry, cap = 8) {
  const arr = (await readOnce(path)) || [];
  const list = Array.isArray(arr) ? arr : Object.values(arr);
  list.push(entry);
  const trimmed = list.length > cap ? list.slice(list.length - cap) : list;
  await writeVal(path, trimmed);
  return trimmed;
}
