// ============================================================================
// #INSIDE-PAGE   Works inside the Result window when you run a web page
// 🟢 HOW IT WORKS: the Result window is a closed box. Code in it cannot touch your saved projects. This little helper is the only
//    messenger: it sends every console.log and every error out to the editor.
// 🔴 DEBUG: nothing arrives under "Messages"? Look at listen() in scripts/run.js. It is the other end of this line.
// ============================================================================
const CodeStream = (() => {
  let sent = 0;
  let inScript = false;  // True while script.js runs for the first time.

  // Sends one message to the editor. After 500 it stops, so an endless loop cannot flood you.
  function send(kind, text, more = {}) {
    if (++sent > 500) return;
    if (sent === 500) { kind = 'warn'; text = 'Too many messages. The rest is hidden.'; }
    parent.postMessage({ from: 'codestream', kind, text, ...more }, '*');
  }

  // Turns anything into words: a list or an object becomes readable text.
  function toWords(thing) {
    if (typeof thing === 'string') return thing;
    if (thing instanceof Error) return `${thing.name}: ${thing.message}`;
    if (thing instanceof Element) return `<${thing.tagName.toLowerCase()}>`;
    try {
      return typeof thing === 'object' && thing ? JSON.stringify(thing, null, 1) : String(thing);
    } catch {
      return String(thing);
    }
  }

  // console.log and its friends still work as usual, and also send a copy.
  for (const [name, kind] of [['log', 'log'], ['info', 'log'], ['warn', 'warn'], ['error', 'error']]) {
    const original = console[name].bind(console);
    console[name] = (...things) => {
      original(...things);
      send(kind, things.map(toWords).join(' '));
    };
  }

  // The Mac and Windows app has no prompt() of its own. It brings a small window for it.
  if (window.desktop) window.prompt = (question = '', answer = '') => window.desktop.ask(question, answer);

  window.addEventListener('error', (event) => {
    if (!event.message) return;
    const words = event.message.replace(/Failed to execute '\w+' on '\w+': /, '');
    send('crash', words, { line: event.lineno, file: inScript || event.filename.endsWith('script.js') ? 'js' : 'html' });
  });
  window.addEventListener('unhandledrejection', (event) => send('crash', toWords(event.reason)));

  // Puts style.css into the page.
  function addStyle(css) {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
  }

  // Runs script.js. The last line gives it its name, so errors can say which file they are from.
  function addScript(js) {
    const script = document.createElement('script');
    script.textContent = js + '\n//# sourceURL=script.js';
    inScript = true;
    document.currentScript.after(script);
    inScript = false;
  }

  window.addEventListener('load', () => send('done', ''));
  return { addStyle, addScript };
})();
