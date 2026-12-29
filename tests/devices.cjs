// 🟢 HOW IT WORKS: tries the editor in the engines of Safari (webkit), Chrome (chromium) and Firefox, with the screen sizes of real
//    devices. It is not the same as holding the real device, but it finds most problems.
// 🟣 BEGINNER TIP: another device? Copy one line in DEVICES. The size is in CSS pixels, which are fewer than the real ones.
//    Try it yourself: npm install --no-save playwright, then npx playwright install, then node tests/devices.cjs
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const playwright = require('playwright');
const { until, tryEditor } = require('./steps.cjs');

const DEVICES = [
  ['iPad Pro 11 M1, upright', 'webkit', { width: 834, height: 1194 }, 2, true],
  ['iPad Pro 11 M1, sideways', 'webkit', { width: 1194, height: 834 }, 2, true],
  ['iPad Air M1, half the screen', 'webkit', { width: 402, height: 1180 }, 2, true],
  ['iPhone', 'webkit', { width: 390, height: 664 }, 3, true],
  ['Mac with Safari', 'webkit', { width: 1280, height: 800 }, 2, false],
  ['Pixel 4 XL, upright', 'chromium', { width: 412, height: 785 }, 3.5, true],
  ['Pixel 4 XL, sideways', 'chromium', { width: 869, height: 328 }, 3.5, true],
  ['Computer with Firefox', 'firefox', { width: 1280, height: 800 }, 1, false],
];
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json' };
const ROOT = path.join(__dirname, '..');

// A tiny web server for the files of the editor.
const server = http.createServer((request, answer) => {
  const name = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  const file = path.join(ROOT, name === '/' ? 'index.html' : name);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { answer.writeHead(404).end(); return; }
  answer.writeHead(200, { 'Content-Type': TYPES[file.split('.').pop()] || 'text/plain' }).end(fs.readFileSync(file));
});

(async () => {
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  const address = `http://localhost:${server.address().port}/`, only = process.argv[2];
  fs.mkdirSync(path.join(__dirname, 'pictures'), { recursive: true });
  let bad = 0;
  for (const [name, engine, viewport, scale, touch] of DEVICES) {
    if (only && engine !== only) continue;
    const browser = await playwright[engine].launch();
    const context = await browser.newContext({ viewport, deviceScaleFactor: scale, hasTouch: touch, ...(engine === 'firefox' ? {} : { isMobile: touch }) });
    const page = await context.newPage();
    const picture = (step) => page.screenshot({ path: path.join(__dirname, 'pictures', `${name.replace(/\W+/g, '-')}-${step}.png`) });
    try {
      await page.goto(address);
      await tryEditor(page, { touch, picture });
      console.log(`ok   ${name} (${engine} ${browser.version()})`);
      // Without internet. Playwright can only do this honestly in Chrome's engine.
      if (engine === 'chromium') {
        await until('the offline copy', () => page.evaluate(async () => (await countCopies()).missing === 0));
        await context.setOffline(true);
        await page.goto(address);
        await page.fill('#code', 'print(6 * 7)');
        await (touch ? page.tap('#run') : page.click('#run'));
        await until('Python without internet', async () => (await page.frameLocator('#result-place iframe').locator('#screen').innerText()).includes('42'));
        console.log(`ok   ${name}, without internet`);
      }
    } catch (problem) {
      bad++;
      console.log(`BAD  ${name}: ${problem.message}`);
      await picture('BAD').catch(() => {});
    }
    await browser.close();
  }
  server.close();
  process.exit(bad ? 1 : 0);
})();
