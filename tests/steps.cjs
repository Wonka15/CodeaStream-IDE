// 🟢 HOW IT WORKS: the steps that every test does, on every device: open the editor, write code, find a mistake, run every language that
//    runs here, get a learning pack and solve a task. It is used by devices.cjs (browsers) and desktop.cjs (the app).
const assert = require('node:assert/strict');

// Waits until something is true. Gives up after a while and says what it was waiting for.
async function until(what, test, seconds = 20) {
  const end = Date.now() + seconds * 1000;
  let last;
  while (Date.now() < end) {
    try { last = await test(); if (last) return last; } catch (problem) { last = problem.message; }
    await new Promise((go) => setTimeout(go, 100));
  }
  throw new Error(`Waited too long for: ${what}. Last: ${String(last).slice(0, 300)}`);
}

const press = (page, touch) => (selector) => (touch ? page.tap(selector) : page.click(selector));

// Does everything once. "touch" uses a finger instead of the mouse.
async function tryEditor(page, { touch = false, picture = async () => {} } = {}) {
  const go = press(page, touch), problems = [];
  page.on('pageerror', (problem) => problems.push(problem.message));
  const words = (selector) => page.innerText(selector);
  const language = async (id) => { await go(`[data-tab=${id}]`); await page.waitForTimeout(150); };
  const showCode = async () => { if (await page.isVisible('[data-show=code]')) await go('[data-show=code]'); };
  const result = () => page.frameLocator('#result-place iframe');

  await until('nine languages', async () => (await page.locator('.tabs button').count()) === 9);
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok((await wide()) <= 0, 'The page is wider than the screen');
  await picture('start');

  // Typing: the new line goes in by itself, and the checker finds the missing colon.
  await language('py');
  await page.fill('#code', '');
  await go('#code');
  await page.keyboard.type('def f(x):');
  await page.keyboard.press('Enter');
  await page.keyboard.type('print(x');
  assert.match(await page.inputValue('#code'), /^def f\(x\):\n {4}print\(x\)?$/);
  await page.fill('#code', 'x = 3\nif x > 2\n    print(x)\n');
  await until('the missing colon', async () => (await words('#check')).includes('colon'));
  await picture('mistake');

  // Every language that runs here.
  await page.fill('#code', 'for i in range(3):\n    print("lap", i)\n');
  await go('#run');
  await until('Python', async () => (await result().locator('#screen').innerText()).includes('lap 2'));
  await showCode();
  await language('c');
  await go('#run');
  await until('C', async () => (await result().locator('#screen').innerText()).includes('5 times 7 is 35'));
  await showCode();
  await language('pde');
  await go('#run');
  await until('Processing', async () => (await words('#buddy-words')).includes('sketch is running'));
  await until('the picture', async () => (await result().locator('#sketch').boundingBox()).width > 200);
  await picture('sketch');
  await showCode();
  await language('html');
  await go('#run');
  await until('the web page', async () => (await words('#messages')).includes('Hello from JavaScript!'));
  await showCode();
  for (const id of ['js', 'css', 'swift', 'gd', 'rs']) {
    await language(id);
    await until(`the ${id} checker`, async () => /looks clean|Nothing found/.test(await words('#check')));
  }

  // A learning pack: get it, solve a task.
  await language('py');
  await go('[data-open=learn]');
  await go('[data-part=practice]');
  await page.locator('#learn-place button', { hasText: 'Get (' }).first().click();
  await page.locator('#learn-place ul button').first().click();
  await picture('task');
  await page.fill('#code', 'print("Hello, world!")');
  await go('#run');
  await until('a solved task', async () => (await words('#buddy-words')).includes('Solved!'));
  await showCode();
  assert.ok((await wide()) <= 0, 'The page is wider than the screen');

  // Saved?
  await page.waitForTimeout(500);
  await page.reload();
  await until('the saved project', async () => (await page.inputValue('#code')) === 'print("Hello, world!")');
  assert.deepEqual(problems, []);
}

module.exports = { until, tryEditor, press };
