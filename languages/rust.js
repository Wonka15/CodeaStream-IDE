// ============================================================================
// #RUST   Colors, checks and lessons for Rust
// 🟢 HOW IT WORKS: the real Rust compiler is too big for a web page. This file looks for the mistakes that people make most: a missing !
//    or ;, changing something without mut, quotes and brackets. "Run" opens the official Rust Playground with your code in it.
// 🟣 BEGINNER TIP: add a lesson at the end, under "learn". Add a mistake under RUST_MISTAKES.
// 🔴 DEBUG: "Nothing found" does not mean "perfect". Only the real compiler can say that, and Rust’s is famous for good explanations.
// ============================================================================
const RUST_WORDS = 'as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub '
  + 'ref return self Self static struct super trait true type unsafe use where while';
const RUST_KINDS = 'i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool char str String Vec Option Some None Result Ok Err Box';
const RUST_HIDE = {
  comment: '//', block: ['/*', '*/'], nested: true, quotes: ['"'], manyLines: true, letters: /^'(?:\\(?:x[\da-fA-F]{2}|u\{[\da-fA-F]+\}|.)|[^'\\])'/u,
  raw: [['br##"', '"##'], ['r##"', '"##'], ['br#"', '"#'], ['r#"', '"#'], ['br"', '"'], ['r"', '"']],
};

