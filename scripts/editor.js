// ============================================================================
// #EDITOR   The box you type in
// 🟢 HOW IT WORKS: it is a trick with two layers. On top is a normal text box with see-through letters: you type there. Exactly under
//    it lies the same text in color. Because it is a normal text box, copy, paste and undo work everywhere, also on a phone.
// 🟣 BEGINNER TIP: how many spaces the Tab key makes is written in the file of each language, as "indent".
// 🔴 DEBUG: the cursor is not where the letters are? The two layers must have the same font, size and spacing. See #EDITOR in style.css.
// ============================================================================
const indentOf = () => LANGUAGES[editor.language].indent;
const PAIRS = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };

const editor = {
  box: document.querySelector('#code'),
  colors: document.querySelector('#colors'),
  numbers: document.querySelector('#numbers'),
  marker: document.querySelector('#marker'),
  scroller: document.querySelector('#editor'),
  language: 'html',
  whenChanged: () => {},  // main.js puts something here.
};

// Shows another file.
editor.show = (code, language) => {
  editor.language = language;
  editor.box.value = code;
  editor.markLine(0);
  editor.redraw();
  editor.scroller.scrollTo(0, 0);
};

// Colors everything again and writes the line numbers.
editor.redraw = () => {
  const code = editor.box.value;
  editor.colors.innerHTML = colorCode(code, editor.language) + '\n';
  const lines = code.split('\n').length;
  if (editor.lines !== lines) editor.numbers.textContent = Array.from({ length: lines }, (_, i) => i + 1).join('\n');
  editor.lines = lines;
};

// Puts a stripe on a line: red for a mistake, blue for a tip. Line 0 takes it away.
editor.markLine = (line, { level = 'mistake', scroll = true } = {}) => {
  editor.marker.hidden = !line;
  if (!line) return;
  editor.marker.style.setProperty('--at', line - 1);
  editor.marker.dataset.level = level;
  if (scroll) editor.marker.scrollIntoView({ block: 'center', inline: 'nearest' });
};

// Puts the cursor at the start of a line.
editor.goToLine = (line) => {
  const position = editor.box.value.split('\n').slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0);
  editor.box.focus({ preventScroll: true });
  editor.box.setSelectionRange(position, position);
};

let typing = false;  // True while we type something ourselves, so we don't answer to our own typing.

// Types some text at the cursor. execCommand is old, but it is the only way that keeps "undo" working.
editor.type = (text) => {
  editor.box.focus();
  typing = true;
  const works = text ? document.execCommand('insertText', false, text) : document.execCommand('delete');
  typing = false;
  if (!works) {
    editor.box.setRangeText(text, editor.box.selectionStart, editor.box.selectionEnd, 'end');
    editor.box.dispatchEvent(new Event('input'));
  }
};

// Moves the chosen lines to the right, or back to the left.
function shiftLines(back) {
  const { box, language } = editor;
  const start = box.value.lastIndexOf('\n', box.selectionStart - 1) + 1;
  let end = box.value.indexOf('\n', Math.max(box.selectionEnd - 1, box.selectionStart));
  if (end < 0) end = box.value.length;
  const step = indentOf();
  const lines = box.value.slice(start, end).split('\n')
    .map((line) => (back ? line.replace(new RegExp(`^ {1,${step.length}}|^\\t`), '') : step + line)).join('\n');
  box.setSelectionRange(start, end);
  editor.type(lines);
  box.setSelectionRange(start, start + lines.length);
}

