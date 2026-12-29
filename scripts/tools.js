// ============================================================================
// #TOOLS   Small helpers that many files use
// 🟢 HOW IT WORKS: this file comes first, so everything after it can use these.
// ============================================================================
const find = (name) => document.querySelector(name);
const closeAll = () => document.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close());

// Makes one piece of the page: which tag, which words, and which class for style.css.
function make(tag, words = '', className = '') {
  const piece = document.createElement(tag);
  if (tag === 'button') piece.type = 'button';
  if (words) piece.textContent = words;
  if (className) piece.className = className;
  return piece;
}

// Makes a button that does something.
function makeButton(words, whenPressed, className = '') {
  const button = make('button', words, className);
  button.onclick = whenPressed;
  return button;
}

// Makes one big button for a list: a title with some words under it.
function listButton(title, words, whenPressed) {
  const button = makeButton('', whenPressed, 'row');
  button.append(make('strong', title), make('span', words));
  return button;
}

// Makes a link that opens in a new tab.
function makeLink(words, address, className = '') {
  const link = make('a', words, className);
  link.href = address;
  link.target = '_blank';
  link.rel = 'noopener';
  return link;
}

// Copies words, so you can paste them somewhere else. Gives back if it worked.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// Saves words as a file on your device.
function saveFile(name, words, type = 'text/plain') {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([words], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