const RUST_MISTAKES = [
  [/[“”‘’]/, 'These quotes are the curly kind. Code needs the straight ones: "'],
  [/(?<![\w!.:])(println|print|eprintln|format|panic|assert|assert_eq)\s*\(/, '$1 needs a ! in Rust: $1!'],
  [/=\s*vec\s*\[[^\]]*,/, 'vec needs a ! in Rust: vec![1, 2, 3]'],
  [/^\s*(?:def|function|func|fun)\s+(\w+)\s*\(/, 'In Rust, a function starts with fn: fn $1() { }'],
  [/^\s*var\s+(\w+)/, 'In Rust, a new name starts with let. If it should change later: let mut $1'],
  [/^\s*(?:int|float|double|string|String|i32|f64)\s+(\w+)\s*=/, 'In Rust, write: let $1 = 5;'],
  [/^\s*(?:\}\s*)?(?:elif|elsif|elseif)\b/, 'In Rust, write: else if'],
  [/(?<![\w.:])(?:null|nil|NULL)\b/, 'Rust has no null. Something that may be missing is an Option: Some(5) or None'],
  [/(?<![\w.])(?:True|False)\b/, 'true and false are written small in Rust.'],
  [/\w(?:\+\+|--)\s*(?:;|\)|$)/, 'Rust has no ++ and --. Use += 1; or -= 1;'],
  [/^\s*for\s*\(.*;.*;/, 'In Rust, a loop looks like this: for i in 0..5 { }'],
  [/'(?!_+')\w{2,}'/, 'Single quotes hold just one letter. A text needs double quotes: "hello"'],
  [/:\s*String\s*=\s*"_*"\s*;/, 'A text in quotes is a &str. To make a String, add .to_string() behind it.'],
  [/^\s*(?:if|while)\s+[^{=!<>]*[\w)\]]\s+=\s+[^={]+\{\s*$(?<!\blet\b.*)/, 'One = puts something into a name. To compare two things, use two: =='],
  [/^\s*(?:if|while)\s*\([^()]*\)\s*\{/, 'Rust needs no ( ) around the question.', 'tip'],
  [/^\s*while\s+true\s*\{/, 'For a loop without an end, Rust has its own word: loop { }', 'tip'],
];

// Checks a whole Rust file.
function checkRust(code) {
  const { bare, problems } = hideTexts(code, RUST_HIDE);
  const found = [...problems, ...checkPatterns(bare, RUST_MISTAKES)];
  const hasMistake = () => found.some((one) => one.level === 'mistake');
  if (!hasMistake()) found.push(...checkBrackets(bare));
  if (!hasMistake()) {
    found.push(...checkFixedNames(bare, /\blet\s+(\w+)(?:\s*:[^=;\n]+)?\s*=(?!=)/g, /$^/, '“$1” was made without mut, so it never changes. Write: let mut $1'));
    // Lines that start with let, or end with a macro like println!(...), need a ;
    const lines = bare.split('\n');
    lines.forEach((text, index) => {
      const count = (sign) => text.split(sign).length;
      const isWhole = count('(') === count(')') && count('{') === count('}') && count('[') === count(']');
      if (!isWhole || !/[\w)\]"'?]\s*$/.test(text)) return;
      const next = lines.slice(index + 1).find((one) => one.trim())?.trim() || '';
      const goesOn = /^(?:[.?+\-*/%&|<>=,)\]{:]|else\b|as\b|where\b)/.test(next);
      const isLet = /^\s*let\s/.test(text), isPrint = /^\s*e?print(?:ln)?!\s*\(/.test(text);
      if ((isLet && !goesOn) || (isPrint && next && !goesOn && next[0] !== '}')) found.push(mistake(index + 1, 'A semicolon ; is missing at the end of this line.'));
    });
    if (!/\bfn\s+main\s*\(/.test(bare) && !/\b(?:pub|mod|#\[test\]|impl|struct|trait|use)\b/.test(bare)) found.push(tip(1, 'A Rust program starts in main: fn main() { }'));
  }
  return sortNotes(found);
}

addLanguage({
  id: 'rs', name: 'Rust', file: 'main.rs', indent: '    ', runs: 'away', check: checkRust, hide: RUST_HIDE,
  about: 'Rust is as fast as C, and its compiler catches many mistakes before they happen.',
  // The Rust Playground can take the code inside the link. Then you only have to press Run there.
  away: [['Rust Playground', 'https://play.rust-lang.org/', (code) => `https://play.rust-lang.org/?version=stable&mode=debug&edition=2021&code=${encodeURIComponent(code)}`]],
  awayTip: 'It is the official one, and its messages are very good. Read them slowly!',
  colors: [
    ['comment', '//.*|/\\*[\\s\\S]*?(?:\\*/|$(?![\\s\\S]))'],
    ['text', 'b?r#"[\\s\\S]*?(?:"#|$(?![\\s\\S]))|b?"(?:\\\\[\\s\\S]|[^"\\\\])*"?|b?\'(?:\\\\(?:u\\{\\w+\\}|x\\w\\w|.)|[^\'\\\\\\n])\''],
    ['number', '\'[a-z_]\\w*'],
    ['word', anyOf(RUST_WORDS)],
    ['tool', `[A-Za-z_]\\w*!|${anyOf(RUST_KINDS)}|[A-Za-z_]\\w*(?=\\()|\\b[A-Z]\\w*\\b|#!?\\[[^\\]\\n]*\\]`],
    ['number', '\\b\\d\\w*(?:\\.\\d\\w*)?\\b'],
    ['', '\\w+'],
  ],
  starter: `// This is Rust.
fn main() {
    let name = "Noah";
    println!("Hello from Rust, {name}!");

    for number in 1..=5 {
        println!("{} times 7 is {}", number, number * 7);
    }
}
`,
  // 🟣 BEGINNER TIP: a new video, book or website? Copy one line: what it is, its name, a few words, and the address.
  links: [
    ['video', 'Rust, freeCodeCamp', 'A full course for beginners, 14 hours.', 'https://www.youtube.com/watch?v=BpPEoZW5IiY'],
    ['book', 'The Rust Programming Language', 'Everybody calls it “the book”. Official, friendly and free.', 'https://doc.rust-lang.org/book/'],
    ['book', 'Rust by Example', 'Little text, a lot of code.', 'https://doc.rust-lang.org/rust-by-example/'],
    ['site', 'Rustlings', 'Small broken programs that you repair.', 'https://github.com/rust-lang/rustlings'],
  ],
  learn: [
    ['show', 'Show something', 'println! has a ! because it is a macro. { } is the place for a value.', 'fn main() {\n    println!("Hello!");\n    println!("2 + 3 is {}", 2 + 3);\n}'],
    ['name', 'Remember something', 'let never changes, unless you write mut. Rust wants you to say so.', 'let name = "Noah";\nlet mut age = 7;\nage += 1;\nprintln!("{name} {age}");'],
    ['if', 'Decide', '== means “is the same as”. No ( ) needed around the question.', 'let points = 12;\nif points > 10 {\n    println!("You win!");\n} else if points == 10 {\n    println!("So close!");\n} else {\n    println!("Try again.");\n}'],
    ['loop', 'Repeat', '0..5 counts 0, 1, 2, 3, 4. With 1..=5 the 5 is included.', 'for i in 0..5 {\n    println!("Lap {i}");\n}'],
    ['while', 'Repeat until', 'while keeps going as long as the question is true.', 'let mut fuel = 3;\nwhile fuel > 0 {\n    println!("Flying... {fuel}");\n    fuel -= 1;\n}\nprintln!("Landed.");'],
    ['list', 'A list of things', 'Vec is a list that can grow. The & means: only look, don’t take it away.', 'let mut colors = vec!["red", "green"];\ncolors.push("blue");\nprintln!("{} {}", colors[0], colors.len());\nfor color in &colors {\n    println!("{color}");\n}'],
    ['function', 'Make your own command', 'The last line without a ; is what it gives back.', 'fn double(number: i32) -> i32 {\n    number * 2\n}'],
    ['owner', 'Who owns it?', 'Every value has one owner. With & you lend it, and get to keep it.', 'fn length(text: &String) -> usize {\n    text.len()\n}\n\nfn main() {\n    let word = String::from("knight");\n    println!("{} has {} letters", word, length(&word));\n}'],
    ['match', 'Every possibility', 'match makes you think of every case. _ means: everything else.', 'let dice = 6;\nmatch dice {\n    1 => println!("Oh no."),\n    6 => println!("Six!"),\n    _ => println!("Fine."),\n}'],
    ['thing', 'Make your own kind of thing', 'struct says what it has, impl says what it can do.', 'struct Knight {\n    name: String,\n    health: i32,\n}\n\nimpl Knight {\n    fn hit(&mut self, damage: i32) {\n        self.health -= damage;\n    }\n}'],
  ],
});
