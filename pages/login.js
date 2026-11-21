import * as A from '../scripts/auth.js';
import { $, go } from '../components/ui.js';
export async function render(root) {
  const has = await A.hasAccount();
  root.innerHTML = `<h1>${has ? 'Log in' : 'Create your account'}</h1>
  <div class="banner">Prototype sign-in: the account exists only in this browser. Real multi-user login, password reset and two-factor need a backend that is not built yet.</div>
  <form class="card" id="f"><label>Email<input type="email" id="e" autocomplete="username" required></label>
  <label>Login password${has ? '' : ' (10+ characters)'}<input type="password" id="p" autocomplete="${has ? 'current-password' : 'new-password'}" required></label>
  <p class="err" id="m"></p><button>${has ? 'Log in' : 'Create account'}</button></form>`;
  $('#f').onsubmit = async ev => {
    ev.preventDefault();
    try { await (has ? A.login : A.register)($('#e').value, $('#p').value); const n = sessionStorage.getItem('hid_next') || '#/vault'; sessionStorage.removeItem('hid_next'); go(n); }
    catch (e) { $('#m').textContent = e.message; }
  };
}
