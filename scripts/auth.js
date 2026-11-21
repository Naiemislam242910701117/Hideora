// PROTOTYPE AUTH: one local account in this browser. Not real multi-user security (needs a backend).
import { vault as D } from './db.js';
import * as C from '../encryption/crypto.js';
const ss = () => globalThis.sessionStorage;
export const user = () => ss()?.getItem('hid_user') || null;
export const hasAccount = async () => !!await D.meta.get('account');
async function log(e) {
  const m = (await D.meta.get('logins')) || { id: 'logins', list: [] };
  m.list.unshift({ e, t: Date.now(), ua: (globalThis.navigator?.userAgent || 'node').slice(0, 70) });
  m.list = m.list.slice(0, 30); await D.meta.put(m);
}
export const logins = async () => (await D.meta.get('logins'))?.list || [];
export async function register(email, pw) {
  if (await hasAccount()) throw new Error('An account already exists in this browser. Log in instead.');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid email address.');
  if (pw.length < 10) throw new Error('Password must be at least 10 characters.');
  const salt = C.rand(16);
  await D.meta.put({ id: 'account', email: email.trim(), salt: C.b64(salt), h: await C.hashPw(pw, salt) });
  await log('Account created'); ss()?.setItem('hid_user', email.trim());
}
export async function login(email, pw) {
  const a = await D.meta.get('account');
  if (!a || a.email !== email.trim() || a.h !== await C.hashPw(pw, C.unb64(a.salt))) { await log('Failed login'); throw new Error('Wrong email or password.'); }
  ss()?.setItem('hid_user', a.email); await log('Login');
}
export const logout = () => ss()?.removeItem('hid_user');
