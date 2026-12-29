// ============================================================================
// #BUDDY   The little snake that explains mistakes
// 🟢 HOW IT WORKS: when code breaks, the computer gives a short, strange sentence. explain() looks that sentence up in a list and
//    gives back plain words. Every language has its own list, called "help", in its file in the folder "languages".
// 🟣 BEGINNER TIP: this is the most fun thing to change! Open languages/python.js and look for PY_HELP. Copy one line: first a piece
//    of the error message between / /, then what Buddy says. $1 is the word that was found inside the ( ).
// 🔴 DEBUG: Buddy says something that does not fit? The first line that matches wins, so put special ones above general ones.
// ============================================================================
const FACES = {
  idle: 'M54 41 q6 5 12 0',
  busy: 'M56 43 h8',
  happy: 'M52 39 q8 11 16 0 z',
  oops: 'M54 45 q6 -6 12 0',
};

const buddy = {
  mouth: document.querySelector('#buddy-mouth'),
  words: document.querySelector('#buddy-words'),
  home: document.querySelector('#buddy'),
};

// Lets Buddy say something, with a face that fits. With a line number, a button jumps to that line.
buddy.say = (words, face = 'idle', line = 0) => {
  buddy.home.dataset.face = face;
  buddy.mouth.setAttribute('d', FACES[face]);
  buddy.words.textContent = words;
  if (!line) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'link';
  button.textContent = `Go to line ${line}`;
  button.onclick = () => showLine(line);
  buddy.words.append(' ', button);
};

// Finds plain words for an error message.
function explain(message, language) {
  for (const [pattern, words] of LANGUAGES[language]?.help || []) {
    const found = message.match(pattern);
    if (found) return words.replace(/\$(\d)/g, (_, n) => found[n] || found[2] || 'this');
  }
  return 'I haven’t seen this one before. Press Ask AI: it copies your code and this message for you.';
}
