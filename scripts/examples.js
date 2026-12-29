// ============================================================================
// #EXAMPLES   The projects behind the "Examples" button
// 🟢 HOW IT WORKS: each example is one project. "tab" is the file that opens first. main.js shows them as a list.
// 🟣 BEGINNER TIP: add your own! Copy one block from { to }, and change the name, the words and the code. Code goes between two
//    `backticks`, so it can have many lines.
// 🔴 DEBUG: the list is empty? A comma between two blocks, or a backtick, is missing.
// ============================================================================
const EXAMPLES = [
  {
    name: 'Say hello', about: 'Python asks for your name', tab: 'py',
    files: { py: `# Python asks a question, and answers.
name = input("What is your name? ")
print("Hello, " + name + "!")

# len() counts the letters.
print("Your name has", len(name), "letters.")
` },
  },
  {
    name: 'Guess the number', about: 'A small game with if and while', tab: 'py',
    files: { py: `import random

secret = random.randint(1, 20)   # a number from 1 to 20
tries = 0
print("I picked a number from 1 to 20.")

while True:
    guess = int(input("Your guess: "))
    tries = tries + 1

    if guess < secret:
        print("Too low!")
    elif guess > secret:
        print("Too high!")
    else:
        print("Yes! You needed", tries, "tries.")
        break
` },
  },
  {
    name: 'Turtle flower', about: 'Draw a picture with loops', tab: 'py',
    files: { py: `import turtle

pen = turtle.Turtle()
pen.speed(0)          # 0 is the fastest
pen.width(2)
colors = ["#e4572e", "#f3a712", "#3a86c8", "#2f9e6e"]

# 36 circles, each one turned a little further
for i in range(36):
    pen.color(colors[i % 4])
    pen.circle(60)
    pen.right(10)

pen.hideturtle()
` },
  },
  {
    name: 'Roll the dice', about: 'Lists and bars made of text', tab: 'py',
    files: { py: `import random

# How often does each number come up?
counts = [0, 0, 0, 0, 0, 0]

for roll in range(60):
    number = random.randint(1, 6)
    counts[number - 1] += 1

for number in range(1, 7):
    amount = counts[number - 1]
    print(number, "#" * amount, amount)
` },
  },
  {
    name: 'Color button', about: 'A web page that changes when you click', tab: 'js',
    files: {
      html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Color button</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>What color today?</h1>
  <button id="change">Change it</button>
  <p id="name">Press the button.</p>
  <script src="script.js"></script>
</body>
</html>
`,
      css: `body {
  display: grid;
  place-content: center;
  justify-items: center;
  min-height: 90vh;
  font-family: sans-serif;
  transition: background 0.5s;
}
button {
  padding: 14px 24px;
  border: none;
  border-radius: 10px;
  background: #15302b;
  color: white;
  font-size: 18px;
}
`,
      js: `// Add your own colors to this list.
const colors = ["gold", "tomato", "skyblue", "palegreen", "plum"];
let number = 0;

const button = document.querySelector("#change");
const name = document.querySelector("#name");

button.onclick = () => {
  const color = colors[number % colors.length];
  document.body.style.background = color;
  name.textContent = color;
  number = number + 1;
  console.log("Clicked", number, "times");
};
`,
    },
  },
  {
    name: 'Drawing pad', about: 'Draw with a finger or the mouse', tab: 'js',
    files: {
      html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Drawing pad</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <p>
    <input type="color" id="color" value="#e4572e" aria-label="Color">
    <input type="range" id="size" min="2" max="40" value="8" aria-label="Size">
    <button id="clear">Clear</button>
  </p>
  <canvas id="pad" width="600" height="400"></canvas>
  <script src="script.js"></script>
</body>
</html>
`,
      css: `body {
  margin: 16px;
  font-family: sans-serif;
}
canvas {
  width: 100%;
  border: 2px solid #15302b;
  border-radius: 8px;
  touch-action: none;   /* so a finger draws and does not scroll */
}
`,
      js: `const pad = document.querySelector("#pad");
const color = document.querySelector("#color");
const size = document.querySelector("#size");
const pen = pad.getContext("2d");
pen.lineCap = "round";

// Where on the pad is the finger?
function place(event) {
  const scale = pad.width / pad.clientWidth;
  return [event.offsetX * scale, event.offsetY * scale];
}

pad.onpointerdown = (event) => {
  pad.setPointerCapture(event.pointerId);
  pen.beginPath();
  pen.moveTo(...place(event));
};

pad.onpointermove = (event) => {
  if (event.buttons === 0) return;   // nothing is pressed
  pen.strokeStyle = color.value;
  pen.lineWidth = size.value;
  pen.lineTo(...place(event));
  pen.stroke();
};

document.querySelector("#clear").onclick = () => {
  pen.clearRect(0, 0, pad.width, pad.height);
};
`,
    },
  },
];

// What a new, empty project starts with.
const STARTER = {
  name: 'My project', tab: 'html',
  files: {
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My page</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Hello!</h1>
  <p>Change these words, then press Run.</p>
  <script src="script.js"></script>
</body>
</html>
`,
    css: `body {
  margin: 40px;
  font-family: sans-serif;
  background: #fff3d6;
}
`,
    js: `// Words from here show up under "Messages".
console.log("Hello from JavaScript!");
`,
    py: `# This is Python. Press Run!
print("Hello from Python!")

for number in range(1, 6):
    print(number, "times 7 is", number * 7)
`,
  },
};
