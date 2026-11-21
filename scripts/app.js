import * as A from './auth.js';
import * as M from '../marketplace/market.js';
import { esc, $ } from '../components/ui.js';
// path -> [page module, function, area, needs login, nav icon, nav label, nav group]
const R = {
  home: ['info', 'home', '', 0, '🏠', 'Home'],
  vault: ['vault', 'render', 'vault', 1, '🔒', 'Private Cloud', 'Private'],
  providers: ['providers', 'render', 'vault', 1, '☁️', 'Cloud Providers', 'Private'],
  settings: ['settings', 'account', 'vault', 1, '⚙️', 'Account', 'Private'],
  security: ['settings', 'security', 'vault', 1, '🛡️', 'Security', 'Private'],
  market: ['market', 'browse', 'shop', 0, '🛍️', 'Marketplace', 'Public'],
  product: ['market', 'product', 'shop', 0],
  cart: ['market', 'cart', 'shop', 0, '🧾', 'Inquiry list', 'Public'],
  orders: ['market', 'orders', 'shop', 0, '📦', 'My orders', 'Public'],
  store: ['store', 'render', 'shop', 1, '🏪', 'My Store', 'Public'],
  about: ['info', 'about', 'shop', 0, 'ℹ️', 'About', 'Public'],
  contact: ['info', 'contact', 'shop', 0, '✉️', 'Contact', 'Public'],
  login: ['login', 'render', '', 0]
};
function nav(cur) {
  let h = '', g = '';
  for (const [k, r] of Object.entries(R)) { if (!r[4]) continue; if (r[6] !== g) { g = r[6]; h += g ? `<i>${g === 'Private' ? 'Private Vault' : 'Public Marketplace'}</i>` : ''; } h += `<a href="#/${k}" class="${k === cur ? 'on' : ''}"><span>${r[4]}</span>${r[5]}</a>`; }
  $('#nav').innerHTML = h;
}
async function route() {
  const [, key = 'home', arg] = location.hash.replace('#', '').split('/'), r = R[key] || R.home, k = R[key] ? key : 'home';
  if (r[3] && !A.user()) { sessionStorage.setItem('hid_next', location.hash); return (location.hash = '#/login'); }
  document.body.dataset.area = r[2]; nav(k === 'product' ? 'market' : k);
  $('#who').innerHTML = A.user() ? `<button class="ghost sm" id="out">Log out</button>` : `<a class="btn sm" href="#/login">Log in</a>`;
  const out = $('#out'); if (out) out.onclick = async () => { (await import('./vault.js')).lock(); A.logout(); location.hash = '#/home'; };
  const root = $('#app'); root.onclick = null; root.innerHTML = '<p class="mute">Loading…</p>';
  try { await M.seed(); const m = await import(`../pages/${r[0]}.js`); await m[r[1]](root, arg); }
  catch (e) { root.innerHTML = `<div class="card"><h1>Something went wrong</h1><p class="err">${esc(e.message)}</p><a href="#/home">Back to home</a></div>`; }
  root.focus(); scrollTo(0, 0);
}
const th = localStorage.getItem('hid_theme'); if (th) document.documentElement.dataset.theme = th;
$('#theme').onclick = () => { const d = document.documentElement, dark = (d.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark'; d.dataset.theme = dark ? 'light' : 'dark'; localStorage.setItem('hid_theme', d.dataset.theme); };
addEventListener('hashchange', route); route();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
