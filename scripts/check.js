// ============================================================================
// #CHECK   Tools that every language checker uses
// 🟢 HOW IT WORKS: a checker is a function that gets your code and gives back a list, like
//      [{ line: 3, words: 'This line needs a colon : at the end.', level: 'mistake' }]
//    "mistake" is red: it will not run. "tip" is blue: it runs, but it can be nicer. The checkers themselves are in "languages".
//    addLanguage() puts a language into the editor. Every file in "languages" calls it once.
// 🟣 BEGINNER TIP: want to teach a checker something new? Look for "mistakes" in the file of that language. Each row has a pattern
//    and a sentence.
// 🔴 DEBUG: it complains about good code? Search for the sentence, and look at the pattern in front of it.
// ============================================================================
const LANGUAGES = {};
const addLanguage = (language) => { LANGUAGES[language.id] = language; };

const mistake = (line, words) => ({ line, words, level: 'mistake' });
const tip = (line, words) => ({ line, words, level: 'tip' });

// Checks one file. If a checker itself breaks, you only lose the checking, never your code.
function checkFile(id, files) {
  if (!files[id].trim()) return [];
  try {
    return LANGUAGES[id].check(files[id], files).slice(0, 20);
  } catch (problem) {
    console.warn(`The ${id} checker got stuck:`, problem);
    return [];
  }
}

// ---------------------------------------------------------------- #HIDE-TEXTS

// Replaces everything inside quotes with _ and every comment with spaces. The length stays the same. Then a bracket inside a text
// cannot confuse the checks. It also notices quotes and comments that never end.
//   raw: texts where \ is nothing special, like r#"..."# in Rust     letters: a pattern for single letters, like 'a'
//   manyLines: a normal text may go over several lines
function hideTexts(code, { comment, block, triple = [], raw = [], quotes, letters, inside, nested, manyLines }) {
  const out = code.split('');
  const problems = [];
  const lineAt = (at) => code.slice(0, at).split('\n').length;
  const hide = (from, to, sign) => { for (let i = from; i < to; i++) if (out[i] !== '\n') out[i] = sign; };
  let i = 0;
  while (i < code.length) {
    if (comment && code.startsWith(comment, i)) {
      let end = code.indexOf('\n', i);
      if (end < 0) end = code.length;
      hide(i, end, ' ');
      i = end;
    } else if (block && code.startsWith(block[0], i)) {
      let depth = 1, end = i + 2;
      while (depth && end < code.length) {
        if (code.startsWith(block[1], end)) { depth--; end += 2; } else if (nested && code.startsWith(block[0], end)) { depth++; end += 2; } else end++;
      }
      if (depth) problems.push(mistake(lineAt(i), `This comment starts with ${block[0]} but never ends. Close it with ${block[1]}`));
      hide(i, end, ' ');
      i = end;
    } else if (raw.some(([open]) => code.startsWith(open, i)) && !/\w/.test(code[i - 1] || '')) {
      const [open, close] = raw.find(([one]) => code.startsWith(one, i));
      const end = code.indexOf(close, i + open.length);
      if (end < 0) problems.push(mistake(lineAt(i), `This text starts with ${open} but never ends.`));
      const stop = end < 0 ? code.length : end;
      hide(i + open.length, stop, '_');
      i = stop + close.length;
    } else if (letters && code[i] === "'") {
      const found = code.slice(i, i + 14).match(letters);
      if (found) hide(i + 1, i + found[0].length - 1, '_');
      i += found ? found[0].length : 1;
    } else {
      const long = triple.find((one) => code.startsWith(one, i));
      const quote = long || quotes.find((one) => code[i] === one);
      if (!quote) { i++; continue; }
      const end = endOfText(code, i + quote.length, quote, !!long || manyLines, inside);
      if (end < 0) {
        problems.push(mistake(lineAt(i), long ? `This text starts with ${quote} but never ends.` : 'A quote is missing. A text needs one at the start and the same one at the end.'));
        const stop = long ? code.length : (code.indexOf('\n', i) + 1 || code.length + 1) - 1;
        hide(i + 1, stop, '_');
        i = stop;
      } else {
        hide(i + quote.length, end, '_');
        i = end + quote.length;
      }
    }
  }
  return { bare: out.join(''), problems };
}

// Finds where a text ends. "inside" is for Swift: a text can hold code between \( and ).
function endOfText(code, i, quote, long, inside) {
  while (i < code.length) {
    if (inside && code.startsWith(inside, i)) {
      let depth = 1;
      i += inside.length;
      while (i < code.length && depth) {
        if (code[i] === '"') { const end = endOfText(code, i + 1, '"', false, inside); if (end < 0) return -1; i = end; }
        if (code[i] === '(') depth++;
        if (code[i] === ')') depth--;
        if (code[i] === '\n' && !long) return -1;
        i++;
      }
    } else if (code[i] === '\\') i += 2;
    else if (code.startsWith(quote, i)) return i;
    else if (code[i] === '\n' && !long) return -1;
    else i++;
  }
  return -1;
}

