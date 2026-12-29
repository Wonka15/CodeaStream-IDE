// ============================================================================
// #MAIN   Connects the buttons with everything else
// 🟢 HOW IT WORKS: the other files each know one thing. This one says what happens when you press something.
//    #TABS  #RUN-BUTTON  #PROJECT-LIST  #EXAMPLE-LIST  #MENU-BUTTONS  #SETTINGS  #START
// 🟣 BEGINNER TIP: LIVE_WAIT is how long "Live" waits after your last key, in thousandths of a second.
// 🔴 DEBUG: a button does nothing? Open the browser's console (F12). The first red line says which file and which line.
// ============================================================================
const LIVE_WAIT = 700;
const find = (name) => document.querySelector(name);

// ---------------------------------------------------------------- #TABS

// Shows one of the four files.
function openTab(tab) {
  const project = projects.now();
  project.tab = tab;
  for (const button of document.querySelectorAll('[data-tab]')) button.setAttribute('aria-pressed', button.dataset.tab === tab);
  editor.show(project.files[tab], tab);
  find('#live-choice').hidden = tab === 'py';
  projects.save();
}
for (const button of document.querySelectorAll('[data-tab]')) button.onclick = () => openTab(button.dataset.tab);

// Shows the project that is open now, with its name.
function openProject() {
  run.stop();
  run.messages.replaceChildren();
  find('#result-place').replaceChildren(find('#nothing-yet').content.cloneNode(true));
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
  clearTimeout(liveTimer);
  if (find('#live').checked && project.tab !== 'py') liveTimer = setTimeout(() => runCode(true), LIVE_WAIT);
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
  const { files, tab } = projects.now();
  buddy.say(tab === 'py' ? 'Running your Python...' : 'Running your page...', 'busy');
  if (!quiet) showSide('result');
  run.start(files, tab);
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

// ---------------------------------------------------------------- #EXAMPLE-LIST

find('#example-list').append(...EXAMPLES.map((example) => {
  const line = document.createElement('li');
  line.append(listButton(example.name, example.about, () => {
    projects.add({ ...example, files: { ...example.files } });
    closeAll();
    openProject();
    buddy.say('This is your own copy. Press Run, then change something and run it again.', 'idle');
  }));
  return line;
}));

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

const settings = { theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', size: 16, live: false };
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
  let hello = 'Hi, I’m Buddy! Press Run. If something breaks, I’ll tell you what to look at.';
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
  if (!projects.id) projects.add(EXAMPLES[0]);
  openProject();
  buddy.say(hello, 'idle');
}
addEventListener('hashchange', () => { if (location.hash.startsWith('#code=')) { saveNow(); start(); } });
start();
