// To add a provider: implement base.js's interface in adapters/<name>.js, then list it here AFTER it passes verification.
import { LocalAdapter } from './local.js';
import { PlaceholderAdapter } from './base.js';
export const adapters = [
  new LocalAdapter(),
  new PlaceholderAdapter('b2', 'Backblaze B2', 'Planned. 10 GB free allowance (verify again before use).'),
  new PlaceholderAdapter('pcloud', 'pCloud', 'Planned. Blocked until API terms for free accounts are confirmed.')
];
export const active = () => adapters[0];
