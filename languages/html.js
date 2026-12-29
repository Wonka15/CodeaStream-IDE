// ============================================================================
// #HTML   Colors, checks and lessons for HTML
// 🟢 HOW IT WORKS: HTML is made of tags. Most have two halves: <h1> opens, </h1> closes. The checker goes through the tags like a stack
//    of plates: the last one that was opened must be the first one that closes.
// 🟣 BEGINNER TIP: add a lesson at the end, under "learn".
// 🔴 DEBUG: it says a tag is unknown, but it is new? The browser decides that. A newer browser knows more tags.
// ============================================================================
const HTML_ALONE = 'area base br col embed hr img input link meta source track wbr'.split(' ');
const HTML_MAY_STAY_OPEN = 'html head body p li dt dd tr td th thead tbody tfoot option optgroup colgroup caption rt rp'.split(' ');

// Checks a whole page.
function checkHtml(code) {
  const found = [], open = [], ids = new Map();
  const lineAt = (at) => code.slice(0, at).split('\n').length;
  // Hide comments and everything inside <script> and <style>, but keep the length.
  const blank = (text) => text.replace(/[^\n]/g, ' ');
  const start = code.indexOf('<!--', code.lastIndexOf('-->') + 1);
  if (start >= 0) return [mistake(lineAt(start), 'This comment starts with <!-- but never ends. Close it with -->')];
  const text = code.replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/(<(script|style|textarea|title)\b[^>]*>)([\s\S]*?)(<\/\2\s*>)/gi, (_, a, name, inner, b) => a + blank(inner) + b);
  if (/[“”]/.test(text.replace(/>[^<]*</g, ''))) {
    const at = text.search(/<[^>]*=\s*[“”]/);
    if (at >= 0) found.push(mistake(lineAt(at), 'These quotes are the curly kind. Code needs the straight ones: "'));
  }

  for (const match of text.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)(>?)/g)) {
    const [all, slash, rawName, inner, end] = match;
    const name = rawName.toLowerCase(), line = lineAt(match.index);
    const next = text[match.index + all.length], noTexts = inner.replace(/"[^"]*"|'[^']*'/g, '');
    if (!end || noTexts.includes('<') || /=\s*(?:"[^"]*<[a-z/][^"]*"|'[^']*<[a-z/][^']*')/i.test(inner)) {
      found.push(mistake(line, (!end && /["']/.test(next)) || (end && !noTexts.includes('<')) ? `A quote is missing in this <${name}>.` : `This <${name} is not finished. It needs a > at the end.`));
      return sortNotes(found);
    }
    const inDrawing = open.some((one) => one.name === 'svg' || one.name === 'math');
    if (slash) { closeTag(name, line); continue; }
    if (!inDrawing && !name.includes('-') && !['svg', 'math'].includes(name) && document.createElement(name) instanceof HTMLUnknownElement) {
      const near = nearWord(name, ['button', 'div', 'span', 'input', 'title', 'head', 'body', 'html', 'script', 'style', 'link', 'section', 'header', 'footer', 'main', 'article', 'label', 'select', 'option', 'table', 'canvas', 'video', 'audio', 'form', 'strong', 'meta', 'img', 'nav', 'textarea']);
      found.push(mistake(line, `HTML has no <${name}>.${near ? ` Did you mean <${near}>?` : ''}`));
    }
    const id = inner.match(/\sid\s*=\s*["']?([^"'\s>]+)/i)?.[1];
    if (id && ids.has(id)) found.push(mistake(line, `id="${id}" is already used on line ${ids.get(id)}. Every id may only be there once. For several things, use class.`));
    else if (id) ids.set(id, line);
    if (name === 'img' && !/\salt\s*=?/i.test(inner)) found.push(tip(line, 'Add alt="..." and say what is in the picture, for people who can’t see it.'));
    if (name === 'a' && !/\s(href|id|name)\s*=/i.test(inner)) found.push(tip(line, 'This link goes nowhere. Add href="https://..."'));
    if (/\/$/.test(inner) && !inDrawing && !HTML_ALONE.includes(name)) found.push(mistake(line, `<${name}> can’t close itself with /. Write </${name}> after it.`));
    if (HTML_ALONE.includes(name) || (inDrawing && /\/$/.test(inner))) continue;
    // A new <li> ends the one before, and so on. That is allowed.
    if (open.length && open.at(-1).name === name && ['li', 'p', 'dt', 'dd', 'tr', 'td', 'th', 'option'].includes(name)) open.pop();
    open.push({ name, line });
  }

  // Takes the matching plate from the stack.
  function closeTag(name, line) {
    if (HTML_ALONE.includes(name)) { found.push(mistake(line, `<${name}> stands alone. Take out this </${name}>.`)); return; }
    const at = open.findLastIndex((one) => one.name === name);
    if (at < 0) { if (name !== 'p') found.push(mistake(line, `</${name}> closes something that was never opened.`)); return; }
    const left = open.splice(at).slice(1).find((one) => !HTML_MAY_STAY_OPEN.includes(one.name));
    if (left) found.push(mistake(left.line, `<${left.name}> is never closed. It needs a </${left.name}> before the </${name}> on line ${line}.`));
  }

  const left = open.find((one) => !HTML_MAY_STAY_OPEN.includes(one.name));
  if (left) found.push(mistake(left.line, `<${left.name}> is never closed. It needs a </${left.name}>.`));
  if (/<html/i.test(text) && !/^\s*<!doctype/i.test(text)) found.push(tip(1, 'Start with <!DOCTYPE html>. Then every browser shows the page the same way.'));
  if (/<head/i.test(text) && !/name\s*=\s*["']?viewport/i.test(text)) found.push(tip(lineAt(text.search(/<head/i)), 'For phones, add this to the head: <meta name="viewport" content="width=device-width, initial-scale=1">'));
  return sortNotes(found);
}

addLanguage({
  id: 'html', name: 'HTML', file: 'index.html', indent: '  ', runs: 'web', check: checkHtml,
  about: 'HTML5 says what is on a web page: titles, words, pictures, buttons.',
  colors: 'html',
  starter: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My page</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Hello!</h1>
  <p>Change these words, then press Run.</p>
  <button id="change">A button</button>
  <script src="script.js"></script>
</body>
</html>
`,
  // 🟣 BEGINNER TIP: a new video, book or website? Copy one line: what it is, its name, a few words, and the address.
  links: [
    ['video', 'HTML & CSS, Beginner to Pro', 'SuperSimpleDev, 6.5 hours. At the end you have built a big page.', 'https://www.youtube.com/watch?v=G3e-cpL7ofc'],
    ['book', 'Short reference (PDF)', 'All important tags on a few pages. Save it to read without internet.', 'https://supersimpledev.github.io/references/html-css-reference.pdf'],
    ['site', 'Learn HTML, web.dev', 'A course by Google, with small tests.', 'https://web.dev/learn/html'],
    ['site', 'Learn web development, MDN', 'From your first page to the hard things.', 'https://developer.mozilla.org/en-US/docs/Learn_web_development'],
  ],
  learn: [
    ['show', 'Words on a page', 'h1 is the biggest title. p is a piece of text.', '<h1>My robot page</h1>\n<h2>How it started</h2>\n<p>One day I found an <strong>old</strong> radio.</p>'],
    ['link', 'A link', 'href says where it goes. The words between the tags are what you click.', '<a href="https://github.com">Go to GitHub</a>'],
    ['picture', 'A picture', 'alt says what is in it, for people who can’t see it.', '<img src="https://picsum.photos/400/250" alt="A random photo" width="400">'],
    ['list', 'A list of things', 'ul makes dots. With ol you get numbers.', '<ul>\n  <li>Apples</li>\n  <li>Pears</li>\n</ul>'],
    ['ask', 'Ask a question', 'label and input belong together, by for and id.', '<label for="age">How old are you?</label>\n<input id="age" type="number">\n<button id="ok">OK</button>'],
    ['parts', 'The parts of a page', 'They look like nothing at first. They tell CSS and search engines what is what.', '<header>The top</header>\n<nav>The menu</nav>\n<main>The important part</main>\n<footer>The end</footer>'],
    ['name', 'Give something a name', 'An id is for one thing. A class can be on many. CSS and JavaScript use these names.', '<div id="hero">Only one hero</div>\n<div class="card">One card</div>\n<div class="card">Another card</div>'],
    ['video', 'Video and sound', 'controls shows the play button.', '<video src="my-film.mp4" controls width="400"></video>'],
    ['canvas', 'A place to draw', 'JavaScript can draw on a canvas. Games use it.', '<canvas id="pad" width="400" height="300"></canvas>'],
  ],
});
