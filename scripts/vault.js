// Vault logic: the master key lives only in memory (`mk`). Everything stored is ciphertext, including names and sizes.
import { vault as D } from './db.js';
import * as C from '../encryption/crypto.js';
import { active } from '../adapters/registry.js';
let mk = null;
const USE = ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey'];
export const isSetup = async () => !!await D.meta.get('vault');
export const unlocked = () => !!mk;
export const lock = () => { mk = null; };
async function open(v, kk, field) {
  try { const m = await C.unwrap(v[field], kk, USE); await C.decJSON(m, v.chk); mk = m; }
  catch { throw new Error(field === 'wp' ? 'Wrong vault passphrase.' : 'Wrong recovery key.'); }
}
export async function setup(pass) {
  if (pass.length < 12) throw new Error('Vault passphrase must be at least 12 characters.');
  const salt = C.rand(16), rec = C.rand(32), m = await C.newKey();
  const v = { id: 'vault', salt: C.b64(salt), it: C.ITER, wp: await C.wrap(m, await C.kek(pass, salt)), wr: await C.wrap(m, await C.recKey(rec)), chk: await C.encJSON(m, { ok: 1 }) };
  await D.meta.put(v); await open(v, await C.kek(pass, salt), 'wp'); return C.fmtRec(rec);
}
export async function unlock(pass) { const v = await D.meta.get('vault'); await open(v, await C.kek(pass, C.unb64(v.salt), v.it), 'wp'); }
export async function unlockWithRecovery(rk) { const v = await D.meta.get('vault'); await open(v, await C.recKey(C.parseRec(rk)), 'wr'); }
const need = () => { if (!mk) throw new Error('Vault is locked.'); };
const dec = async r => ({ ...r, ...(await C.decJSON(mk, r.meta)) });
export async function addFile(file, folder = null) {
  need(); const id = C.uid(), enc = await C.encryptFile(mk, await file.arrayBuffer(), id), a = active();
  await a.startUpload(id, enc.chunks);
  await D.files.put({ id, folder, key: enc.key, salt: enc.salt, meta: await C.encJSON(mk, { name: file.name, type: file.type || '', size: file.size }), created: Date.now(), trashed: 0, provider: a.id, csize: enc.chunks.reduce((s, c) => s + c.byteLength, 0) });
  return id;
}
export const list = async () => { need(); return Promise.all((await D.files.all()).map(dec)); };
export async function read(id) {
  need(); const r = await dec(await D.files.get(id));
  return { name: r.name, blob: new Blob(await C.decryptFile(mk, r, await active().getDownloadLink(id)), { type: r.type }) };
}
const patch = async (id, f) => { const r = await D.files.get(id); await D.files.put({ ...r, ...f(r) }); };
export const trash = id => patch(id, () => ({ trashed: Date.now() }));
export const restore = id => patch(id, () => ({ trashed: 0 }));
export const moveTo = (id, folder) => patch(id, () => ({ folder }));
export async function rename(id, name) { need(); const r = await D.files.get(id), m = await C.decJSON(mk, r.meta); await D.files.put({ ...r, meta: await C.encJSON(mk, { ...m, name }) }); }
export async function purge(id) { await active().deleteFile(id); await D.files.del(id); }
export async function createFolder(name, parent = null) { need(); const id = C.uid(); await D.folders.put({ id, parent, meta: await C.encJSON(mk, { name }) }); return id; }
export const folders = async () => { need(); return Promise.all((await D.folders.all()).map(dec)); };
export async function renameFolder(id, name) { need(); const f = await D.folders.get(id); await D.folders.put({ ...f, meta: await C.encJSON(mk, { name }) }); }
export async function deleteFolder(id) {
  const used = (await D.files.all()).some(f => f.folder === id) || (await D.folders.all()).some(f => f.parent === id);
  if (used) throw new Error('Folder is not empty.'); await D.folders.del(id);
}
export async function usage() { const f = await D.files.all(); return { files: f.length, bytes: f.reduce((s, x) => s + (x.csize || 0), 0) }; }
// Deliberate publish: returns a decrypted COPY. The caller hands it to the marketplace; no link to the original is kept.
export async function publishCopy(id) {
  const { name, blob } = await read(id);
  if (!blob.type.startsWith('image/')) throw new Error('Only images can be published.');
  return { name, blob };
}
