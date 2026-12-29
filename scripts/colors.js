// ============================================================================
// #CODE-COLORS   Colors the words in your code
// 🟢 HOW IT WORKS: each language has a list of patterns, in its file in the folder "languages": what a comment looks like, what a text
//    in quotes looks like, and so on. colorCode() goes through your code, and wraps every match in <span class="...">. style.css gives
//    each class its color.
// 🟣 BEGINNER TIP: to color one more Python word, add it to PY_WORDS in languages/python.js.
// 🔴 DEBUG: colors only decorate. If they are wrong, your code still runs the same.
// ============================================================================
// Makes one pattern that finds any word of a list, but only as a whole word.
const anyOf = (words) => `\\b(?:${words.split(' ').join('|')})\\b`;

// The inside of an HTML tag, like <a href="...">
const TAG_COLORS = [
  ['text', '"[^"]*"?|\'[^\']*\'?'],
  ['word', '^</?[\\w-]+|/?>$'],
  ['tool', '[\\w:@-]+(?=\\s*=)'],
  ['', '[\\w-]+'],
];

// Gets the patterns ready, the first time a language needs them. The order matters: the first one that fits wins.
const readyPatterns = {};
function patternsOf(language) {
  const list = language === 'tag' ? TAG_COLORS : LANGUAGES[language].colors;
  readyPatterns[language] ||= { classes: list.map(([kind]) => kind), search: new RegExp(list.map(([, p]) => `(${p})`).join('|'), language === 'tag' ? 'g' : 'gm') };
  return readyPatterns[language];
}

// Makes < and & harmless, so your code is shown and not run.
const safe = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const paint = (kind, text) => (kind && text ? `<span class="c-${kind}">${safe(text)}</span>` : safe(text));

// Colors one piece of code in one language.
function colorCode(code, language) {
  if (language === 'html') return colorHtml(code);
  const { classes, search } = patternsOf(language);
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
