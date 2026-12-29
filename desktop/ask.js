// 🟢 HOW IT WORKS: belongs to ask.html. It shows the question and sends your answer back to main.js.
const { ipcRenderer } = require('electron');

addEventListener('DOMContentLoaded', () => {
  const given = new URLSearchParams(location.search), box = document.querySelector('input');
  document.querySelector('label').textContent = given.get('question') || 'Your answer:';
  box.value = given.get('answer') || '';
  box.select();
  const send = (what) => ipcRenderer.send('answer', what, box.value);
  document.querySelector('form').onsubmit = (event) => { event.preventDefault(); send('ok'); };
  document.querySelector('#cancel').onclick = () => send('cancel');
  document.querySelector('#quiet').onclick = () => send('quiet');
  addEventListener('keydown', (event) => { if (event.key === 'Escape') send('cancel'); });
});