// ---------------------------------------------------------------- #BRACKETS

// Every ( [ { needs its partner. Gives back the first problem, or an empty list.
function checkBrackets(bare) {
  const open = [];
  const partner = { ')': '(', ']': '[', '}': '{' };
  let line = 1;
  for (const sign of bare) {
    if (sign === '\n') line++;
    else if ('([{'.includes(sign)) open.push({ sign, line });
    else if (partner[sign]) {
      const last = open.pop();
      if (!last) return [mistake(line, `There is one ${sign} too many.`)];
      if (last.sign !== partner[sign]) {
        return [mistake(last.line, `The ${last.sign} on line ${last.line} is not closed before the ${sign} on line ${line}.`)];
      }
    }
  }
  const last = open.pop();
  return last ? [mistake(last.line, `The ${last.sign} on line ${last.line} is never closed.`)] : [];
}

// Looks at every line with a list of patterns: [pattern, words] or [pattern, words, 'tip'].
function checkPatterns(bare, patterns) {
  const found = [];
  bare.split('\n').forEach((text, index) => {
    for (const [pattern, words, level = 'mistake'] of patterns) {
      const match = text.match(pattern);
      if (match) { found.push({ line: index + 1, words: words.replace(/\$(\d)/g, (_, n) => match[n] || ''), level }); break; }
    }
  });
  return found;
}

// Finds "if (x > 5);" The ; ends it before anything happens. Gives back the line numbers.
function findEmptyBlocks(bare) {
  const lines = [];
  for (const match of bare.matchAll(/(\}\s*)?\b(if|for|while)\s*\(/g)) {
    let i = match.index + match[0].length, depth = 1;
    while (i < bare.length && depth) { if (bare[i] === '(') depth++; if (bare[i] === ')') depth--; i++; }
    // "} while (x);" is right: it belongs to a do.
    if (/^[ \t]*;/.test(bare.slice(i)) && !(match[1] && match[2] === 'while')) lines.push(bare.slice(0, i).split('\n').length);
  }
  return lines;
}

// ---------------------------------------------------------------- #SEMICOLONS   for languages where every line ends with ;

