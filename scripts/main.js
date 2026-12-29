// ============================================================================
// #MAIN   Connects the buttons with everything else
// 🟢 HOW IT WORKS: the other files each know one thing. This one says what happens when you press something.
//    #TABS  #CHECK-BAR  #RUN-BUTTON  #PROJECT-LIST  #LEARN  #ASK-AI  #MENU-BUTTONS  #SETTINGS  #START
// 🟣 BEGINNER TIP: CHECK_WAIT is how long the checker waits after your last key, in thousandths of a second. LIVE_WAIT is how long "Live" waits.
// 🔴 DEBUG: a button does nothing? Open the browser's console (F12). The first red line says which file and which line.
// ============================================================================
const CHECK_WAIT = 600;
const LIVE_WAIT = 900;
const find = (name) => document.querySelector(name);

// ---------------------------------------------------------------- #TABS

// Makes one button for each language.
document.querySelector('.tabs').prepend(...Object.values(LANGUAGES).map(({ id, name }) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.tab = id;
  button.textContent = name;
  button.onclick = () => openTab(id);
  return button;
}));

// Switches to another language: its file, its colors, its checker and its lessons.
function openTab(tab) {
  const project = projects.now(), language = LANGUAGES[tab];
  // The old result belongs to another language. HTML, CSS and JavaScript share theirs.
  if (language.runs === 'away' ? project.tab !== tab : LANGUAGES[project.tab].runs !== language.runs) clearResult();
  project.tab = tab;
  for (const button of document.querySelectorAll('[data-tab]')) {
    button.setAttribute('aria-pressed', button.dataset.tab === tab);
    if (button.dataset.tab === tab) button.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  editor.show(project.files[tab], tab);
  editor.box.placeholder = `Write your ${language.name} here. For ideas, press Learn.`;
  find('#file').textContent = language.file;
  find('#live-choice').hidden = language.runs !== 'web';
  find('#run').textContent = language.runs === 'away' ? 'Check & run' : 'Run';
  projects.save();
  checkNow();
}

// Empties the Result window.
function clearResult() {
  run.stop();
  run.lastMessage = '';
  run.messages.replaceChildren();
  find('#result-place').replaceChildren(find('#nothing-yet').content.cloneNode(true));
}

// Shows the project that is open now, with its name.
function openProject() {
  clearResult();
  find('#name').value = projects.now().name;
  openTab(projects.now().tab);
  showSide('code');
}

// On a phone, only the code or the result fits on the screen.
function showSide(side) {
  document.body.dataset.side = side;
  for (const button of document.querySelectorAll('[data-show]')) button.setAttribute('aria-pressed', button.dataset.show === side);
}
for (const button of document.querySelectorAll('[data-show]')) button.onclick = () => showSide(button.dataset.show);

// Opens the file with a mistake and marks the line.
function openFileAt(file, line) {
  if (projects.now().tab !== file) openTab(file);
  editor.markLine(line);
}

// ---------------------------------------------------------------- #CHECK-BAR

// Some checkers need a big helper file. This loads it once, when you open the language for the first time.
const loaded = {};
function loadNeeds(id) {
  return Promise.all((LANGUAGES[id].needs || []).map((file) => (loaded[file] ||= new Promise((ready) => {
    const script = document.createElement('script');
    script.src = file;
    script.onload = ready;
    script.onerror = () => { delete loaded[file]; ready(); };
    document.head.append(script);
  }))));
}

// Checks the open file and shows the result under the editor.
let checkTimer, notes = [];
async function checkNow() {
  clearTimeout(checkTimer);
  const { tab, files } = projects.now(), code = files[tab];
  await loadNeeds(tab);
  // You may have typed or switched while it was loading. Then a newer check is on its way.
  if (projects.now().tab !== tab || projects.now().files[tab] !== code) return;
  notes = checkFile(tab, files);
  const bar = find('#check'), wrong = notes.filter((note) => note.level === 'mistake').length;
  const { name, runs } = LANGUAGES[tab];
  bar.dataset.state = !code.trim() ? 'empty' : wrong ? 'mistake' : notes.length ? 'tip' : 'clean';
  const words = document.createElement('strong');
  words.textContent = { empty: `Nothing written yet`, mistake: `${wrong} to fix`, tip: `${name} looks clean. ${notes.length} tip${notes.length > 1 ? 's' : ''}`, clean: runs === 'away' ? 'Nothing found' : `${name} looks clean` }[bar.dataset.state];
  bar.replaceChildren(words, ...notes.map((note) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.level = note.level;
    button.textContent = `Line ${note.line}: ${note.words}`;
    button.onclick = () => { editor.goToLine(note.line); editor.markLine(note.line, note); };
    return button;
  }));
  if (notes.length) editor.markLine(notes[0].line, { level: notes[0].level, scroll: false });
}

