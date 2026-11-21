export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = b => b == null ? '—' : b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : b < 1073741824 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1073741824).toFixed(2) + ' GB';
export const money = n => '$' + Number(n).toFixed(2);
export const $ = (s, r = document) => r.querySelector(s);
let t; export function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(t); t = setTimeout(() => e.classList.remove('on'), 3200); }
export function modal(html) { const d = document.createElement('dialog'); d.innerHTML = html + '<div class="row" style="margin-top:1rem"><button class="ghost" data-close>Close</button></div>'; d.onclick = e => { if (e.target.dataset.close != null || e.target === d) d.close(); }; d.onclose = () => { d.dispatchEvent(new Event('gone')); d.remove(); }; document.body.append(d); d.showModal(); return d; }
export const go = h => { location.hash = h; };
export const date = t => new Date(t).toLocaleString();
