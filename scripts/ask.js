// ============================================================================
// #ASK-AI   The "Ask AI" window
// 🟢 HOW IT WORKS: you choose a wish, and the question writes itself. Six wishes are possible: four about your code, "pack" for a new
//    learning pack, and "editor" for changing this editor. The words of the questions are in scripts/ai.js and scripts/change.js.
// 🔴 DEBUG: the answer does nothing? showAnswer() in scripts/ai.js decides what it is: a pack, a change of the editor, or normal words.
// ============================================================================
const wishNow = () => ({ wish: find('[name="wish"]:checked').value, own: find('#own-question').value, hint: find('#hint').checked, part: find('#part').value });

find('#part').append(...PARTS.map(([part, words]) => { const one = make('option', words); one.value = part; return one; }));

// Writes the question fresh each time something changes. The number stops an older, slower one from overwriting a newer one.
let writing = 0;
async function writeQuestion() {
  const mine = ++writing, wish = wishNow(), box = find('#own-question');
  find('#part-choice').hidden = wish.wish !== 'editor';
  find('#hint-choice').hidden = ['pack', 'editor', 'task'].includes(wish.wish);
  box.placeholder = { pack: 'About what? For example: loops, or how to make a game', editor: wish.part === 'new' ? 'Which language? For example: Lua' : 'What should be different? For example: add a lesson about files' }[wish.wish] || 'Or ask your own question';
  try {
    const text = wish.wish === 'editor' ? await changeQuestion(wish.part, wish.own) : wish.wish === 'pack' ? packQuestion(wish.own) : makeQuestion(wish);
    if (mine === writing) find('#question').value = text;
  } catch (problem) {
    if (mine === writing) find('#question').value = '';
    find('#ai-words').textContent = problem.message;
  }
}

// Opens the window. "wish" chooses something right away.
function openAi(wish = '') {
  if (wish) find(`[name="wish"][value="${wish}"]`).checked = true;
  find('#ai-title').textContent = `Ask an AI about ${LANGUAGES[projects.now().tab].name}`;
  find('#ai-words').textContent = navigator.onLine ? '' : 'You have no internet right now. Only a model on your own computer can answer.';
  writeQuestion();
  if (!find('#ai').open) find('#ai').showModal();
}
find('#ai-wishes').oninput = () => { find('#ai-words').textContent = ''; writeQuestion(); };

// The free chats: copy the question first, and then the link opens by itself.
for (const link of document.querySelectorAll('[data-chat]')) {
  link.onclick = async () => {
    const works = await copyText(find('#question').value);
    find('#ai-words').textContent = works ? 'Copied! Paste it into the chat. Then copy the whole answer and come back here.' : 'Copy the question yourself: tap into the box, choose all, copy.';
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
find('#answer').oninput = (event) => showAnswer(event.target.value, find('#answer-place'), wishNow());

// Your own model. The key is only kept while this page is open. It is never saved.
find('#connect').onsubmit = async (event) => {
  event.preventDefault();
  const button = find('#send'), wish = wishNow();
  settings.ai = { address: find('#ai-address').value, model: find('#ai-model').value };
  useSettings();
  button.disabled = true;
  find('#ai-words').textContent = 'Thinking. This can take a minute...';
  try {
    const answer = await askModel({ ...settings.ai, key: find('#ai-key').value.trim() }, find('#question').value);
    find('#ai-words').textContent = '';
    await showAnswer(answer, find('#answer-place'), wish);
    find('#answer-place').scrollIntoView({ block: 'nearest' });
  } catch (problem) {
    find('#ai-words').textContent = problem.message;
  }
  button.disabled = false;
};