// Buddy's "Go to line" button.
function showLine(line) {
  showSide('code');
  editor.markLine(line);
  editor.goToLine(line);
}

// ---------------------------------------------------------------- saving while you type

let saveTimer, liveTimer;
editor.whenChanged = (code) => {
  const project = projects.now();
  project.files[project.tab] = code;
  project.changed = Date.now();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 400);
  clearTimeout(checkTimer);
  checkTimer = setTimeout(checkNow, CHECK_WAIT);
  clearTimeout(liveTimer);
  if (find('#live').checked && LANGUAGES[project.tab].runs === 'web') liveTimer = setTimeout(() => runCode(true), LIVE_WAIT);
};

// Saves, and warns once if the browser refuses.
let warned = false;
function saveNow() {
  clearTimeout(saveTimer);
  if (projects.save() || warned) return;
  warned = true;
  buddy.say('Careful: this browser won’t let me save. Maybe it is a private window, or it is full. Use Menu, Download to keep your code.', 'oops');
}
addEventListener('pagehide', saveNow);
find('#name').oninput = (event) => {
  projects.now().name = event.target.value || 'My project';
  saveNow();
};

// ---------------------------------------------------------------- #RUN-BUTTON

// Saves first, then runs. "quiet" is for Live: it does not switch to the result on a phone.
function runCode(quiet = false) {
  clearTimeout(liveTimer);
  saveNow();
  editor.markLine(0);
  const { files, tab } = projects.now(), { name, runs } = LANGUAGES[tab];
  if (!quiet) showSide('result');
  if (runs === 'away') return runAway(files[tab], tab);
  buddy.say(runs === 'web' ? 'Running your page...' : `Running your ${name}...`, 'busy');
  run.start(files, tab);
}
// Swift, GDScript and Rust: check here, then run on another website.
function runAway(code, tab) {
  if (!code.trim()) { showSide('code'); return buddy.say('There is nothing to run yet. For ideas, press Learn.', 'idle'); }
  checkNow();
  run.away(code, tab);
  const wrong = checkFile(tab, projects.now().files).find((note) => note.level === 'mistake');
  if (wrong) buddy.say(wrong.words, 'oops', wrong.line);
  else buddy.say(`I found no mistakes. A real ${LANGUAGES[tab].name} compiler is even stricter, so try it there too.`, 'happy');
}
find('#run').onclick = () => runCode();
find('#stop').onclick = () => {
  run.stop();
  buddy.say('Stopped.', 'idle');
};
addEventListener('keydown', (event) => {
  if (!event.ctrlKey && !event.metaKey) return;
  if (event.key === 'Enter') { event.preventDefault(); runCode(); }
  if (event.key === 's') { event.preventDefault(); saveNow(); if (projects.canSave) buddy.say('Saved. I also do that by myself while you type.', 'happy'); }
});

// ---------------------------------------------------------------- windows that open over the page

for (const button of document.querySelectorAll('[data-open]')) {
  button.onclick = () => {
    if (button.dataset.open === 'projects') listProjects();
    if (button.dataset.open === 'learn') listLessons();
    if (button.dataset.open === 'ai') openAi();
    find(`#${button.dataset.open}`).showModal();
  };
}
for (const dialog of document.querySelectorAll('dialog')) {
  // A click beside the window closes it.
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
}
const closeAll = () => document.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close());

// Makes one big button for a list: a title with some words under it.
function listButton(title, words, whenPressed) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'row';
  const strong = document.createElement('strong');
  const small = document.createElement('span');
  strong.textContent = title;
  small.textContent = words;
  button.append(strong, small);
  button.onclick = whenPressed;
  return button;
}

// ---------------------------------------------------------------- #PROJECT-LIST

// Fills the list of projects, the newest first.
function listProjects() {
  find('#project-list').replaceChildren(...projects.newestFirst().map(([id, project]) => {
    const line = document.createElement('li');
    const when = new Date(project.changed).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    const open = listButton(project.name, id === projects.id ? `Open now · ${when}` : when, () => {
      projects.id = id;
      closeAll();
      openProject();
    });
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'small';
    remove.textContent = 'Delete';
    remove.setAttribute('aria-label', `Delete ${project.name}`);
    // The first press asks, the second one deletes.
    remove.onclick = () => {
      if (remove.dataset.sure) return deleteProject(id);
      remove.dataset.sure = 'yes';
      remove.textContent = 'Really delete?';
    };
    line.append(open, remove);
    return line;
  }));
}

