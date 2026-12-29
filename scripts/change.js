// ============================================================================
// #CHANGE   Let an AI change this editor
// 🟢 HOW IT WORKS:
//      1. You choose a part of the editor and say what you want. changeQuestion() puts the file and the rules into one question.
//      2. The AI answers with small swaps: "find these lines, put these lines there". applySwaps() does them for you, and checks that
//         every one fits exactly.
//      3. You copy the finished file, and GitHub opens at the right place: paste it there, and commit.
//    Nothing here runs the new code. GitHub keeps the old version, so you can always go back.
// 🟣 BEGINNER TIP: another part to choose? Add one line to PARTS.
// 🔴 DEBUG: "does not fit"? The AI wrote the old lines a little differently. Press Copy, send it the message, and let it try again.
// ============================================================================
const REPO = 'https://github.com/Wonka15/CodeaStream-IDE';
const PARTS = [
  ['language', 'This language: lessons, checks, links, colors of the code'],
  ['scripts/examples.js', 'The examples'],
  ['style.css', 'How the editor looks'],
  ['index.html', 'What is on the screen: buttons, windows, words'],
  ['scripts/main.js', 'What the buttons do'],
  ['scripts/learn.js', 'The Learn window and the tasks'],
  ['scripts/ai.js', 'The questions for the AI'],
  ['scripts/buddy.js', 'Buddy, the snake'],
  ['scripts/editor.js', 'The box you type in'],
  ['scripts/check.js', 'The tools for checking'],
  ['scripts/run.js', 'Running the code'],
  ['scripts/projects.js', 'Saving, sharing, files'],
  ['README.md', 'The README on GitHub'],
  ['new', 'Add a whole new language'],
];

// The file behind a part. Every language knows its own file.
const LANGUAGE_FILES = { py: 'python', js: 'javascript', html: 'html', css: 'css', c: 'c', pde: 'processing', swift: 'swift', gd: 'gdscript', rs: 'rust' };
const fileOf = (part) => (part === 'language' ? `languages/${LANGUAGE_FILES[projects.now().tab] || projects.now().tab}.js` : part === 'new' ? 'languages/rust.js' : part);

// Reads a file of the editor itself, as text.
async function readOwnFile(name) {
  const answer = await fetch(name, { cache: 'no-cache' });
  if (!answer.ok) throw new Error(`I can’t read ${name}.`);
  return (await answer.text()).replace(/\r\n/g, '\n');
}

const HOW_TO_ANSWER = `Answer in exactly this form. Use one block for each place you change:

<<<<<<< FIND
the old lines, copied exactly from the file, with all their spaces
=======
the new lines
>>>>>>> REPLACE

Every FIND must be in the file exactly once, so take a few lines around it. Keep the blocks small. Do not write the whole file, and do not leave anything out with "...". To add something, FIND the line before it, and write that line again in the new part. After the blocks, tell me in plain words what you changed.`;

// Writes the question for the AI: the rules, the file, the wish, and how to answer.
async function changeQuestion(part, wish) {
  const file = fileOf(part), [rules, text] = await Promise.all([readOwnFile('AGENTS.md').catch(() => ''), readOwnFile(file)]);
  const want = wish.trim() || '(write here what you want)';
  if (part === 'new') {
    return `I have a small code editor for learning, made of plain HTML, CSS and JavaScript. Please add a new language to it: ${want}\n\nEvery language is one file. Here is the one for Rust as an example. Write the whole new file for the new language in the same way, in one code block, with nothing left out. Use a new short "id". If it can't run in the browser, use runs: 'away' with links to free websites that run it. Afterwards, tell me the one line I have to add to index.html, and the one line for FILES in sw.js.\n\nThe rules of the project:\n${rules}\n\n${file}:\n\`\`\`js\n${text}\n\`\`\``;
  }
  return `I have a small code editor for learning, made of plain HTML, CSS and JavaScript. I am a beginner. Please change it for me.\n\nWhat I want: ${want}\n\n${HOW_TO_ANSWER}\n\nIf this needs a change in another file, tell me which one, and I will send it to you.\n\nThe rules of the project:\n${rules}\n\nThe file is ${file}:\n\`\`\`\n${text}\n\`\`\``;
}

// ---------------------------------------------------------------- #SWAPS

// Finds the FIND / REPLACE blocks in an answer.
function readSwaps(answer) {
  const search = /^[ \t]*<{4,}[^\n]*\n([\s\S]*?)^[ \t]*={4,}[ \t]*\n([\s\S]*?)^[ \t]*>{4,}[^\n]*$/gm;
  return [...answer.replace(/\r\n/g, '\n').matchAll(search)].map(([, old, fresh]) => ({ old: old.replace(/\n$/, ''), fresh: fresh.replace(/\n$/, '') }));
}

