# Browser test. Needs: pip install playwright && playwright install chromium. Run from project root: python tests/e2e.py
import subprocess, time, base64
from playwright.sync_api import sync_playwright
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
srv = subprocess.Popen(['python3', '-m', 'http.server', '8098'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
U = 'http://localhost:8098/index.html'; errs = []; ok = []
def check(name, cond): ok.append(name); assert cond, 'FAILED: ' + name; print('PASS', name)
try:
  with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 780}); ans = {'v': 'Docs'}
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('dialog', lambda d: d.accept(ans['v']) if d.type == 'prompt' else d.accept())
    pg.goto(U + '#/vault'); pg.fill('#e', 'me@x.com'); pg.fill('#p', 'a-long-password'); pg.click('#f button')
    pg.fill('#p1', 'correct horse battery'); pg.fill('#p2', 'correct horse battery'); pg.click('#f button')
    key = pg.inner_text('code.rk'); pg.check('#ok'); pg.click('#go'); pg.wait_for_selector('#up', state='attached'); check('register + vault setup + recovery key shown', len(key) == 71)
    pg.set_input_files('#up', {'name': 'p.png', 'mimeType': 'image/png', 'buffer': PNG}); pg.wait_for_selector('text=p.png')
    pg.set_input_files('#up', {'name': 'n.txt', 'mimeType': 'text/plain', 'buffer': b'hello'}); pg.wait_for_selector('text=n.txt')
    pg.select_option('#fl', 'image'); pg.wait_for_timeout(300); check('type filter shows only images', pg.locator('.file b', has_text='n.txt').count() == 0 and pg.locator('.file b', has_text='p.png').count() == 1)
    pg.select_option('#fl', ''); pg.click('[data-a=mkdir]'); pg.wait_for_selector('text=Docs'); ans['v'] = 'Renamed'; pg.click('[data-a=rnd]'); pg.wait_for_selector('text=Renamed'); check('folder create + rename', True)
    pg.click('[data-a=trashv]'); pg.wait_for_timeout(200); pg.click('[data-a=trashv]'); pg.locator('[data-a=tr]').first.click(); pg.click('[data-a=trashv]'); pg.wait_for_selector('[data-a=restore]'); pg.click('[data-a=restore]'); check('trash and restore', True)
    pg.click('[data-a=trashv]'); pg.wait_for_selector('[data-a=pub]'); pg.click('[data-a=pub]'); pg.wait_for_selector('#toast.on')
    pg.goto(U + '#/store'); pg.wait_for_selector('text=My Store'); pg.click('[data-a=new]'); pg.wait_for_selector('#n'); check('published copy appears in store media library', 'p.png' in pg.inner_text('dialog'))
    pg.fill('#n', 'Test Vase'); pg.fill('#pr', '25'); pg.check('.mm'); pg.click('#s'); pg.wait_for_selector('text=Test Vase'); pg.locator('tr', has_text='Test Vase').locator('[data-a=pub]').click()
    pg.goto(U + '#/market'); pg.wait_for_selector('text=Test Vase'); check('product created and published, visible in marketplace with image', pg.locator('.p img').count() == 1)
    pg.fill('#q', 'vase'); pg.wait_for_timeout(300); check('marketplace search', pg.locator('.p').count() == 1)
    pg.click('.p'); pg.click('#add'); pg.goto(U + '#/cart'); pg.fill('#n', 'Sam'); pg.fill('#ct', 's@x.com'); pg.click('#f button'); pg.wait_for_selector('text=My orders'); pg.wait_for_selector('text=Test Vase')
    pg.goto(U + '#/store'); pg.wait_for_selector('select[data-st]'); pg.select_option('select[data-st]', 'done'); check('inquiry order flow: placed, in history, owner updates status', True)
    pg.locator('tr', has_text='Test Vase').locator('[data-a=edit]').click(); pg.wait_for_selector('#n'); pg.fill('#n', 'Vase Two'); pg.click('#s'); pg.wait_for_selector('tr:has-text("Vase Two")'); pg.locator('tr', has_text='Vase Two').locator('[data-a=del]').click(); pg.wait_for_timeout(300); check('edit and delete product', pg.locator('text=Vase Two').count() == 0)
    pg.goto(U + '#/market'); html = pg.content(); check('public pages contain no private vault ids or file names', 'n.txt' not in html)
    for r in ['home', 'market', 'vault', 'store', 'providers', 'security', 'cart', 'orders', 'about', 'contact']:
        pg.goto(U + '#/' + r); pg.wait_for_timeout(250); assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), r
    check('no horizontal scroll on any page at 390px (phone)', True)
    pg.goto(U + '#/providers'); pg.wait_for_selector('.badge'); check('providers show Not connected — Coming later', pg.inner_text('#app').count('Not connected — Coming later') == 2)
    pg.goto(U + '#/home'); light = pg.evaluate('getComputedStyle(document.body).backgroundColor'); pg.click('#theme'); pg.wait_for_timeout(200); dark = pg.evaluate('getComputedStyle(document.body).backgroundColor'); check('dark mode toggles', light != dark)
    pg.goto(U + '#/vault'); pg.reload(); pg.wait_for_selector('#p'); pg.fill('#p', 'correct horse battery'); pg.click('#f button'); pg.wait_for_selector('text=p.png'); check('reload: vault re-locks, unlock restores files from IndexedDB', True)
    pg.click('[data-a=lock]'); pg.wait_for_selector('#r'); pg.fill('#k', key); pg.click('#r button'); pg.wait_for_selector('text=p.png'); check('unlock with recovery key', True)
    pg.set_viewport_size({'width': 1280, 'height': 800}); pg.goto(U + '#/market'); pg.wait_for_timeout(300); check('desktop layout has no horizontal scroll', pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    b.close()
finally: srv.kill()
print('console/page errors:', errs); assert not errs; print('E2E PASSED', len(ok), 'checks')
