# 🐍 CodeStream IDE

![The editor: Processing code on the left, twelve bouncing balls on the right, and Buddy the snake at the bottom](images/preview.jpg)

My personal code editor, made for learning. Choose a language, and the whole editor switches to it: the colors, the checker, the
lessons and the AI questions. It runs in the browser, on a computer, a tablet or a phone. Nothing to install, no account.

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
- 🤖 **Ask an AI** for a hint, an explanation or an exercise, with free Claude, ChatGPT or Qwen, or with your own model
- 💾 **Save by itself**, as many projects as you like
- 🔗 **Share with a link**, open and download files, tidy up, light and dark colors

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

## 🛠️ Let an AI improve this editor

Every language is **one file** in the folder `languages`. That is small enough for a free chat:

1. Open the file here on GitHub, for example `languages/python.js`, and copy it.
2. Paste it into Claude, ChatGPT or Qwen, together with [AGENTS.md](AGENTS.md).
3. Say what you want: "Add a lesson about dictionaries", or "Add a check for a missing return".
4. Change the lines it gives you, press **Commit changes**, and wait about two minutes.

## 🗺️ What is what

| File or folder | What it does | Change it? |
| --- | --- | --- |
| 🗣️ `languages/` | **One file for each language:** colors, checks, help, lessons | **Yes!** |
| 📚 `scripts/examples.js` | The examples | **Yes!** |
| 🎨 `style.css` | How it looks | Sometimes |
| 📄 `index.html` | What is on the screen | Sometimes |
| 🤖 `scripts/ai.js` | Writes the questions for the AI | Sometimes |
| 🔎 `scripts/check.js` | Tools that all checkers share | With care |
| ⚙️ the rest of `scripts/` | Editor, colors, saving, running, buttons | With care |
| 📦 `inside/` | What lives inside the Result window, and the small C engine | With care |
| 🔒 `vendor/` | Other people's code: Skulpt, Acorn, Processing.js | Never |

## #️⃣ Hashtags: find any part fast

Open a file, press **Ctrl+F** (**Cmd+F** on a Mac), and type the hashtag.

| I want to change... | Open | Search for |
| --- | --- | --- |
| A lesson | `languages/...` | `learn` |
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
