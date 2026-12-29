// ============================================================================
// #INSIDE-PROCESSING   Works inside the Result window when you run Processing
// 🟢 HOW IT WORKS: vendor/processing.min.js turns your sketch into JavaScript and draws on the canvas. println goes to console.js.
// 🔴 DEBUG: only the first picture shows? Something in draw() broke. The message is under "Messages".
// ============================================================================
function runProcessing(code) {
  // Processing.js cleans up once when the page is ready, and would stop our sketch. So wait for that first.
  if (document.readyState !== 'complete') { addEventListener('load', () => runProcessing(code)); return; }
  const canvas = document.querySelector('#sketch');
  // println and print write on our own screen.
  const words = (things) => things.map((one) => (one === undefined ? 'null' : String(one))).join(' ');
  Processing.logger = { log: (...things) => print(`${words(things)}\n`), println: (...things) => print(`${words(things)}\n`), print: (...things) => print(words(things)) };
  let sketch, broken = false;

  // Tells the editor once, and stops the sketch.
  function stop(problem) {
    if (broken) return;
    broken = true;
    try { sketch?.noLoop(); } catch { /* It never started. */ }
    const words = String(problem?.message || problem);
    send('crash', words === 'Script error.' ? 'Something broke while the sketch was running.' : words, { line: 0, file: 'pde' });
  }
  // Mistakes in mousePressed() and the others arrive here.
  addEventListener('error', (event) => stop(event.error || event.message));

  try {
    const compiled = Processing.compile(code);
    sketch = new Processing(canvas, compiled);
    // Mistakes in draw() would arrive without any words, because the browser hides them. Catching them here keeps the words.
    const redraw = sketch.redraw;
    sketch.redraw = () => { try { redraw(); } catch (problem) { stop(problem); } };
    canvas.focus();
    setTimeout(() => { if (!broken) send('done', '', { output: screenPlace.textContent }); }, 150);
  } catch (problem) {
    stop(problem);
  }
}
