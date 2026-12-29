// ============================================================================
// #GDSCRIPT   Colors, checks and lessons for GDScript, the language of the Godot game engine
// 🟢 HOW IT WORKS: GDScript needs the Godot engine to run. This file looks for the mistakes that people make most: colons, tabs, words
//    from Python, and words from old Godot 3 that have a new name in Godot 4.
// 🟣 BEGINNER TIP: add a lesson at the end, under "learn". Add a mistake under GD_MISTAKES.
// 🔴 DEBUG: "Nothing found" does not mean "perfect". Only Godot itself can say that.
// ============================================================================
const GD_WORDS = 'if elif else for while match when break continue pass return class class_name extends is in as self super signal func '
  + 'static const enum var breakpoint preload await yield assert void PI TAU INF NAN and or not true false null';
const GD_HIDE = { comment: '#', triple: ['"""', "'''"], raw: [['r"', '"'], ["r'", "'"]], quotes: ['"', "'"] };

const GD_MISTAKES = [
  [/[“”‘’]/, 'These quotes are the curly kind. Code needs the straight ones: "'],
  [/^\s*(?:def|function|fn)\s+(\w+)/, 'In GDScript, a function starts with func: func $1():'],
  [/^\s*else\s+if\b/, 'In GDScript, “else if” is one word: elif'],
  [/^\s*(?:let|int|float|String|bool)\s+(\w+)\s*=/, 'In GDScript, a new name starts with var: var $1 = 5'],
  [/(?<![\w.])(True|False)\b/, 'true and false are written small in GDScript.'],
  [/(?<![\w.])(?:None|nil|undefined)\b/, 'In GDScript, nothing is called null'],
  [/^\s*print\s+[^(\s]/, 'print needs brackets: print("Hello")'],
  [/\bconsole\.log\b|\bprintln\s*\(/, 'In GDScript, print("Hello") shows something.'],
  [/\w\s*(?:\+\+|--)\s*$/, 'To count up, GDScript uses: x += 1'],
  [/^\s*(?:if|elif|while)\b[^()[\]{}=!<>:]*[^=!<>:\s]\s*=\s*[^=]/, 'One = puts something into a name. To compare two things, use two: =='],
  [/^\s*(?:static\s+)?func\s+\w+\s*:/, 'A function needs ( ) after its name: func jump():'],
  [/^\s*onready\s+var/, 'In Godot 4 it is @onready, with an @ in front.'],
  [/^\s*export(?:\s*\([^)]*\))?\s+(?:onready\s+)?var/, 'In Godot 4 it is @export, with an @ in front: @export var speed: float = 5.0'],
  [/^\s*tool\s*$/, 'In Godot 4 it is @tool, with an @ in front.'],
  [/(?<![\w.])yield\s*\(/, 'In Godot 4, yield is called await: await get_tree().create_timer(1.0).timeout'],
  [/(?<![\w])(KinematicBody2D|KinematicBody)\b/, '$1 has a new name in Godot 4: CharacterBody2D or CharacterBody3D'],
  [/(?<![\w])(Spatial|Sprite(?!2D|3D|Frames|Base)|Position2D|Position3D|RigidBody(?!2D|3D)|Area(?!2D|3D|Light)|Camera(?!2D|3D|Attributes|Feed|Server|Texture))\b(?=\s*$|\s*:|\.new)/, '$1 has a new name in Godot 4, with 2D or 3D at the end. Spatial is now Node3D.'],
  [/\.instance\(\)/, 'In Godot 4 it is called instantiate()'],
  [/\bmove_and_slide\(\s*\w/, 'In Godot 4, move_and_slide() needs nothing between its brackets. Set velocity in the line before.'],
  [/;\s*$/, 'GDScript needs no ; at the end of a line.', 'tip'],
];

// Checks a whole GDScript file.
function checkGDScript(code) {
  const { bare, problems } = hideTexts(code, GD_HIDE);
  const found = [...problems, ...checkPatterns(bare, GD_MISTAKES)];
  if (!found.some((one) => one.level === 'mistake')) found.push(...checkBrackets(bare));
  // Functions without a name inside brackets, like connect(func(): ...), make the steps harder to follow. Then we skip that check.
  const isHard = /[([,=]\s*func\b/.test(bare);
  if (!isHard && !found.some((one) => one.level === 'mistake')) found.push(...checkSteps(bare, 'if|elif|else|for|while|match|func|static func|class', 'one Tab'));
  return sortNotes(found);
}

addLanguage({
  id: 'gd', name: 'GDScript', file: 'player.gd', indent: '\t', runs: 'away', check: checkGDScript, hide: GD_HIDE,
  about: 'GDScript is the language of Godot, a free engine for games.',
  away: [['Coddy GDScript playground', 'https://coddy.tech/playground/gdscript'], ['Godot in the browser', 'https://editor.godotengine.org/']],
  awayTip: 'For a real game, paste it into a script in Godot.',
  colors: [
    ['comment', '#.*'],
    ['text', '[r&^$]?(?:"""[\\s\\S]*?(?:"""|$(?![\\s\\S]))|"(?:\\\\.|[^"\\\\\\n])*"?|\'(?:\\\\.|[^\'\\\\\\n])*\'?)'],
    ['tool', '@\\w+|\\$[\\w/%]+|%[A-Z]\\w*'],
    ['word', anyOf(GD_WORDS)],
    ['tool', '[A-Za-z_]\\w*(?=\\()|\\b[A-Z][a-z]\\w*\\b|\\b(?:int|float|bool)\\b'],
    ['number', '\\b\\d[\\w.]*\\b'],
    ['', '\\w+'],
  ],
  starter: `# This is GDScript, the language of Godot.
extends Node

func _ready():
	print("Hello from GDScript!")
	for number in range(1, 6):
		print(number, " times 7 is ", number * 7)
`,
  // 🟣 BEGINNER TIP: a new video, book or website? Copy one line: what it is, its name, a few words, and the address.
  links: [
    ['video', 'GDScript in one hour, Brackeys', 'Everything about the language, very well explained.', 'https://www.youtube.com/watch?v=e1zJS31tr88'],
    ['video', 'Your first game in Godot, Brackeys', 'A small platform game from beginning to end.', 'https://www.youtube.com/watch?v=LOhfqjmasi0'],
    ['site', 'Learn GDScript From Zero', 'A free course by GDQuest. You write code right in the page.', 'https://gdquest.github.io/learn-gdscript/'],
    ['book', 'The Godot handbook', 'The official one. Start with “Step by step”.', 'https://docs.godotengine.org/en/stable/'],
  ],
  learn: [
    ['show', 'Show something', '_ready runs once, when the game starts. print writes into the Output of Godot.', 'extends Node\n\nfunc _ready():\n\tprint("Hello!")\n\tprint("2 + 3 is ", 2 + 3)'],
    ['name', 'Remember something', '@export shows the value in Godot’s Inspector, so you can change it there.', 'var health = 100\nconst SPEED = 300.0\n@export var player_name = "Red"'],
    ['if', 'Decide', 'The lines with a Tab belong to the if. == means “is the same as”.', 'var points = 12\nif points > 10:\n\tprint("You win!")\nelif points == 10:\n\tprint("So close!")\nelse:\n\tprint("Try again.")'],
    ['loop', 'Repeat', 'range(5) counts 0, 1, 2, 3, 4.', 'for i in range(5):\n\tprint("Lap ", i)'],
    ['list', 'A list of things', 'The first item has number 0.', 'var colors = ["red", "green"]\ncolors.append("blue")\nprint(colors[0], " ", colors.size())\nfor color in colors:\n\tprint(color)'],
    ['function', 'Make your own command', '-> int says what it gives back.', 'func double(number: int) -> int:\n\treturn number * 2'],
    ['node', 'Use something in the scene', '$ finds a node below this one, by its name.', '@onready var sprite = $Sprite2D\n\nfunc _ready():\n\tsprite.modulate = Color.RED'],
    ['move', 'Move a player', 'delta is the time since the last picture. This is for a CharacterBody2D.', 'extends CharacterBody2D\n\nconst SPEED = 300.0\n\nfunc _physics_process(_delta):\n\tvar direction = Input.get_axis("ui_left", "ui_right")\n\tvelocity.x = direction * SPEED\n\tmove_and_slide()'],
    ['jump', 'Jump and fall', 'Up is minus in Godot 2D. Gravity pulls down a little more in every step.', 'extends CharacterBody2D\n\nconst JUMP = -400.0\n\nfunc _physics_process(delta):\n\tif not is_on_floor():\n\t\tvelocity += get_gravity() * delta\n\tif Input.is_action_just_pressed("ui_accept") and is_on_floor():\n\t\tvelocity.y = JUMP\n\tmove_and_slide()'],
    ['signal', 'Tell others that something happened', 'A signal is like shouting. Whoever is connected hears it.', 'signal died\n\nvar health = 100\n\nfunc hit(damage):\n\thealth -= damage\n\tif health <= 0:\n\t\tdied.emit()'],
  ],
});
