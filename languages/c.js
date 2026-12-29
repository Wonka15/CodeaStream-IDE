// ============================================================================
// #C   Colors, checks and lessons for C
// 🟢 HOW IT WORKS: the hard work is in inside/c-engine.js. It reads C like a real compiler, explains mistakes, and can run it.
// 🟣 BEGINNER TIP: add a lesson at the end, under "learn".
// 🔴 DEBUG: good C is marked as wrong? See the list of things that are missing at the top of inside/c-engine.js.
// ============================================================================
const C_WORDS = 'auto break case char const continue default do double else enum extern float for goto if inline int long register return '
  + 'short signed sizeof static struct switch typedef union unsigned void volatile while bool true false NULL size_t';

addLanguage({
  id: 'c', name: 'C', file: 'main.c', indent: '    ', runs: 'c', check: (code) => CEngine.check(code), needs: ['inside/c-engine.js'],
  hide: { comment: '//', block: ['/*', '*/'], quotes: ['"', "'"] },
  about: 'C is close to the machine. Linux, Python and many game engines are built on it.',
  help: [],
  colors: [
    ['comment', '//.*|/\\*[\\s\\S]*?(?:\\*/|$(?![\\s\\S]))'],
    ['text', '"(?:\\\\.|[^"\\\\\\n])*"?|\'(?:\\\\.|[^\'\\\\\\n])*\'?|<\\w+\\.h>'],
    ['word', `^[ \\t]*#[ \\t]*\\w+|${anyOf(C_WORDS)}`],
    ['tool', '[A-Za-z_]\\w*(?=\\()'],
    ['number', '\\b\\d[\\w.]*\\b'],
    ['', '\\w+'],
  ],
  starter: `// This is C. Press Run!
#include <stdio.h>

int main(void) {
    printf("Hello from C!\\n");

    for (int i = 1; i <= 5; i++) {
        printf("%d times 7 is %d\\n", i, i * 7);
    }
    return 0;
}
`,
  // 🟣 BEGINNER TIP: a new video, book or website? Copy one line: what it is, its name, a few words, and the address.
  links: [
    ['video', 'C full course, Bro Code', 'One lively video for beginners, with small games.', 'https://www.youtube.com/watch?v=87SH2Cn0s9A'],
    ['video', 'Harvard CS50', 'The famous first course about computers. It starts with C.', 'https://cs50.harvard.edu/x/'],
    ['book', 'Beej’s Guide to C', 'Funny and very clear. Read online, or save the PDF.', 'https://beej.us/guide/bgc/'],
    ['book', 'Beej’s Guide to C (PDF)', 'The same book as one file, to read without internet.', 'https://beej.us/guide/bgc/pdf/bgc_A4.pdf'],
  ],
  learn: [
    ['show', 'Show something', '%d is the place for a whole number, %s for a text. \\n starts a new line.', '#include <stdio.h>\n\nint main(void) {\n    printf("Hello!\\n");\n    printf("2 + 3 is %d\\n", 2 + 3);\n    return 0;\n}'],
    ['name', 'Remember something', 'In C you say what kind it is: int is a whole number, double has a point.', 'int age = 7;\ndouble price = 2.5;\nchar letter = \'A\';\nage = age + 1;\nprintf("%d %.2f %c\\n", age, price, letter);'],
    ['ask', 'Ask a question', 'scanf needs the & in front of the name. It says where to put the answer.', 'int age;\nprintf("How old are you? ");\nscanf("%d", &age);\nprintf("Next year: %d\\n", age + 1);'],
    ['if', 'Decide', '== means “is the same as”. The question stands in ( ), and what happens in { }.', 'int points = 12;\nif (points > 10) {\n    printf("You win!\\n");\n} else if (points == 10) {\n    printf("So close!\\n");\n} else {\n    printf("Try again.\\n");\n}'],
    ['loop', 'Repeat', 'Start at 0; go on while i is below 5; add 1 each time.', 'for (int i = 0; i < 5; i++) {\n    printf("Lap %d\\n", i);\n}'],
    ['while', 'Repeat until', 'while keeps going as long as the question is true.', 'int fuel = 3;\nwhile (fuel > 0) {\n    printf("Flying... %d\\n", fuel);\n    fuel--;\n}\nprintf("Landed.\\n");'],
    ['list', 'A list of things', 'An array has a fixed size. The first item has number 0, so the last one here is number 2.', 'int points[3] = {10, 25, 7};\nfor (int i = 0; i < 3; i++) {\n    printf("%d\\n", points[i]);\n}'],
    ['function', 'Make your own command', 'The first word is what it gives back. It must stand above main.', 'int twice(int number) {\n    return number * 2;\n}'],
    ['thing', 'Make your own kind of thing', 'A struct puts values together that belong together.', 'struct Knight {\n    char name[20];\n    int health;\n};\n\nstruct Knight hero = {"Red", 100};\nhero.health -= 30;\nprintf("%s %d\\n", hero.name, hero.health);'],
    ['pointer', 'Pointers', 'A pointer remembers where something is. & asks for the place, and * goes there.', 'int gold = 5;\nint *place = &gold;\n*place = 100;\nprintf("%d\\n", gold);'],
  ],
});
