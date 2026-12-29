// ============================================================================
// #BUDDY   The little snake that explains mistakes
// 🟢 HOW IT WORKS: when code breaks, the computer gives a short, strange sentence. explain() looks that sentence up in a list and
//    gives back plain words. For Python "bad input", findPythonMistake() reads your line and looks for the usual suspects.
// 🟣 BEGINNER TIP: this is the most fun file to change! Copy one line in PY_HELP or JS_HELP: first a piece of the error message
//    between / /, then what Buddy says. $1 is the word that was found inside the ( ).
// 🔴 DEBUG: Buddy says something that does not fit? The first line that matches wins, so put special ones above general ones.
// ============================================================================
const PY_HELP = [
  [/name '(\w+)' is not defined/, 'Python doesn’t know the word “$1”. Is it spelled the same everywhere? Big and small letters count. If it is meant to be text, put it in quotes: "$1"'],
  [/cannot concatenate 'str'|can only concatenate str|unsupported operand.*'str'/, 'You are adding text and a number together. Turn the number into text with str( ), or the text into a number with int( ).'],
  [/unsupported operand|must be .*not/, 'These two things can’t be combined like that. Check what is in each one with print( ).'],
  [/invalid literal for int\(\).*: ['"]?(.*?)['"]?$/, 'int( ) can only read whole numbers, and it got “$1”.'],
  [/could not convert string to float/, 'float( ) can only read numbers, and it got something else.'],
  [/division or modulo by zero|division by zero/, 'You are dividing by zero. Nobody can do that, not even a computer. Check the number first with an if.'],
  [/index out of range/, 'The list is shorter than you think. The first item is number 0, so a list with 3 items ends at number 2.'],
  [/^KeyError: (.*)/, 'There is no $1 in this dictionary. Check the spelling, or use .get( ).'],
  [/'(\w+)' object has no attribute '(\w+)'/, 'A “$1” has nothing called “$2”. Check the spelling after the dot.'],
  [/No module named (\w+)/, 'I don’t have “$1” here. I do have random, math, time, datetime, string and turtle.'],
  [/(\w+) is not yet implemented/, 'I don’t have “$1” here. I do have random, math, time, datetime, string and turtle.'],
  [/referenced before assignment/, 'This name gets its value later, or outside the function. To change an outside one, write “global” and its name first in the function.'],
  [/(\w+)\(\) missing \d+ required/, '$1( ) needs more between its brackets. Compare it with the line that starts with def.'],
  [/takes .*arguments?/, 'There are too many or too few things between these brackets.'],
  [/'(\w+)' object is not callable/, 'You put ( ) after something that is not a function. Did you give a variable the same name as a function?'],
  [/not iterable/, 'A for loop needs a list, a text or a range. To count to 5, write range(5).'],
  [/object .*not subscriptable|does not support indexing/, 'Square brackets [ ] only work on lists, texts and dictionaries.'],
  [/Maximum call stack|RecursionError/, 'This function calls itself forever. It needs an if that stops it.'],
  [/Cannot read properties|undefined/, 'My Python is a small one, and it doesn’t know this trick yet. Try a simpler way to write it.'],
];

const JS_HELP = [
  [/(\w+) is not defined|Can't find variable: (\w+)/, 'JavaScript doesn’t know the word “$1”. Is it spelled the same everywhere? If it is meant to be text, put it in quotes.'],
  [/(?:of null|null is not an object).*?(?:'(\w+)'|$)/, 'It looked for something on your page and found nothing. Compare the id in your HTML with the one in querySelector. An id needs a # in front.'],
  [/(?:of undefined|undefined is not an object)/, 'Something here is still empty. Show it with console.log( ) one line earlier.'],
  [/(\S+) is not a function/, '“$1” is not a function. Check the spelling after the dot.'],
  [/Assignment to constant|readonly property/, 'You used const, and a const never changes. Write let instead.'],
  [/has already been declared|Can't create duplicate variable/, 'You made the same name twice. Leave out the second let or const.'],
  [/Unexpected end of input|Unexpected end of script/, 'Something was opened and never closed. Count your { and }.'],
  [/missing \) after/, 'A closing ) is missing, or a comma between two things.'],
  [/Invalid or unexpected token|Unexpected EOF|string literal/, 'There is a sign here that doesn’t belong. Most of the time a quote is missing.'],
  [/Unexpected (?:token|identifier|string|number)/, 'Something is missing just before this spot: a comma, a bracket or a quote.'],
  [/Maximum call stack/, 'This function calls itself forever. It needs an if that stops it.'],
];

const FACES = {
  idle: 'M54 41 q6 5 12 0',
  busy: 'M56 43 h8',
  happy: 'M52 39 q8 11 16 0 z',
  oops: 'M54 45 q6 -6 12 0',
};

const buddy = {
  mouth: document.querySelector('#buddy-mouth'),
  words: document.querySelector('#buddy-words'),
  home: document.querySelector('#buddy'),
};

// Lets Buddy say something, with a face that fits. With a line number, a button jumps to that line.
buddy.say = (words, face = 'idle', line = 0) => {
  buddy.home.dataset.face = face;
  buddy.mouth.setAttribute('d', FACES[face]);
  buddy.words.textContent = words;
  if (!line) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'link';
  button.textContent = `Go to line ${line}`;
  button.onclick = () => showLine(line);
  buddy.words.append(' ', button);
};

// Finds plain words for an error message.
function explain(message, language, code, line) {
  if (language === 'py' && /^SyntaxError|^IndentationError/.test(message)) return findPythonMistake(code, line);
  for (const [pattern, words] of language === 'py' ? PY_HELP : JS_HELP) {
    const found = message.match(pattern);
    if (found) return { words: words.replace(/\$(\d)/g, (_, n) => found[n] || found[2] || 'this'), line };
  }
  return { words: 'I haven’t seen this one before. Copy the red message into a search engine. Somebody has surely had it too.', line };
}

// ---------------------------------------------------------------- #PYTHON-MISTAKES

// Python only says "bad input". This reads the code like a teacher would, and looks for the usual mistakes.
function findPythonMistake(code, line) {
  const lines = code.split('\n');
  const text = (lines[line - 1] || '').replace(/\s+$/, '');
  const bare = withoutTexts(text);

  const open = findOpenBracket(lines.slice(0, line));
  if (bare.quoteOpen) return { line, words: 'A quote is missing. A text needs one at the start and the same one at the end.' };
  if (/[“”‘’]/.test(bare.code)) return { line, words: 'These quotes are the curly kind. Code needs the straight ones: " or \'' };
  if (open && open.line < line) return { line: open.line, words: `The ${open.sign} on line ${open.line} is never closed.` };
  if (/^\s*else\s+if\b/.test(bare.code)) return { line, words: 'In Python, “else if” is one word: elif' };
  if (/^\s*(if|elif|else|for|while|def|class|try|except|finally|with)\b/.test(bare.code) && !/:\s*$/.test(bare.code) && !/:/.test(bare.code)) {
    return { line, words: 'This line needs a colon : at the end.' };
  }
  if (/^\s*(if|elif|while)\b[^=!<>]*[^=!<>:]=[^=]/.test(bare.code)) return { line, words: 'One = puts something into a name. To compare two things, use two: ==' };
  if (/^\s*print\s+[^(\s]/.test(text)) return { line, words: 'print needs brackets: print("Hello")' };
  if (open) return { line, words: `The ${open.sign} is never closed.` };
  if (/(^|\s)(match|case)\b.*:\s*$|:=/.test(bare.code)) return { line, words: 'That is a newer Python trick. I only know the classic ones. An if does the same.' };
  if (/&&|\|\||\+\+/.test(bare.code)) return { line, words: 'That is how other languages do it. Python uses the words “and” and “or”, and x += 1 to count up.' };

  // Lines that end with : need something further to the right after them.
  const space = (words) => words.match(/^\s*/)[0].length;
  let before = line - 2;
  while (before >= 0 && !withoutTexts(lines[before]).code.trim()) before--;
  if (before >= 0) {
    const last = withoutTexts(lines[before]).code.trimEnd();
    if (last.endsWith(':') && space(text) <= space(last)) return { line, words: 'After a line with a colon, start the next line with 4 spaces. That is how Python knows what belongs together.' };
    if (!last.endsWith(':') && space(text) > space(last)) return { line, words: 'This line starts too far to the right. Line it up with the one above.' };
  }
  if (/^\s*(else|elif)\b/.test(text)) return { line, words: 'This belongs to an if, and must start exactly below it.' };
  if (/^\s*(except|finally)\b/.test(text)) return { line, words: 'This belongs to a try, and must start exactly below it.' };
  return { line, words: 'Python gets stuck on this line, or on the one before it. Look for a missing quote, bracket, comma or colon. How far each line is to the right counts too.' };
}

// Takes the texts and comments out of a line, so a bracket inside a text does not confuse us.
function withoutTexts(line) {
  const code = line.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '0').replace(/#.*$/, (rest) => (/["']/.test(line.slice(0, line.indexOf(rest))) ? rest : ''));
  return { code: code.replace(/#.*$/, ''), quoteOpen: /["']/.test(code.replace(/#.*$/, '')) };
}

// Finds the last bracket that was opened and never closed.
function findOpenBracket(lines) {
  const open = [];
  const partner = { ')': '(', ']': '[', '}': '{' };
  lines.forEach((words, index) => {
    for (const sign of withoutTexts(words).code) {
      if ('([{'.includes(sign)) open.push({ sign, line: index + 1 });
      else if (partner[sign] && open.length && open.at(-1).sign === partner[sign]) open.pop();
    }
  });
  return open.at(-1);
}
