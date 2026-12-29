// ============================================================================
// #LEARN   The "Learn" window, and the bar with your task
// 🟢 HOW IT WORKS: the window has four parts: Lessons, Practice, Videos & books, Examples. They always belong to the open language.
//      Lessons and links   from the file of the language, in the folder "languages"
//      Practice            from the packs, see scripts/packs.js
//      Examples            from scripts/examples.js
// 🟣 BEGINNER TIP: a new video or book? Add one line to "links" in the file of the language.
// 🔴 DEBUG: a part is empty? Look at the function with its name: showLessons, showPractice, showLinks, showExamples.
// ============================================================================
let learnPart = 'lessons';
let openLesson = 'show';  // The lesson you had open stays open in the next language, so you can compare how each one does it.
const languageNow = () => LANGUAGES[projects.now().tab];

// Opens the window with the part you used last.
function openLearn(part = learnPart) {
  learnPart = part;
  const { name, about } = languageNow();
  find('#learn-title').textContent = `Learn ${name}`;
  find('#learn-about').textContent = about;
  for (const button of document.querySelectorAll('[data-part]')) button.setAttribute('aria-pressed', button.dataset.part === part);
  find('#learn-place').replaceChildren(...{ lessons: showLessons, practice: showPractice, links: showLinks, examples: showExamples }[part]());
  if (!find('#learn').open) find('#learn').showModal();
}
for (const button of document.querySelectorAll('[data-part]')) button.onclick = () => openLearn(button.dataset.part);

// ---------------------------------------------------------------- lessons

// Makes one lesson that opens when you press it.
function makeLesson(topic, title, words, code, language) {
  const lesson = make('details'), box = make('pre');
  box.innerHTML = colorCode(code, language);  // colorCode makes the code harmless first.
  lesson.append(make('summary', title), make('p', words), box, makeButton('Put it in my code', () => insertLesson(code)));
  lesson.name = 'lesson';
  lesson.open = topic === openLesson;
  lesson.ontoggle = () => { if (lesson.open) openLesson = topic; };
  return lesson;
}

// The lessons of the language, and after them the ones from your packs.
function showLessons() {
  const { id, learn } = languageNow();
  const all = learn.map(([topic, title, words, code]) => makeLesson(topic, title, words, code, id));
  for (const pack of packs.of(id)) {
    if (!pack.lessons.length) continue;
    all.push(make('h3', pack.name), ...pack.lessons.map((one) => makeLesson(`${pack.id}/${one.title}`, one.title, one.words, one.code, id)));
  }
  return all;
}

// Puts a lesson where the cursor is, on its own lines, and as far to the right as the line there.
function insertLesson(code) {
  closeAll();
  showSide('code');
  const { box } = editor, before = box.value.slice(0, box.selectionStart);
  const line = before.slice(before.lastIndexOf('\n') + 1), space = line.match(/^\s*/)[0];
  editor.type(`${line.trim() ? `\n${space}` : ''}${code.replace(/\n(?=.)/g, `\n${space}`)}\n`);
  buddy.say('There it is. To take it out again, undo with Ctrl + Z.', 'idle');
}

// ---------------------------------------------------------------- practice

// Your packs with their tasks, and the packs you can get.
function showPractice() {
  const { id, name } = languageNow(), parts = [];
  for (const pack of packs.of(id)) {
    const head = make('div', '', 'pack-head'), list = make('ul');
    const solved = pack.tasks.filter((task) => packs.done[`${pack.id}/${task.title}`]).length;
    const remove = makeButton('Remove', () => {
      if (!remove.dataset.sure) { remove.dataset.sure = 'yes'; remove.textContent = 'Really remove?'; return; }
      packs.remove(pack.id);
      openLearn();
    }, 'small');
    head.append(make('h3', pack.name), make('span', `${solved} of ${pack.tasks.length} solved`), remove);
    list.append(...pack.tasks.map((task, number) => {
      const line = make('li');
      line.append(listButton(`${packs.done[`${pack.id}/${task.title}`] ? '✓ ' : ''}${number + 1}. ${task.title}`, task.words, () => startTask(pack, number)));
      return line;
    }));
    parts.push(head, list);
  }
  const more = make('ul');
  parts.push(make('h3', parts.length ? 'More packs' : 'Get a pack'), make('p', 'Small lessons and tasks. Buddy checks your answer. Once you have a pack, it works without internet.'), more);
  fetch('packs/list.json', { cache: 'no-cache' }).then((answer) => answer.json()).then((all) => {
    const left = all.filter((one) => one.language === id && !packs.mine[one.id]);
    more.append(...left.map((one) => {
      const line = make('li');
      const get = makeButton(`Get (${one.kb} KB)`, async () => {
        get.disabled = true;
        try { await packs.get(one.id); keepStorage(); openLearn(); } catch (problem) { get.textContent = navigator.onLine ? problem.message : 'No internet right now'; }
      }, 'small main');
      const words = make('div', '', 'row');
      words.append(make('strong', one.name), make('span', `${one.about}. ${one.lessons} lessons, ${one.tasks} tasks`));
      line.append(words, get);
      return line;
    }));
    if (!left.length) more.append(make('li', `You have all packs for ${name}. An AI can make more:`));
  }).catch(() => more.append(make('li', 'The list needs internet. Your own packs work without it.')));
  parts.push(makeButton('Let an AI make a new pack', () => { closeAll(); openAi('pack'); }));
  return parts;
}

