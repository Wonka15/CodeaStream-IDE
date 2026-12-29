// ============================================================================
// #INSIDE-PYTHON   Works inside the Result window when you run Python
// 🟢 HOW IT WORKS: vendor/skulpt.min.js is a Python that lives in the browser. This file gives it a screen to print on, a box to ask
//    questions in, and a place for the turtle to draw.
// 🟣 BEGINNER TIP: change TURTLE_SIZE for a bigger drawing.
// 🔴 DEBUG: a Python feature is missing? Skulpt knows the Python that beginners use, not all of it. No match, no :=, no numpy.
// ============================================================================
const TURTLE_SIZE = 400;
const KEEP_LETTERS = 60000;  // Older printed text disappears, so an endless loop cannot fill the memory.

const screenPlace = document.querySelector('#screen');
let waiting = '';  // Printed text that is not on the screen yet.

// Sends a message to the editor.
function send(kind, text = '', more = {}) {
  parent.postMessage({ from: 'codestream', kind, text, ...more }, '*');
}

// print() ends up here. Text is collected and shown together once per picture, which is much faster.
function print(text) {
  if (!waiting) requestAnimationFrame(showWaiting);
  waiting = (waiting + text).slice(-KEEP_LETTERS);
}

// Puts the collected text on the screen.
function showWaiting() {
  if (!waiting) return;
  screenPlace.append(waiting);
  waiting = '';
  if (screenPlace.textContent.length > KEEP_LETTERS * 2 && !screenPlace.querySelector('form')) {
    screenPlace.textContent = screenPlace.textContent.slice(-KEEP_LETTERS);
  }
  scrollTo(0, document.body.scrollHeight);
}

// input() ends up here. It shows a box, and Python waits until you press Enter.
function ask(question) {
  showWaiting();
  return new Promise((answerIs) => {
    const form = document.createElement('form');
    const box = document.createElement('input');
    const button = document.createElement('button');
    box.setAttribute('aria-label', question || 'Your answer');
    box.autocomplete = 'off';
    box.setAttribute('autocapitalize', 'off');
    button.textContent = 'Enter';
    form.append(question, box, button);
    screenPlace.append(form);
    box.focus();
    scrollTo(0, document.body.scrollHeight);
    form.onsubmit = (event) => {
      event.preventDefault();
      form.replaceWith(`${question}${box.value}\n`);
      answerIs(box.value);
    };
  });
}

// Python asks for its own library files here, for example when you write "import random".
function readLibrary(name) {
  const file = Sk.builtinFiles.files[name];
  if (file === undefined) throw new Error(`File not found: ${name}`);
  return file;
}

// Runs the code, and tells the editor how it went.
async function runPython(code) {
  Sk.configure({
    output: print,
    read: readLibrary,
    inputfun: ask,
    inputfunTakesPrompt: true,
    __future__: Sk.python3,
    yieldLimit: 100,  // Take a tiny break ten times a second, so the Stop button always works.
  });
  Sk.TurtleGraphics = { target: 'turtle', width: TURTLE_SIZE, height: TURTLE_SIZE };
  try {
    await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('main', false, code, true));
    showWaiting();
    send('done', screenPlace.textContent.trim() || document.querySelector('#turtle canvas') ? '' : 'silent');
  } catch (problem) {
    showWaiting();
    if (problem.tp$name === 'SystemExit') return send('done');
    const place = (problem.traceback || []).find((step) => step.filename === 'main.py');
    send('crash', String(problem).replace(/ on line \d+$/, ''), { line: place ? place.lineno : 0, file: 'py' });
  }
}
