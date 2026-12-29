// ============================================================================
// #PROCESSING   Colors, checks and lessons for Processing
// 🟢 HOW IT WORKS: Processing is Java, made for drawing. Processing.js (vendor/processing.min.js) runs it in the browser.
//    setup() runs once, and draw() again and again, 60 times a second.
// 🟣 BEGINNER TIP: add a lesson at the end, under "learn". Add a mistake under PROCESSING_MISTAKES.
// 🔴 DEBUG: works in the Processing app but not here? Libraries (import ...) and files from your computer are not available here.
// ============================================================================
const PROCESSING_WORDS = 'abstract boolean break byte case catch char class color continue default do double else extends false final '
  + 'finally float for if implements import instanceof int interface long new null private protected public return short static String '
  + 'super switch this throw throws true try void while PVector PImage PFont PShape ArrayList HashMap Table';
const PROCESSING_TOOLS = 'size background fill noFill stroke noStroke strokeWeight strokeCap strokeJoin rect ellipse circle square line point '
  + 'triangle quad arc bezier curve text textSize textAlign textFont createFont loadFont textWidth beginShape endShape vertex curveVertex '
  + 'bezierVertex translate rotate scale pushMatrix popMatrix pushStyle popStyle rectMode ellipseMode imageMode colorMode smooth noSmooth '
  + 'frameRate noLoop loop redraw random randomSeed noise noiseSeed noiseDetail map constrain dist lerp lerpColor norm mag abs sin cos tan '
  + 'asin acos atan atan2 sqrt sq pow exp log floor ceil round min max radians degrees print println str int float char boolean color red '
  + 'green blue alpha hue saturation brightness image loadImage createImage tint noTint get set loadPixels updatePixels filter blend save '
  + 'saveFrame hint link init millis second minute hour day month year cursor noCursor nf nfc nfp nfs split splitTokens join trim append expand shorten '
  + 'reverse sort subset concat splice arrayCopy box sphere sphereDetail lights noLights ambientLight directionalLight pointLight camera '
  + 'perspective ortho rotateX rotateY rotateZ createGraphics exit setup draw mousePressed mouseReleased mouseMoved mouseDragged '
  + 'mouseClicked mouseWheel keyPressed keyReleased keyTyped settings fullScreen pixelDensity createShape shape loadShape hex unhex binary';
const PROCESSING_HIDE = { comment: '//', block: ['/*', '*/'], quotes: ['"', "'"] };

