// Run: node tests/test.mjs   (Node 20+). Tests crypto, vault, auth, adapters, marketplace and public/private separation.
import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as C from '../encryption/crypto.js'; import * as V from '../scripts/vault.js'; import * as A from '../scripts/auth.js';
import * as M from '../marketplace/market.js'; import { adapters } from '../adapters/registry.js';
let n = 0; const ok = (name, f) => f().then(() => console.log('PASS', name), e => { console.log('FAIL', name, e.message); n++; });
const file = (name, data, type = 'text/plain') => new File([data], name, { type });
await ok('auth: register, bad login, login', async () => {
  await A.register('me@x.com', 'a-long-password'); await assert.rejects(A.login('me@x.com', 'wrong-password!')); await A.login('me@x.com', 'a-long-password');
  assert.ok((await A.logins()).some(l => l.e === 'Failed login'));
});
let rec;
await ok('vault: setup needs 12+ chars, returns recovery key', async () => { await assert.rejects(V.setup('short')); rec = await V.setup('correct horse battery'); assert.match(rec, /^([0-9A-F]{8}-){7}[0-9A-F]{8}$/); });
await ok('vault: encrypt/decrypt round trip incl. multi-chunk (9 MB)', async () => {
  const big = new Uint8Array(9 * 1024 * 1024).map((_, i) => i % 251), id1 = await V.addFile(file('big.bin', big)), id2 = await V.addFile(file('a.txt', 'hello'));
  const r = await V.read(id1); assert.deepEqual(new Uint8Array(await r.blob.arrayBuffer()), big); assert.equal(await (await V.read(id2)).blob.text(), 'hello');
});
await ok('vault: stored data is ciphertext, names/sizes encrypted, nonces unique', async () => {
  const { vault: D } = await import('../scripts/db.js'), f = (await D.files.all())[1], raw = JSON.stringify(f);
  assert.ok(!raw.includes('a.txt') && !raw.includes('hello')); const b = (await D.blobs.get(f.id)).chunks[0]; assert.ok(!Buffer.from(b).includes('hello'));
  const e1 = await C.encryptFile(await C.newKey(), new Uint8Array(5), 'x'); assert.notEqual(e1.salt, (await C.encryptFile(await C.newKey(), new Uint8Array(5), 'x')).salt);
});
await ok('vault: tampering/reordering is detected', async () => {
  const mk = await C.newKey(), buf = new Uint8Array(9 * 1024 * 1024), e = await C.encryptFile(mk, buf, 'f1'), rec2 = { id: 'f1', key: e.key, salt: e.salt };
  await assert.rejects(C.decryptFile(mk, rec2, [e.chunks[1], e.chunks[0], e.chunks[2]])); await assert.rejects(C.decryptFile(mk, rec2, e.chunks.slice(0, 2)));
  const bad = e.chunks.map(c => c.slice(0)); new Uint8Array(bad[0])[5] ^= 1; await assert.rejects(C.decryptFile(mk, rec2, bad));
});
await ok('vault: lock, wrong passphrase, unlock, recovery key', async () => {
  V.lock(); await assert.rejects(V.list()); await assert.rejects(V.unlock('wrong passphrase!!')); await V.unlock('correct horse battery'); assert.equal((await V.list()).length, 2);
  V.lock(); await assert.rejects(V.unlockWithRecovery('0'.repeat(64))); await V.unlockWithRecovery(rec); assert.equal((await V.list()).length, 2);
});
await ok('vault: folders, rename, move, trash, restore, purge', async () => {
  const fo = await V.createFolder('Docs'), [f] = await V.list(); await V.moveTo(f.id, fo); await V.rename(f.id, 'new.txt');
  let x = (await V.list()).find(y => y.id === f.id); assert.equal(x.name, 'new.txt'); assert.equal(x.folder, fo);
  await V.renameFolder(fo, 'Docs2'); assert.equal((await V.folders()).find(y => y.id === fo).name, 'Docs2'); await assert.rejects(V.deleteFolder(fo)); await V.trash(f.id); assert.ok((await V.list()).find(y => y.id === f.id).trashed);
  await V.restore(f.id); await V.purge(f.id); assert.equal((await V.list()).length, 1); await V.moveTo((await V.list())[0].id, null); await V.deleteFolder(fo);
});
await ok('adapters: interface, separate quotas, placeholders refuse to connect', async () => {
  for (const a of adapters) for (const m of ['quota', 'startUpload', 'getDownloadLink', 'deleteFile', 'health']) assert.equal(typeof a[m], 'function');
  const [local, ...rest] = adapters; assert.ok(local.connected); for (const a of rest) { assert.equal(a.connected, false); await assert.rejects(a.connect()); assert.equal((await a.quota()).total, null); }
});
const u = M.owner(); let pid;
await ok('market: owner manages products; visitors cannot', async () => {
  await M.seed(); assert.equal((await M.listProducts()).length, 3);
  const p = await M.saveProduct(u, { name: 'Vase', price: 20, category: 'Home', published: true }); pid = p.id;
  await assert.rejects(M.saveProduct(null, { name: 'x', price: 1 })); await assert.rejects(M.deleteProduct({ role: 'customer', storeIds: [] }, pid)); await assert.rejects(M.listOrders(null));
  assert.equal((await M.listProducts({ q: 'vase' })).length, 1); assert.equal((await M.listProducts({ cat: 'Gadgets' })).length, 1);
  await M.saveProduct(u, { ...p, published: false }); assert.equal((await M.listProducts({ q: 'vase' })).length, 0);
});
await ok('market: inquiry order flow and status', async () => {
  const o = await M.placeInquiry({ name: 'Sam', contact: 's@x.com' }, [{ id: pid, qty: 2 }]); assert.equal(o.lines[0].qty, 2);
  await assert.rejects(M.placeInquiry({ name: '', contact: '' }, [])); await M.setStatus(u, o.id, 'done'); assert.equal((await M.listOrders(u))[0].status, 'done');
});
await ok('separation: marketplace code cannot reach vault/crypto/adapters; separate databases; no private ids in public data', async () => {
  const src = fs.readFileSync('marketplace/market.js', 'utf8'); assert.ok(!/vault|crypto|adapters|encryption/i.test(src.replace(/^\/\/.*$/m, '').replace(/never import[^\n]*/i, '')));
  const db = fs.readFileSync('scripts/db.js', 'utf8'); assert.ok(db.includes("'hideora-vault'") && db.includes("'hideora-market'"));
  const { vault: D, market: P } = await import('../scripts/db.js'); const img = await V.publishCopy; assert.equal(typeof img, 'function');
  const [f] = await V.list(); await assert.rejects(V.publishCopy(f.id));   // txt file cannot be published
  const png = file('p.png', new Uint8Array([1, 2, 3]), 'image/png'), id = await V.addFile(png), copy = await V.publishCopy(id), mid = await M.addMedia(copy.blob, 'vault-copy', copy.name);
  const pub = JSON.stringify([...(await P.media.all()).map(m => ({ ...m, blob: 0 })), ...await P.products.all(), ...await P.orders.all()]);
  for (const f2 of await D.files.all()) assert.ok(!pub.includes(f2.id) && !pub.includes(f2.key)); assert.equal((await M.getMedia(mid)).source, 'vault-copy');
  await V.trash(id); assert.ok(await M.getMedia(mid));   // original trashed, public copy independent
});
console.log(n ? `${n} FAILED` : 'ALL TESTS PASSED'); process.exit(n ? 1 : 0);
