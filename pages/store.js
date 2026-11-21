import * as M from '../marketplace/market.js';
import { esc, money, toast, modal, date, $ } from '../components/ui.js';
export async function render(root) {
  const u = M.owner(), [st, ps, med, os] = await Promise.all([M.getStore(), M.listProducts({ all: true }), M.listMedia(), M.listOrders(u)]);
  root.innerHTML = `<h1>My Store</h1><div class="grid"><div class="card"><b>${ps.length}</b><div class="mute">Products (${ps.filter(p => p.published).length} published)</div></div><div class="card"><b>${os.filter(o => o.status === 'new').length}</b><div class="mute">New inquiries</div></div><div class="card"><b>${med.length}</b><div class="mute">Public media files</div></div></div>
  <div class="banner">Everything in My Store is public once a product is published. Private vault files are never used here unless you choose “Publish copy” in the vault.</div>
  <h2>Business profile</h2><form class="card" id="sf"><label>Business name<input id="sn" value="${esc(st.name)}"></label><label>About<textarea id="sa">${esc(st.about)}</textarea></label><label>Contact email<input id="se" value="${esc(st.email)}"></label><label>WhatsApp number (with country code)<input id="sw" value="${esc(st.whatsapp)}"></label><button>Save profile</button></form>
  <div class="row sp-b"><h2>Products</h2><button data-a="new">New product</button></div><div class="card tbl"><table>${ps.map(p => `<tr><td>${esc(p.name)}</td><td>${money(p.price)}</td><td>${p.published ? 'Published' : 'Draft'}</td><td class="row"><button class="sm ghost" data-a="edit" data-id="${p.id}">Edit</button><button class="sm ghost" data-a="pub" data-id="${p.id}">${p.published ? 'Unpublish' : 'Publish'}</button><button class="sm danger" data-a="del" data-id="${p.id}">Delete</button></td></tr>`).join('') || '<tr><td>No products yet.</td></tr>'}</table></div>
  <h2>Orders and messages</h2>${os.map(o => `<div class="card" style="margin-bottom:.6rem"><div class="row sp-b"><b>${o.type === 'message' ? 'Message' : 'Order'} #${o.id}</b><select data-st="${o.id}" style="width:auto">${['new', 'contacted', 'done', 'cancelled'].map(s => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
  <div class="mute">${esc(o.name)} · ${esc(o.contact)} · ${date(o.created)}</div>${o.lines.map(l => `<div>${l.qty} × ${esc(l.name)}</div>`).join('')}<div>${esc(o.note)}</div></div>`).join('') || '<p class="mute">No inquiries yet.</p>'}`;
  $('#sf').onsubmit = async e => { e.preventDefault(); await M.saveStore(u, { name: $('#sn').value, about: $('#sa').value, email: $('#se').value, whatsapp: $('#sw').value }); toast('Saved'); };
  root.onchange = async e => { if (e.target.dataset.st) { await M.setStatus(u, e.target.dataset.st, e.target.value); toast('Status updated'); } };
  root.onclick = async e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const p = ps.find(x => x.id === b.dataset.id);
    try { if (b.dataset.a === 'new' || b.dataset.a === 'edit') return form(root, u, p, med);
      if (b.dataset.a === 'pub') await M.saveProduct(u, { ...p, published: !p.published });
      if (b.dataset.a === 'del' && confirm('Delete this product?')) await M.deleteProduct(u, p.id); } catch (er) { toast(er.message); } render(root);
  };
}
function form(root, u, p = {}, med) {
  const d = modal(`<h2>${p.id ? 'Edit' : 'New'} product</h2><label>Name<input id="n" value="${esc(p.name)}"></label><label>Description<textarea id="d">${esc(p.desc)}</textarea></label><label>Price (USD)<input id="pr" type="number" min="0" step="0.01" value="${p.price ?? ''}"></label>
  <label>Category<select id="c">${M.CATS.map(c => `<option ${c === p.category ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
  <label>Images from your public media library</label><div class="row">${med.map(m => `<label style="margin:0"><input type="checkbox" class="mm" value="${m.id}" ${p.media?.includes(m.id) ? 'checked' : ''} style="width:auto;min-height:0"> ${esc(m.name || m.source)}</label>`).join('') || '<span class="mute">None yet</span>'}</div>
  <label>Upload new images (they become public)<input id="f" type="file" accept="image/*" multiple></label><p class="err" id="e"></p><button id="s">Save product</button>`);
  $('#s', d).onclick = async () => {
    try { const ids = [...d.querySelectorAll('.mm:checked')].map(x => x.value);
      for (const f of $('#f', d).files) { if (f.size > 5e6) throw new Error(f.name + ' is over 5 MB'); ids.push(await M.addMedia(f, 'upload', f.name)); }
      await M.saveProduct(u, { ...p, name: $('#n', d).value, desc: $('#d', d).value, price: $('#pr', d).value, category: $('#c', d).value, media: ids }); d.close(); render(root); toast('Product saved'); }
    catch (e) { $('#e', d).textContent = e.message; }
  };
}