const PROCESSING_MISTAKES = [
  [/[“”‘’]/, 'These quotes are the curly kind. Code needs the straight ones: "'],
  [/^\s*(?:def|function|func|fn)\s+(\w+)/, 'In Processing, a function starts with what it gives back. For nothing: void $1() { }'],
  [/^\s*(?:let|var|const)\s+(\w+)/, 'Say what kind it is: int $1 = 5; or float $1 = 2.5;'],
  [/^\s*elif\b/, 'In Processing, write: else if'],
  [/^\s*(?:if|while)\s+[^(\s]/, 'The question after if and while needs ( ) around it.'],
  [/^\s*(?:if|while)\s*\([^=!<>()]*[^=!<>()]=[^=][^()]*\)/, 'One = puts something into a name. To compare two things, use two: =='],
  [/^\s*string\s+\w+/, 'String starts with a big letter.'],
  [/^\s*bool\s+\w+/, 'It is called boolean here.'],
  [/\bconsole\.log\b|^\s*printf?\s*\(\s*"_*"\s*%/, 'In Processing, println("Hello"); writes a line.'],
  [/^\s*import\s+(?!java\.util)/, 'Libraries don’t work in here. In the Processing app on your computer they do.', 'tip'],
  [/==\s*"|"\s*==/, 'To compare texts, use: a.equals("text")', 'tip'],
];

// Checks a whole sketch.
function checkProcessing(code) {
  const { bare, problems } = hideTexts(code, PROCESSING_HIDE);
  const found = [...problems, ...checkPatterns(bare, PROCESSING_MISTAKES)];
  const hasMistake = () => found.some((one) => one.level === 'mistake');
  if (!hasMistake()) found.push(...checkBrackets(bare));
  if (!hasMistake()) {
    found.push(...checkSemicolons(bare, /^(?:@|(?:else\s+)?(?:if|for|while|switch)\b.*\)$|else$|do$|try$|finally$|(?:public |private |abstract |static |final )*(?:class|interface|enum)\b|(?:extends|implements)\b)/));
    for (const line of findEmptyBlocks(bare)) found.push(mistake(line, 'This ; ends it right away, so nothing is repeated or decided. Take it out.'));
    // Names of functions with a small typing mistake, like elipse(50, 50, 20, 20)
    const known = new Set([...PROCESSING_TOOLS.split(' '), ...PROCESSING_WORDS.split(' ')]);
    for (const [, name] of bare.matchAll(/[\w\]>]\s+(\w+)\s*\([^)]*\)\s*\{/g)) known.add(name);
    for (const match of bare.matchAll(/(?<![\w.])(?<!new\s+)([a-z]\w*)\s*\(/g)) {
      const near = !known.has(match[1]) && nearWord(match[1], known);
      if (near) found.push(mistake(bare.slice(0, match.index).split('\n').length, `Processing doesn’t know “${match[1]}”. Did you mean ${near}?`));
    }
    if (/\bvoid\s+setup\b/.test(bare) && !/\bsize\s*\(|\bfullScreen\b/.test(bare)) found.push(tip(bare.slice(0, bare.search(/\bvoid\s+setup\b/)).split('\n').length, 'Say how big the picture is, first thing in setup: size(400, 400);'));
  }
  return sortNotes(found);
}

addLanguage({
  id: 'pde', name: 'Processing', file: 'sketch.pde', indent: '  ', runs: 'pde', check: checkProcessing, hide: PROCESSING_HIDE,
  about: 'Processing is for drawing, moving and playing with code. Artists and designers use it.',
  help: [
    [/(\S+) is not defined/, 'Processing doesn’t know “$1”. Is it spelled the same everywhere?'],
    [/(\S+) is not a function/, 'There is no function called “$1”. Check the spelling.'],
    [/of null|of undefined|null is not|undefined is not/, 'Something here is still empty. Did you make it in setup, with new?'],
  ],
  colors: [
    ['comment', '//.*|/\\*[\\s\\S]*?(?:\\*/|$(?![\\s\\S]))'],
    ['text', '"(?:\\\\.|[^"\\\\\\n])*"?|\'(?:\\\\.|[^\'\\\\\\n])*\'?'],
    ['word', anyOf(PROCESSING_WORDS)],
    ['tool', '[A-Za-z_]\\w*(?=\\()|\\b(?:mouseX|mouseY|pmouseX|pmouseY|width|height|frameCount|key|keyCode|mousePressed|keyPressed|PI|TWO_PI|HALF_PI)\\b'],
    ['number', '#[0-9a-fA-F]{6}\\b|\\b\\d[\\w.]*\\b'],
    ['', '\\w+'],
  ],
  starter: `// This is Processing. Press Run, then move the mouse!
void setup() {
  size(400, 400);
  background(21, 48, 43);
  noStroke();
}

void draw() {
  fill(random(255), 190, 140, 120);
  ellipse(mouseX, mouseY, 40, 40);
}
`,
  // 🟣 BEGINNER TIP: a new video, book or website? Copy one line: what it is, its name, a few words, and the address.
  links: [
    ['video', 'Creative Coding for Beginners', 'The Coding Train, 5 hours. The happiest teacher there is.', 'https://www.youtube.com/watch?v=4JzDttgdILQ'],
    ['video', 'Learning Processing', 'The same teacher in many small videos.', 'https://thecodingtrain.com/tracks/learning-processing'],
    ['book', 'Happy Coding tutorials', 'Short chapters with examples to change.', 'https://happycoding.io/tutorials/processing'],
    ['site', 'processing.org', 'The official tutorials, and a page for every function.', 'https://processing.org/tutorials'],
  ],
  learn: [
    ['show', 'Draw something', 'Numbers are pixels: from the left, from the top, how wide, how high.', 'void setup() {\n  size(400, 400);\n  background(255);\n  fill(255, 120, 80);\n  ellipse(200, 200, 150, 150);\n  rect(50, 50, 60, 60);\n}'],
    ['words', 'Write words', 'println writes below the picture, text writes into it.', 'println("Hello!");\ntextSize(32);\nfill(0);\ntext("Hello!", 50, 100);'],
    ['name', 'Remember something', 'Say what kind it is: int is a whole number, float has a point.', 'int points = 0;\nfloat speed = 2.5;\nString name = "Noah";'],
    ['loop', 'Move something', 'draw runs 60 times a second. Change x a little each time, and it moves.', 'float x = 0;\n\nvoid setup() {\n  size(400, 200);\n}\n\nvoid draw() {\n  background(20);\n  ellipse(x, 100, 40, 40);\n  x = x + 2;\n  if (x > width) {\n    x = 0;\n  }\n}'],
    ['mouse', 'Follow the mouse', 'mouseX and mouseY always know where the mouse or the finger is.', 'void setup() {\n  size(400, 400);\n}\n\nvoid draw() {\n  background(255);\n  line(0, 0, mouseX, mouseY);\n}'],
    ['click', 'React to a click', 'mousePressed runs once for every click.', 'void setup() {\n  size(400, 400);\n}\n\nvoid draw() {\n}\n\nvoid mousePressed() {\n  fill(random(255), random(255), random(255));\n  rect(mouseX, mouseY, 50, 50);\n}'],
    ['if', 'Decide', '== means “is the same as”.', 'if (mouseX > width / 2) {\n  background(255, 200, 0);\n} else {\n  background(0, 100, 200);\n}'],
    ['repeat', 'Repeat', 'Ten circles in a row, without writing ten lines.', 'void setup() {\n  size(400, 100);\n  for (int i = 0; i < 10; i++) {\n    ellipse(20 + i * 40, 50, 30, 30);\n  }\n}'],
    ['function', 'Make your own command', 'void means it gives nothing back. Then use it as often as you like.', 'void star(float x, float y) {\n  line(x - 10, y, x + 10, y);\n  line(x, y - 10, x, y + 10);\n}'],
    ['thing', 'Make your own kind of thing', 'A class is a plan. You can make a hundred balls from it.', 'class Ball {\n  float x, y;\n\n  Ball(float startX, float startY) {\n    x = startX;\n    y = startY;\n  }\n\n  void show() {\n    ellipse(x, y, 20, 20);\n  }\n}'],
  ],
});
