// Run with Playwright and its Chromium browser installed. No live accounts or external requests.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const web = path.resolve(__dirname, '../web');
const origin = 'https://workbench.test';
const widths = [320, 360, 393, 430, 820];
const diagnostics = [];
async function checkBounds(page, label, selector) {
  const overflow = await page.evaluate(selector => {
    const root = document.querySelector(selector);
    const items = [root, ...root.querySelectorAll('*')].filter(el => {
      const rect = el.getBoundingClientRect();
      return rect.width && (rect.left < -1 || rect.right > innerWidth + 1) && !el.closest('[hidden]');
    });
    return items.slice(0, 6).map(el => [el.id || el.className || el.localName, Math.round(el.getBoundingClientRect().right)]);
  }, selector);
  if (overflow.length) diagnostics.push({ label, overflow });
}
async function run(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: width > 600 ? 410 : 750 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(4500);
  page.on('pageerror', err => diagnostics.push({ width, error: err.message }));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const file = path.resolve(web, '.' + url.pathname);
    if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('supabase-js')) {
      return route.fulfill({ contentType: 'text/javascript', body:
        'window.supabase = {createClient: () => ({auth: {getSession: async () => ({data:{session:null}}), onAuthStateChange() {}}})};'
      });
    }
    if (url.origin === origin && file.startsWith(web + path.sep)) {
      return route.fulfill({ path: file }).catch(() => route.abort());
    }
    return route.abort();
  });
  await page.goto(origin + '/workbench.html?app=android#research-hub');
  await page.waitForSelector('#panel-research-hub.active');
  const screen = page.locator('.research-hub-frame');
  const frame = await (await screen.elementHandle()).contentFrame();
  await frame.waitForSelector('.stats-grid');
  await page.evaluate(() => {
    document.querySelector('#accountButton').textContent = 'test-user-with-a-very-long-email-address@example.com';
    document.querySelector('#syncSaveDetails').textContent = '最近同步 19:56';
  });
  const bounds = await screen.boundingBox();
  assert.equal(bounds.width, width);
  assert.equal(bounds.y, 56);
  assert.equal(bounds.height, (await page.evaluate(() => innerHeight)) - 56);
  await checkBounds(page, width + ' header', '.topbar');
  await frame.evaluate(() => {
    for (const kind of ['research','submitted','published']) {
      const sample = { ...NEW_CARD_TEMPLATES[kind](), _key: kind, id: 'R001', priority: 'High',
        title: '数字化转型与企业创新边界的实证研究', authors: ['示例作者', 'Sample Author'],
        currentJournal: 'Journal of Environmental Economics and Management', targetJournal: 'Journal of Environmental Economics and Management',
        doi: '10.9999/' + 'x'.repeat(70), status: 'major_revision' };
      DATA[kind] = [sample];
    }
    render();
  });
  for (const tab of ['dashboard','research','submitted','revision','published']) {
    await frame.locator('[data-page="' + tab + '"]').tap();
    await checkBounds(frame, width + ' ' + tab, '.app-shell');
    if (process.env.LAYOUT_PREVIEW && width === 393) {
      await page.screenshot({path: path.join(process.env.LAYOUT_PREVIEW, tab + '.png')});
    }
  }
  await page.locator('#mobileSettings').tap();
  await checkBounds(page, width + ' settings', '#mobileSheet');
  if (width === 393 && process.env.LAYOUT_PREVIEW) await page.screenshot({ path: path.join(process.env.LAYOUT_PREVIEW, 'settings.png') });
  await page.locator('#accountButton').tap();
  await page.waitForSelector('#authModal:visible');
  await checkBounds(page, width + ' login', '#authModal');
  await page.locator('#authClose').tap();
  await page.locator('#mobileSettings').tap();
  await page.locator('#backupOpen').tap();
  // Guest mode routes backups to authentication.
  await page.waitForSelector('#authModal:visible');
  await page.locator('#authClose').tap();
  await page.locator('#cmdkOpen').tap();
  await page.waitForSelector('#cmdkOverlay.open');
  await checkBounds(page, width + ' search', '#cmdkOverlay');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#cmdkOverlay', {state: 'hidden'});
  await page.locator('#mobileModules').tap();
  await page.locator('.mobile-close').tap();
  await page.locator('#mobileModules').tap();
  const modules = page.locator('#mobileSheet .nav-item:visible');
  const keys = await modules.evaluateAll(items => items.map(button => button.dataset.panel));
  assert.equal(keys.length, 14);
  assert.equal(await page.locator('#mobileSheet .nav-item > span:first-of-type:visible').count(), keys.length);
  await checkBounds(page, width + ' menu', '#mobileSheet');
  if (width === 393 && process.env.LAYOUT_PREVIEW) await page.screenshot({ path: path.join(process.env.LAYOUT_PREVIEW, 'menu.png') });
  for (const key of keys) {
    if (!await page.locator('#mobileSheet').isVisible()) await page.locator('#mobileModules').tap();
    await page.locator('[data-panel="' + key + '"]').tap();
    await page.waitForSelector('#panel-' + key + '.active');
    assert.equal(await page.locator('#mobileSheet').isVisible(), false);
    if (width === 393 && process.env.LAYOUT_PREVIEW) {
      await page.screenshot({ path: path.join(process.env.LAYOUT_PREVIEW, 'panel-' + key + '.png') });
    }
    await checkBounds(page, width + ' ' + key, '#panel-' + key);
  }
  await page.locator('#mobileModules').tap();
  await page.setViewportSize({width: 1366, height: 800});
  await page.waitForSelector('.app > .sidebar .nav-item.active');
  assert.equal(await page.locator('.topbar-right #cmdkOpen').count(), 1);
  assert.equal(await page.locator('#mobileSheet').isVisible(), false);
  await page.setViewportSize({width, height: 740});
  await page.waitForSelector('#mobileModules');
  await page.locator('#mobileModules').tap();
  await page.locator('[data-panel="research-hub"]').tap();
  await page.waitForSelector('#panel-research-hub.active');
  assert.equal((await screen.boundingBox()).width, width);
  await page.close();
  console.log('Checked', width);
}
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of widths) await run(browser, width);
  } finally {
    await browser.close();
    if (diagnostics.length) console.log(JSON.stringify(diagnostics));
  }
  assert.equal(diagnostics.length, 0);
})().catch(err => { console.error(err); process.exitCode = 1; });
