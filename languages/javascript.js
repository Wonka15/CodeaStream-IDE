// ============================================================================
// #JAVASCRIPT   Colors, checks, help and lessons for JavaScript
// 🟢 HOW IT WORKS: Acorn (vendor/acorn.min.js) reads your code exactly like a browser does and makes a tree of it. walk() goes through
//    that tree to find names that do not exist, and things that can be nicer.
// 🟣 BEGINNER TIP: add a lesson at the end, under "learn". Add an explanation under JS_HELP.
// 🔴 DEBUG: it says a name does not exist, but it does? A library you load in index.html may bring it. Those are only tips for that reason.
// ============================================================================
const JS_WORDS = 'async await break case catch class const continue default delete do else export extends finally for function if '
  + 'import in instanceof let new of return static super switch this throw try typeof var void while yield true false null undefined';

const JS_HELP = [
  [/(\w+) is not defined|Can't find variable: (\w+)/, 'JavaScript doesn’t know the word “$1”. Is it spelled the same everywhere? If it is meant to be text, put it in quotes.'],
  [/of null|null is not an object/, 'It looked for something on your page and found nothing. Compare the id in your HTML with the one in querySelector. An id needs a # in front.'],
  [/of undefined|undefined is not an object/, 'Something here is still empty. Show it with console.log( ) one line earlier.'],
  [/(\S+) is not a function/, '“$1” is not a function. Check the spelling after the dot.'],
  [/Assignment to constant|readonly property/, 'You used const, and a const never changes. Write let instead.'],
  [/'(\w+)' has already been declared|Can't create duplicate variable/, 'You made the same name twice. Leave out the second let or const.'],
  [/Unterminated string|Invalid or unexpected token|Unexpected EOF|string literal/, 'A quote is missing. A text needs one at the start and the same one at the end.'],
  [/Unterminated template/, 'This text starts with a backtick ` but never ends.'],
  [/Unterminated comment/, 'This comment starts with /* but never ends. Close it with */'],
  [/Unterminated regular/, 'JavaScript thinks a pattern starts at this / and never ends. For a comment, use two: //'],
  [/Assigning to rvalue/, 'On the left of = there must be a name. To compare two things, use ==='],
  [/'return' outside/, 'return only works inside a function.'],
  [/Unsyntactic (break|continue)/, '$1 only works inside a loop.'],
  [/Unexpected end of input|Unexpected end of script/, 'Something was opened and never closed. Count your { and }.'],
  [/missing \) after/, 'A closing ) is missing, or a comma between two things.'],
  [/keyword '(\w+)'|reserved word '(\w+)'/, '“$1” is a word JavaScript uses itself, and it doesn’t fit here. Look at the end of the line before.'],
  [/Identifier directly after number/, 'A name can’t start with a digit.'],
  [/Unexpected (?:token|identifier|string|number|character)/, 'Something is missing just before this spot: a comma, a bracket or a quote.'],
  [/Maximum call stack/, 'This function calls itself forever. It needs an if that stops it.'],
];

// Checks a whole JavaScript file.
function checkJavaScript(code, files) {
  const lines = code.split('\n');
  const { bare } = hideTexts(code, { comment: '//', block: ['/*', '*/'], triple: ['`'], quotes: ['"', "'"] });
  let tree;
  try {
    tree = acorn.parse(code, { ecmaVersion: 'latest', locations: true });
  } catch (problem) {
    return [explainJavaScript(problem, lines, bare)];
  }
  return sortNotes([...checkJavaScriptNames(tree, files)]);
}

// Finds plain words for what Acorn did not like.
function explainJavaScript(problem, lines, bare) {
  const line = problem.loc?.line || 1, text = lines[line - 1] || '';
  if (/[“”‘’]/.test(text)) return mistake(line, 'These quotes are the curly kind. Code needs the straight ones: " or \'');
  if (/^\s*(def|func)\s/.test(text)) return mistake(line, 'In JavaScript, a function looks like this: function name() { }');
  if (/^\s*(elif|elseif)\b/.test(text)) return mistake(line, 'In JavaScript, write: else if');
  if (/^\s*#/.test(text)) return mistake(line, 'A comment starts with // in JavaScript.');
  if (/^\s*(if|while)\s+[^(\s]/.test(text)) return mistake(line, 'The question after if and while needs ( ) around it.');
  if (/'import' and 'export'/.test(problem.message)) return mistake(line, 'import and export don’t work in here. Put all your JavaScript into this one file.');
  const [bracket] = checkBrackets(bare);
  if (bracket && !/Unterminated|already been/.test(problem.message)) return bracket;
  return mistake(line, explain(problem.message.replace(/ \(\d+:\d+\)$/, ''), 'js'));
}

// Goes through the tree and calls "visit" for every part.
function walk(part, visit, parent = null, key = '') {
  if (!part || typeof part !== 'object') return;
  if (Array.isArray(part)) { part.forEach((one) => walk(one, visit, parent, key)); return; }
  if (typeof part.type !== 'string') return;
  visit(part, parent, key);
  for (const name in part) if (name !== 'loc' && name !== 'type') walk(part[name], visit, part, name);
}

// Looks for names that nobody made, and for things that can be nicer.
function checkJavaScriptNames(tree, files) {
  const found = [], made = new Set(['arguments', 'undefined', 'NaN', 'Infinity']), fixed = new Map(), used = [];
  const collect = (target, kind) => walk(target, (part, parent, key) => {
    if (part.type !== 'Identifier' || (parent?.type === 'Property' && key === 'key' && !parent.shorthand) || (parent?.type === 'AssignmentPattern' && key === 'right')) return;
    if (made.has(part.name)) fixed.delete(part.name); else if (kind === 'const') fixed.set(part.name, part.loc.start.line);
    made.add(part.name);
  });
  walk(tree, (part) => {
    if (part.type === 'VariableDeclaration') part.declarations.forEach((one) => collect(one.id, part.kind));
    if (/Function/.test(part.type)) { if (part.id) collect(part.id); part.params.forEach((one) => collect(one)); }
    if (part.type === 'ClassDeclaration' || part.type === 'ClassExpression') collect(part.id);
    if (part.type === 'CatchClause' && part.param) collect(part.param);
    if (part.type === 'AssignmentExpression' && part.left.type === 'Identifier') used.push(part);
  });
  // An id in the HTML also becomes a name. That is old, but it works.
  for (const [, id] of (files?.html || '').matchAll(/\bid=["']?([\w$]+)/g)) made.add(id);

  walk(tree, (part, parent, key) => {
    const line = part.loc?.start.line;
    if (part.type === 'Identifier' && !made.has(part.name) && !(part.name in window)) {
      if ((parent.type === 'MemberExpression' && key === 'property' && !parent.computed) || (key === 'key' && !parent.computed)
        || ['LabeledStatement', 'BreakStatement', 'ContinueStatement', 'MetaProperty', 'ImportSpecifier', 'ExportSpecifier'].includes(parent.type)
        || (parent.type === 'UnaryExpression' && parent.operator === 'typeof')) return;
      const near = nearWord(part.name, [...made, 'console', 'document', 'window', 'alert', 'Math', 'setTimeout', 'setInterval', 'Number', 'String']);
      if (parent.type === 'AssignmentExpression' && key === 'left') { made.add(part.name); found.push(tip(line, `“${part.name}” is new here. Write let in front, the first time.`)); } else found.push(tip(line, `I can’t find anything called “${part.name}”.${near ? ` Did you mean ${near}?` : ' Is it spelled the same everywhere?'}`));
    }
    if (part.type === 'BinaryExpression' && (part.operator === '==' || part.operator === '!=') && ![part.left, part.right].some((side) => side.type === 'Literal' && side.value === null)) {
      found.push(tip(line, `${part.operator}= is safer than ${part.operator}. With ${part.operator}, "5" and 5 count as the same.`));
    }
    if (part.type === 'VariableDeclaration' && part.kind === 'var') found.push(tip(line, 'var is the old way. Use let, or const if it never changes.'));
    if (['IfStatement', 'WhileStatement'].includes(part.type) && part.test.type === 'AssignmentExpression') found.push(mistake(line, 'One = puts a value into a name. To compare two things, use three: ==='));
    if (part.type === 'IfStatement' && part.consequent.type === 'EmptyStatement') found.push(mistake(line, 'This ; ends the if right away. Take it out.'));
    // Does the id in querySelector("#name") exist in the HTML?
    if (part.type === 'CallExpression' && ['querySelector', 'getElementById'].includes(part.callee.property?.name) && typeof part.arguments[0]?.value === 'string') {
      const text = part.arguments[0].value, isId = part.callee.property.name === 'getElementById';
      const id = isId ? text : text.match(/^#([\w-]+)$/)?.[1];
      if (isId && text[0] === '#') found.push(mistake(line, 'getElementById needs no #. Only querySelector does.'));
      else if (id && files?.html.trim() && !new RegExp(`\\bid\\s*=\\s*["']?${id.replace(/[^\w-]/g, '\\$&')}["'\\s>]`).test(files.html)) found.push(tip(line, `There is no id="${id}" in your HTML.`));
    }
  });
  for (const part of used) if (fixed.has(part.left.name)) found.push(mistake(part.loc.start.line, `“${part.left.name}” is a const, and a const never changes. Make it with let.`));
  return found;
}

addLanguage({
  id: 'js', name: 'JavaScript', file: 'script.js', indent: '  ', runs: 'web', check: checkJavaScript, help: JS_HELP,
  hide: { comment: '//', block: ['/*', '*/'], quotes: ['"', "'"] }, needs: ['vendor/acorn.min.js'],
  about: 'JavaScript makes web pages do things: buttons, games, animations. It runs in every browser.',
  colors: [
    ['comment', '//.*|/\\*[\\s\\S]*?(?:\\*/|$(?![\\s\\S]))'],
    ['text', '`(?:\\\\[\\s\\S]|[^`\\\\])*`?|"(?:\\\\.|[^"\\\\\\n])*"?|\'(?:\\\\.|[^\'\\\\\\n])*\'?'],
    ['word', anyOf(JS_WORDS)],
    ['tool', '[A-Za-z_$][\\w$]*(?=\\()'],
    ['number', '\\b\\d[\\w.]*\\b'],
    ['', '[\\w$]+'],
  ],
  starter: `// Words from here show up under "Messages".
console.log("Hello from JavaScript!");
`,
  // 🟣 BEGINNER TIP: a new video, book or website? Copy one line: what it is, its name, a few words, and the address.
  links: [
    ['video', 'JavaScript, Beginner to Pro', 'SuperSimpleDev builds real websites with you, step by step.', 'https://www.youtube.com/watch?v=EerdGm-ehJQ'],
    ['book', 'Eloquent JavaScript', 'A modern classic. Read online, or save the PDF.', 'https://eloquentjavascript.net/'],
    ['site', 'javascript.info', 'The best thing to look something up. Short pages with exercises.', 'https://javascript.info/'],
    ['site', 'JavaScript on MDN', 'The official place, written by the people behind Firefox.', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide'],
  ],
  learn: [
    ['show', 'Show something', 'console.log writes under “Messages”. Visitors of your page don’t see it.', 'console.log("Hello!");\nconsole.log("2 + 3 is", 2 + 3);'],
    ['name', 'Remember something', 'let can change later, const never changes.', 'const name = "Noah";\nlet age = 7;\nage = age + 1;\nconsole.log(name, age);'],
    ['ask', 'Ask a question', 'prompt always gives text. Number turns it into a number.', 'const age = Number(prompt("How old are you?"));\nconsole.log("Next year:", age + 1);'],
    ['if', 'Decide', '=== means “is the same as”. The question stands in ( ), and what happens in { }.', 'const points = 12;\nif (points > 10) {\n  console.log("You win!");\n} else if (points === 10) {\n  console.log("So close!");\n} else {\n  console.log("Try again.");\n}'],
    ['loop', 'Repeat', 'Start at 0; go on while i is below 5; add 1 each time.', 'for (let i = 0; i < 5; i++) {\n  console.log("Lap", i);\n}'],
    ['while', 'Repeat until', 'while keeps going as long as the question is true.', 'let fuel = 3;\nwhile (fuel > 0) {\n  console.log("Flying...", fuel);\n  fuel = fuel - 1;\n}\nconsole.log("Landed.");'],
    ['list', 'A list of things', 'The first item has number 0.', 'const colors = ["red", "green"];\ncolors.push("blue");\nconsole.log(colors[0], colors.length);\nfor (const color of colors) {\n  console.log(color);\n}'],
    ['function', 'Make your own command', 'A function gets values, and return gives one back.', 'function double(number) {\n  return number * 2;\n}\n\nconsole.log(double(21));'],
    ['thing', 'Make your own kind of thing', 'A class is a plan. Every knight made from it has its own health.', 'class Knight {\n  constructor(name) {\n    this.name = name;\n    this.health = 100;\n  }\n  hit(damage) {\n    this.health -= damage;\n  }\n}\n\nconst hero = new Knight("Red");\nhero.hit(30);\nconsole.log(hero.name, hero.health);'],
    ['click', 'React to a click', 'Find the button by its id in the HTML, then say what a click does.', 'const button = document.querySelector("#change");\nbutton.onclick = () => {\n  document.body.style.background = "gold";\n};'],
  ],
});
