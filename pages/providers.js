import { adapters } from '../adapters/registry.js';
import { esc, fmt, toast, $ } from '../components/ui.js';
export async function render(root) {
  const cards = await Promise.all(adapters.map(async a => { const [q, h] = await Promise.all([a.quota(), a.health()]);
    return `<div class="card"><div class="row sp-b"><b>${esc(a.name)}</b><span class="badge">${esc(a.status)}</span></div><p class="mute">${esc(a.note)}</p>
    <table><tr><td>Health</td><td>${h.ok ? '🟢' : '⚪'} ${esc(h.label)}</td></tr><tr><td>Total quota</td><td>${fmt(q.total)}</td></tr><tr><td>Used</td><td>${fmt(q.used)}</td></tr><tr><td>Available</td><td>${fmt(q.available)}</td></tr></table>
    <div class="row" style="margin-top:.6rem">${a.connected ? `<button class="ghost sm" data-a="off" data-id="${a.id}">Disconnect</button>` : `<button class="sm" data-a="on" data-id="${a.id}" disabled>Connect — coming later</button>`}</div></div>`; }));
  root.innerHTML = `<h1>Cloud Providers</h1><div class="banner">No cloud provider is connected. Each provider will have its own separate quota. They are never added together into one storage pool, and none is enabled until it passes verification of free limits, terms and signup requirements.</div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">${cards.join('')}</div>
  <h2>How a provider is added later</h2><p class="mute">Implement the five adapter methods (quota, startUpload, getDownloadLink, deleteFile, health) in <code>adapters/&lt;name&gt;.js</code>, then list it in <code>adapters/registry.js</code>. Files are already encrypted before they reach any adapter. See docs/README.md.</p>`;
  root.onclick = async e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = adapters.find(x => x.id === b.dataset.id); try { await (b.dataset.a === 'on' ? a.connect() : a.disconnect()); } catch (er) { toast(er.message); } };
}
