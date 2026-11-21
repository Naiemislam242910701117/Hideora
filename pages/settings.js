import * as A from '../scripts/auth.js';
import * as V from '../scripts/vault.js';
import { esc, date, toast, $ } from '../components/ui.js';
const log = async () => `<h2>Login activity (this browser)</h2><div class="card tbl"><table>${(await A.logins()).map(l => `<tr><td>${esc(l.e)}</td><td>${date(l.t)}</td><td class="mute">${esc(l.ua)}</td></tr>`).join('') || '<tr><td>No activity yet</td></tr>'}</table></div>`;
export async function account(root) {
  root.innerHTML = `<h1>Account Settings</h1><div class="card"><p>Signed in as <b>${esc(A.user())}</b></p><p class="mute">Prototype account stored only in this browser.</p></div>
  <h2>Appearance</h2><p><button class="ghost" onclick="document.getElementById('theme').click()">Switch light / dark</button></p>${await log()}
  <h2>Erase local data</h2><div class="card"><p class="mute">Deletes the account, the encrypted vault and the marketplace data stored in this browser. Cannot be undone.</p><button class="danger" id="wipe">Erase everything</button></div>`;
  $('#wipe').onclick = async () => { if (!confirm('Erase ALL HIDEORA data in this browser?')) return; V.lock(); A.logout(); indexedDB.deleteDatabase('hideora-vault'); indexedDB.deleteDatabase('hideora-market'); localStorage.clear(); sessionStorage.clear(); toast('Erased'); setTimeout(() => location.replace('#/home') || location.reload(), 600); };
}
export async function security(root) {
  root.innerHTML = `<h1>Security Settings</h1>
  <div class="card"><b>Vault</b><p>Status: ${V.unlocked() ? '🔓 unlocked' : '🔒 locked'}</p><button class="ghost" id="lk" ${V.unlocked() ? '' : 'disabled'}>Lock vault now</button></div>
  <h2>How encryption works</h2><div class="card"><ul><li>Files are encrypted in your browser with AES-256-GCM before they are stored. Each file has its own random key; chunks have unique nonces and authenticated order.</li>
  <li>File names, types and sizes are encrypted too.</li><li>Your passphrase becomes a key using PBKDF2-SHA256 (600,000 rounds). Argon2id is stronger but needs an added library; it is planned.</li>
  <li>The master key stays in memory only and is gone when you lock or close the tab.</li></ul></div>
  <h2>Recovery</h2><div class="card"><p>The recovery key was shown once when you created the vault. <b>If you lose both the passphrase and the recovery key, your files cannot be recovered.</b></p></div>
  <h2>Two-factor authentication</h2><div class="card"><p>Not available yet. Safe 2FA needs a server to verify codes, which this local prototype does not have.</p></div>
  <h2>Honest limits</h2><div class="card"><p>If this site or one of its scripts were compromised, an attacker could steal what you type. Later deployment will use a strict content security policy, few dependencies and integrity checks, which reduce but do not remove that risk. No system is unhackable.</p></div>${await log()}`;
  $('#lk').onclick = () => { V.lock(); toast('Vault locked'); security(root); };
}
