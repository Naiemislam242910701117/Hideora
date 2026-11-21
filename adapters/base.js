// Every storage provider implements this interface. Each provider keeps its OWN quota: never summed into one pool.
export class StorageAdapter {
  id = ''; name = ''; connected = false; status = 'Not connected — Coming later'; note = '';
  async quota() { throw new Error(`${this.name}: not implemented`); }          // -> {total, used, available} bytes or nulls
  async startUpload(id, chunks) { throw new Error(`${this.name}: not implemented`); }
  async getDownloadLink(id) { throw new Error(`${this.name}: not implemented`); }
  async deleteFile(id) { throw new Error(`${this.name}: not implemented`); }
  async health() { return { ok: false, label: 'Not connected' }; }
  async connect() { throw new Error(`${this.name} is not available yet. It must pass free-tier verification first.`); }
  async disconnect() {}
}
export class PlaceholderAdapter extends StorageAdapter {
  constructor(id, name, note) { super(); this.id = id; this.name = name; this.note = note; }
  async quota() { return { total: null, used: null, available: null }; }
}
