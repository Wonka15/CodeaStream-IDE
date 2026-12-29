// ============================================================================
// #CODE-COLORS   Colors the words in your code
// 🟢 HOW IT WORKS: each language has a list of patterns: what a comment looks like, what a text in quotes looks like, and so on.
//    colorCode() goes through your code, and wraps every match in <span class="...">. style.css gives each class its color.
// 🟣 BEGINNER TIP: to color one more Python word, add it to PY_WORDS. The colors themselves are in style.css under #CODE-COLORS.
// 🔴 DEBUG: colors only decorate. If they are wrong, your code still runs the same.
// ============================================================================
const PY_WORDS = 'and as assert break class continue def del elif else except finally for from global if import in is lambda '
  + 'nonlocal not or pass raise return try while with yield True False None';
const PY_TOOLS = 'print input len range int str float list dict set tuple bool sum min max abs round sorted reversed enumerate zip '
  + 'map filter open type isinstance super any all ord chr';
const JS_WORDS = 'async await break case catch class const continue default delete do else export extends finally for function if '
  + 'import in instanceof let new of return static super switch this throw try typeof var void while yield true false null undefined';

// Makes one pattern that finds any word of a list, but only as a whole word.
const anyOf = (words) => `\\b(?:${words.split(' ').join('|')})\\b`;

// The order matters: the first one that fits wins. So comments and quotes come before words.
const PATTERNS = {
  py: [
    ['comment', '#.*'],
    ['text', '[fFrRbB]{0,2}(?:"""[\\s\\S]*?(?:"""|$(?![\\s\\S]))|\'\'\'[\\s\\S]*?(?:\'\'\'|$(?![\\s\\S])))'],
    ['text', '[fFrRbB]{0,2}(?:"(?:\\\\.|[^"\\\\\\n])*"?|\'(?:\\\\.|[^\'\\\\\\n])*\'?)'],
    ['word', anyOf(PY_WORDS)],
    ['tool', anyOf(PY_TOOLS)],
    ['tool', '@[\\w.]+'],
    ['tool', '\\b[A-Za-z_]\\w*(?=\\()'],
    ['number', '\\b\\d[\\d_.]*\\b'],
    ['', '\\w+'],
  ],
  js: [
    ['comment', '//.*|/\\*[\\s\\S]*?(?:\\*/|$(?![\\s\\S]))'],
    ['text', '`(?:\\\\[\\s\\S]|[^`\\\\])*`?|"(?:\\\\.|[^"\\\\\\n])*"?|\'(?:\\\\.|[^\'\\\\\\n])*\'?'],
    ['word', anyOf(JS_WORDS)],
    ['tool', '[A-Za-z_$][\\w$]*(?=\\()'],
    ['number', '\\b\\d[\\w.]*\\b'],
    ['', '[\\w$]+'],
  ],
  css: [
    ['comment', '/\\*[\\s\\S]*?(?:\\*/|$(?![\\s\\S]))'],
    ['text', '"[^"\\n]*"?|\'[^\'\\n]*\'?'],
    ['word', '@[\\w-]+'],
    ['number', '#[0-9a-fA-F]{3,8}\\b(?=[^{}\\n]*[;}\\n])|(?<![\\w-])-?\\d*\\.?\\d+(?:%|[a-z]+)?'],
    ['tool', '--[\\w-]+|[\\w-]+(?=[ \\t]*:[^{}\\n]*(?:[;}\\n]|$(?![\\s\\S])))'],
    ['word', '[.#]?[\\w-]+(?=[^{};]*\\{)'],
    ['', '[\\w-]+'],
  ],
  tag: [
    ['text', '"[^"]*"?|\'[^\']*\'?'],
    ['word', '^</?[\\w-]+|/?>$'],
    ['tool', '[\\w:@-]+(?=\\s*=)'],
    ['', '[\\w-]+'],
  ],
};
for (const name in PATTERNS) {
  PATTERNS[name] = { classes: PATTERNS[name].map(([kind]) => kind), search: new RegExp(PATTERNS[name].map(([, p]) => `(${p})`).join('|'), 'g') };
}

// Makes < and & harmless, so your code is shown and not run.
const safe = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const paint = (kind, text) => (kind && text ? `<span class="c-${kind}">${safe(text)}</span>` : safe(text));

// Colors one piece of code in one language.
function colorCode(code, language) {
  if (language === 'html') return colorHtml(code);
  const { classes, search } = PATTERNS[language];
  let result = '', position = 0;
  for (const match of code.matchAll(search)) {
    const which = match.slice(1).findIndex((part) => part !== undefined);
    result += safe(code.slice(position, match.index)) + paint(classes[which], match[0]);
    position = match.index + match[0].length;
  }
  return result + safe(code.slice(position));
}

// HTML is special: it can have CSS inside <style>, and JavaScript inside <script>.
function colorHtml(code) {
  const search = /(<!--[\s\S]*?(?:-->|$))|(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\3>|$)|(<!?\/?[a-zA-Z][^>]*>?)/gi;
  let result = '', position = 0;
  for (const match of code.matchAll(search)) {
    const [all, comment, open, name, inner, close, tag] = match;
    result += safe(code.slice(position, match.index));
    if (comment) result += paint('comment', comment);
    else if (tag) result += colorCode(tag, 'tag');
    else result += colorCode(open, 'tag') + colorCode(inner, name.toLowerCase() === 'style' ? 'css' : 'js') + colorCode(close, 'tag');
    position = match.index + all.length;
  }
  return result + safe(code.slice(position));
}