// Does all swaps, or none. Every old piece must be there exactly once. Gives back the new text, or throws plain words.
function applySwaps(text, swaps) {
  for (const [index, { old, fresh }] of swaps.entries()) {
    const which = swaps.length > 1 ? `Swap ${index + 1}` : 'The swap';
    if (!old.trim()) throw new Error(`${which} has no old lines, so I don’t know where it belongs.`);
    let places = text.split(old).length - 1, from = old;
    if (!places) {
      // Chats sometimes lose spaces at the ends of lines. Look again without them.
      const loose = old.split('\n').map((line) => line.trimEnd().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[ \\t]*\\n');
      const found = [...text.matchAll(new RegExp(loose, 'g'))];
      places = found.length;
      from = found[0]?.[0];
    }
    if (!places) throw new Error(`${which} does not fit. These lines are not in the file: “${old.trim().split('\n')[0].slice(0, 80)}”. Tell the AI, and let it copy the old lines exactly.`);
    if (places > 1) throw new Error(`${which} fits in ${places} places. Tell the AI to take more lines around it.`);
    text = text.replace(from, () => fresh);
  }
  return text;
}

// Looks for broken grammar before you put a file on GitHub. Gives back plain words, or nothing.
async function findBroken(file, text) {
  if (file.endsWith('.js')) {
    await loadNeeds('js');
    try {
      acorn.parse(text, { ecmaVersion: 'latest', locations: true });
    } catch (problem) {
      return `The new file has broken JavaScript in line ${problem.loc?.line}: ${explain(problem.message.replace(/ \(\d+:\d+\)$/, ''), 'js')}`;
    }
  }
  const kind = file.endsWith('.css') ? 'css' : file.endsWith('.html') ? 'html' : '';
  const wrong = kind && LANGUAGES[kind].check(text).find((note) => note.level === 'mistake');
  return wrong ? `The new file has a mistake in line ${wrong.line}: ${wrong.words}` : '';
}

// Shows what to do with an answer that changes the editor. Gives back false if there is nothing in it for us.
async function showChange(answer, place, part) {
  const swaps = readSwaps(answer), isNew = part === 'new';
  const whole = isNew && answer.match(/```[^\n]*\n([\s\S]*?addLanguage\([\s\S]*?)```/)?.[1];
  if (!swaps.length && !whole) return false;
  let file = fileOf(part), text;
  place.replaceChildren(make('p', 'Checking...'));
  try {
    if (whole) {
      text = whole;
      const id = text.match(/\bid:\s*'(\w+)'/)?.[1];
      if (!id) throw new Error('The new language has no id.');
      if (LANGUAGES[id]) throw new Error(`There already is a language with the id “${id}”. Ask the AI for another one.`);
      file = `languages/${(text.match(/\bname:\s*'([^']+)'/)?.[1] || id).toLowerCase().replace(/[^a-z0-9]+/g, '') || id}.js`;
    } else text = applySwaps(await readOwnFile(file), swaps);
    const broken = await findBroken(file, text);
    if (broken) throw new Error(`${broken} Tell the AI, and let it try again.`);
  } catch (problem) {
    place.replaceChildren(make('p', problem.message, 'wrong'), makeButton('Copy this message for the AI', () => copyText(problem.message)));
    return true;
  }
  const words = answer.replace(/^[ \t]*<{4,}[\s\S]*?^[ \t]*>{4,}[^\n]*$/gm, '').replace(/```[\s\S]*?(?:```|$)/g, '').trim();
  const steps = make('ol'), copied = make('p', '', 'copied');
  for (const step of whole
    ? ['Press the button. The new file is copied, and GitHub opens.', 'Paste it into the big box, and press Commit changes.', 'Then do the two small lines the AI told you, in index.html and sw.js.']
    : ['Press the button. The finished file is copied, and GitHub opens.', 'Tap into the code there, choose all, and paste.', 'Press Commit changes, wait two minutes, and reload.']) steps.append(make('li', step));
  const go = makeLink('Copy the file and open GitHub', whole ? `${REPO}/new/main/languages?filename=${encodeURIComponent(file.split('/')[1])}` : `${REPO}/edit/main/${file}`, 'main');
  go.onclick = async () => { copied.textContent = (await copyText(text)) ? 'Copied!' : 'Copying is not allowed here. Use “Save as a file”, and upload it on GitHub.'; };
  place.replaceChildren(
    make('p', whole ? `The new file ${file} looks good.` : `${swaps.length} change${swaps.length > 1 ? 's' : ''} fit into ${file}.`, 'good'),
    steps, go, makeButton('Save as a file', () => saveFile(file.split('/').at(-1), text)), copied,
    make('p', 'Something wrong afterwards? On GitHub, open the file and press History. The old version is still there.'),
  );
  if (words) place.prepend(make('p', words.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+ /gm, '')));
  return true;
}
