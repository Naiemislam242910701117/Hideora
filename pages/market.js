import * as M from '../marketplace/market.js';
import { esc, money, toast, date, $ } from '../components/ui.js';
export const thumb = async p => { const m = p.media[0] && await M.getMedia(p.media[0]); return m ? `<img src="${URL.createObjectURL(m.blob)}" alt="${esc(p.name)}">` : p.emoji || '🛍️'; };
export const card = async p => `<a class="card p" href="#/product/${p.id}" style="text-decoration:none;color:inherit"><div class="img">${await thumb(p)}</div><b>${esc(p.name)}</b><div class="row sp-b"><span>${money(p.price)}</span><span class="badge">${esc(p.category)}</span></div></a>`;
export async function browse(root) {
  const st = await M.getStore(), f = { q: '', cat: '', sort: 'new' };
  root.innerHTML = `<h1>${esc(st.name)}</h1><div class="row"><input id="q" placeholder="Search products" style="flex:2;min-width:150px"><select id="c" style="flex:1"><option value="">All categories</option>${M.CATS.map(c => `<option>${c}</option>`).join('')}</select><select id="s" style="flex:1"><option value="new">Newest</option><option value="price">Price: low to high</option></select></div><div class="grid" id="g" style="margin-top:1rem"></div>`;
  const draw = async () => { const p = await M.listProducts(f); $('#g').innerHTML = (await Promise.all(p.map(card))).join('') || '<p class="mute">No products match.</p>'; };
  $('#q').oninput = e => { f.q = e.target.value; draw(); }; $('#c').onchange = e => { f.cat = e.target.value; draw(); }; $('#s').onchange = e => { f.sort = e.target.value; draw(); }; draw();
}
export async function product(root, id) {
  const p = await M.getProduct(id); if (!p || !p.published) { root.innerHTML = '<h1>Product not found</h1><a href="#/market">Back to marketplace</a>'; return; }
  const imgs = (await Promise.all(p.media.map(async m => (await M.getMedia(m)) && `<img src="${URL.createObjectURL((await M.getMedia(m)).blob)}" alt="${esc(p.name)}" style="width:100%;border-radius:10px;margin-bottom:.5rem">`))).join('');
  root.innerHTML = `<a href="#/market">← All products</a><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin-top:.8rem"><div>${imgs || `<div class="p"><div class="img">${p.emoji || '🛍️'}</div></div>`}</div>
  <div><h1>${esc(p.name)}</h1><p><b>${money(p.price)}</b> <span class="badge">${esc(p.category)}</span></p><p>${esc(p.desc)}</p><button id="add">Add to inquiry list</button><p class="mute">No payment is taken here. The seller replies to your inquiry.</p></div></div>`;
  $('#add').onclick = () => { const c = M.cart(), x = c.find(i => i.id === id); x ? x.qty++ : c.push({ id, qty: 1 }); M.setCart(c); toast('Added to your inquiry list'); };
}
export async function cart(root) {
  const c = M.cart(), st = await M.getStore(), rows = [];
  for (const i of c) { const p = await M.getProduct(i.id); if (p) rows.push(`<tr><td>${esc(p.name)}</td><td>${money(p.price)}</td><td><input type="number" min="1" value="${i.qty}" data-q="${i.id}" style="width:70px"></td><td><button class="sm danger" data-rm="${i.id}">Remove</button></td></tr>`); }
  root.innerHTML = `<h1>Inquiry list</h1>${rows.length ? `<div class="card tbl"><table>${rows.join('')}</table></div>
  <form class="card" id="f" style="margin-top:1rem"><b>Send your inquiry to ${esc(st.name)}</b><label>Your name<input id="n" required></label><label>Email or phone<input id="ct" required></label><label>Note (optional)<textarea id="no"></textarea></label><p class="err" id="e"></p><button>Send inquiry</button>
  ${st.whatsapp ? `<a class="btn ghost" href="https://wa.me/${esc(st.whatsapp.replace(/\D/g, ''))}">Or contact on WhatsApp</a>` : ''}</form>` : '<p class="mute">Your inquiry list is empty. <a href="#/market">Browse products</a></p>'}`;
  root.onchange = e => { const id = e.target.dataset.q; if (id) { const k = M.cart(); k.find(i => i.id === id).qty = Math.max(1, +e.target.value || 1); M.setCart(k); } };
  root.onclick = e => { const id = e.target.dataset.rm; if (id) { M.setCart(M.cart().filter(i => i.id !== id)); cart(root); } };
  const f = $('#f'); if (f) f.onsubmit = async ev => { ev.preventDefault(); try { await M.placeInquiry({ name: $('#n').value, contact: $('#ct').value, note: $('#no').value }, M.cart()); toast('Inquiry sent'); location.hash = '#/orders'; } catch (er) { $('#e').textContent = er.message; } };
}
export async function orders(root) {
  const o = await M.myOrders();
  root.innerHTML = `<h1>My orders</h1><p class="mute">Inquiries placed from this browser. Payment is not processed yet.</p>${o.map(x => `<div class="card" style="margin-bottom:.6rem"><div class="row sp-b"><b>#${x.id}</b><span class="badge">${esc(x.status)}</span></div><div class="mute">${date(x.created)}</div>${x.lines.map(l => `<div>${l.qty} × ${esc(l.name)} — ${money(l.price * l.qty)}</div>`).join('')}</div>`).join('') || '<p class="mute">No inquiries yet.</p>'}`;
}
