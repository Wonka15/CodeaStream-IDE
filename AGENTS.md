# For any AI that helps with CodeStream IDE

The owner is new to programming and often works on a phone. Read `README.md` first.

1. Plain HTML, CSS and JavaScript. No build step, no packages. The scripts are ordinary ones, loaded in order by `index.html`.
2. Code of the user runs only inside the sandboxed iframe that `scripts/run.js` makes. Never add `allow-same-origin` to it, and never
   run user code in the page itself: links can bring code from strangers. A shared project must never run by itself.
3. Show text from the user, from links and from the iframe with `textContent`. The one exception is `colorCode()`, which makes the
   text safe first.
4. Never lose code. Save before running. Opening a file, a link or an example always makes a new project.
5. The two layers in the editor must keep the same font, size and spacing.
6. What `testPage()` adds must stay on one line, or the line numbers in error messages are wrong.
7. Error messages differ between Chrome, Safari and Firefox. A new pattern in `buddy.js` should fit all three.
8. Never change `vendor/`. Our own drawings only: Buddy is not the Python logo.
9. Keep the hashtags and the notes: 🟢 `HOW IT WORKS`, 🟣 `BEGINNER TIP`, 🔴 `DEBUG`. Plain words, one sentence above every function.
10. Before a commit: run every example, make one mistake in Python and one in JavaScript, and look at it 390 pixels wide.
11. In a chat, don't rewrite whole files. Give the exact lines to find, and the exact lines to put there instead.
