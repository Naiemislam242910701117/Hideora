// HIDEORA encryption utilities (Web Crypto only, no dependencies).
// AES-256-GCM everywhere. KDF: PBKDF2-SHA256 (Argon2id needs a library; see docs/README.md).
const te = new TextEncoder(), td = new TextDecoder(), S = () => globalThis.crypto.subtle;
export const CHUNK = 4 * 1024 * 1024, ITER = 600000, AES = { name: 'AES-GCM', length: 256 };
export const rand = n => globalThis.crypto.getRandomValues(new Uint8Array(n));
export const b64 = u => { let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s); };
export const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
export const uid = () => Array.from(rand(8), b => b.toString(16).padStart(2, '0')).join('');
const cat = (a, b) => { const o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
const USE = ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey'];
export const newKey = () => S().generateKey(AES, true, USE);
export async function kek(pass, salt, it = ITER) {
  const k = await S().importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return S().deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, k, AES, false, ['wrapKey', 'unwrapKey']);
}
export const recKey = raw => S().importKey('raw', raw, 'AES-GCM', false, ['wrapKey', 'unwrapKey']);
export async function hashPw(pw, salt) {
  const k = await S().importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return b64(new Uint8Array(await S().deriveBits({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, k, 256)));
}
export async function wrap(key, kk) {
  const iv = rand(12);
  return b64(cat(iv, new Uint8Array(await S().wrapKey('raw', key, kk, { name: 'AES-GCM', iv }))));
}
export async function unwrap(str, kk, use = ['encrypt', 'decrypt']) {
  const u = unb64(str);
  return S().unwrapKey('raw', u.slice(12), kk, { name: 'AES-GCM', iv: u.slice(0, 12) }, { name: 'AES-GCM' }, false, use);
}
export async function encJSON(key, obj) {
  const iv = rand(12);
  return b64(cat(iv, new Uint8Array(await S().encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(obj))))));
}
export async function decJSON(key, str) {
  const u = unb64(str);
  return JSON.parse(td.decode(await S().decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12))));
}
// Nonce = 8 random per-file bytes + 4-byte chunk counter (never repeats under one key).
// AAD binds file id, chunk index and "last chunk" flag, so reorder/truncate/swap is detected.
const nonce = (salt, i) => { const n = new Uint8Array(12); n.set(salt); new DataView(n.buffer).setUint32(8, i); return n; };
const aad = (id, i, last) => te.encode(`${id}|${i}|${last ? 1 : 0}`);
export async function encryptFile(mk, buf, id) {
  const fk = await newKey(), salt = rand(8), n = Math.max(1, Math.ceil(buf.byteLength / CHUNK)), chunks = [];
  for (let i = 0; i < n; i++)
    chunks.push(await S().encrypt({ name: 'AES-GCM', iv: nonce(salt, i), additionalData: aad(id, i, i === n - 1) }, fk, buf.slice(i * CHUNK, (i + 1) * CHUNK)));
  return { chunks, salt: b64(salt), key: await wrap(fk, mk) };
}
export async function decryptFile(mk, rec, chunks) {
  const fk = await unwrap(rec.key, mk), salt = unb64(rec.salt), out = [];
  for (let i = 0; i < chunks.length; i++)
    out.push(await S().decrypt({ name: 'AES-GCM', iv: nonce(salt, i), additionalData: aad(rec.id, i, i === chunks.length - 1) }, fk, chunks[i]));
  return out;
}
export const fmtRec = u => Array.from(u, b => b.toString(16).padStart(2, '0')).join('').toUpperCase().match(/.{8}/g).join('-');
export const parseRec = s => { const h = s.replace(/[^0-9a-f]/gi, ''); if (h.length !== 64) throw new Error('Recovery key must have 64 hex characters.'); return Uint8Array.from(h.match(/../g), x => parseInt(x, 16)); };
