// ============================================================================
// #INSIDE-CONSOLE   The screen inside the Result window, for Python, C and Processing
// 🟢 HOW IT WORKS: print() puts words on the screen, ask() shows a box and waits for your answer, send() tells the editor something.
// 🔴 DEBUG: nothing arrives in the editor? Look at listen() in scripts/run.js. It is the other end of this line.
// ============================================================================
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
