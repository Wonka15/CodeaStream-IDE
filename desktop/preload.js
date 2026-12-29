// 🟢 HOW IT WORKS: tells the editor that it runs as an app, and gives it one single power: asking a question in a small window.
//    Websites that your own page shows inside itself don't get it.
const { contextBridge, ipcRenderer } = require('electron');

if (['app:', 'about:'].includes(location.protocol)) {
  contextBridge.exposeInMainWorld('desktop', {
    ask: (question, answer) => ipcRenderer.sendSync('ask', String(question), String(answer)),
  });
}
