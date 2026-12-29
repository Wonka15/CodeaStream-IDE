// ============================================================================
// #RUN   Runs your code and listens to what happens
// 🟢 HOW IT WORKS: your code runs inside an <iframe>, a small page within the page. "sandbox" locks it in: it cannot see your saved
//    projects, and Stop simply throws the whole box away.
// 🟣 BEGINNER TIP: joinPage() shows how a real web page is made: HTML, with your CSS and your JavaScript put in the right places.
// 🔴 DEBUG: the Result stays white? Look under "Messages". JavaScript with an endless loop can freeze the page: close it and open it
//    again. Your code is still there, because it is saved before it runs.
// ============================================================================
const HERE = location.href.split(/[?#]/)[0].replace(/[^/]*$/, '');
const MY_CSS = /<link\b[^>]*href=["']?(?:\.\/)?style\.css["']?[^>]*>/i;
const MY_JS = /<script\b[^>]*src=["']?(?:\.\/)?script\.js["']?[^>]*>\s*<\/script>/i;

const run = { box: null, language: '', code: '', messages: document.querySelector('#messages') };

// Runs the open file: Python for main.py, and the web page for the other three.
run.start = (files, language) => {
  run.stop();
  run.language = language === 'py' ? 'py' : 'web';
  run.files = { ...files };
  run.crashed = false;
  run.messages.replaceChildren();
  run.box = document.createElement('iframe');
  run.box.title = 'Result';
  run.box.setAttribute('sandbox', 'allow-scripts allow-modals allow-forms allow-popups allow-pointer-lock');
  run.box.srcdoc = run.language === 'py' ? pythonPage(files.py) : testPage(files);
  document.querySelector('#result-place').replaceChildren(run.box);
  document.body.classList.add('running');
};

// Stops everything by taking the box away.
run.stop = () => {
  if (run.box) run.box.remove();
  run.box = null;
  document.body.classList.remove('running');
};

// Writes text so that it can stand safely inside a <script> on a page.
const asText = (text) => JSON.stringify(text).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

// Your page for the Result window. Our own part stays on one line, so the line numbers in error messages are still right.
function testPage({ html, css, js }) {
  const helper = `<script src="${HERE}inside/page.js"></script><script>CodeStream.addStyle(${asText(css)})</script>`;
  const script = `<script>CodeStream.addScript(${asText(js)})</script>`;
  let page = html.replace(MY_CSS, '');
  page = MY_JS.test(page) ? page.replace(MY_JS, () => script) : putBefore(page, /<\/body>/i, script);
  if (/<head[^>]*>/i.test(page)) return page.replace(/<head[^>]*>/i, (head) => head + helper);
  if (/<!doctype[^>]*>/i.test(page)) return page.replace(/<!doctype[^>]*>/i, (first) => first + helper);
  return `<!doctype html>${helper}${page}`;
}

// The same page as one file for your device, without our helper.
function joinPage({ html, css, js }) {
  const style = css.trim() ? `<style>\n${css.replace(/<\/style/gi, '<\\/style')}\n</style>` : '';
  const script = js.trim() ? `<script>\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>` : '';
  let page = MY_CSS.test(html) ? html.replace(MY_CSS, () => style) : putBefore(html, /<\/head>/i, style, true);
  page = MY_JS.test(page) ? page.replace(MY_JS, () => script) : putBefore(page, /<\/body>/i, script);
  return page;
}

// Puts something in front of a tag. If the tag is not there, it goes to the end, or to the start.
function putBefore(page, tag, something, atStart = false) {
  if (tag.test(page)) return page.replace(tag, (found) => something + found);
  return atStart ? something + page : page + something;
}

// The page that Python runs in.
function pythonPage(code) {
  const dark = document.documentElement.dataset.theme === 'dark';
  return `<!doctype html><html lang="en" data-theme="${dark ? 'dark' : 'light'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width"><link rel="stylesheet" href="${HERE}inside/python.css"></head>
<body><div id="turtle"></div><div id="screen" role="log"></div>
<script src="${HERE}vendor/skulpt.min.js"></script><script src="${HERE}vendor/skulpt-stdlib.js"></script>
<script src="${HERE}inside/python.js"></script><script>runPython(${asText(code)})</script></body></html>`;
}

// Everything that comes out of the box arrives here. We only listen to our own box.
function listen(event) {
  if (!run.box || event.source !== run.box.contentWindow || event.data?.from !== 'codestream') return;
  const { kind, text, line, file } = event.data;
  if (kind === 'done') return finish(text);
  addMessage(kind, line ? `Line ${line}: ${text}` : text);
  if (kind !== 'crash' || run.crashed) return;
  run.crashed = true;
  document.body.classList.remove('running');
  const help = explain(String(text).replace(/^Uncaught /, ''), file === 'py' ? 'py' : 'js', run.files[file] || '', Number(line) || 0);
  if (file && help.line) openFileAt(file, help.line);
  buddy.say(help.words, 'oops', help.line);
}
addEventListener('message', listen);

// The code came to its end.
function finish(text) {
  document.body.classList.remove('running');
  if (run.crashed) return;
  if (text === 'silent') buddy.say('It ran, but nothing was shown. Use print( ) to see something.', 'idle');
  else buddy.say(run.language === 'py' ? 'It works! What happens if you change a number?' : 'Your page is running. Try it out!', 'happy');
}

// Adds a line under "Messages".
function addMessage(kind, text) {
  const line = document.createElement('li');
  line.className = `m-${['log', 'warn', 'error', 'crash'].includes(kind) ? kind : 'log'}`;
  line.textContent = String(text).slice(0, 5000);
  run.messages.append(line);
  line.scrollIntoView({ block: 'nearest' });
}
