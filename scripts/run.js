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

// Runs the open file. HTML, CSS and JavaScript run together, as one web page.
run.start = (files, language) => {
  run.stop();
  run.language = LANGUAGES[language].runs;
  run.lastMessage = '';
  run.files = { ...files };
  run.crashed = false;
  run.messages.replaceChildren();
  run.box = document.createElement('iframe');
  run.box.title = 'Result';
  run.box.setAttribute('sandbox', 'allow-scripts allow-modals allow-forms allow-popups allow-pointer-lock');
  const makePage = { py: pythonPage, c: cPage, pde: processingPage }[run.language];
  run.box.srcdoc = makePage ? makePage(files[language]) : testPage(files);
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

// A page with a screen for printed words. "scripts" are the files it needs, and "last" starts the program.
function screenPage(scripts, last, body = '') {
  const dark = document.documentElement.dataset.theme === 'dark';
  return `<!doctype html><html lang="en" data-theme="${dark ? 'dark' : 'light'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width"><link rel="stylesheet" href="${HERE}inside/console.css"></head>
<body>${body}<div id="screen" role="log"></div>
${['inside/console.js', ...scripts].map((file) => `<script src="${HERE}${file}"></script>`).join('')}
<script>${last}</script></body></html>`;
}
const pythonPage = (code) => screenPage(['vendor/skulpt.min.js', 'vendor/skulpt-stdlib.js', 'inside/python.js'], `runPython(${asText(code)})`, '<div id="turtle"></div>');
const cPage = (code) => screenPage(['inside/c-engine.js', 'inside/c.js'], `runC(${asText(code)})`);
const processingPage = (code) => screenPage(['vendor/processing.min.js', 'inside/processing.js'], `runProcessing(${asText(code)})`, '<canvas id="sketch"></canvas>');

// Everything that comes out of the box arrives here. We only listen to our own box.
function listen(event) {
  if (!run.box || event.source !== run.box.contentWindow || event.data?.from !== 'codestream') return;
  const { kind, text, line, file } = event.data;
  if (kind === 'done') return finish(text);
  addMessage(kind, line ? `Line ${line}: ${text}` : text);
  if (kind !== 'crash' || run.crashed) return;
  run.crashed = true;
  document.body.classList.remove('running');
  run.lastMessage = `${line ? `Line ${line}: ` : ''}${text}`;
  const message = String(text).replace(/^Uncaught /, '');
  // For broken grammar the checker knows better words than the computer.
  const known = /SyntaxError|IndentationError|Unexpected|missing|Invalid/.test(message) && LANGUAGES[file] && checkFile(file, run.files).find((note) => note.level === 'mistake');
  const place = known ? known.line : Number(line) || 0;
  if (file && place) openFileAt(file, place);
  buddy.say(known ? known.words : event.data.plain ? text : explain(message, file === 'html' ? 'js' : file), 'oops', place);
}
addEventListener('message', listen);

// The code came to its end.
function finish(text) {
  document.body.classList.remove('running');
  if (run.crashed) return;
  if (text === 'silent') buddy.say(`It ran, but nothing was shown. Use ${run.language === 'c' ? 'printf' : 'print'}( ) to see something.`, 'idle');
  else buddy.say({ web: 'Your page is running. Try it out!', pde: 'Your sketch is running. Touch it!' }[run.language] || 'It works! What happens if you change a number?', 'happy');
}

// Adds a line under "Messages".
function addMessage(kind, text) {
  const line = document.createElement('li');
  line.className = `m-${['log', 'warn', 'error', 'crash'].includes(kind) ? kind : 'log'}`;
  line.textContent = String(text).slice(0, 5000);
  run.messages.append(line);
  line.scrollIntoView({ block: 'nearest' });
}

// ---------------------------------------------------------------- #AWAY   Swift, GDScript and Rust

// These need their own compiler, and that is too big for a web page. So we check the code here, and offer free websites that run it.
run.away = (code, id) => {
  run.stop();
  const { name, away, awayTip } = LANGUAGES[id];
  run.messages.replaceChildren();
  const page = document.querySelector('#away').content.cloneNode(true);
  page.querySelector('[data-name]').textContent = name;
  page.querySelector('[data-tip]').textContent = awayTip;
  page.querySelector('[data-how]').textContent = away[0][2] ? 'This website runs it for free. Your code goes along: just press Run there.' : 'These websites run it for free. Your code is copied when you press one: paste it there.';
  page.querySelector('ul').append(...away.map(([title, address, withCode]) => {
    const line = document.createElement('li'), link = document.createElement('a');
    link.textContent = withCode ? `Open in ${title}` : `Copy, and open ${title}`;
    link.href = withCode && code.length < 5000 ? withCode(code) : address;
    link.target = '_blank';
    link.rel = 'noopener';
    link.className = 'main';
    link.onclick = () => { copyText(code); };
    line.append(link);
    return line;
  }));
  document.querySelector('#result-place').replaceChildren(page);
};

// Copies words, so you can paste them somewhere else. Gives back if it worked.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
