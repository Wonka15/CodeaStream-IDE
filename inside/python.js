// ============================================================================
// #INSIDE-PYTHON   Works inside the Result window when you run Python
// 🟢 HOW IT WORKS: vendor/skulpt.min.js is a Python that lives in the browser. This file connects it with the screen in console.js, and
//    gives the turtle a place to draw.
// 🟣 BEGINNER TIP: change TURTLE_SIZE for a bigger drawing. Then change 400px for #turtle in console.css too.
// 🔴 DEBUG: a Python feature is missing? Skulpt knows the Python that beginners use, not all of it. No match, no :=, no numpy.
// ============================================================================
const TURTLE_SIZE = 400;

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
    send('done', screenPlace.textContent.trim() || document.querySelector('#turtle canvas') ? '' : 'silent', { output: screenPlace.textContent });
  } catch (problem) {
    showWaiting();
    if (problem.tp$name === 'SystemExit') return send('done');
    const place = (problem.traceback || []).find((step) => step.filename === 'main.py');
    send('crash', String(problem).replace(/ on line \d+$/, ''), { line: place ? place.lineno : 0, file: 'py' });
  }
}
