// ============================================================================
// #SWIFT   Colors, checks and lessons for Swift
// 🟢 HOW IT WORKS: a real Swift compiler is too big for a web page. This file looks for the mistakes that people make most: quotes,
//    brackets, words from other languages, and changing a let. To really run it, the editor gives you links to free websites.
// 🟣 BEGINNER TIP: add a lesson at the end, under "learn". Add a mistake under SWIFT_MISTAKES.
// 🔴 DEBUG: "Nothing found" does not mean "perfect". Only a real Swift compiler can say that.
// ============================================================================
const SWIFT_WORDS = 'actor as associatedtype async await break case catch class continue default defer deinit do else enum extension '
  + 'fallthrough false fileprivate for func guard if import in init inout internal is lazy let mutating nil nonisolated open operator '
  + 'override private protocol public repeat rethrows return self Self some any static struct subscript super switch throw throws true try '
  + 'typealias unowned var weak where while';
const SWIFT_HIDE = { comment: '//', block: ['/*', '*/'], nested: true, raw: [['##"', '"##'], ['#"', '"#']], triple: ['"""'], quotes: ['"'], inside: '\\(' };

const SWIFT_MISTAKES = [
  [/[“”‘’]/, 'These quotes are the curly kind. Code needs the straight ones: "'],
  [/^\s*(?:def|function|fn|fun)\s+(\w+)\s*\(/, 'In Swift, a function starts with func: func $1() { }'],
  [/^\s*const\s+\w+/, 'In Swift, something that never changes starts with let'],
  [/^\s*(?:\}\s*)?(?:elif|elsif|elseif)\b/, 'In Swift, write: else if'],
  [/\bconsole\.log\b|\bprintf\s*\(|\bprintln!?\s*\(/, 'In Swift, print("Hello") shows something.'],
  [/(?<![\w.])(?:null|None|NULL)\b/, 'In Swift, nothing is called nil'],
  [/(?<![\w.])(?:True|False)\b/, 'true and false are written small in Swift.'],
  [/^\s*for\s*\(.*;.*;/, 'In Swift, a loop looks like this: for i in 0..<5 { }'],
  [/\w(?:\+\+|--)(?!\w)/, 'Swift has no ++ and --. Use += 1 or -= 1'],
  [/^\s*(?:int|float|string|double|bool|String|Int|Double|Bool)\s+\w+\s*=/, 'In Swift, the kind comes after the name: var age: Int = 7. Often you can leave it out: var age = 7'],
  [/(?<!#)'\w+'/, 'Swift uses double quotes for every text: "hello"'],
  [/^\s*(?:if|while)\b[^{=!<>]*(?<![\w)]\s*let[^{]*)[\w)\]]\s+=\s+[^={]+\{\s*$(?<!\b(?:let|var|case)\b.*)/, 'One = puts something into a name. To compare two things, use two: =='],
  [/^\s*(?:let|var)\s+\w+\s*$/, 'This needs a value or a kind, like var age = 7 or var age: Int'],
  [/;\s*$/, 'Swift needs no ; at the end of a line.', 'tip'],
  [/^\s*(?:if|while)\s*\([^()]*\)\s*\{/, 'Swift needs no ( ) around the question.', 'tip'],
];

// Checks a whole Swift file.
function checkSwift(code) {
  const { bare, problems } = hideTexts(code, SWIFT_HIDE);
  const found = [...problems, ...checkPatterns(bare, SWIFT_MISTAKES)];
  if (!found.some((one) => one.level === 'mistake')) found.push(...checkBrackets(bare));
  if (!found.some((one) => one.level === 'mistake')) {
    found.push(...checkFixedNames(bare, /\blet\s+(\w+)(?:\s*:[^=\n]+)?\s*=(?!=)/g, /$^/, '“$1” was made with let, so it never changes. Make it with var.'));
    // An if, while or for needs a { on the same line, or at least very soon.
    const lines = bare.split('\n');
    lines.forEach((text, index) => {
      if (/^\s*(?:if|while|for)\b/.test(text) && /[\w)\]"]\s*$/.test(text) && !text.includes('{') && !/\b(?:let|var|case)\b/.test(text)) {
        const next = lines.slice(index + 1).find((one) => one.trim()) || '';
        if (!/[{]|^\s*(?:&&|\|\||,|\.|\?|:|where)/.test(next)) found.push(mistake(index + 1, 'A { is missing at the end of this line.'));
      }
      if (/^\s*guard\b.*\{\s*$/.test(text) && !/\belse\b/.test(text)) found.push(mistake(index + 1, 'A guard needs an else: guard x > 0 else { return }'));
    });
  }
  return sortNotes(found);
}

addLanguage({
  id: 'swift', name: 'Swift', file: 'main.swift', indent: '    ', runs: 'away', check: checkSwift, hide: SWIFT_HIDE,
  about: 'Swift is for apps on the iPhone, iPad and Mac.',
  away: [['SwiftFiddle', 'https://swiftfiddle.com/'], ['Coddy Swift playground', 'https://coddy.tech/playground/swift']],
  awayTip: 'On an iPad or a Mac, the free app Swift Playground runs it too.',
  colors: [
    ['comment', '//.*|/\\*[\\s\\S]*?(?:\\*/|$(?![\\s\\S]))'],
    ['text', '"""[\\s\\S]*?(?:"""|$(?![\\s\\S]))|"(?:\\\\.|[^"\\\\\\n])*"?'],
    ['word', `@\\w+|#\\w+|${anyOf(SWIFT_WORDS)}`],
    ['tool', '[A-Za-z_]\\w*(?=\\()|\\b[A-Z]\\w*\\b'],
    ['number', '\\b\\d[\\w]*(?:\\.\\d\\w*)?\\b'],
    ['', '\\w+'],
  ],
  starter: `// This is Swift.
let name = "Noah"
print("Hello from Swift, \\(name)!")

for number in 1...5 {
    print("\\(number) times 7 is \\(number * 7)")
}
`,
  // 🟣 BEGINNER TIP: a new video, book or website? Copy one line: what it is, its name, a few words, and the address.
  links: [
    ['video', '100 Days of SwiftUI', 'One hour a day, from zero to real apps. Videos, texts and tests.', 'https://www.hackingwithswift.com/100/swiftui'],
    ['video', 'Swift, freeCodeCamp', 'The language in one video, 7 hours.', 'https://www.youtube.com/watch?v=8Xg7E9shq0U'],
    ['book', 'The Swift Programming Language', 'The official book by Apple. Start with “A Swift Tour”.', 'https://docs.swift.org/swift-book/documentation/the-swift-programming-language/'],
    ['site', 'Apple’s SwiftUI tutorials', 'Build your first app with Apple.', 'https://developer.apple.com/tutorials/swiftui'],
  ],
  learn: [
    ['show', 'Show something', '\\( ) puts a value into a text.', 'print("Hello!")\nprint("2 + 3 is \\(2 + 3)")'],
    ['name', 'Remember something', 'let never changes. var can change later.', 'let name = "Noah"\nvar age = 7\nage += 1\nprint(name, age)'],
    ['if', 'Decide', '== means “is the same as”. No ( ) needed around the question.', 'let points = 12\nif points > 10 {\n    print("You win!")\n} else if points == 10 {\n    print("So close!")\n} else {\n    print("Try again.")\n}'],
    ['loop', 'Repeat', '0..<5 counts 0, 1, 2, 3, 4. With 1...5 the 5 is included.', 'for i in 0..<5 {\n    print("Lap \\(i)")\n}'],
    ['while', 'Repeat until', 'while keeps going as long as the question is true.', 'var fuel = 3\nwhile fuel > 0 {\n    print("Flying... \\(fuel)")\n    fuel -= 1\n}\nprint("Landed.")'],
    ['list', 'A list of things', 'The first item has number 0.', 'var colors = ["red", "green"]\ncolors.append("blue")\nprint(colors[0], colors.count)\nfor color in colors {\n    print(color)\n}'],
    ['function', 'Make your own command', '-> Int says what it gives back. When you use it, write the name of the input too.', 'func double(number: Int) -> Int {\n    return number * 2\n}\n\nprint(double(number: 21))'],
    ['maybe', 'Maybe there, maybe not', 'Int("abc") may be nothing. if let only goes on if there really is a value.', 'if let number = Int("42") {\n    print("It is \\(number)")\n} else {\n    print("That is not a number.")\n}'],
    ['thing', 'Make your own kind of thing', 'A struct is a plan. mutating means: this changes the knight.', 'struct Knight {\n    var name: String\n    var health = 100\n\n    mutating func hit(_ damage: Int) {\n        health -= damage\n    }\n}\n\nvar hero = Knight(name: "Red")\nhero.hit(30)\nprint(hero.name, hero.health)'],
    ['app', 'A screen for an app', 'This is SwiftUI. It runs in Xcode or Swift Playground, not on the websites.', 'import SwiftUI\n\nstruct ContentView: View {\n    @State private var count = 0\n\n    var body: some View {\n        Button("Pressed \\(count) times") {\n            count += 1\n        }\n    }\n}'],
  ],
});
