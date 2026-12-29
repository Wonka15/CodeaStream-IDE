// ============================================================================
// #PACKS   Small learning packs: lessons and tasks
// 🟢 HOW IT WORKS: a pack is a small file in the folder "packs", only 2 to 5 KB. packs/list.json knows all of them. "Get" loads one and
//    keeps it in this browser, so it works without internet. An AI can write new packs too: a pack is only words, it can never run by itself.
//    A task is solved when the program shows the right words ("expect"), and the right words are in the code ("needs").
// 🟣 BEGINNER TIP: the easiest way to get a new pack is Ask AI, "Make a learning pack". To put one here for everybody, save it as a file
//    in "packs" and add one line for it in packs/list.json.
// 🔴 DEBUG: a right answer is marked as wrong? Look at "expect" and "needs" of that task. Spaces in "needs" don't count.
// ============================================================================
const PACK_STORE = 'codestream-packs';
const packs = { mine: {}, done: {} };

// Reads the packs you have, and which tasks are solved.
packs.load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(PACK_STORE)) || {};
    for (const pack of Object.values(saved.mine || {})) { const good = cleanPack(pack); packs.mine[good.id] = good; }
    packs.done = Object.fromEntries(Object.entries(saved.done || {}).map(([key]) => [key, 1]));
  } catch (problem) {
    console.warn('Could not read the packs:', problem);
  }
};

// Saves them. Gives back if it worked.
packs.save = () => {
  try {
    localStorage.setItem(PACK_STORE, JSON.stringify({ mine: packs.mine, done: packs.done }));
    return true;
  } catch {
    return false;
  }
};

// Loads a pack from the folder "packs" and keeps it.
packs.get = async (id) => {
  const answer = await fetch(`packs/${encodeURIComponent(id)}.json`, { cache: 'no-cache' });
  if (!answer.ok) throw new Error('This pack is not there.');
  return packs.add(await answer.json());
};

// Keeps a pack. Tells you if there is no room for it.
packs.add = (some) => {
  const pack = cleanPack(some);
  packs.mine[pack.id] = pack;
  if (!packs.save()) { delete packs.mine[pack.id]; throw new Error('This browser has no room for it, or doesn’t allow saving.'); }
  return pack;
};

packs.remove = (id) => { delete packs.mine[id]; packs.save(); };
packs.of = (language) => Object.values(packs.mine).filter((pack) => pack.language === language);

// Makes sure a pack is what it should be, whoever wrote it. Everything becomes plain words. Problems are explained, also for the AI.
function cleanPack(some) {
  const words = (value, most = 4000) => (value === undefined || value === null ? '' : String(value).slice(0, most));
  const list = (value) => (Array.isArray(value) ? value.slice(0, 60) : []);
  if (!some || typeof some !== 'object') throw new Error('This is not a pack.');
  if (!Object.hasOwn(LANGUAGES, some.language)) throw new Error(`"language" must be one of these: ${Object.keys(LANGUAGES).join(', ')}.`);
  const pack = {
    pack: 1, language: some.language, name: words(some.name, 80) || 'My pack', about: words(some.about, 200),
    id: words(some.id || some.name, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-pack',
    lessons: list(some.lessons).map((one) => ({ title: words(one?.title, 100), words: words(one?.words, 600), code: words(one?.code) })).filter((one) => one.title && one.code),
    tasks: list(some.tasks).map((one) => ({
      title: words(one?.title, 100), words: words(one?.words, 600), start: words(one?.start), hint: words(one?.hint, 600), solution: words(one?.solution),
      expect: words(one?.expect), needs: list(one?.needs).map((need) => words(need, 200)).filter(Boolean), anyOf: list(one?.anyOf).map((need) => words(need, 200)).filter(Boolean),
    })).filter((one) => one.title && one.words),
  };
  if (!pack.lessons.length && !pack.tasks.length) throw new Error('This pack has no lessons and no tasks.');
  return pack;
}

// ---------------------------------------------------------------- #TASKS

// The task that belongs to the open project, if there is one.
packs.taskNow = () => {
  const link = projects.now()?.task;
  const pack = link && packs.mine[link.pack], task = pack?.tasks[link.number];
  return task ? { ...task, pack, number: link.number, key: `${pack.id}/${task.title}` } : null;
};

// Looks whether a task is solved. "output" is what the program showed. Gives back nothing if it is right, or what is still missing.
function checkTask(task, code, output) {
  const tight = (text) => text.replace(/\s+/g, '');
  const mine = tight(code);
  const missing = task.needs.find((need) => !mine.includes(tight(need)));
  if (missing) return `Not yet. I miss this in your code: ${missing}`;
  if (task.anyOf.length && !task.anyOf.some((need) => mine.includes(tight(need)))) return 'Not yet. Read the task once more, or press Hint.';
  if (task.expect) {
    const lines = (text) => text.trim().split('\n').map((line) => line.trim().replace(/\s+/g, ' '));
    const right = lines(task.expect), shown = lines(output);
    for (let i = 0; i < Math.max(right.length, shown.length); i++) {
      if (right[i] === shown[i]) continue;
      if (shown[i] === undefined || (shown.length === 1 && !shown[0])) return `Not yet. “${right[i]}” is missing.`;
      if (right[i] === undefined) return `Nearly! There is something too much: “${shown[i].slice(0, 60)}”.`;
      return `Not yet. In line ${i + 1} I expected “${right[i]}”, and it shows “${shown[i].slice(0, 60)}”.`;
    }
  }
  return '';
}
