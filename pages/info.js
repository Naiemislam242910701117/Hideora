import * as A from '../scripts/auth.js';
import * as V from '../scripts/vault.js';
import * as M from '../marketplace/market.js';
import { adapters } from '../adapters/registry.js';
import { card } from './market.js';
import { esc, toast, $ } from '../components/ui.js';
export async function home(root) {
  const [ps, vs] = await Promise.all([M.listProducts(), V.isSetup()]), feat = (await Promise.all(ps.slice(0, 4).map(card))).join('');
  root.innerHTML = `<div class="hero"><h1>Your data. Your privacy. Your world.</h1><p>Keep private files encrypted on your own device, and run a public storefront next to them. The two never mix.</p>
  <div class="row"><a class="btn" href="#/vault">Open Private Cloud</a><a class="btn ghost" href="#/market">Visit marketplace</a></div></div>
  <div class="grid" style="margin-top:1rem;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">
  <div class="card" style="border-top:4px solid var(--vault)"><b>🔒 Private Cloud</b><p class="mute">${!A.user() ? 'Log in to open your vault.' : vs ? (V.unlocked() ? 'Vault unlocked.' : 'Vault locked.') : 'Vault not set up yet.'}</p><a href="#/vault">Go to vault</a></div>
  <div class="card" style="border-top:4px solid var(--shop)"><b>🛍️ Marketplace</b><p class="mute">${ps.length} published products.</p><a href="#/market">Browse</a> · <a href="#/store">My Store</a></div>
  <div class="card"><b>☁️ Connected storage</b>${adapters.map(a => `<div class="mute">${esc(a.name)}: ${esc(a.status)}</div>`).join('')}<a href="#/providers">Manage providers</a></div></div>
  <h2>Security alerts</h2><div class="banner">Local prototype: private files are stored only in this browser and are not backed up. Two-factor sign-in is not available yet.</div>
  <h2>Featured products</h2><div class="grid">${feat || '<p class="mute">No products yet.</p>'}</div>`;
}
export async function about(root) {
  const s = await M.getStore();
  root.innerHTML = `<h1>About ${esc(s.name)}</h1><div class="card"><p>${esc(s.about)}</p></div><h2>About HIDEORA</h2><div class="card"><p>HIDEORA combines an encrypted private vault with a public storefront. They use separate databases, permissions and upload paths. A private file becomes public only if the owner deliberately publishes a separate copy.</p></div>`;
}
export async function contact(root) {
  const s = await M.getStore();
  root.innerHTML = `<h1>Contact</h1><div class="card"><p>${s.email ? 'Email: ' + esc(s.email) : 'No email set yet.'}</p>${s.whatsapp ? `<a class="btn ghost" href="https://wa.me/${esc(s.whatsapp.replace(/\D/g, ''))}">WhatsApp</a>` : ''}</div>
  <form class="card" id="f" style="margin-top:1rem"><b>Send a message</b><label>Name<input id="n" required></label><label>Email or phone<input id="c" required></label><label>Message<textarea id="m" required></textarea></label><p class="err" id="e"></p><button>Send message</button></form>`;
  $('#f').onsubmit = async e => { e.preventDefault(); try { await M.sendMessage({ name: $('#n').value, contact: $('#c').value, note: $('#m').value }); toast('Message sent'); $('#f').reset(); } catch (er) { $('#e').textContent = er.message; } };
}