// Opens a task as a project of its own.
function startTask(pack, number) {
  const task = pack.tasks[number];
  projects.add({ name: `${pack.name} ${number + 1}`, tab: pack.language, files: { [pack.language]: task.start }, task: { pack: pack.id, number } });
  closeAll();
  openProject();
  buddy.say('Write your answer, then press Run. I will look at it.', 'idle');
}

// ---------------------------------------------------------------- #TASK-BAR

// Shows the task above the code. "solved" shows the button for the next one.
function showTask(solved = false) {
  const bar = find('#task'), task = packs.taskNow();
  bar.hidden = !task || projects.now().tab !== task.pack.language;
  if (bar.hidden) return;
  bar.dataset.solved = solved;
  const buttons = make('div', '', 'task-buttons');
  if (task.hint) buttons.append(makeButton('Hint', () => buddy.say(task.hint, 'idle'), 'small'));
  if (task.solution) {
    buttons.append(makeButton('Solution', () => {
      const box = bar.querySelector('pre');
      if (box) { box.remove(); return; }
      const shown = make('pre');
      shown.innerHTML = colorCode(task.solution, task.pack.language);
      bar.append(shown);
    }, 'small'));
  }
  if (task.number + 1 < task.pack.tasks.length) buttons.append(makeButton('Next', () => startTask(task.pack, task.number + 1), solved ? 'small main' : 'small'));
  bar.replaceChildren(make('strong', `${task.number + 1}. ${task.title}`), make('p', task.words), buttons);
}

// Called after the program ran. Says if the task is solved. Gives back true if there was a task.
function judgeTask(output) {
  const task = packs.taskNow(), { tab, files } = projects.now();
  if (!task || tab !== task.pack.language) return false;
  const missing = checkTask(task, files[tab], output);
  if (missing) { buddy.say(missing, 'idle'); return true; }
  packs.done[task.key] = 1;
  packs.save();
  showTask(true);
  const left = task.pack.tasks.filter((one) => !packs.done[`${task.pack.id}/${one.title}`]).length;
  buddy.say(left ? `Solved! ${left} more in this pack.` : `Solved! You finished the whole pack “${task.pack.name}”.`, 'happy');
  if (task.number + 1 < task.pack.tasks.length) buddy.words.append(' ', makeButton('Next task', () => startTask(task.pack, task.number + 1), 'link'));
  return true;
}

// ---------------------------------------------------------------- videos and books

// The free videos, books and websites of the language.
function showLinks() {
  const { links } = languageNow(), titles = { video: 'Videos', book: 'Books', site: 'Websites' };
  const parts = [make('p', navigator.onLine ? 'All free. They open in a new tab. Books marked PDF can be saved, to read without internet.' : 'You have no internet right now, so these won’t open.')];
  for (const kind in titles) {
    const some = links.filter(([one]) => one === kind);
    if (!some.length) continue;
    const list = make('ul');
    list.append(...some.map(([, title, words, address]) => {
      const line = make('li'), link = makeLink('', address, 'row');
      link.append(make('strong', title), make('span', words));
      line.append(link);
      return line;
    }));
    parts.push(make('h3', titles[kind]), list);
  }
  return parts;
}

// ---------------------------------------------------------------- examples

// The examples that fit to the language. HTML, CSS and JavaScript share theirs.
function showExamples() {
  const { id, runs } = languageNow(), list = make('ul');
  const fits = (example) => example.tab === id || (runs === 'web' && LANGUAGES[example.tab].runs === 'web');
  list.append(...EXAMPLES.filter(fits).map((example) => {
    const line = make('li');
    line.append(listButton(example.name, example.about, () => {
      projects.add(example);
      closeAll();
      openProject();
      buddy.say('This is your own copy. Press Run, then change something and run it again.', 'idle');
    }));
    return line;
  }));
  return [make('p', 'Each one opens as a new project. Your own code stays safe.'), list];
}
