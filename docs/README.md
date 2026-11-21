# HIDEORA — Your Data. Your Privacy. Your World.
Version 0.3 (local prototype). Plain HTML/CSS/JavaScript, no build step, no dependencies, no accounts with any cloud service, $0.

## Run on Windows
1. Install Python from python.org (free) if you do not have it. Or use Node: `npx serve`.
2. Open a terminal in this folder and run: `python -m http.server 8080`
3. Open **http://localhost:8080** in Chrome or Edge. (Opening index.html by double-click does NOT work: browsers block modules on file://.)

## Test on Android
Web Crypto only works on secure origins (https or localhost). A plain `http://192.168.x.x` address will NOT work.
- **USB (recommended):** enable USB debugging, plug in the phone, run `adb reverse tcp:8080 tcp:8080`, then open `http://localhost:8080` in Chrome on the phone.
- **Wi-Fi:** in Chrome on the phone open `chrome://flags`, search "Insecure origins treated as secure", add `http://YOUR-PC-IP:8080`, enable, relaunch. For testing only.

## Run the tests
- `node tests/test.mjs` (Node 20+): encryption, tamper detection, vault, auth, adapters, marketplace permissions, private/public separation (11 tests).
- `python tests/e2e.py` (needs `pip install playwright` and `playwright install chromium`): real-browser run of 16 checks covering signup, vault, filter, folders, trash, publish copy, product CRUD, inquiry orders, dark mode, reload persistence, recovery key and no sideways scrolling at phone width.
Not tested: real Android or iPhone devices, Safari, Firefox, files over ~10 MB in the browser.

## Folders
pages/ screens · styles/ CSS · scripts/ app, auth, vault, database · components/ UI helpers · adapters/ storage adapters · encryption/ crypto · marketplace/ store logic · tests/ · docs/

## Completed
Responsive PWA-ready UI with light/dark mode · local account, login and login activity · vault with passphrase, recovery key, AES-256-GCM chunked encryption (names, types and sizes encrypted too) · upload (drag and drop), download, preview (image, video, audio, PDF, text/code), folders, rename, move, search, sort, type filter, folder rename, trash/restore/delete forever, usage display · Cloud Providers page with adapter interface · marketplace: browse, search, categories, product pages, inquiry list, order history, contact page · My Store: profile, product CRUD, publish/unpublish, public media library, order and message management with status · store_id and role checks ready for multi-vendor · deliberate "Publish copy" from vault to a separate public copy.

## Prototype only / not done
- **Storage is this browser only.** Not backed up. Clearing site data deletes everything.
- **Auth is local.** One account per browser, no password reset, no real multi-user security. Needs a backend.
- **No two-factor authentication** (needs a server).
- **Key derivation is PBKDF2-SHA256 (600k rounds)**, not Argon2id (needs an added library).
- **File versioning not built.**
- Files are loaded fully into memory to encrypt, so the limit is 100 MB each. Streaming upload comes with a real provider.
- Marketplace data is stored in this browser, so real visitors cannot see it yet. A shared database is needed. No payments.
- A compromised site or script could attack client-side encryption. Production needs CSP, minimal dependencies and integrity checks.
- Providers (Backblaze B2, pCloud) are placeholders. Nothing is connected and no credentials exist.

## Add a cloud provider later
1. Verify its free tier, terms, API and signup requirements first.
2. Create `adapters/<name>.js` extending `StorageAdapter` (`base.js`): `quota`, `startUpload`, `getDownloadLink`, `deleteFile`, `health`.
3. Add it to `adapters/registry.js`. Data is already encrypted before it reaches the adapter. Keep each provider's quota separate and add a quota guard that stops uploads before the free limit.
Secret keys must live on a backend, never in this frontend.
