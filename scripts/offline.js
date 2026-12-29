// ============================================================================
// #OFFLINE   Works without internet
// 🟢 HOW IT WORKS: sw.js (a "service worker") keeps a copy of the whole editor in your browser. With internet you always get the newest
//    version, without internet you get the copy. As an app on your home screen it opens like any other app.
// 🟣 BEGINNER TIP: on an iPhone or iPad, add it to the home screen first, and then start working. The app keeps its own projects.
// 🔴 DEBUG: the page still shows an old version? Close every tab with the editor and open it again, with internet.
// ============================================================================
let installNow = null;  // The browser gives us this when it can install the page as an app.
addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); installNow = event; });

// Starts the helper that keeps the copy. It only works on https and on localhost.
const offlineReady = 'serviceWorker' in navigator && location.protocol.startsWith('http')
  ? navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => true, () => false)
  : Promise.resolve(false);

// Asks the browser not to clean up our projects and packs by itself.
function keepStorage() {
  navigator.storage?.persist?.().catch(() => {});
}

// Fills the "Take it offline" window.
async function openOffline() {
  const state = find('#offline-state'), install = find('#install'), isApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  state.textContent = 'Looking...';
  install.hidden = !installNow;
  find('#offline-app').hidden = isApp;
  find('#offline-packs').textContent = 'Get all packs';
  find('#offline').showModal();
  keepStorage();
  // The app for Mac and Windows has everything inside already.
  if (window.desktop) {
    find('#offline-app').hidden = true;
    state.textContent = 'Ready. This is the app, so everything is already on your computer. Only links and AI chats need internet.';
    return;
  }
  // The copy is complete when sw.js says how many files it has.
  const ready = await offlineReady;
  const count = ready ? await countCopies() : 0;
  state.textContent = !ready ? 'This browser can’t keep a copy here. You can still download the whole editor from GitHub.'
    : count.missing ? `Nearly. ${count.missing} files are missing. Open this window again with internet.`
      : 'Ready. You can switch off the internet, and everything still works, except links and AI chats.';
}

// Asks sw.js which files it has. The missing ones are loaded again.
function countCopies() {
  return new Promise((answer) => {
    const line = new MessageChannel();
    line.port1.onmessage = (event) => answer(event.data);
    navigator.serviceWorker.controller || navigator.serviceWorker.ready.then((ready) => ready.active.postMessage('count', [line.port2]));
    navigator.serviceWorker.controller?.postMessage('count', [line.port2]);
    setTimeout(() => answer({ missing: 0 }), 8000);
  });
}

find('#install').onclick = async () => {
  installNow.prompt();
  await installNow.userChoice;
  installNow = null;
  find('#install').hidden = true;
};

// Loads every pack at once. All of them together are smaller than one photo.
find('#offline-packs').onclick = async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const all = await (await fetch('packs/list.json', { cache: 'no-cache' })).json();
    for (const one of all) if (!packs.mine[one.id]) await packs.get(one.id);
    button.textContent = `You have all ${all.length} packs`;
  } catch (problem) {
    button.textContent = navigator.onLine ? problem.message : 'No internet right now';
  }
  button.disabled = false;
};

// ---------------------------------------------------------------- #BACKUP

// Saves all projects and packs into one file.
find('#backup').onclick = () => {
  saveNow();
  saveFile('codestream-backup.json', JSON.stringify({ backup: 1, projects: Object.values(projects.all), packs: Object.values(packs.mine), done: packs.done }), 'application/json');
  closeAll();
  buddy.say('Saved everything into codestream-backup.json. To bring it back, use Menu, Open a file.', 'happy');
};

// Opens a .json file: a backup, or a pack. Nothing you have is overwritten. Gives back what Buddy should say.
function openJson(text) {
  const some = JSON.parse(text);
  if (!some?.backup) {
    const pack = packs.add(some);
    return `Got the pack “${pack.name}”. You find it under Learn, Practice.`;
  }
  const same = (a, b) => a.name === b.name && JSON.stringify(a.files) === JSON.stringify(b.files);
  const fresh = (some.projects || []).slice(0, 500).map(cleanProject).filter((one) => !Object.values(projects.all).some((mine) => same(mine, one)));
  const { id } = projects;
  for (const project of fresh) projects.add(project);
  if (id) { projects.id = id; projects.save(); }
  for (const pack of (some.packs || []).slice(0, 200)) packs.add(pack);
  for (const key of Object.keys(some.done || {})) packs.done[key] = 1;
  packs.save();
  return `Your backup is back: ${fresh.length} project${fresh.length === 1 ? '' : 's'} added.`;
}