// Deletes a project and shows another one.
function deleteProject(id) {
  const wasOpen = id === projects.id;
  projects.remove(id);
  if (!projects.id) projects.add(STARTER);
  if (wasOpen) openProject();
  listProjects();
}

find('#new').onclick = () => {
  projects.add(STARTER);
  closeAll();
  openProject();
  find('#name').select();
};

// ---------------------------------------------------------------- #LEARN

// Fills the window with lessons and examples for the open language. The lesson you had open stays open in the next language, so you can
// compare how each one does the same thing.
let openLesson = 'show';
function listLessons() {
  const { id, name, about, learn, runs } = LANGUAGES[projects.now().tab];
  find('#learn-title').textContent = `Learn ${name}`;
  find('#learn-about').textContent = about;
  find('#lesson-list').replaceChildren(...learn.map(([topic, title, words, code]) => {
    const lesson = document.createElement('details'), summary = document.createElement('summary');
    const text = document.createElement('p'), box = document.createElement('pre'), button = document.createElement('button');
    summary.textContent = title;
    text.textContent = words;
    box.innerHTML = colorCode(code, id);
    button.type = 'button';
    button.textContent = 'Put it in my code';
    button.onclick = () => { closeAll(); showSide('code'); insertLesson(code); };
    lesson.append(summary, text, box, button);
    lesson.name = 'lesson';
    lesson.open = topic === openLesson;
    lesson.ontoggle = () => { if (lesson.open) openLesson = topic; };
    return lesson;
  }));
  const fits = (example) => example.tab === id || (runs === 'web' && LANGUAGES[example.tab].runs === 'web');
  find('#example-list').replaceChildren(...EXAMPLES.filter(fits).map((example) => {
    const line = document.createElement('li');
    line.append(listButton(example.name, example.about, () => {
      projects.add(example);
      closeAll();
      openProject();
      buddy.say('This is your own copy. Press Run, then change something and run it again.', 'idle');
    }));
    return line;
  }));
}

// Puts a lesson where the cursor is, on its own lines, and as far to the right as the line there.
function insertLesson(code) {
  const { box } = editor, before = box.value.slice(0, box.selectionStart);
  const line = before.slice(before.lastIndexOf('\n') + 1), space = line.match(/^\s*/)[0];
  editor.type(`${line.trim() ? `\n${space}` : ''}${code.replace(/\n(?=.)/g, `\n${space}`)}\n`);
  buddy.say('There it is. To take it out again, undo with Ctrl + Z.', 'idle');
}

// ---------------------------------------------------------------- #ASK-AI

const wishNow = () => ({ wish: find('[name="wish"]:checked').value, own: find('#own-question').value, hint: find('#hint').checked });

// Writes the question fresh each time something changes.
const writeQuestion = () => { find('#question').value = makeQuestion(wishNow()); };
function openAi() {
  find('#ai-title').textContent = `Ask an AI about your ${LANGUAGES[projects.now().tab].name}`;
  find('#ai-words').textContent = '';
  writeQuestion();
}
find('#ai-wishes').oninput = writeQuestion;

// The three free chats: copy the question first, and then the link opens by itself.
for (const link of document.querySelectorAll('[data-chat]')) {
  link.onclick = async () => {
    const works = await copyText(find('#question').value);
    find('#ai-words').textContent = works ? 'Copied! Paste it into the chat. Then copy the answer and come back here.' : 'Copy the question yourself: tap into the box, choose all, copy.';
    if (!works) find('#question-box').open = true;
  };
}

// Puts code from an answer into the open file. Undo brings the old code back.
function useCode(code) {
  closeAll();
  showSide('code');
  editor.box.focus();
  editor.box.select();
  editor.type(code);
  buddy.say('Your file has the new code. Read what changed! Ctrl + Z brings the old one back.', 'happy');
}
find('#answer').oninput = (event) => showAnswer(event.target.value, find('#answer-place'), useCode);