// A new line starts as far right as the line before, and one step further after a : or an open bracket.
function newLine() {
  const { box, language } = editor;
  const before = box.value.slice(0, box.selectionStart), after = box.value[box.selectionEnd];
  const line = before.slice(before.lastIndexOf('\n') + 1);
  const space = line.match(/^\s*/)[0];
  const opens = (['py', 'gd'].includes(language) ? /[:([{]\s*(#.*)?$/ : /[([{]\s*$/).test(line);
  const between = opens && after && PAIRS[line.trim().at(-1)] === after;
  editor.type('\n' + space + (opens ? indentOf() : '') + (between ? '\n' + space : ''));
  if (between) box.setSelectionRange(box.selectionStart - space.length - 1, box.selectionStart - space.length - 1);
}

// Writes the second bracket or quote for you. Returns true if it did something.
function pairUp(key) {
  const { box } = editor;
  const from = box.selectionStart, to = box.selectionEnd, next = box.value[to] || '', last = box.value[from - 1] || '';
  // The closing one is already there: just step over it.
  if (from === to && next === key && Object.values(PAIRS).includes(key)) {
    box.setSelectionRange(to + 1, to + 1);
    return true;
  }
  const close = PAIRS[key];
  if (!close) return false;
  const chosen = box.value.slice(from, to);
  const quote = key === close;
  if (!chosen && (!/^[\s)\]}>,;:]?$/.test(next) || (quote && /[\w"'`]/.test(last)))) return false;
  editor.type(key + chosen + close);
  box.setSelectionRange(from + 1, from + 1 + chosen.length);
  return true;
}

// ---------------------------------------------------------------- what the keys do

let escapePressed = false;
editor.box.addEventListener('keydown', (event) => {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
  const { box } = editor;
  if (event.key === 'Tab') {
    if (escapePressed) return;  // First Escape, then Tab: leave the editor with the keyboard.
    event.preventDefault();
    if (event.shiftKey || box.selectionStart !== box.selectionEnd) shiftLines(event.shiftKey);
    else editor.type(indentOf());
  } else if (event.key === 'Enter') {
    event.preventDefault();
    newLine();
  } else if (event.key === 'Backspace' && box.selectionStart === box.selectionEnd) {
    // Between an empty pair, take away both.
    const at = box.selectionStart;
    if (at && PAIRS[box.value[at - 1]] === box.value[at] && box.value[at]) box.setSelectionRange(at - 1, at + 1);
  } else if (event.key.length === 1 && pairUp(event.key)) {
    event.preventDefault();
  }
  escapePressed = event.key === 'Escape';
});

// iPhones and iPads turn "straight" quotes into curly ones while you type. Code only understands the straight ones.
editor.box.addEventListener('beforeinput', (event) => {
  if (typing) return;
  // Some keyboards on phones don't tell which key was pressed, only that a new line comes.
  if (event.inputType === 'insertLineBreak' && !event.isComposing) { event.preventDefault(); newLine(); return; }
  if (!event.data || event.data.length > 1 || !/[“”„‘’—]/.test(event.data)) return;
  event.preventDefault();
  editor.type(event.data.replace(/[“”„]/, '"').replace(/[‘’]/, "'").replace('—', '--'));
});

editor.box.addEventListener('input', () => {
  editor.markLine(0);
  editor.redraw();
  editor.whenChanged(editor.box.value);
});

// ---------------------------------------------------------------- the row of signs for phones

for (const button of document.querySelectorAll('#signs button')) {
  button.addEventListener('pointerdown', (event) => event.preventDefault());  // Keeps the phone's keyboard open.
  button.addEventListener('click', () => {
    const sign = button.dataset.sign || button.textContent;
    if (sign === 'tab') editor.type(indentOf());
    else editor.type(sign);
  });
}

// ---------------------------------------------------------------- #TOUCH-KEYBOARD

// On an iPad or iPhone, the keyboard on the screen lies on top of the page. This makes the editor as high as the part you can see, so the
// row of signs and Buddy stay above the keyboard. Other devices do that by themselves.
function fitAboveKeyboard() {
  const seen = window.visualViewport;
  const covered = window.innerHeight - seen.height * seen.scale;
  const isOpen = covered > 120 && document.activeElement === editor.box;
  document.body.style.height = isOpen ? `${seen.height}px` : '';
  document.body.classList.toggle('keyboard', isOpen);
  if (isOpen) window.scrollTo(0, 0);
}
if (window.visualViewport) {
  visualViewport.addEventListener('resize', fitAboveKeyboard);
  visualViewport.addEventListener('scroll', fitAboveKeyboard);
}
