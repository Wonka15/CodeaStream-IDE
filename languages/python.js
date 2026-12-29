// ============================================================================
// #PYTHON   Colors, checks, help and lessons for Python
// 🟢 HOW IT WORKS: everything about one language is in one file. The parts are: colors, check, help, starter and learn.
//    Python runs with Skulpt (vendor/skulpt.min.js), a small Python made for browsers.
// 🟣 BEGINNER TIP: add a lesson at the end, under "learn". Add a mistake under PY_MISTAKES. Add an explanation under PY_HELP.
// 🔴 DEBUG: the whole language disappeared? There is a comma, a quote or a bracket missing in this file. Look in the console (F12).
// ============================================================================
const PY_WORDS = 'and as assert async await break class continue def del elif else except finally for from global if import in is '
  + 'lambda nonlocal not or pass raise return try while with yield True False None';
const PY_TOOLS = 'print input len range int str float list dict set tuple bool sum min max abs round sorted reversed enumerate zip map '
  + 'filter open type isinstance issubclass super any all ord chr hex bin oct pow divmod iter next getattr setattr hasattr callable id '
  + 'hash format repr eval exec dir vars help object property staticmethod classmethod frozenset bytes bytearray complex slice '
  + 'anext aiter exit quit globals locals delattr ascii memoryview breakpoint compile __import__';
const PY_HIDE = { comment: '#', triple: ['"""', "'''"], quotes: ['"', "'"] };

