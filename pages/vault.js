import * as V from '../scripts/vault.js';
import { active } from '../adapters/registry.js';
import { addMedia } from '../marketplace/market.js';   // the ONLY bridge: used by the deliberate "Publish public copy" action
import { persistent } from '../scripts/db.js';
import { esc, fmt, toast, modal, date, $ } from '../components/ui.js';
const S = { folder: null, q: '', sort: 'date', filter: '', trash: false }, MAX = 100 * 1024 * 1024;
export async function render(root) {
  if (!await V.isSetup()) return setup(root);
  if (!V.unlocked()) return lock(root);
  return main(root);
}
function setup(root) {
  root.innerHTML = `<h1>Set up your vault</h1><div class="banner"><b>Read this first.</b> Your vault passphrase is separate from your login password and is never stored or sent anywhere. If you lose both the passphrase and the recovery key, your files cannot be recovered by anyone.</div>
  <form class="card" id="f"><label>Vault passphrase (12+ characters)<input type="password" id="p1" autocomplete="new-password" required minlength="12"></label>
  <label>Repeat passphrase<input type="password" id="p2" autocomplete="new-password" required></label><p class="err" id="e"></p><button>Create vault</button></form>`;
  $('#f').onsubmit = async ev => {
    ev.preventDefault(); if ($('#p1').value !== $('#p2').value) return $('#e').textContent = 'Passphrases do not match.';
    try { const rk = await V.setup($('#p1').value); recovery(root, rk); } catch (e) { $('#e').textContent = e.message; }
  };
}
function recovery(root, rk) {
  root.innerHTML = `<h1>Save your recovery key</h1><div class="banner">This key is shown once. Write it down or print it and keep it offline. It unlocks your vault if you forget the passphrase. Anyone who has it can open your vault.</div>
  <div class="card"><code class="rk">${rk}</code><div class="row" style="margin-top:.8rem"><button class="ghost" id="cp">Copy</button><button class="ghost" id="dl">Download .txt</button></div>
  <label><input type="checkbox" id="ok" style="width:auto;min-height:0"> I saved my recovery key somewhere safe</label><button id="go" disabled>Open my vault</button></div>`;
  $('#cp').onclick = () => navigator.clipboard?.writeText(rk).then(() => toast('Copied'), () => toast('Copy failed: select the key manually'));
  $('#dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([`HIDEORA recovery key\n${rk}\n`])); a.download = 'hideora-recovery-key.txt'; a.click(); };
  $('#ok').onchange = e => $('#go').disabled = !e.target.checked; $('#go').onclick = () => render(root);
}
function lock(root) {
  root.innerHTML = `<h1>Unlock your vault</h1><form class="card" id="f"><label>Vault passphrase<input type="password" id="p" autocomplete="off" required></label><p class="err" id="e"></p><button>Unlock</button></form>
  <h2>Forgot the passphrase?</h2><form class="card" id="r"><label>Recovery key<input id="k" autocomplete="off" placeholder="XXXXXXXX-XXXXXXXX-…" required></label><button class="ghost">Unlock with recovery key</button></form>`;
  const go = fn => async ev => { ev.preventDefault(); try { await fn(); render(root); } catch (e) { $('#e').textContent = e.message; } };
  $('#f').onsubmit = go(() => V.unlock($('#p').value)); $('#r').onsubmit = go(() => V.unlockWithRecovery($('#k').value));
}
const kind = t => t.startsWith('image/') ? 'image' : t.startsWith('video/') ? 'video' : t.startsWith('audio/') ? 'audio' : /zip|rar|tar|7z/.test(t) ? 'archive' : 'doc';
const ico = t => t.startsWith('image/') ? '🖼️' : t.startsWith('video/') ? '🎬' : t.startsWith('audio/') ? '🎵' : t.includes('pdf') ? '📕' : /zip|rar|tar/.test(t) ? '🗜️' : '📄';
async function main(root) {
  const [all, fo, u, qt] = await Promise.all([V.list(), V.folders(), V.usage(), active().quota()]), q = S.q.toLowerCase();
  const fs = all.filter(f => S.trash ? f.trashed : !f.trashed && (q ? f.name.toLowerCase().includes(q) : (f.folder || null) === S.folder))
    .filter(f => !S.filter || kind(f.type) === S.filter)
    .sort((a, b) => S.sort === 'name' ? a.name.localeCompare(b.name) : S.sort === 'size' ? b.size - a.size : b.created - a.created);
  const subs = S.trash || q ? [] : fo.filter(x => (x.parent || null) === S.folder), here = fo.find(x => x.id === S.folder);
  const pct = qt.total ? Math.min(100, u.bytes / qt.total * 100) : 0;
  root.innerHTML = `<div class="row sp-b"><h1>Private Cloud</h1><button class="ghost sm" data-a="lock">Lock vault</button></div>
  <div class="banner">Local prototype: encrypted files are stored only in this browser and are <b>not backed up</b> to any cloud.${persistent ? '' : ' Persistent storage is unavailable here, so files vanish on reload.'}</div>
  <div class="card"><div class="row sp-b"><b>${esc(active().name)}</b><span class="mute">${u.files} ${u.files === 1 ? 'file' : 'files'} · ${fmt(u.bytes)} of encrypted data${qt.total ? ' · browser allows ~' + fmt(qt.total) : ''}</span></div><div class="bar"><i style="width:${pct}%"></i></div></div>
  <div class="row" style="margin:.8rem 0"><input id="q" placeholder="Search names" value="${esc(S.q)}" style="flex:2;min-width:140px"><select id="so" style="flex:1;min-width:110px"><option value="date">Newest</option><option value="name">Name</option><option value="size">Size</option></select><select id="fl" style="flex:1;min-width:110px"><option value="">All types</option><option value="image">Images</option><option value="video">Videos</option><option value="audio">Audio</option><option value="doc">Documents &amp; code</option><option value="archive">Archives</option></select>
  <label class="btn" style="margin:0">Upload<input type="file" id="up" multiple hidden></label><button class="ghost" data-a="mkdir">New folder</button><button class="ghost" data-a="trashv">${S.trash ? 'Back to files' : 'Trash'}</button></div>
  ${S.trash ? '<h2>Trash</h2>' : `<div class="drop" id="drop">Drop files here to encrypt and add them${here ? ' to “' + esc(here.name) + '”' : ''} (max 100 MB each in this prototype)</div>`}
  ${S.folder && !S.trash ? '<p><button class="ghost sm" data-a="up1">← Up</button></p>' : ''}
  <div class="grid" style="margin-top:.8rem">${subs.map(f => `<div class="card file"><div class="ico">📁</div><b>${esc(f.name)}</b><div class="row"><button class="sm" data-a="open" data-id="${f.id}">Open</button><button class="sm ghost" data-a="rnd" data-id="${f.id}">Rename</button><button class="sm danger" data-a="rmdir" data-id="${f.id}">Delete</button></div></div>`).join('')}
  ${fs.map(f => `<div class="card file"><div class="ico">${ico(f.type)}</div><b>${esc(f.name)}</b><span class="mute">${fmt(f.size)} · ${date(f.created)}</span><span class="badge">encrypted · local</span><div class="row">${S.trash ?
    `<button class="sm" data-a="restore" data-id="${f.id}">Restore</button><button class="sm danger" data-a="purge" data-id="${f.id}">Delete forever</button>` :
    `<button class="sm" data-a="view" data-id="${f.id}">Preview</button><button class="sm ghost" data-a="dl" data-id="${f.id}">Download</button><button class="sm ghost" data-a="ren" data-id="${f.id}">Rename</button><button class="sm ghost" data-a="mv" data-id="${f.id}">Move</button>${f.type.startsWith('image/') ? `<button class="sm ghost" data-a="pub" data-id="${f.id}">Publish copy</button>` : ''}<button class="sm danger" data-a="tr" data-id="${f.id}">Trash</button>`}</div></div>`).join('')}</div>
  ${!subs.length && !fs.length ? '<p class="mute">Nothing here yet. Upload a file to get started.</p>' : ''}`;
  $('#fl').value = S.filter; $('#fl').onchange = e => { S.filter = e.target.value; main(root); };
  $('#so').value = S.sort; $('#so').onchange = e => { S.sort = e.target.value; main(root); };
  let t; $('#q').oninput = e => { clearTimeout(t); t = setTimeout(async () => { S.q = e.target.value; await main(root); const i = $('#q'); i.focus(); i.setSelectionRange(99, 99); }, 300); };
  const add = async list => { for (const f of list) { if (f.size > MAX) { toast(f.name + ' is over 100 MB'); continue; } toast('Encrypting ' + f.name + '…'); try { await V.addFile(f, S.folder); } catch (e) { toast(e.message); } } main(root); };
  $('#up').onchange = e => add([...e.target.files]);
  const d = $('#drop'); if (d) { d.ondragover = e => { e.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over'); d.ondrop = e => { e.preventDefault(); add([...e.dataTransfer.files]); }; }
  root.onclick = async e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const id = b.dataset.id, f = all.find(x => x.id === id);
    try {
      switch (b.dataset.a) {
        case 'lock': V.lock(); return render(root);
        case 'mkdir': { const n = prompt('Folder name'); if (n?.trim()) await V.createFolder(n.trim(), S.folder); break; }
        case 'open': S.folder = id; break; case 'up1': S.folder = here?.parent || null; break; case 'trashv': S.trash = !S.trash; break;
        case 'rnd': { const n = prompt('New folder name', fo.find(x => x.id === id).name); if (n?.trim()) await V.renameFolder(id, n.trim()); break; }
        case 'rmdir': if (confirm('Delete this empty folder?')) await V.deleteFolder(id); else return; break;
        case 'tr': await V.trash(id); toast('Moved to trash'); break; case 'restore': await V.restore(id); toast('Restored'); break;
        case 'purge': if (confirm('Delete forever? This cannot be undone.')) await V.purge(id); else return; break;
        case 'ren': { const n = prompt('New name', f.name); if (n?.trim()) await V.rename(id, n.trim()); break; }
        case 'mv': return move(root, f, fo);
        case 'dl': { const r = await V.read(id), a = document.createElement('a'); a.href = URL.createObjectURL(r.blob); a.download = r.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return; }
        case 'view': return preview(id);
        case 'pub': if (!confirm('Create a PUBLIC copy of this image for the marketplace? The original stays private and encrypted. The copy will be visible to anyone.')) return;
          { const c = await V.publishCopy(id); await addMedia(c.blob, 'vault-copy', c.name); toast('Public copy added to your Store media library'); } return;
      }
    } catch (er) { toast(er.message); } main(root);
  };
}
async function preview(id) {
  const { name, blob } = await V.read(id), url = URL.createObjectURL(blob), t = blob.type; let body;
  if (t.startsWith('image/')) body = `<img src="${url}" alt="${esc(name)}">`; else if (t.startsWith('video/')) body = `<video src="${url}" controls></video>`;
  else if (t.startsWith('audio/')) body = `<audio src="${url}" controls></audio>`; else if (t.includes('pdf')) body = `<iframe src="${url}" title="${esc(name)}"></iframe>`;
  else if (t.startsWith('text/') || /\.(js|css|html|py|json|md|txt|csv)$/i.test(name)) body = `<pre>${esc((await blob.slice(0, 200000).text()))}</pre>`;
  else body = '<p>No preview for this file type. Use Download.</p>';
  modal(`<h2>${esc(name)}</h2>${body}`).addEventListener('gone', () => URL.revokeObjectURL(url));
}
function move(root, f, fo) {
  const d = modal(`<h2>Move “${esc(f.name)}”</h2><select id="to"><option value="">Top level</option>${fo.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select><p><button id="ok">Move here</button></p>`);
  $('#ok', d).onclick = async () => { await V.moveTo(f.id, $('#to', d).value || null); d.close(); main(root); };
}
