# 🐍 CodeStream IDE

![The editor: Processing code on the left, twelve bouncing balls on the right, and Buddy the snake at the bottom](images/preview.jpg)

My personal code editor, made for learning. Choose a language, and the whole editor switches to it: the colors, the checker, the
lessons and the AI questions. It runs in the browser, on a computer, a tablet or a phone. Nothing to install, no account.

## 📥 Get the app

| Device | How |
| --- | --- |
| 🍎 **Mac**, Intel or Apple silicon, macOS 13 or newer | [CodeStream-Mac.dmg](https://github.com/Wonka15/CodeaStream-IDE/releases/latest/download/CodeStream-Mac.dmg) |
| 🪟 **Windows** 10 or 11 | [CodeStream-Windows-Setup.exe](https://github.com/Wonka15/CodeaStream-IDE/releases/latest/download/CodeStream-Windows-Setup.exe), or the [portable one](https://github.com/Wonka15/CodeaStream-IDE/releases/latest/download/CodeStream-Windows-Portable.exe) without installing |
| 📱 **iPad and iPhone** | Open the website in Safari, press Share, then **Add to Home Screen** |
| 🤖 **Pixel and other Android phones** | Open the website in Chrome, press the three dots, then **Add to Home screen** |

Everything is inside. After that, it works without internet.

**The first start shows a warning,** because a certificate from Apple or Microsoft costs money, and this app has none.

- **Mac:** open the .dmg and drag the app into Applications. Open it once and close the warning. Then go to **System Settings >
  Privacy & Security**, scroll down, and press **Open Anyway**
- **Windows:** press **More info**, then **Run anyway**

🟣 **Good to know:** the app has its own copy of the editor and its own projects. To move projects, use **Menu > Back up
everything**. A change on GitHub reaches the website by itself, but not the app: open **Actions > Desktop apps > Run workflow**, wait
about 15 minutes, and download the app again. Your projects stay.

## 🗣️ Nine languages

| Language | Checks while you type | Runs right here |
| --- | --- | --- |
| Python | ✅ | ✅ with questions, dice and turtle drawing |
| JavaScript, HTML5, CSS | ✅ | ✅ together, as one web page |
| C | ✅ | ✅ with printf, scanf, pointers and structs |
| Processing | ✅ | ✅ drawing and moving |
| Swift | ✅ the usual mistakes | ↗️ on a free website, one press away |
| GDScript | ✅ the usual mistakes, also old Godot 3 words | ↗️ on a free website, or in Godot |
| Rust | ✅ the usual mistakes | ↗️ in the official Rust Playground, your code goes along |

Swift, GDScript and Rust need big compilers that don't fit into a web page. For them, "Nothing found" means that the usual mistakes
are not there. Only the real compiler can say "perfect".

## 🚀 What it can do

- ✅ **Check while you type.** Red means it will not run. Blue is a tip. Press a line to jump there
- 💬 **Explain in plain words.** Not "bad input", but "This line needs a colon : at the end"
- 📚 **Learn.** Short lessons for every language. Leave one open and switch the language: you see how each one does the same thing
- 🎯 **Practice** with small packs (2 to 3 KB). You solve a task, and Buddy checks your answer
- 🎬 **Videos and books.** Hand-picked free ones for every language
- ✈️ **Works without internet,** also as an app on your home screen
- 🤖 **Ask an AI** for a hint, an explanation or an exercise, with free Claude, ChatGPT or Qwen, or with your own model
- 💾 **Save by itself**, as many projects as you like
- 🔗 **Share with a link**, back up everything, open and download files, tidy up, light and dark colors

**Fast keys:** `Ctrl + Enter` runs, `Ctrl + S` saves, `Tab` and `Shift + Tab` move lines. On a Mac, use `Cmd`.

## 🤖 Use it with an AI

**Free, without a key:** press **Ask AI**, choose what you want, and press Claude, ChatGPT or Qwen. The question and your code are
copied, and the chat opens. Paste it there. Then copy the answer, paste it back here, and press **Use this**.

**With your own model:** press **Ask AI > Use my own model**. Any service that speaks the "OpenAI way" works, if it allows websites.
The key is only kept until you close the page. A free Claude or ChatGPT account has no key, so use the first way for those.

**With [Ollama](https://ollama.com) on your own computer**, free and private. Ollama must allow this website first:

```bash
# Mac: type this, then quit Ollama and open it again
launchctl setenv OLLAMA_ORIGINS "https://wonka15.github.io"
ollama pull qwen2.5-coder
```

Address: `http://localhost:11434/v1`, model: `qwen2.5-coder`. This works in a browser on the same computer, not on your phone. Safari
may block it, so use Chrome or Firefox.

## 🛠️ Let an AI change this editor

Any AI can do it: free Claude, free ChatGPT, Qwen, or your own model. You don't have to find the right lines yourself.

1. Press **Ask AI > Change this editor**. Choose the part, and write what you want: "Add a lesson about files".
2. Press Claude, ChatGPT or Qwen, and paste. The question already has the file and the rules of this project in it.
3. Copy the whole answer and paste it back. The editor puts the changes into the file, and checks that nothing is broken.
4. Press **Copy the file and open GitHub**. There, choose all, paste, and press **Commit changes**. After two minutes it is live.

A change does not fit? Press the copy button under the message, send it to the AI, and let it try again. And whatever happens:
GitHub keeps every old version. Open the file and press **History**.

**A whole new language** works the same way: choose **Add a whole new language**.

The small C engine (`inside/c-engine.js`) is too long for most free chats. For that one, use an AI that can open the repository.

## 🎯 Learning packs

Press **Learn > Practice** to get one. An AI can make new ones about anything: **Ask AI > Make a learning pack for me**, and paste the
answer back. A pack is only words, so it can never do any harm to the editor.

To put a pack here for everybody: save it as a file, upload it into the folder `packs`, and add one line for it in `packs/list.json`.

## ✈️ Without internet

Open the editor once with internet, then press **Menu > Take it offline**. When it says "Ready", everything works on the train:
writing, checking, running, lessons and your packs. Only links and AI chats need internet. Swift, GDScript and Rust are checked, but
they run on websites, so running them needs internet too.

**On an iPhone or iPad,** add it to the home screen first, and then start working. The app keeps its own projects, separate from Safari.
To bring projects along, use **Menu > Back up everything**, and open that file in the app.

## 🗺️ What is what

| File or folder | What it does | Change it? |
| --- | --- | --- |
| 🗣️ `languages/` | **One file for each language:** colors, checks, help, lessons, links | **Yes!** |
| 🎯 `packs/` | The learning packs | **Yes!** |
| 📚 `scripts/examples.js` | The examples | **Yes!** |
| 🎨 `style.css` | How it looks | Sometimes |
| 📄 `index.html` | What is on the screen | Sometimes |
| 🤖 `scripts/ai.js`, `ask.js`, `change.js` | Questions for the AI, and what to do with the answers | Sometimes |
| 📖 `scripts/learn.js`, `packs.js` | The Learn window and the tasks | Sometimes |
| ✈️ `sw.js`, `scripts/offline.js` | Works without internet | With care |
| 🔎 `scripts/check.js` | Tools that all checkers share | With care |
| ⚙️ the rest of `scripts/` | Editor, colors, saving, running, buttons | With care |
| 📦 `inside/` | What lives inside the Result window, and the small C engine | With care |
| 🖥️ `desktop/` | The Mac and Windows apps | With care |
| 📱 `tests/` | Tries the editor as an iPad, a Pixel 4 XL and more | With care |
| 🔒 `vendor/` | Other people's code: Skulpt, Acorn, Processing.js | Never |

## #️⃣ Hashtags: find any part fast

Open a file, press **Ctrl+F** (**Cmd+F** on a Mac), and type the hashtag.

| I want to change... | Open | Search for |
| --- | --- | --- |
| A lesson | `languages/...` | `learn` |
| A video or a book | `languages/...` | `links` |
| What the checker says | `languages/...` | `MISTAKES` |
| What Buddy says when Python breaks | `languages/python.js` | `PY_HELP` |
| The questions for the AI | `scripts/ai.js` | `WISHES` |
| The colors | `style.css` | `#COLORS` |
| The dark colors | `style.css` | `#DARK` |
| The colors of the code | `style.css` | `#CODE-COLORS` |
| Something that is only wrong on phones | `style.css` | `#PHONE` |
| The buttons at the top | `index.html` | `#TOP-BAR` |
| The row of signs | `index.html` | `#SIGNS` |

**The colors in the notes:** 🟢 how it works, 🟣 safe for you to change, 🔴 look here when something breaks.

## ➕ Add a language

1. Copy a file in `languages`, for example `rust.js`, and give it the new name.
2. Change what is between `addLanguage({` and `});`. Everything there has a name that says what it is.
3. Add one line for it in `index.html`, under the other languages. The button appears by itself.
4. Add its name to `FILES` in `sw.js`, so it works without internet.

## 🔴 Good to know

- **Your projects live in one browser on one device.** Clearing the browser's website data deletes them. Use **Menu > Download** for
  anything important.
- **The Python is a small one:** no `match`, no `:=`, no `json`, no `numpy`. **The C** has no `goto` and no files.
  **Processing** has no libraries.
- **JavaScript or Processing that never ends** (`while (true) {}`) can freeze the page. Close it and open it again. Your code was saved
  first. In Python and C, just press Stop.
- **A shared link is a copy.** Read code from other people before you run it. It runs in a locked box and can't see your projects.

## 💻 Run it on your own computer

```bash
git clone https://github.com/Wonka15/CodeaStream-IDE.git
cd CodeaStream-IDE
python3 -m http.server
```

Then open http://localhost:8000.

## 🌍 Put it online

On GitHub: **Settings > Pages**, choose the branch **main** and the folder **/ (root)**, press **Save**, and wait about two minutes.

## Credits

Made by Wonka15, with [Claude](https://claude.com) as coding partner. MIT license, see `LICENSE`.
[Skulpt](https://skulpt.org) runs Python, [Acorn](https://github.com/acornjs/acorn) reads JavaScript, and
[Processing.js](https://github.com/processing-js/processing-js) runs Processing. Their licenses are in `vendor/`.