// Your own model. The key is only kept while this page is open. It is never saved.
find('#connect').onsubmit = async (event) => {
  event.preventDefault();
  const button = find('#send');
  settings.ai = { address: find('#ai-address').value, model: find('#ai-model').value };
  useSettings();
  button.disabled = true;
  find('#ai-words').textContent = 'Thinking. This can take a minute...';
  try {
    const answer = await askModel({ ...settings.ai, key: find('#ai-key').value.trim() }, find('#question').value);
    find('#ai-words').textContent = '';
    showAnswer(answer, find('#answer-place'), useCode);
    find('#answer-place').scrollIntoView({ block: 'nearest' });
  } catch (problem) {
    find('#ai-words').textContent = problem.message;
  }
  button.disabled = false;
};

// ---------------------------------------------------------------- #MENU-BUTTONS

find('#open-file').onchange = async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  closeAll();
  if (!file) return;
  try {
    projects.add(await openFile(file));
    openProject();
    buddy.say(`Opened ${file.name} as a new project.`, 'happy');
  } catch (problem) {
    buddy.say(problem.message, 'oops');
  }
};

find('#download').onclick = () => {
  closeAll();
  buddy.say(`Downloaded as ${downloadProject(projects.now())}.`, 'happy');
};

find('#tidy').onclick = () => {
  const { tab } = projects.now(), old = editor.box.value, neat = tidy(old, tab);
  closeAll();
  showSide('code');
  if (neat === old) return buddy.say('It is already tidy.', 'happy');
  editor.box.focus();
  editor.box.select();
  editor.type(neat);
  buddy.say('Tidied up the spaces and empty lines. Ctrl + Z brings the old version back.', 'happy');
};

find('#share').onclick = async () => {
  const place = find('#share-link');
  try {
    place.value = await makeShareLink(projects.now());
  } catch {
    closeAll();
    return buddy.say('This browser is too old to make a link. Use Download instead.', 'oops');
  }
  find('#share-place').hidden = false;
  place.select();
  try {
    await navigator.clipboard.writeText(place.value);
    find('#share-words').textContent = 'Copied! Anyone with this link gets a copy of your code.';
  } catch {
    find('#share-words').textContent = 'Copy this link. Anyone who has it gets a copy of your code.';
  }
};
find('#menu').addEventListener('close', () => { find('#share-place').hidden = true; });

// ---------------------------------------------------------------- #SETTINGS

const settings = { theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', size: 16, live: false, ai: { address: 'http://localhost:11434/v1', model: '' } };
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('codestream-settings')));
} catch {
  // Nothing saved yet, or saving is not allowed. The usual settings are fine.
}

// Uses the settings and remembers them.
function useSettings() {
  settings.size = Math.min(28, Math.max(12, Number(settings.size) || 16));
  document.documentElement.dataset.theme = settings.theme === 'dark' ? 'dark' : 'light';
  document.documentElement.style.setProperty('--code-size', `${settings.size}px`);
  find('#theme').textContent = settings.theme === 'dark' ? 'Use light colors' : 'Use dark colors';
  find('#live').checked = settings.live;
  find('#ai-address').value = settings.ai?.address || '';
  find('#ai-model').value = settings.ai?.model || '';
  try {
    localStorage.setItem('codestream-settings', JSON.stringify(settings));
  } catch {
    // saveNow() already warns about this.
  }
}
find('#theme').onclick = () => { settings.theme = settings.theme === 'dark' ? 'light' : 'dark'; useSettings(); };
find('#bigger').onclick = () => { settings.size += 2; useSettings(); };
find('#smaller').onclick = () => { settings.size -= 2; useSettings(); };
find('#live').onchange = (event) => { settings.live = event.target.checked; useSettings(); if (settings.live) runCode(true); };

// ---------------------------------------------------------------- #START

// Opens a shared project from the link, or the project from last time, or the first example.
async function start() {
  useSettings();
  projects.load();
  let hello = 'Hi, I’m Buddy! Choose a language, write, and I check it while you type. For ideas, press Learn.';
  let shared = null;
  try {
    shared = await readShareLink();
  } catch {
    hello = 'This link is broken. Maybe a piece at the end is missing.';
  }
  if (location.hash.startsWith('#code=')) history.replaceState(null, '', location.pathname + location.search);
  if (shared) {
    projects.add({ ...shared, changed: Date.now() });
    hello = 'Somebody shared this with you. It is your own copy now. Read it before you press Run.';
  }
  if (!projects.id) projects.add(STARTER);
  openProject();
  buddy.say(hello, 'idle');
}
addEventListener('hashchange', () => { if (location.hash.startsWith('#code=')) { saveNow(); start(); } });
start();
