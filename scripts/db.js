// Two SEPARATE IndexedDB databases: private vault and public marketplace. They never share a store.
// In Node (tests) an in-memory fallback is used. `persistent` tells the UI whether data survives reloads.
export const persistent = typeof indexedDB !== 'undefined';
const open = (name, stores) => new Promise((res, rej) => {
  const r = indexedDB.open(name, 1);
  r.onupgradeneeded = () => stores.forEach(s => r.result.createObjectStore(s, { keyPath: 'id' }));
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const mem = () => { const m = new Map(); return { all: async () => [...m.values()], get: async i => m.get(i), put: async v => { m.set(v.id, v); }, del: async i => { m.delete(i); } }; };
const mk = (dbp, name) => {
  if (!persistent) return mem();
  const t = (mode, f) => dbp.then(db => new Promise((res, rej) => { const q = f(db.transaction(name, mode).objectStore(name)); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }));
  return { all: () => t('readonly', s => s.getAll()), get: i => t('readonly', s => s.get(i)), put: v => t('readwrite', s => s.put(v)), del: i => t('readwrite', s => s.delete(i)) };
};
const VS = ['meta', 'files', 'folders', 'blobs'], MS = ['meta', 'products', 'media', 'orders'];
const vp = persistent ? open('hideora-vault', VS) : null, mp = persistent ? open('hideora-market', MS) : null;
export const vault = Object.fromEntries(VS.map(s => [s, mk(vp, s)]));
export const market = Object.fromEntries(MS.map(s => [s, mk(mp, s)]));
