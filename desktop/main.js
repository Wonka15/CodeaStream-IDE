// ============================================================================
// #DESKTOP   The app for Mac and Windows
// 🟢 HOW IT WORKS: this opens one window and shows the same editor in it that runs on the website. All its files are inside the app, so
//    it needs no internet at all. Electron is the part that makes a window out of a web page. GitHub builds the app, see
//    .github/workflows/desktop.yml
//    #FILES  #WINDOW  #SAFETY  #ASK  #MENU
// 🟣 BEGINNER TIP: change the size of the window in openWindow().
// 🔴 DEBUG: the window stays empty? Open View, Toggle Developer Tools. The first red line says which file is missing.
// ============================================================================
const { app, BrowserWindow, Menu, ipcMain, net, protocol, session, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const HOME = 'app://codestream/';
// In the finished app, the editor is in a folder called "web". While you work on it, it is the folder above this one.
const WEB = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, '..');

// ---------------------------------------------------------------- #FILES

// Our own kind of address. It lets the editor load its files and save your projects, just like on a website.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

// Gives the window a file of the editor. Nothing outside of the folder "web" can be read.
function giveFile(request) {
  const { host, pathname } = new URL(request.url);
  const file = path.normalize(path.join(WEB, decodeURIComponent(pathname === '/' ? '/index.html' : pathname)));
  if (host !== 'codestream' || !file.startsWith(WEB + path.sep)) return new Response('Not here', { status: 404 });
  return net.fetch(pathToFileURL(file).href).catch(() => new Response('Not here', { status: 404 }));
}

// ---------------------------------------------------------------- #WINDOW

let mainWindow = null;

function openWindow() {
  mainWindow = new BrowserWindow({
    width: 1280, height: 840, minWidth: 380, minHeight: 560,
    title: 'CodeStream IDE',
    backgroundColor: '#15302b',
    autoHideMenuBar: true,  // On Windows, the Alt key shows the menu.
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false,
      nodeIntegrationInSubFrames: true,  // So preload.js also works in the Result window. It gets no other powers.
    },
  });
  mainWindow.on('closed', () => { mainWindow = null; });
  mainWindow.loadURL(HOME);
}

// ---------------------------------------------------------------- #SAFETY

// Opens a link in your normal browser. Only websites, and not more than one per second, so code can't flood you with windows.
let lastOpened = 0;
function openOutside(address) {
  if (!/^https?:\/\//i.test(address) || Date.now() - lastOpened < 1000) return;
  lastOpened = Date.now();
  shell.openExternal(address);
}

app.on('web-contents-created', (_, contents) => {
  contents.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: 'deny' }; });
  // The window always stays in the editor. A link in your own page opens in the browser too.
  contents.on('will-frame-navigate', (event) => {
    if (event.url.startsWith(HOME) || event.url.startsWith('about:')) return;
    // A frame inside your own page, like a YouTube video, may load.
    if (!event.isMainFrame && event.frame?.parent?.parent) return;
    event.preventDefault();
    openOutside(event.url);
  });
  contents.on('will-attach-webview', (event) => event.preventDefault());
});

// ---------------------------------------------------------------- #ASK

// prompt("Your name?") does not exist in Electron, so this is our own small window for it. The code waits until you answer.
let quietUntil = 0;  // "Stop asking" gives you five quiet seconds. Then you can press Stop.
ipcMain.on('ask', (event, question, answer) => {
  if (!mainWindow || Date.now() < quietUntil) { event.returnValue = null; return; }
  const small = new BrowserWindow({
    parent: mainWindow, modal: true, width: 440, height: 210, resizable: false, minimizable: false, maximizable: false,
    title: 'A question', backgroundColor: '#fbfdfc', autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'ask.js'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  let result = null;
  const listen = (from, what, words) => {
    if (from.sender !== small.webContents) return;
    if (what === 'ok') result = String(words).slice(0, 10000);
    if (what === 'quiet') quietUntil = Date.now() + 5000;
    small.close();
  };
  ipcMain.on('answer', listen);
  small.on('closed', () => { ipcMain.off('answer', listen); event.returnValue = result; });
  small.once('ready-to-show', () => small.show());
  small.loadFile(path.join(__dirname, 'ask.html'), { query: { question: String(question).slice(0, 1000), answer: String(answer).slice(0, 1000) } });
});

// ---------------------------------------------------------------- #MENU

// The usual menus, so that copy, paste and undo work with the usual keys.
function makeMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { role: 'fileMenu' }, { role: 'editMenu' }, { role: 'viewMenu' }, { role: 'windowMenu' },
    { role: 'help', submenu: [{ label: 'CodeStream on GitHub', click: () => openOutside('https://github.com/Wonka15/CodeaStream-IDE') }] },
  ]));
}

// ---------------------------------------------------------------- start

// Only one app at a time, because two would save over each other.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); } });
  app.whenReady().then(() => {
    protocol.handle('app', giveFile);
    // Your code may copy text and use the full screen. Camera, microphone and place stay off.
    const allowed = ['clipboard-sanitized-write', 'fullscreen', 'pointerLock', 'persistent-storage'];
    session.defaultSession.setPermissionRequestHandler((_, what, answer) => answer(allowed.includes(what)));
    session.defaultSession.setPermissionCheckHandler((_, what) => allowed.includes(what));
    makeMenu();
    openWindow();
    app.on('activate', () => { if (!mainWindow) openWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