// Finds lines that should end with a ; and don't. "skip" is a pattern for lines that never need one.
function checkSemicolons(bare, skip) {
  const found = [], open = [];
  const lines = bare.split('\n');
  let last = '';  // The last sign before a { tells whether it starts a block or a list of values.
  lines.forEach((full, index) => {
    const inList = open.length > 0 && open.at(-1) !== '{';
    for (const sign of full) {
      if (sign === '{') open.push(/[=\],({]/.test(last) && !(last === '{' && open.at(-1) === '{') ? 'list' : '{');
      else if (sign === '(' || sign === '[') open.push(sign);
      else if (')]}'.includes(sign)) open.pop();
      if (sign.trim()) last = sign;
    }
    const text = full.trim();
    if (!text || (open.length && open.at(-1) !== '{') || (inList && open.length && open.at(-1) !== '{')) return;
    if (!/(?:[\w)\]"']|\+\+|--)$/.test(text) || skip.test(text)) return;
    const next = lines.slice(index + 1).find((one) => one.trim())?.trim() || '';
    if (/^[{.+\-*/%?:&|<>=,)\]]/.test(next) && !/^(\+\+|--)/.test(next)) return;
    found.push(mistake(index + 1, 'A semicolon ; is missing at the end of this line.'));
  });
  return found;
}

// Finds a name that was made to never change, and then changes anyway. For "let" in Swift and Rust.
function checkFixedNames(bare, makes, changeable, words) {
  const found = [];
  for (const match of bare.matchAll(makes)) {
    const name = match[1];
    // Only when the name is made once in the whole file. Otherwise it may be another one with the same name.
    if (bare.match(new RegExp(`\\b(?:let|var|mut|for|in|func|fn)\\s+(?:mut\\s+)?${name}\\b|\\b${name}\\s*:|[(,|]\\s*${name}\\s*[,)|]`, 'g'))?.length > 1 + (match[0].includes(':') ? 1 : 0)) continue;
    if (changeable.test(match[0])) continue;
    const change = new RegExp(`^[ \\t]*${name}[ \\t]*(?:[-+*/%]?=)(?!=)`, 'm').exec(bare.slice(match.index + match[0].length));
    if (change) found.push(mistake(bare.slice(0, match.index + match[0].length + change.index).split('\n').length + (change[0].startsWith('\n') ? 1 : 0), words.replace('$1', name)));
  }
  return found;
}

// ---------------------------------------------------------------- #STEPS   for Python and GDScript

// Puts lines together that belong together, because of an open bracket or a \ at the end.
function wholeLines(bare) {
  const result = [];
  let depth = 0, joined = null, inText = false;
  bare.split('\n').forEach((text, index) => {
    if (!joined && !text.trim()) return;
    if (joined) joined.text += ` ${text}`;
    else joined = { text, line: index + 1, space: text.match(/^\s*/)[0] };
    if ((text.match(/"""|'''/g) || []).length % 2) inText = !inText;  // A long text goes on over several lines.
    for (const sign of text) { if ('([{'.includes(sign)) depth++; if (')]}'.includes(sign)) depth = Math.max(0, depth - 1); }
    if (depth || inText || /\\\s*$/.test(text)) { joined.text = joined.text.replace(/\\\s*$/, ' '); return; }
    result.push({ ...joined, last: index + 1 });
    joined = null;
  });
  if (joined) result.push(joined);
  return result;
}

// Checks the colons, and how far each line stands to the right.
function checkSteps(bare, blockWords, step) {
  const found = [];
  const lines = wholeLines(bare);
  const starts = new RegExp(`^\\s*(?:${blockWords})\\b`);
  const width = (space) => space.replace(/\t/g, '    ').length;
  const levels = [0];
  let before = null;
  for (const one of lines) {
    const text = one.text.trimEnd();
    if (/ \t|\t /.test(one.space) || (before && one.space && before.usual && one.space[0] !== before.usual)) {
      found.push(mistake(one.line, 'Tabs and spaces are mixed at the start of the lines. Use only one of them. The Tidy button in the menu repairs it.'));
      return found;
    }
    if (starts.test(text) && !text.includes(':')) found.push(mistake(one.line, 'This line needs a colon : at the end.'));
    const now = width(one.space);
    if (before?.opens && now <= width(before.space)) {
      found.push(mistake(one.line, `After a line with a colon, start the next line with ${step}. That shows what belongs together.`));
    } else if (before && !before.opens && now > width(before.space) && !starts.test(before.text)) {
      found.push(mistake(one.line, 'This line starts too far to the right. Line it up with the one above.'));
    } else if (before && now < width(before.space)) {
      while (levels.length > 1 && levels.at(-1) > now) levels.pop();
      if (levels.at(-1) !== now) found.push(mistake(one.line, 'This line doesn’t line up with any line above it. Count the spaces at the start.'));
    }
    if (now > levels.at(-1)) levels.push(now);
    before = { ...one, opens: text.endsWith(':'), usual: before?.usual || one.space[0] };
  }
  if (before?.opens) found.push(mistake(before.line, 'Something has to come after this colon, on the next line.'));
  return found;
}

// ---------------------------------------------------------------- finding typing mistakes in names

// Finds a known word that is just one letter off: pritn -> print
function nearWord(word, known) {
  const close = (a, b) => {
    if (a.toLowerCase() === b.toLowerCase()) return true;
    if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 3) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)
      || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  };
  return [...known].find((one) => one !== word && close(one, word));
}

// Sorts by line, and leaves out a second message about the same line.
function sortNotes(notes) {
  const seen = new Set();
  return notes.sort((a, b) => (a.level === b.level ? a.line - b.line : a.level === 'mistake' ? -1 : 1))
    .filter((note) => !seen.has(note.line) && seen.add(note.line));
}

// ---------------------------------------------------------------- #TIDY

// Makes the code neat without changing what it does: no spaces at the ends of lines, no mix of tabs and spaces, not too many empty lines.
function tidy(code, id) {
  const { indent, hide } = LANGUAGES[id];
  // Spaces inside a long text belong to the text, so they stay. Hidden texts are made of _
  const bare = hide ? hideTexts(code, hide).bare : code;
  const hidden = bare.split('\n');
  const lines = code.replace(/\r\n?/g, '\n').split('\n').map((line, index) => {
    if (/`/.test(code)) return line;
    const end = hidden[index]?.endsWith('_') ? line : line.trimEnd();
    if (hidden[index]?.startsWith('_')) return end;
    const space = end.match(/^[ \t]*/)[0];
    const neat = indent === '\t' ? space.replace(/ {4}/g, '\t').replace(/ +(?=\t)/g, '') : space.replace(/\t/g, id === 'py' ? '    ' : indent);
    return neat + end.slice(space.length);
  });
  return `${lines.join('\n').replace(/\n{4,}/g, '\n\n\n').trimEnd()}\n`;
}
