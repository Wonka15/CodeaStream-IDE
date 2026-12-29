// ============================================================================
// #INSIDE-C   Works inside the Result window when you run C
// 🟢 HOW IT WORKS: c-engine.js does the hard work. This file connects it with the screen in console.js.
// 🔴 DEBUG: the program stops with a mistake? The words come from fail() and crash() in c-engine.js.
// ============================================================================
async function runC(code) {
  try {
    const result = await CEngine.run(code, {
      print,
      ask: () => ask(''),
    });
    showWaiting();
    if (result) send('log', `The program ended with the number ${result}.`);
    send('done', screenPlace.textContent.trim() ? '' : 'silent', { output: screenPlace.textContent });
  } catch (problem) {
    showWaiting();
    send('crash', problem.message, { line: problem.line || 0, file: 'c', plain: problem instanceof CEngine.CError });
  }
}
