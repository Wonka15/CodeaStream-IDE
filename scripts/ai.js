// ============================================================================
// #AI   Ask an AI about your code
// 🟢 HOW IT WORKS: there are two ways.
//      1. Free chats (Claude, ChatGPT, Qwen): makeQuestion() writes a good question with your code in it. You copy it, paste it there,
//         and paste the answer back here. No key and no payment.
//      2. Your own model: askModel() sends the question to an address that you choose, and shows the answer.
//    An answer can be words with code, a learning pack, or a change of this editor (see scripts/change.js). showAnswer() finds out.
//    Nothing is ever sent by itself. Only when you press a button.
// 🟣 BEGINNER TIP: change the sentences in WISHES, and the AI will answer in another way. That is called prompting!
// 🔴 DEBUG: "could not reach": is the address right? Ollama on your own computer must allow this website first, see the README.
// ============================================================================
const WISHES = {
  fix: 'Something is wrong with my code. Help me find the mistake.',
  explain: 'Explain what this code does, step by step.',
  review: 'Look at my code like a kind teacher. What is good, and which one or two things could be better?',
  task: 'Give me one small exercise that fits to this code and is just a little harder. Do not show the solution yet.',
};

// Writes the whole question: who I am, what I want, my code, and what the checker found.
function makeQuestion({ wish, own, hint }) {
  const { files, tab } = projects.now();
  const { name, file, runs } = LANGUAGES[tab];
  const parts = [`I am a beginner and I am learning ${name}. ${own.trim() || WISHES[wish]}`];
  parts.push('Use plain words and short sentences. Explain every new word.');
  if (hint) parts.push('First give me a hint, so I can try it myself. Show the full solution only if I ask for it.');
  else parts.push(`If you change my code, show the whole new ${file} in one code block, and say what you changed and why.`);
  if (runs !== 'web') {
    if (tab === 'py') parts.push('It runs with Skulpt, a small Python in the browser: no match, no :=, no json, no numpy.');
    if (tab === 'c') parts.push('It runs in a small C interpreter: one file, no goto, no files.');
    if (tab === 'pde') parts.push('It runs with Processing.js: no libraries.');
    if (tab === 'gd') parts.push('I use Godot 4.');
  }
  // For a web page, the other two files are important too.
  const shown = runs === 'web' ? ['html', 'css', 'js'].filter((one) => files[one].trim()) : [tab];
  for (const one of shown) parts.push(`${LANGUAGES[one].file}${one === tab && shown.length > 1 ? ' (the one I am working on)' : ''}:\n\`\`\`${{ pde: 'java', gd: 'gdscript', rs: 'rust', py: 'python' }[one] || one}\n${files[one].trimEnd()}\n\`\`\``);
  const notes = checkFile(tab, files);
  if (notes.length) parts.push(`My editor says:\n${notes.map((note) => `- Line ${note.line}: ${note.words}`).join('\n')}`);
  if (run.lastMessage) parts.push(`When I ran it, this message came up:\n${run.lastMessage}`);
  return parts.join('\n\n');
}

// ---------------------------------------------------------------- #AI-ANSWER

// Decides what an answer is: a learning pack, a change of the editor, or words with code in them.
let showing = 0;
async function showAnswer(text, place, { wish, part }) {
  const mine = ++showing;
  if (!text.trim()) { place.replaceChildren(); return; }
  if (showPack(text, place, wish)) return;
  if (wish === 'editor' || readSwaps(text).length) {
    const own = make('div');
    if (await showChange(text, own, part)) { if (mine === showing) place.replaceChildren(own); return; }
    if (mine !== showing) return;
  }
  showWords(text, place);
}

