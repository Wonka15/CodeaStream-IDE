# 🐍 CodeStream IDE

![The editor: Python code on the left, a flower drawn by the turtle on the right, and Buddy the snake at the bottom](images/preview.jpg)

A small code editor that runs in your browser, on a computer, a tablet or a phone. Write **Python** or a **web page**, press **Run**,
and see it right away. There is nothing to install and no account. When something breaks, **Buddy** the snake tells you in plain
words what to look at.

The first version, from 2025, was a text box with a Run button. This is the grown-up one.

## 🚀 What it can do

- 🐍 **Run Python**, with questions (`input`), dice (`random`) and drawing (`turtle`)
- 🌐 **Run web pages**, with HTML, CSS and JavaScript in their own files. Switch on **Live** and it updates while you type
- 💬 **Explain mistakes.** Not "SyntaxError: bad input", but "This line needs a colon : at the end"
- 💾 **Save by itself**, as many projects as you like
- 🔗 **Share with a link.** Your code is inside the link
- 📚 **Examples** to open, change and break
- 📱 **Phone friendly,** with a row of signs like `( ) { }` above the keyboard
- 🌙 Light and dark colors, small and big letters

**Fast keys:** `Ctrl + Enter` runs, `Ctrl + S` saves, `Tab` and `Shift + Tab` move lines. On a Mac, use `Cmd`.

## 🗺️ What is what

| File or folder | What it does | Change it? |
| --- | --- | --- |
| 📄 `index.html` | What is on the screen | Sometimes |
| 🎨 `style.css` | How it looks | Sometimes |
| 📚 `scripts/examples.js` | The examples | **Yes, add your own!** |
| 💬 `scripts/buddy.js` | What Buddy says about mistakes | **Yes, teach it more!** |
| ✏️ `scripts/editor.js` | The box you type in | With care |
| 🖍️ `scripts/colors.js` | Colors the words in your code | With care |
| 💾 `scripts/projects.js` | Saving, sharing, opening, downloading | With care |
| ▶️ `scripts/run.js` | Runs your code in a locked box | With care |
| 🔌 `scripts/main.js` | Connects the buttons with all of it | With care |
| 📦 `inside/` | The helpers that live inside that box | With care |
| 🔒 `vendor/` | Skulpt, the Python. Other people's code | Never |

## #️⃣ Hashtags: find any part fast

Open a file, press **Ctrl+F** (**Cmd+F** on a Mac), and type the hashtag.

| I want to change... | Open | Search for |
| --- | --- | --- |
| The colors | `style.css` | `#COLORS` |
| The dark colors | `style.css` | `#DARK` |
| The colors of the code | `style.css` | `#CODE-COLORS` |
| Something that is only wrong on phones | `style.css` | `#PHONE` |
| The buttons at the top | `index.html` | `#TOP-BAR` |
| The row of signs | `index.html` | `#SIGNS` |
| An example | `scripts/examples.js` | `#EXAMPLES` |
| What Buddy says | `scripts/buddy.js` | `#BUDDY` |
| What a new project starts with | `scripts/examples.js` | `STARTER` |

**The colors in the notes:** 🟢 how it works, 🟣 safe for you to change, 🔴 look here when something breaks.

## 🟣 Two easy things to try

**Teach Buddy something.** In `scripts/buddy.js`, each line has a piece of an error message, and then Buddy's words:

```js
[/division by zero/, 'You are dividing by zero. Nobody can do that, not even a computer.'],
```

**Add an example.** In `scripts/examples.js`, copy one block from `{` to `},` and change the name, the words and the code.

## 🔴 Good to know

- **Your projects live in one browser on one device.** Clearing the browser's website data deletes them. Use **Menu > Download** for
  anything important.
- **The Python is a small one.** It knows what beginners use. It has no `match`, no `:=`, no `json` and no `numpy`.
- **JavaScript that never ends** (`while (true) {}`) can freeze the page. Close it and open it again. Your code was saved first.
  Python that never ends is no problem: press Stop.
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
Python by [Skulpt](https://skulpt.org), see `vendor/LICENSE-skulpt.txt`.
