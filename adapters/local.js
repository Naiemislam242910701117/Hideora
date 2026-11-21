// LOCAL PROTOTYPE adapter: stores ENCRYPTED chunks in this browser's IndexedDB. Not a cloud backup.
import { StorageAdapter } from './base.js';
import { vault as D } from '../scripts/db.js';
export class LocalAdapter extends StorageAdapter {
  id = 'local'; name = 'This browser (local prototype)'; connected = true; status = 'Active — local only, not backed up';
  note = 'Encrypted files live only in this browser. Clearing site data deletes them.';
  async quota() {
    const e = (await globalThis.navigator?.storage?.estimate?.()) || {};
    const used = (await D.files.all()).reduce((a, f) => a + (f.csize || 0), 0);
    return { total: e.quota ?? null, used, available: e.quota != null ? e.quota - used : null };
  }
  async startUpload(id, chunks) { await D.blobs.put({ id, chunks }); }
  async getDownloadLink(id) { const b = await D.blobs.get(id); if (!b) throw new Error('Encrypted data not found.'); return b.chunks; }
  async deleteFile(id) { await D.blobs.del(id); }
  async health() { return { ok: true, label: 'Healthy' }; }
  async disconnect() { throw new Error('The local prototype store cannot be disconnected.'); }
}
