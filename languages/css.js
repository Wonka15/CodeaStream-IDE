// ============================================================================
// #CSS   Colors, checks and lessons for CSS
// 🟢 HOW IT WORKS: CSS is a list of rules: who { what: how; }. The checker cuts your code into these parts and asks the browser about
//    each one: "do you know this?" (CSS.supports). So it always knows exactly what your browser knows.
// 🟣 BEGINNER TIP: add a lesson at the end, under "learn".
// 🔴 DEBUG: it says a property is unknown, but it works elsewhere? Another browser may know it already.
// ============================================================================

// Checks a whole CSS file.
function checkCss(code) {
  const { bare, problems } = hideTexts(code, { block: ['/*', '*/'], quotes: ['"', "'"] });
  if (problems.length) return problems;
  const wrong = checkBrackets(bare);
  if (/^\s*\/\/|[;{}\s]\/\/[^\n]*$/m.test(bare.replace(/url\([^)]*\)/g, ''))) {
    const line = bare.split('\n').findIndex((one) => /^\s*\/\/|[;{}\s]\/\//.test(one.replace(/url\([^)]*\)/g, ''))) + 1;
    return [mistake(line, 'CSS comments look like this: /* my note */. Two // don’t work here.')];
  }
  if (wrong.length) return wrong;

  const found = [], inside = [];
  let from = 0, depth = 0;
  const lineAt = (at) => bare.slice(0, at).split('\n').length;
  // The line where a part really starts, without the empty space before it.
  const lineOf = (start) => lineAt(start + bare.slice(start).search(/\S|$/));

  for (let i = 0; i <= bare.length; i++) {
    const sign = bare[i];
    if (sign === '(' || sign === '[') depth++;
    if (sign === ')' || sign === ']') depth--;
    if (depth || (sign !== undefined && !'{};'.includes(sign))) continue;
    const part = bare.slice(from, i), real = code.slice(from, i).replace(/\/\*[\s\S]*?\*\//g, ' ');
    if (sign === '{') {
      checkSelector(real.trim(), lineOf(from), inside);
      inside.push(part.trim());
    } else if (part.trim()) {
      if (inside.length) checkPair(real, lineOf(from), inside.at(-1), sign);
      else if (part.trim()[0] !== '@') found.push(mistake(lineOf(from), 'This stands outside of every { }. First say who it is for: p { color: red; }'));
    }
    if (sign === '}') inside.pop();
    from = i + 1;
  }

  // Looks at the words in front of a {
  function checkSelector(who, line, parents) {
    if (!who) { found.push(mistake(line, 'Who is this for? Write a name in front of the {, like p or .card')); return; }
    if (who[0] === '@' || parents.some((one) => /^@(?:[\w-]*keyframes|font-face|page)/.test(one)) || who.includes('&')) return;
    if (who.includes(';')) return;
    try {
      document.createDocumentFragment().querySelector(who);
      const tag = who.match(/^([a-z][a-z0-9]*)$/i)?.[1];
      if (tag && document.createElement(tag) instanceof HTMLUnknownElement) found.push(tip(line, `There is no tag called <${tag}>. For a class, put a dot in front: .${tag}. For an id, put a #: #${tag}`));
    } catch {
      if (!/::?-/.test(who)) found.push(mistake(line, `I don’t understand “${who.slice(0, 40)}”. Look for a missing dot, comma or bracket.`));
    }
  }

  // Looks at one pair, like "color: red"
  function checkPair(text, line, parent, end) {
    const pair = text.trim();
    if (pair[0] === '@' || /^@(?:font-face|page|property|counter-style|font-feature-values)/.test(parent)) return;
    const colon = pair.indexOf(':');
    if (colon < 0) {
      found.push(mistake(line, /=/.test(pair) ? 'CSS uses a colon : and not =' : `“${pair.slice(0, 30)}” needs a colon : and a value, like color: red;`));
      return;
    }
    const name = pair.slice(0, colon).trim(), value = pair.slice(colon + 1).replace(/!\s*important/i, '').trim();
    if (name.startsWith('--')) return;
    if (/\n\s*[\w-]+\s*:/.test(value)) {
      found.push(mistake(line + pair.slice(0, colon).split('\n').length - 1 + value.slice(0, value.search(/\n\s*[\w-]+\s*:/)).split('\n').length - 1, 'A semicolon ; is missing at the end of this line.'));
      return;
    }
    if (!value) { found.push(mistake(line, `${name} needs a value after the colon.`)); return; }
    if (!/^[\w-]+$/.test(name)) { found.push(mistake(line, `“${name.slice(0, 30)}” doesn’t look right. Is a ; missing in the line before?`)); return; }
    if (/^-(webkit|moz|ms|o)-/.test(name) || /-(webkit|moz|ms|o)-/.test(value)) return;
    if (!CSS.supports(name, 'inherit')) {
      const near = nearWord(name, Array.from(getComputedStyle(document.body)).concat('background', 'margin', 'padding', 'border', 'font', 'flex', 'grid', 'color', 'transition', 'animation', 'border-radius'));
      found.push(tip(line, `This browser doesn’t know “${name}”.${near ? ` Did you mean ${near}?` : name === 'text-color' || name === 'font-color' ? ' It is just called color.' : ''}`));
    } else if (!/var\(|env\(|attr\(/.test(value) && !CSS.supports(name, value)) {
      const number = /^-?\d*\.?\d+$/.test(value) && value !== '0';
      found.push(tip(line, `“${value.slice(0, 30)}” doesn’t fit to ${name}.${number ? ` Say how it is measured: ${value}px` : / (px|em|rem|%)/.test(value) ? ' There must be no space between the number and px.' : ' Is it spelled right?'}`));
    }
    if (end === undefined) found.push(mistake(line, 'A } is missing at the end.'));
  }
  return sortNotes(found);
}

addLanguage({
  id: 'css', name: 'CSS', file: 'style.css', indent: '  ', runs: 'web', check: checkCss, hide: { block: ['/*', '*/'], quotes: ['"', "'"] },
  about: 'CSS says how a web page looks: colors, sizes, places, movement.',
  colors: [
    ['comment', '/\\*[\\s\\S]*?(?:\\*/|$(?![\\s\\S]))'],
    ['text', '"[^"\\n]*"?|\'[^\'\\n]*\'?'],
    ['word', '@[\\w-]+'],
    ['number', '#[0-9a-fA-F]{3,8}\\b(?=[^{}\\n]*[;}\\n])|(?<![\\w-])-?\\d*\\.?\\d+(?:%|[a-z]+)?'],
    ['tool', '--[\\w-]+|[\\w-]+(?=[ \\t]*:[^{}\\n]*(?:[;}\\n]|$(?![\\s\\S])))'],
    ['word', '[.#]?[\\w-]+(?=[^{};]*\\{)'],
    ['', '[\\w-]+'],
  ],
  starter: `body {
  margin: 40px;
  font-family: sans-serif;
  background: #fff3d6;
}
`,
  // 🟣 BEGINNER TIP: a new video, book or website? Copy one line: what it is, its name, a few words, and the address.
  links: [
    ['video', 'Kevin Powell', 'The CSS teacher on YouTube. Hundreds of short, friendly videos.', 'https://www.youtube.com/@KevinPowell'],
    ['video', 'HTML & CSS, Beginner to Pro', 'SuperSimpleDev, 6.5 hours. HTML and CSS together.', 'https://www.youtube.com/watch?v=G3e-cpL7ofc'],
    ['book', 'Short reference (PDF)', 'HTML and CSS on a few pages. Save it to read without internet.', 'https://supersimpledev.github.io/references/html-css-reference.pdf'],
    ['site', 'Learn CSS, web.dev', 'A course by Google, with small tests.', 'https://web.dev/learn/css'],
  ],
  learn: [
    ['show', 'Who, what, how', 'First who it is for, then what changes. Every line ends with ;', 'h1 {\n  color: tomato;\n  font-size: 40px;\n}'],
    ['name', 'One thing or many', '# is for an id, a dot is for a class.', '#hero {\n  background: gold;\n}\n\n.card {\n  background: white;\n}'],
    ['box', 'Room around things', 'padding is inside the border, margin is outside.', '.card {\n  padding: 20px;\n  margin: 10px;\n  border: 2px solid black;\n  border-radius: 12px;\n}'],
    ['row', 'Things next to each other', 'flex puts them in a row. gap is the room between.', '.row {\n  display: flex;\n  gap: 12px;\n  align-items: center;\n}'],
    ['middle', 'In the middle', 'The easiest way to put something in the middle of the page.', 'body {\n  display: grid;\n  place-content: center;\n  min-height: 100vh;\n}'],
    ['if', 'When the mouse is over it', ':hover only counts while the mouse is there. transition makes it soft.', 'button {\n  transition: transform 0.2s;\n}\n\nbutton:hover {\n  transform: scale(1.1);\n}'],
    ['loop', 'Movement', 'keyframes are the pictures of a flip book. infinite repeats forever.', '@keyframes float {\n  50% { transform: translateY(-20px); }\n}\n\nh1 {\n  animation: float 2s infinite;\n}'],
    ['variable', 'A color with a name', 'Change it in one place, and it changes everywhere.', ':root {\n  --main: tomato;\n}\n\nh1 {\n  color: var(--main);\n}'],
    ['phone', 'Different on a phone', 'These rules only count on screens up to 600 pixels wide.', '@media (max-width: 600px) {\n  .row {\n    flex-direction: column;\n  }\n}'],
  ],
});