// Patterns for one line. Texts and comments are already hidden, so "print" inside a text is no problem.
const PY_MISTAKES = [
  [/[“”‘’]/, 'These quotes are the curly kind. Code needs the straight ones: " or \''],
  [/^\s*else\s+if\b/, 'In Python, “else if” is one word: elif'],
  [/^\s*(?:function|func)\s+\w+/, 'In Python, a function starts with def'],
  [/^\s*(?:var|let|const)\s+\w+/, 'Python needs no word in front of a new name. Just write: name = 5'],
  [/^\s*print\s+[^(\s=.,[]/, 'print needs brackets: print("Hello")'],
  [/&&/, 'Python uses the word: and'],
  [/\|\|/, 'Python uses the word: or'],
  [/\w\s*(?:\+\+|--)\s*$/, 'To count up, Python uses: x += 1'],
  [/^\s*(?:if|elif|while)\b[^()[\]{}=!<>:]*[^=!<>:\s]\s*=\s*[^=]/, 'One = puts something into a name. To compare two things, use two: =='],
  [/!(?![=])\s*\w/, 'Python uses the word: not'],
  [/\b(null|undefined|nil)\b/, 'In Python, nothing is called None'],
  [/(?<![\w.])(true|false)\b(?!\s*=[^=])/, 'True and False start with a big letter in Python.'],
  [/;\s*$/, 'Python needs no ; at the end of a line.', 'tip'],
  [/[=!]=\s*None\b/, 'For None, “is None” and “is not None” are nicer than == and !=', 'tip'],
  [/^\s*except\s*:\s*$/, 'This hides every mistake, also your own typos. Say which one you expect: except ValueError:', 'tip'],
];

// What Buddy says when a running program breaks: a piece of the message, and then plain words.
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
  [/No module named (\w+)|(\w+) is not yet implemented/, 'I don’t have “$1” here. I do have random, math, time, datetime, string and turtle.'],
  [/referenced before assignment/, 'This name gets its value later, or outside the function. To change an outside one, write “global” and its name first in the function.'],
  [/(\w+)\(\) missing \d+ required/, '$1( ) needs more between its brackets. Compare it with the line that starts with def.'],
  [/takes .*arguments?/, 'There are too many or too few things between these brackets.'],
  [/'(\w+)' object is not callable/, 'You put ( ) after something that is not a function. Did you give a variable the same name as a function?'],
  [/not iterable/, 'A for loop needs a list, a text or a range. To count to 5, write range(5).'],
  [/object .*not subscriptable|does not support indexing/, 'Square brackets [ ] only work on lists, texts and dictionaries.'],
  [/Maximum call stack|RecursionError/, 'This function calls itself forever. It needs an if that stops it.'],
  [/^SyntaxError|^IndentationError/, 'Python gets stuck on this line, or on the one before it. Look for a missing quote, bracket, comma or colon.'],
  [/Cannot read properties|undefined/, 'My Python is a small one, and it doesn’t know this trick yet. Try a simpler way to write it.'],
];

// Looks for calls of functions that do not exist, like pritn("hi").
function checkPythonNames(bare) {
  if (/import\s+\*/.test(bare)) return [];
  const known = new Set([...PY_TOOLS.split(' '), ...PY_WORDS.split(' ')]);
  // Everything that gets a value, or a name after def, class, import, as, for or between the brackets of a def.
  for (const [, name] of bare.matchAll(/\b(?:def|class|as|global|nonlocal)\s+(\w+)/g)) known.add(name);
  for (const [, names] of bare.matchAll(/\b(?:def\s+\w+\s*\(|lambda\b|for\b|import\b)([^:\n]*(?:\n[^:\n]*)*?)(?=:|\bin\b|\n|$)/g)) for (const name of names.match(/\w+/g) || []) known.add(name);
  for (const [, inputs] of bare.matchAll(/\bdef\s+\w+\s*\(([^)]*)\)/g)) for (const name of inputs.match(/\w+/g) || []) known.add(name);
  for (const [names] of bare.matchAll(/[\w ,()[\]*.]+(?==[^=]|:=|:\s*\w[^\n=]*=)/g)) for (const name of names.match(/\w+/g) || []) known.add(name);
  const found = [];
  for (const match of bare.matchAll(/(?<![\w.@])([a-z_]\w*)[ \t]*\(/g)) {
    if (known.has(match[1])) continue;
    const near = nearWord(match[1], known);
    if (near) found.push(mistake(bare.slice(0, match.index).split('\n').length, `Python doesn’t know “${match[1]}”. Did you mean ${near}?`));
  }
  return found;
}

// Checks a whole Python file. First our own checks with nice words, and then Skulpt reads it as a second opinion.
function checkPython(code) {
  const { bare, problems } = hideTexts(code, PY_HIDE);
  const patterns = checkPatterns(bare, PY_MISTAKES);
  let found = [...problems, ...patterns];
  if (!problems.length) found.push(...checkBrackets(bare));
  if (!found.some((one) => one.level === 'mistake')) {
    found.push(...checkSteps(bare, 'if|elif|else|for|while|def|class|try|except|finally|with|async', '4 spaces'), ...checkPythonNames(bare));
  }
  if (!found.some((one) => one.level === 'mistake') && typeof Sk !== 'undefined') {
    try {
      Sk.configure({ __future__: Sk.python3, output() {} });
      Sk.compile(code, 'main.py', 'exec', true);
    } catch (problem) {
      const line = problem.traceback?.[0]?.lineno || 0;
      const text = bare.split('\n')[line - 1] || '';
      if (/^\s*(match|case|type)\b|:=|^\s*async\b|\bawait\b|\bnonlocal\b|\/\s*[,)]|\w\s*@\s*\w|[{,(]\s*\*{1,2}\w/.test(text)) found.push(tip(line, 'This may be right, but the small Python in here doesn’t know it. A full Python on your computer does.'));
      else if (line) found.push(mistake(line, PY_HELP.at(-2)[1]));
    }
  }
  return sortNotes(found);
}

addLanguage({
  id: 'py', name: 'Python', file: 'main.py', indent: '    ', runs: 'py', hide: PY_HIDE, check: checkPython, help: PY_HELP,
  needs: ['vendor/skulpt.min.js'],
  about: 'Python reads almost like English. It is great for games, data, robots and trying out ideas.',
  colors: [
    ['comment', '#.*'],
    ['text', '[fFrRbBuU]{0,2}(?:"""[\\s\\S]*?(?:"""|$(?![\\s\\S]))|\'\'\'[\\s\\S]*?(?:\'\'\'|$(?![\\s\\S])))'],
    ['text', '[fFrRbBuU]{0,2}(?:"(?:\\\\.|[^"\\\\\\n])*"?|\'(?:\\\\.|[^\'\\\\\\n])*\'?)'],
    ['word', anyOf(PY_WORDS)],
    ['tool', `${anyOf(PY_TOOLS)}|@[\\w.]+|\\b[A-Za-z_]\\w*(?=\\()`],
    ['number', '\\b\\d[\\w.]*\\b'],
    ['', '\\w+'],
  ],
  starter: `# This is Python. Press Run!
print("Hello from Python!")

for number in range(1, 6):
    print(number, "times 7 is", number * 7)
`,
  // 🟣 BEGINNER TIP: a new video, book or website? Copy one line: what it is, its name, a few words, and the address.
  links: [
    ['video', 'Harvard CS50P', 'A whole university course, 16 hours. Clear, and with real exercises.', 'https://www.youtube.com/watch?v=nLRL_NcnK-4'],
    ['video', 'Python for beginners, freeCodeCamp', 'One long video from zero, with small projects.', 'https://www.freecodecamp.org/news/python-programming-course/'],
    ['book', 'Automate the Boring Stuff', 'The most loved book for beginners. Free to read online.', 'https://automatetheboringstuff.com/'],
    ['site', 'CS50P exercises and notes', 'Belongs to the Harvard videos.', 'https://cs50.harvard.edu/python/'],
  ],
  learn: [
    ['show', 'Show something', 'print writes on the screen. With commas you can show several things.', 'print("Hello!")\nprint("2 + 3 is", 2 + 3)'],
    ['name', 'Remember something', 'A variable is a name for a value. You can change it later.', 'name = "Noah"\nage = 7\nage = age + 1\nprint(name, age)'],
    ['ask', 'Ask a question', 'input always gives text. int turns it into a number.', 'age = int(input("How old are you? "))\nprint("Next year:", age + 1)'],
    ['if', 'Decide', 'The lines with 4 spaces belong to the if. == means “is the same as”.', 'points = 12\nif points > 10:\n    print("You win!")\nelif points == 10:\n    print("So close!")\nelse:\n    print("Try again.")'],
    ['loop', 'Repeat', 'range(5) counts 0, 1, 2, 3, 4. Five numbers, starting at 0.', 'for i in range(5):\n    print("Lap", i)'],
    ['while', 'Repeat until', 'while keeps going as long as the question is true.', 'fuel = 3\nwhile fuel > 0:\n    print("Flying...", fuel)\n    fuel -= 1\nprint("Landed.")'],
    ['list', 'A list of things', 'The first item has number 0.', 'colors = ["red", "green"]\ncolors.append("blue")\nprint(colors[0], len(colors))\nfor color in colors:\n    print(color)'],
    ['function', 'Make your own command', 'A function gets values, and return gives one back.', 'def double(number):\n    return number * 2\n\nprint(double(21))'],
    ['thing', 'Make your own kind of thing', 'A class is a plan. Every knight made from it has its own health.', 'class Knight:\n    def __init__(self, name):\n        self.name = name\n        self.health = 100\n\n    def hit(self, damage):\n        self.health -= damage\n\nhero = Knight("Red")\nhero.hit(30)\nprint(hero.name, hero.health)'],
  ],
});
