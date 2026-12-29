# For any AI that helps with CodeStream IDE

The owner is new to programming, is learning with this editor, and often works on a phone. Read `README.md` first.

1. Plain HTML, CSS and JavaScript. No build step, no packages. The scripts are ordinary ones, loaded in order by `index.html`.
2. **One language is one file** in `languages/`. It calls `addLanguage({ ... })` once. Parts: `id`, `name`, `file`, `indent`, `about`,
   `runs` (`web`, `py`, `c`, `pde` or `away`), `colors`, `check`, `help`, `hide`, `starter`, `links`, `learn`.
3. A checker gets the code and gives back a list of `{ line, words, level }`. `mistake` means it will not run, `tip` means it can be nicer.
   When you are not sure, use `tip`, or say nothing. **A false alarm is worse than a missed mistake**: a learner believes it.
   Test a new check on real, correct code first.
4. Use the tools in `scripts/check.js`: `hideTexts` first, so brackets and words inside texts and comments don't count.
5. A lesson is `[topic, title, words, code]`. Use the same topic name as in the other languages, so they can be compared.
6. The user's code runs only inside the sandboxed iframe that `scripts/run.js` makes. Never add `allow-same-origin`, and never run it in
   the page itself: links can bring code from strangers. A shared project must never run by itself.
7. Show text from the user, from links, from the iframe and from an AI with `textContent`. The one exception is `colorCode()`, which
   makes the text safe first.
8. Never save an API key, and never send code anywhere without a press on a button.
9. Never lose code. Save before running. Opening a file, a link or an example makes a new project. Changes to the open file go through
   `editor.type()`, so undo works.
10. The two layers in the editor must keep the same font, size and spacing. What `testPage()` adds must stay on one line.
11. Never change `vendor/`. Our own drawings only: Buddy is not the Python logo.
12. Keep the hashtags and the notes: 🟢 `HOW IT WORKS`, 🟣 `BEGINNER TIP`, 🔴 `DEBUG`. Plain words, one sentence above every function.
13. Before a commit: run an example in every language, make a mistake in each, and look at it 390 pixels wide.
14. Everything must work without internet. A new file goes into `FILES` in `sw.js`. Nothing is loaded from other websites.
15. Files for the Result window are read by `readHelpers()` and put in as text, because the sandboxed iframe can't reach the offline copy.
16. A pack is data only. `cleanPack()` decides what is allowed. Try every `solution` in the editor before you add a pack to `packs/`.
17. Only free and legal videos, books and websites in `links`. Open each link before you add it.
18. In a chat, don't rewrite whole files. Give the exact lines to find, and the exact lines to put there instead.
19. `desktop/` makes the Mac and Windows apps out of the same files. A new folder must also go into `extraResources` in
    `desktop/package.json`. `window.desktop` exists only in the app. Packages are allowed only in `desktop/` and `tests/`, never in the editor.
20. `tests/` tries the editor as an iPad, a Pixel 4 XL and more. GitHub runs it after a change in `desktop/` or `tests/`, or with the button.
