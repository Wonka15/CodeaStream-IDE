// ============================================================================
// #SAVING  #SHARING  #FILES   Your projects
// 🟢 HOW IT WORKS: every project has one file for each language. They are saved in your browser's own memory (localStorage)
//    while you type. Nothing is sent to the internet.
// 🟣 BEGINNER TIP: a share link holds the whole project inside the link itself. That is why it is so long.
// 🔴 DEBUG: projects are gone? They live in one browser on one device. Clearing the browser's website data deletes them, and a private
//    window forgets them. Use Menu > Download for anything important.
// ============================================================================
const STORE = 'codestream-projects';
const FILES = Object.keys(LANGUAGES);

const projects = { all: {}, id: '', canSave: true };

// The project that is open right now.
projects.now = () => projects.all[projects.id];

// Reads everything that was saved last time.
projects.load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE)) || {};
    for (const [id, project] of Object.entries(saved.all || {})) projects.all[id] = cleanProject(project);
    projects.id = projects.all[saved.id] ? saved.id : Object.keys(projects.all)[0] || '';
  } catch (problem) {
    console.warn('Could not read the saved projects:', problem);
  }
};

// Saves everything. Tells you if the browser does not allow it.
projects.save = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify({ id: projects.id, all: projects.all }));
    projects.canSave = true;
  } catch {
    projects.canSave = false;
  }
  return projects.canSave;
};

// Makes a new project and opens it.
projects.add = (project) => {
  const id = `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  projects.all[id] = cleanProject(project);
  projects.id = id;
  projects.save();
};

// Deletes a project. If it was the last one, there is nothing left, and main.js makes a new one.
projects.remove = (id) => {
  delete projects.all[id];
  if (projects.id === id) projects.id = projects.newestFirst()[0]?.[0] || '';
  projects.save();
};

projects.newestFirst = () => Object.entries(projects.all).sort((a, b) => b[1].changed - a[1].changed);

// Makes sure a project has all its parts, whatever came in. Links from other people pass through here too.
function cleanProject(project) {
  const clean = { name: String(project.name || 'My project').slice(0, 60), changed: Number(project.changed) || Date.now(), files: {} };
  for (const file of FILES) clean.files[file] = String(project.files?.[file] ?? '');
  clean.tab = FILES.includes(project.tab) ? project.tab : 'py';
  // A project can belong to a task from a learning pack.
  if (typeof project.task?.pack === 'string' && Number.isInteger(project.task.number)) clean.task = { pack: project.task.pack.slice(0, 60), number: project.task.number };
  return clean;
}

// ---------------------------------------------------------------- #SHARING

// Packs a project into a link. Everything after the # stays in the browser: it is never sent to a server.
async function makeShareLink(project) {
  const text = JSON.stringify({ name: project.name, tab: project.tab, files: project.files });
  const small = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await new Response(small).arrayBuffer());
  let letters = '';
  for (const byte of bytes) letters += String.fromCharCode(byte);
  return `${location.href.split('#')[0]}#code=${btoa(letters).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}

// Unpacks a project from a link. Gives back nothing if there is no project in it.
async function readShareLink() {
  const found = location.hash.match(/^#code=([\w-]+)$/);
  if (!found) return null;
  const letters = atob(found[1].replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(letters, (letter) => letter.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const decoder = new TextDecoder();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    if (text.length > 2e6) throw new Error('This project is too big.');
  }
  return cleanProject(JSON.parse(text));
}

// ---------------------------------------------------------------- #FILES

// Saves a file to your device. A web page becomes one .html file with everything in it.
function downloadProject(project) {
  const { runs, file } = LANGUAGES[project.tab];
  const ending = runs === 'web' ? '.html' : file.slice(file.lastIndexOf('.'));
  const name = project.name.trim().replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '-') || 'my-project';
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([runs === 'web' ? joinPage(project.files) : project.files[project.tab]], { type: 'text/plain' }));
  link.download = name + ending;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  return link.download;
}

// Turns a file from your device into a new project, so it never overwrites anything.
async function openFile(file) {
  if (file.size > 1e6) throw new Error('This file is too big. The most is 1 MB.');
  const ending = file.name.split('.').pop().toLowerCase();
  const kind = { htm: 'html', txt: 'py', h: 'c', java: 'pde' }[ending] || (LANGUAGES[ending] && ending);
  if (!kind) throw new Error('I can open .py, .js, .html, .css, .c, .pde, .swift, .gd and .rs files.');
  return { name: file.name.replace(/\.\w+$/, ''), tab: kind, files: { [kind]: await file.text() } };
}
