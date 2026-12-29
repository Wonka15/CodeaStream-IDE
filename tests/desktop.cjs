// 🟢 HOW IT WORKS: starts the finished Mac or Windows app and does the same steps as in the browsers. It also tries the things that only
//    the app has: the small window for prompt(), and that links can't take over the window.
//    Use it like this: node tests/desktop.cjs "/Applications/CodeStream IDE.app/Contents/MacOS/CodeStream IDE"
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { _electron } = require('playwright');
const { until, tryEditor } = require('./steps.cjs');

(async () => {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'codestream-'));  // So a test never touches real projects.
  const app = await _electron.launch({ executablePath: process.argv[2], args: [`--user-data-dir=${data}`] });
  fs.mkdirSync(path.join(__dirname, 'pictures'), { recursive: true });
  const page = await app.firstWindow();
  const picture = (step) => page.screenshot({ path: path.join(__dirname, 'pictures', `app-${process.platform}-${process.arch}-${step}.png`) });
  try {
    await app.evaluate(({ session }) => session.defaultSession.enableNetworkEmulation({ offline: true }));  // No internet, from the first second.
    console.log(`Runs as ${await app.evaluate(() => `${process.platform} ${process.arch}, Electron ${process.versions.electron}`)}`);
    await tryEditor(page, { picture });

    // prompt() opens our small window, and the code gets the answer.
    await page.click('[data-tab=js]');
    await page.fill('#code', 'const name = prompt("Your name?");\nconsole.log("Hi " + name);');
    await page.click('#run');
    const small = await until('the small window', async () => app.windows().find((one) => one !== page));
    await small.fill('input', 'Noah');
    await small.click('button.main');
    await until('the answer', async () => (await page.innerText('#messages')).includes('Hi Noah'));

    // A page can't take over the window, and code in the Result window can't reach saved projects.
    await page.fill('#code', 'try { console.log("open", localStorage.length); } catch { console.log("locked"); }\ntry { top.location = "https://example.com"; } catch { console.log("stays"); }');
    await page.click('#run');
    await until('the locked box', async () => (await page.innerText('#messages')).includes('locked'));
    await page.waitForTimeout(500);
    assert.equal(new URL(page.url()).protocol, 'app:');
    assert.equal(await page.evaluate(() => typeof require), 'undefined');
    await page.click('[data-open=menu]');
    await page.click('[data-open=offline]');
    assert.match(await page.innerText('#offline-state'), /This is the app/);
    console.log('ok   the app works, without internet');
    await app.close();
  } catch (problem) {
    console.log(`BAD  ${problem.stack}`);
    await picture('BAD').catch(() => {});
    process.exitCode = 1;
    await app.close().catch(() => {});
  }
})();
