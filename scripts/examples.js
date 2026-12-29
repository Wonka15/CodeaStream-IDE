// ============================================================================
// #EXAMPLES   Small finished projects, at the end of the "Learn" window
// 🟢 HOW IT WORKS: each example is one project. "tab" is the language that opens first. main.js shows the ones that fit to your language.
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
  {
    name: 'Guess in C', about: 'Read a number with scanf and compare', tab: 'c',
    files: { c: `#include <stdio.h>
#include <stdlib.h>
#include <time.h>

int main(void) {
    srand(time(NULL));             // start the dice somewhere new
    int secret = rand() % 20 + 1;  // 1 to 20
    int guess = 0, tries = 0;

    printf("I picked a number from 1 to 20.\\n");
    while (guess != secret) {
        printf("Your guess: ");
        scanf("%d", &guess);
        tries++;
        if (guess < secret) printf("Too low!\\n");
        if (guess > secret) printf("Too high!\\n");
    }
    printf("Yes! You needed %d tries.\\n", tries);
    return 0;
}
` },
  },
  {
    name: 'Knights in C', about: 'struct, pointers and a small fight', tab: 'c',
    files: { c: `#include <stdio.h>

struct Knight {
    char name[20];
    int health;
    int power;
};

// The * means: we get the real knight, not a copy.
void hit(struct Knight *target, struct Knight *attacker) {
    target->health -= attacker->power;
    printf("%s hits %s. %s has %d left.\\n",
        attacker->name, target->name, target->name, target->health);
}

int main(void) {
    struct Knight red = {"Red", 100, 30};
    struct Knight blue = {"Blue", 80, 40};

    while (red.health > 0 && blue.health > 0) {
        hit(&blue, &red);
        if (blue.health > 0) hit(&red, &blue);
    }
    printf("%s wins!\\n", red.health > 0 ? red.name : blue.name);
    return 0;
}
` },
  },
  {
    name: 'Bouncing balls', about: 'A class, a list, and movement', tab: 'pde',
    files: { pde: `Ball[] balls = new Ball[12];

void setup() {
  size(400, 400);
  noStroke();
  for (int i = 0; i < balls.length; i++) {
    balls[i] = new Ball();
  }
}

void draw() {
  background(21, 48, 43);
  for (int i = 0; i < balls.length; i++) {
    balls[i].move();
    balls[i].show();
  }
}

class Ball {
  float x = random(50, 350);
  float y = random(50, 350);
  float speedX = random(-3, 3);
  float speedY = random(-3, 3);
  float big = random(15, 50);
  color paint = color(random(120, 255), random(120, 220), 140);

  void move() {
    x += speedX;
    y += speedY;
    if (x < big / 2 || x > width - big / 2) speedX = -speedX;
    if (y < big / 2 || y > height - big / 2) speedY = -speedY;
  }

  void show() {
    fill(paint);
    ellipse(x, y, big, big);
  }
}
` },
  },
  {
    name: 'Player for Godot', about: 'Walk and jump, for a CharacterBody2D', tab: 'gd',
    files: { gd: `extends CharacterBody2D
# Put this on a CharacterBody2D with a CollisionShape2D and a Sprite2D.

const SPEED = 300.0
const JUMP = -400.0

func _physics_process(delta):
	# Fall, when there is no floor.
	if not is_on_floor():
		velocity += get_gravity() * delta

	# Jump with the space bar.
	if Input.is_action_just_pressed("ui_accept") and is_on_floor():
		velocity.y = JUMP

	# Walk with the arrow keys.
	var direction = Input.get_axis("ui_left", "ui_right")
	velocity.x = direction * SPEED
	move_and_slide()
` },
  },
  {
    name: 'Shopping list in Swift', about: 'struct, a list, and adding up', tab: 'swift',
    files: { swift: `struct Item {
    let name: String
    var price: Double
}

let list = [
    Item(name: "Apples", price: 2.5),
    Item(name: "Bread", price: 3.0),
    Item(name: "Cheese", price: 6.25),
]

var total = 0.0
for item in list {
    print("\\(item.name) costs \\(item.price)")
    total += item.price
}
print("Together: \\(total)")
` },
  },
  {
    name: 'Knights in Rust', about: 'struct, impl and mut', tab: 'rs',
    files: { rs: `struct Knight {
    name: String,
    health: i32,
}

impl Knight {
    // &mut self means: this may change the knight.
    fn hit(&mut self, damage: i32) {
        self.health -= damage;
        println!("{} has {} left.", self.name, self.health);
    }
}

fn main() {
    let mut hero = Knight {
        name: String::from("Red"),
        health: 100,
    };

    while hero.health > 0 {
        hero.hit(35);
    }
    println!("{} is out!", hero.name);
}
` },
  },
];

// What a new, empty project starts with. Each language has its own beginning, in its file in the folder "languages".
const STARTER = {
  name: 'My project', tab: 'py',
  files: Object.fromEntries(Object.values(LANGUAGES).map((language) => [language.id, language.starter])),
};
