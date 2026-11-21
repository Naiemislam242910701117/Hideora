// Public marketplace data. This module must NEVER import vault, crypto or adapters (tests enforce it).
import { market as M } from '../scripts/db.js';
export const STORE = 'store_1';
export const owner = () => ({ role: 'owner', storeIds: [STORE] });   // future: load from users/store_members tables
export const can = (u, act, storeId) => !!u && u.role === 'owner' && u.storeIds.includes(storeId) && ['manage', 'orders'].includes(act);
const guard = (u, act, sid = STORE) => { if (!can(u, act, sid)) throw new Error('Not allowed: only the store owner can do this.'); };
const id = () => Math.random().toString(36).slice(2, 10);
export const CATS = ['Home', 'Fashion', 'Gadgets', 'Art', 'Food', 'Other'];
export async function getStore() { return (await M.meta.get(STORE)) || { id: STORE, name: 'My Business', about: 'Tell visitors who you are.', email: '', whatsapp: '' }; }
export async function saveStore(u, s) { guard(u, 'manage'); await M.meta.put({ ...(await getStore()), ...s, id: STORE }); }
export async function seed() {
  if (await M.meta.get('seeded')) return; await M.meta.put({ id: 'seeded' });
  for (const [name, price, category, emoji] of [['Sample: Ceramic mug', 12, 'Home', '☕'], ['Sample: Canvas tote', 18, 'Fashion', '👜'], ['Sample: Desk lamp', 35, 'Gadgets', '💡']])
    await M.products.put({ id: id(), store_id: STORE, name, desc: 'Sample product. Replace it from My Store.', price, category, emoji, media: [], published: true, created: Date.now() });
}
export async function listProducts({ q = '', cat = '', sort = 'new', all = false } = {}) {
  let p = (await M.products.all()).filter(x => all || x.published);
  if (cat) p = p.filter(x => x.category === cat);
  if (q) p = p.filter(x => (x.name + ' ' + x.desc).toLowerCase().includes(q.toLowerCase()));
  return p.sort((a, b) => sort === 'price' ? a.price - b.price : b.created - a.created);
}
export const getProduct = i => M.products.get(i);
export async function saveProduct(u, p) {
  guard(u, 'manage', p.store_id || STORE);
  if (!p.name?.trim()) throw new Error('Product name is required.');
  if (!(Number(p.price) >= 0)) throw new Error('Price must be 0 or more.');
  const rec = { desc: '', category: 'Other', media: [], emoji: '🛍️', published: false, created: Date.now(), ...p, id: p.id || id(), store_id: STORE, price: Number(p.price) };
  await M.products.put(rec); return rec;
}
export const deleteProduct = async (u, i) => { guard(u, "manage"); await M.products.del(i); };
export async function addMedia(blob, source = 'upload', name = '') { const i = id(); await M.media.put({ id: i, store_id: STORE, blob, source, name }); return i; }
export const getMedia = i => M.media.get(i);
export const listMedia = () => M.media.all();
const ls = () => globalThis.localStorage, ss = () => globalThis.sessionStorage;
export const cart = () => JSON.parse(ss()?.getItem('hid_cart') || '[]');
export const setCart = c => ss()?.setItem('hid_cart', JSON.stringify(c));
export async function placeInquiry({ name, contact, note }, items) {
  if (!name?.trim() || !contact?.trim()) throw new Error('Name and contact are required.');
  if (!items.length) throw new Error('Your inquiry list is empty.');
  const lines = []; for (const it of items) { const p = await getProduct(it.id); if (p) lines.push({ id: p.id, name: p.name, price: p.price, qty: it.qty }); }
  const o = { id: id(), store_id: STORE, type: 'order', lines, name, contact, note: note || '', status: 'new', created: Date.now() };
  await M.orders.put(o); ls()?.setItem('hid_my', JSON.stringify([...JSON.parse(ls()?.getItem('hid_my') || '[]'), o.id])); setCart([]); return o;
}
export async function sendMessage({ name, contact, note }) {
  if (!name?.trim() || !contact?.trim() || !note?.trim()) throw new Error('Fill in all fields.');
  const o = { id: id(), store_id: STORE, type: 'message', lines: [], name, contact, note, status: 'new', created: Date.now() }; await M.orders.put(o); return o;
}
export async function myOrders() { const mine = JSON.parse(ls()?.getItem('hid_my') || '[]'); return (await M.orders.all()).filter(o => mine.includes(o.id)).sort((a, b) => b.created - a.created); }
export async function listOrders(u) { guard(u, 'orders'); return (await M.orders.all()).sort((a, b) => b.created - a.created); }
export async function setStatus(u, i, status) { guard(u, 'orders'); const o = await M.orders.get(i); await M.orders.put({ ...o, status }); }