// Shows words, and gives code its own box, with a button that puts it into your file.
function showWords(text, place) {
  place.replaceChildren();
  // Three backticks open a code block, and three close it.
  text.split(/^[ \t]*```/m).forEach((part, index) => {
    if (index % 2 === 0) {
      if (part.trim()) place.append(make('p', part.trim().replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+ /gm, '')));
      return;
    }
    const code = part.slice(part.indexOf('\n') + 1).trimEnd();
    if (code) place.append(make('pre', code), makeButton(`Use this as my ${LANGUAGES[projects.now().tab].file}`, () => useCode(`${code}\n`)));
  });
}

// ---------------------------------------------------------------- #AI-PACK

// Asks for a new learning pack, and shows the AI how a pack looks.
function packQuestion(topic) {
  const { name, id } = LANGUAGES[projects.now().tab], runs = ['py', 'js', 'c'].includes(id);
  return `Make a small learning pack for ${name} about: ${topic.trim() || '(write here what you want to learn)'}

It is for a beginner who learns with a small code editor. Use plain words and short sentences. Make 3 lessons and 5 tasks. Each task is only a little harder than the one before. One task gives code with a mistake to repair.

Answer with one JSON code block and nothing else, exactly in this form:
\`\`\`json
{
 "pack": 1,
 "language": "${id}",
 "name": "${name}: a short name",
 "about": "a few words",
 "lessons": [
  { "title": "...", "words": "one or two sentences", "code": "a short example" }
 ],
 "tasks": [
  {
   "title": "...",
   "words": "what to do",
   "start": "code that is already there, or empty",
   "hint": "a small help, without the answer",
   "solution": "one right answer, the whole code",${runs ? '\n   "expect": "exactly what the program must show",' : ''}
   "needs": ["short pieces of code that every right answer must have"]
  }
 ]
}
\`\`\`

Important:
- New lines inside a text are written as \\n and quotes as \\"
- Spaces in "needs" don't count. Use "needs" rarely, because there are many right ways.
${runs ? '- "expect" must be exactly what "solution" shows. Check it. No random numbers, no dates and no input in the tasks.' : '- The program can\'t be run here, so every task needs "needs".'}${id === 'py' ? '\n- It runs with a small Python: no match, no :=, no json, no numpy, no files.' : ''}${id === 'c' ? '\n- Every "start" and "solution" in C is a whole program with #include and main.' : ''}`;
}

// Looks for a pack in an answer. Gives back false if there is none.
function showPack(text, place, wish) {
  const found = text.match(/\{[\s\S]*"(?:lessons|tasks)"[\s\S]*\}/);
  if (!found || (wish !== 'pack' && !/"pack"\s*:\s*1/.test(text))) return false;
  try {
    const pack = cleanPack(JSON.parse(found[0]));
    place.replaceChildren(
      make('p', `A pack: “${pack.name}”, with ${pack.lessons.length} lessons and ${pack.tasks.length} tasks.`, 'good'),
      makeButton(packs.mine[pack.id] ? 'Put it in place of the old one' : 'Add it to my packs', () => {
        try { packs.add(pack); } catch (problem) { place.replaceChildren(make('p', problem.message, 'wrong')); return; }
        closeAll();
        if (projects.now().tab !== pack.language) openTab(pack.language);
        openLearn('practice');
      }, 'main'),
      makeButton('Save it as a file', () => saveFile(`${pack.id}.json`, `${JSON.stringify(pack, null, 1)}\n`, 'application/json')),
      make('p', 'An AI makes mistakes too. If a right answer is not accepted, look at the solution.'),
    );
  } catch (problem) {
    const words = `This pack does not work yet: ${problem.message}`;
    place.replaceChildren(make('p', words, 'wrong'), makeButton('Copy this message for the AI', () => copyText(words)));
  }
  return true;
}

// ---------------------------------------------------------------- #AI-CONNECT

// Sends the question to your own model. This is the common way that Ollama, LM Studio, OpenRouter and many others understand.
async function askModel({ address, model, key }, question) {
  let place;
  try {
    place = new URL(`${address.trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '')}/chat/completions`);
  } catch {
    throw new Error('This address doesn’t look right. It starts with https:// or http://localhost');
  }
  // A key must never travel in the open. Only your own computer may use http.
  if (place.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(place.hostname)) throw new Error('The address must start with https:// Only localhost may use http.');
  if (!model.trim()) throw new Error('Which model? For example: qwen2.5-coder');
  let answer;
  try {
    answer = await fetch(place, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify({ model: model.trim(), messages: [{ role: 'user', content: question }] }),
      referrerPolicy: 'no-referrer',
      credentials: 'omit',
    });
  } catch {
    throw new Error('I could not reach it. Is the program running, and does it allow this website? The README shows how.');
  }
  const data = await answer.json().catch(() => ({}));
  if (!answer.ok) throw new Error(`It said no (${answer.status}). ${{ 401: 'The key is missing or wrong.', 403: 'It doesn’t allow this website yet.', 404: 'Is the name of the model right?', 429: 'Too many questions. Wait a little.' }[answer.status] || String(data.error?.message || '').slice(0, 200)}`);
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error('It answered, but there was no text in it.');
  // Some models think out loud first. Leave that out.
  return String(text).replace(/<think>[\s\S]*?<\/think>/, '').trim();
}
