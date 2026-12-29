// ============================================================================
// #C-ENGINE   A small C, made for learning
// 🟢 HOW IT WORKS: five steps, one after the other.
//      1. #C-WORDS    cuts your code into words, numbers and signs
//      2. #C-HASH     does the lines that start with #, like #include and #define
//      3. #C-GRAMMAR  reads the words like sentences, and checks that they make sense
//      4. #C-WRITE    writes the same program in JavaScript
//      5. #C-LIBRARY  has printf, scanf, strlen and the others
//    The editor uses steps 1 to 4 to check your code while you type. Only the Result window really runs it.
//    A pretend memory (one long row of bytes) makes pointers and arrays work like in real C.
// 🟣 BEGINNER TIP: every fail("...") is a sentence that Buddy says. You can write them nicer!
// 🔴 DEBUG: a program behaves differently here than with gcc? Not here on purpose: goto, files, bit fields, long double.
// ============================================================================
const CEngine = (() => {
  // A mistake in the C code, with its line and with plain words.
  class CError extends Error {
    constructor(words, line) { super(words); this.line = line; }
  }
  const fail = (words, line) => { throw new CError(words, line); };

  // ---------------------------------------------------------------- the kinds of values (types)
  const int = (size, signed = true, extra = {}) => ({ k: 'int', size, align: size, signed, ...extra });
  const INT = int(4), UINT = int(4, false), CHAR = int(1), LONG = int(8), SIZE = int(8, false);
  const BOOL = int(1, false, { bool: true });
  const FLOAT = { k: 'float', size: 4, align: 4 }, DOUBLE = { k: 'float', size: 8, align: 8 };
  const VOID = { k: 'void', size: 1, align: 1 };
  const pointer = (to) => ({ k: 'ptr', to, size: 8, align: 8 });
  const array = (of, n) => ({ k: 'arr', of, n, size: of.size * n, align: of.align });
  const TEXT = pointer(CHAR);
  const isBig = (t) => t.k === 'int' && t.size === 8;  // 64-bit numbers need JavaScript's BigInt.
  const isNumber = (t) => t.k === 'int' || t.k === 'float';

  // Says a type in words, for messages.
  function nameOf(t) {
    if (t.k === 'ptr') return `${nameOf(t.to)}*`;
    if (t.k === 'arr') return `${nameOf(t.of)}[]`;
    if (t.k === 'struct') return `struct ${t.name || ''}`.trim();
    if (t.k === 'float') return t.size === 4 ? 'float' : 'double';
    if (t.k === 'fn') return 'function';
    if (t.k === 'void') return 'void';
    if (t.bool) return 'bool';
    return (t.signed ? '' : 'unsigned ') + { 1: 'char', 2: 'short', 4: 'int', 8: 'long' }[t.size];
  }

  // ---------------------------------------------------------------- #C-WORDS
  const SIGNS = ['...', '<<=', '>>=', '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=',
    '&=', '|=', '^=', ...'+-*/%=<>!&|^~?:;,.(){}[]#'];
  const ESCAPES = { n: 10, t: 9, r: 13, 0: 0, a: 7, b: 8, f: 12, v: 11, '\\': 92, "'": 39, '"': 34, '?': 63 };

  // Cuts the code into words. Each one remembers its line.
  function cutWords(code) {
    const words = [];
    const bytesOf = new TextEncoder();
    let i = 0, line = 1, first = true;
    const add = (kind, value, more = {}) => { words.push({ kind, value, line, first, at: i, ...more }); first = false; };

    // Reads what stands between two quotes, and gives back its bytes.
    function readQuoted(quote) {
      const bytes = [];
      const start = line;
      i++;
      for (;;) {
        const sign = code[i];
        if (sign === undefined || sign === '\n') {
          fail(quote === '"' ? 'A quote " is missing. A text needs one at the start and one at the end.' : 'A single quote \' is missing.', start);
        }
        if (sign === quote) { i++; return bytes; }
        if (sign === '\\') {
          const next = code[i + 1];
          const hex = /^x[0-9a-fA-F]+/.exec(code.slice(i + 1, i + 6)), octal = /^[0-7]{1,3}/.exec(code.slice(i + 1, i + 4));
          if (hex) { bytes.push(parseInt(hex[0].slice(1), 16) & 255); i += 1 + hex[0].length; }
          else if (octal) { bytes.push(parseInt(octal[0], 8) & 255); i += 1 + octal[0].length; }
          else if (next === '\n') { i += 2; line++; }
          else if (next in ESCAPES) { bytes.push(ESCAPES[next]); i += 2; }
          else fail(`\\${next} is not a special sign. For a real backslash, write two: \\\\`, line);
        } else {
          const letter = String.fromCodePoint(code.codePointAt(i));
          bytes.push(...bytesOf.encode(letter));
          i += letter.length;
        }
      }
    }

    while (i < code.length) {
      const sign = code[i];
      if (sign === '\n') { line++; i++; first = true; continue; }
      if (/\s/.test(sign)) { i++; continue; }
      if (sign === '\\' && /^\\\r?\n/.test(code.slice(i, i + 3))) { i = code.indexOf('\n', i) + 1; line++; continue; }
      if (code.startsWith('//', i)) { while (i < code.length && code[i] !== '\n') i++; continue; }
      if (code.startsWith('/*', i)) {
        const end = code.indexOf('*/', i + 2);
        if (end < 0) fail('This comment starts with /* but never ends. Close it with */', line);
        line += code.slice(i, end).split('\n').length - 1;
        i = end + 2;
        continue;
      }
      if (/[A-Za-z_]/.test(sign)) {
        const name = /^\w+/.exec(code.slice(i, i + 200))[0];
        add('name', name);
        i += name.length;
        continue;
      }
      if (/\d/.test(sign) || (sign === '.' && /\d/.test(code[i + 1]))) {
        const text = /^(?:0[xX][\da-fA-F]+|0[bB][01]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\w*/.exec(code.slice(i, i + 100))[0];
        add('number', text);
        i += text.length;
        continue;
      }
      if (sign === '"') { const from = line; const bytes = readQuoted('"'); add('text', bytes, { line: from }); continue; }
      if (sign === "'") {
        const bytes = readQuoted("'");
        if (!bytes.length) fail("There is nothing between these single quotes.", line);
        if (bytes.length > 1) fail("Single quotes hold just one letter, like 'a'. A longer text needs double quotes: \"hello\"", line);
        add('letter', bytes[0]);
        continue;
      }
      if (/[“”‘’]/.test(sign)) fail('These quotes are the curly kind. Code needs the straight ones: " or \'', line);
      const found = SIGNS.find((one) => code.startsWith(one, i));
      if (!found) fail(`C doesn’t know the sign ${sign}`, line);
      add('sign', found);
      i += found.length;
    }
    words.push({ kind: 'end', value: 'the end', line, first: true, at: i });
    return words;
  }

  // ---------------------------------------------------------------- #C-HASH
  const HEADERS = ['stdio.h', 'stdlib.h', 'string.h', 'math.h', 'ctype.h', 'time.h', 'stdbool.h', 'stdint.h', 'limits.h', 'float.h',
    'stddef.h', 'assert.h', 'inttypes.h'];

  // Does #include, #define and #ifdef, and gives back the words that are left.
  function doHashLines(words) {
    const headers = new Set(), macros = new Map(), out = [];
    const keep = [];  // For #ifdef: is this part switched on?
    const on = () => keep.every((part) => part.on);

    // Replaces the names from #define. "busy" stops a name from replacing itself forever.
    function replace(list, busy = []) {
      const result = [];
      for (let i = 0; i < list.length; i++) {
        const word = list[i];
        const macro = word.kind === 'name' && !busy.includes(word.value) && macros.get(word.value);
        if (!macro) { result.push(word); continue; }
        let body = macro.body;
        if (macro.inputs) {
          if (list[i + 1]?.value !== '(' || list[i + 1].kind !== 'sign') { result.push(word); continue; }
          const given = [[]];
          let depth = 1, j = i + 2;
          for (; j < list.length && depth; j++) {
            const one = list[j];
            if (one.kind === 'sign' && '([{'.includes(one.value)) depth++;
            if (one.kind === 'sign' && ')]}'.includes(one.value) && !--depth) break;
            if (one.kind === 'sign' && one.value === ',' && depth === 1) given.push([]);
            else given.at(-1).push(one);
          }
          if (depth) fail(`A closing ) is missing after ${word.value}.`, word.line);
          if (given.length !== macro.inputs.length && !(macro.inputs.length === 0 && !given[0].length)) {
            fail(`${word.value} needs ${macro.inputs.length} things between its brackets.`, word.line);
          }
          body = body.flatMap((one) => {
            const which = one.kind === 'name' ? macro.inputs.indexOf(one.value) : -1;
            return which < 0 ? [one] : replace(given[which], busy);
          });
          i = j;
        }
        result.push(...replace(body.map((one) => ({ ...one, line: word.line })), [...busy, word.value]));
      }
      return result;
    }

    let pending = [];
    const flush = () => { out.push(...replace(pending)); pending = []; };
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (!(word.first && word.kind === 'sign' && word.value === '#')) { if (on() || word.kind === 'end') pending.push(word); continue; }
      const rest = [];
      while (words[i + 1].kind !== 'end' && !words[i + 1].first) rest.push(words[++i]);
      const [what, name] = rest;
      const isDefined = () => macros.has(name?.value) || headers.has(name?.value);
      if (!what) continue;
      if (what.value === 'ifdef') { keep.push({ on: isDefined() }); continue; }
      if (what.value === 'ifndef') { keep.push({ on: !isDefined() }); continue; }
      if (what.value === 'if') { keep.push({ on: Number(rest[1]?.value) !== 0 }); continue; }
      if (what.value === 'else') { if (!keep.length) fail('#else without #ifdef', word.line); keep.at(-1).on = !keep.at(-1).on; continue; }
      if (what.value === 'endif') { if (!keep.pop()) fail('#endif without #ifdef', word.line); continue; }
      if (!on()) continue;
      if (what.value === 'include') {
        const file = name?.kind === 'text' ? String.fromCharCode(...name.value) : rest.slice(2, -1).map((one) => one.value).join('');
        if (name?.kind === 'text') fail(`I can’t open "${file}". Here, everything is in one file.`, word.line);
        if (name?.value !== '<' || rest.at(-1).value !== '>') fail('Write it like this: #include <stdio.h>', word.line);
        if (!HEADERS.includes(file)) {
          const near = HEADERS.find((one) => one[0] === file[0] && one.slice(0, 3) === file.slice(0, 3)) || (/std|io/.test(file) && 'stdio.h');
          fail(`I don’t have <${file}> here.${near ? ` Did you mean <${near}>?` : ''}`, word.line);
        }
        headers.add(file);
      } else if (what.value === 'define') {
        flush();
        if (name?.kind !== 'name') fail('#define needs a name: #define SIZE 10', word.line);
        let body = rest.slice(2), inputs = null;
        if (body[0]?.value === '(' && body[0].kind === 'sign' && body[0].at === name.at + name.value.length) {
          const end = body.findIndex((one) => one.value === ')');
          inputs = body.slice(1, end).filter((one) => one.kind === 'name').map((one) => one.value);
          body = body.slice(end + 1);
        }
        macros.set(name.value, { body, inputs });
      } else if (what.value === 'undef') { flush(); macros.delete(name?.value); }
      else if (what.value !== 'pragma') fail(`C doesn’t know #${what.value}. Is it spelled right? The usual ones are #include and #define.`, word.line);
    }
    flush();
    if (keep.length) fail('An #ifdef is never closed. It needs an #endif.', words.at(-1).line);
    return { words: out, headers };
  }

  // ---------------------------------------------------------------- the library: which function lives where, and what it takes
  // "generator" ones have to wait for something: you typing, or your own function.
  const LIBRARY = {
    'stdio.h': { printf: [INT, [TEXT], 1], scanf: [INT, [TEXT], 1], puts: [INT, [TEXT]], putchar: [INT, [INT]], getchar: [INT, []],
      sprintf: [INT, [TEXT, TEXT], 1], snprintf: [INT, [TEXT, SIZE, TEXT], 1], fgets: [TEXT, [TEXT, INT, pointer(VOID)]],
      fflush: [INT, [pointer(VOID)]], fprintf: [INT, [pointer(VOID), TEXT], 1], sscanf: [INT, [TEXT, TEXT], 1], perror: [VOID, [TEXT]] },
    'stdlib.h': { malloc: [pointer(VOID), [SIZE]], calloc: [pointer(VOID), [SIZE, SIZE]], realloc: [pointer(VOID), [pointer(VOID), SIZE]],
      free: [VOID, [pointer(VOID)]], rand: [INT, []], srand: [VOID, [UINT]], abs: [INT, [INT]], labs: [LONG, [LONG]], exit: [VOID, [INT]],
      atoi: [INT, [TEXT]], atof: [DOUBLE, [TEXT]], atol: [LONG, [TEXT]],
      strtol: [LONG, [TEXT, pointer(TEXT), INT]], strtod: [DOUBLE, [TEXT, pointer(TEXT)]],
      qsort: [VOID, [pointer(VOID), SIZE, SIZE, pointer({ k: 'fn', ret: INT, inputs: [pointer(VOID), pointer(VOID)], size: 1, align: 1 })]] },
    'string.h': { strlen: [SIZE, [TEXT]], strcpy: [TEXT, [TEXT, TEXT]], strncpy: [TEXT, [TEXT, TEXT, SIZE]], strcat: [TEXT, [TEXT, TEXT]],
      strncat: [TEXT, [TEXT, TEXT, SIZE]], strcmp: [INT, [TEXT, TEXT]], strncmp: [INT, [TEXT, TEXT, SIZE]], strchr: [TEXT, [TEXT, INT]],
      strtok: [TEXT, [TEXT, TEXT]], strrchr: [TEXT, [TEXT, INT]], strstr: [TEXT, [TEXT, TEXT]], strcspn: [SIZE, [TEXT, TEXT]], strdup: [TEXT, [TEXT]],
      memset: [pointer(VOID), [pointer(VOID), INT, SIZE]], memcpy: [pointer(VOID), [pointer(VOID), pointer(VOID), SIZE]],
      memmove: [pointer(VOID), [pointer(VOID), pointer(VOID), SIZE]], memcmp: [INT, [pointer(VOID), pointer(VOID), SIZE]] },
    'math.h': Object.fromEntries([...['sqrt', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'exp', 'log', 'log10', 'log2', 'floor', 'ceil',
      'round', 'fabs', 'trunc', 'cbrt'].flatMap((name) => [[name, [DOUBLE, [DOUBLE]]], [`${name}f`, [FLOAT, [FLOAT]]], [`${name}l`, [DOUBLE, [DOUBLE]]]]),
    ...['pow', 'fmod', 'atan2', 'hypot', 'fmax', 'fmin'].flatMap((name) => [[name, [DOUBLE, [DOUBLE, DOUBLE]]], [`${name}f`, [FLOAT, [FLOAT, FLOAT]]]])]),
    'ctype.h': Object.fromEntries(['isalpha', 'isdigit', 'isalnum', 'isspace', 'isupper', 'islower', 'ispunct', 'isxdigit', 'toupper',
      'tolower'].map((name) => [name, [INT, [INT]]])),
    'time.h': { time: [LONG, [pointer(VOID)]], clock: [LONG, []] },
    'assert.h': { assert: [VOID, [INT]] },
  };
  const WAITING = ['scanf', 'getchar', 'fgets', 'qsort'];
  const homeOf = (name) => Object.keys(LIBRARY).find((header) => Object.hasOwn(LIBRARY[header], name));

  // Names with a fixed value, from the headers.
  const VALUES = {
    NULL: [pointer(VOID), '0'], EOF: [INT, '-1'], RAND_MAX: [INT, '2147483647'], stdin: [pointer(VOID), '1'], stdout: [pointer(VOID), '2'],
    stderr: [pointer(VOID), '3'], true: [INT, '1'], false: [INT, '0'], INT_MAX: [INT, '2147483647'], INT_MIN: [INT, '-2147483648'],
    UINT_MAX: [UINT, '4294967295'], CHAR_MAX: [INT, '127'], CHAR_MIN: [INT, '-128'], LONG_MAX: [LONG, '9223372036854775807n'],
    LLONG_MAX: [LONG, '9223372036854775807n'], LONG_MIN: [LONG, '-9223372036854775808n'], M_PI: [DOUBLE, String(Math.PI)],
    M_E: [DOUBLE, String(Math.E)], CLOCKS_PER_SEC: [LONG, '1000000n'], EXIT_SUCCESS: [INT, '0'], EXIT_FAILURE: [INT, '1'],
    FLT_MAX: [DOUBLE, '3.4028234663852886e38'], DBL_MAX: [DOUBLE, '1.7976931348623157e308'],
  };
  const TYPE_NAMES = {
    size_t: SIZE, bool: BOOL, _Bool: BOOL, int8_t: CHAR, int16_t: int(2), int32_t: INT, int64_t: LONG, time_t: LONG, clock_t: LONG,
    uint8_t: int(1, false), uint16_t: int(2, false), uint32_t: UINT, uint64_t: SIZE, FILE: VOID,
  };
  const TYPE_WORDS = ['void', 'char', 'short', 'int', 'long', 'float', 'double', 'signed', 'unsigned', 'struct', 'union', 'enum',
    'const', 'static', 'extern', 'register', 'volatile', 'inline', 'typedef', 'auto'];
  const OTHER_WORDS = ['if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue', 'return', 'goto', 'sizeof'];

  // ---------------------------------------------------------------- #C-GRAMMAR and #C-WRITE
  // Reads the program and writes it in JavaScript at the same time. Every value is { js, type }, and { at } if it has a place in memory.
  function translate(code) {
    const { words, headers } = doHashLines(cutWords(code));
    const tips = [];
    let position = 0;
    let scopes = [new Map()];         // Which names exist right now. The last one is the innermost { }.
    const tags = [new Map()];         // struct, union and enum names.
    const data = [];                  // Texts and other fixed bytes: [place, bytes].
    let dataEnd = 1024;               // Everything below 1024 is forbidden. So NULL pointers are noticed.
    const starters = [];              // Gives the global variables their first values.
    const functions = [];
    const table = [];                 // Functions that somebody points to.
    let frame = null;                 // The function we are in: how much memory it needs, and its helpers.

    const now = () => words[position];
    const before = () => words[Math.max(0, position - 1)];
    const next = () => (now().kind === 'end' ? now() : words[position++]);  // Never walks past the end.
    const ahead = () => words[Math.min(position + 1, words.length - 1)];
    const is = (value, word = now()) => (word.kind === 'sign' || word.kind === 'name') && word.value === value;
    const take = (value) => (is(value) ? next() : null);

    // How a word looks in a message.
    const show = (word) => (word.kind === 'text' ? 'this text' : word.kind === 'letter' ? 'this letter' : `“${word.value}”`);

    // The next word has to be this one. If it is not, say what is missing, and where.
    function need(value, where = '') {
      if (is(value)) return next();
      const word = now(), last = before();
      if (value === ';') {
        fail(word.line > last.line || word.kind === 'end' ? 'A semicolon ; is missing at the end of this line.'
          : `I expected a ; before ${show(word)}.`, last.line);
      }
      if (value === '}') fail('A closing } is missing. Every { needs one.', last.line);
      return fail(`${value === ')' ? 'A closing )' : `A ${value}`} is missing${where} before ${word.kind === 'end' ? 'the end' : show(word)}.`,
        word.line > last.line ? last.line : word.line);
    }

    const find = (name) => { for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(name)) return scopes[i].get(name); return null; };
    const align = (n, to) => Math.ceil(n / to) * to;

    // Finds room in memory: for a fixed place, or inside the current function.
    function placeFixed(type) { dataEnd = align(dataEnd, 8); const at = dataEnd; dataEnd += type.size; return String(at); }
    function placeLocal(type) { frame.size = align(frame.size, type.align); const at = frame.size; frame.size += type.size; return `(fp+${at})`; }
    const texts = new Map();
    function placeText(bytes) {
      const key = bytes.join();
      if (!texts.has(key)) { texts.set(key, dataEnd); data.push([dataEnd, [...bytes, 0]]); dataEnd += bytes.length + 1; }
      return String(texts.get(key));
    }
    // A helper variable in the JavaScript, so nothing is done twice.
    const helper = () => { const name = `t${frame.helpers++}`; return name; };

    // ------------------------------------------------ types
    // Is the next word the start of a type?
    function startsType(word = now()) {
      if (word.kind !== 'name') return false;
      const found = find(word.value);
      if (found) return found.what === 'type';
      if (word.value === 'bool' && !headers.has('stdbool.h')) fail('For bool, add this line at the top: #include <stdbool.h>', word.line);
      return TYPE_WORDS.includes(word.value) || Object.hasOwn(TYPE_NAMES, word.value);
    }

    // Reads "unsigned long", "struct Point" and so on.
    function readType() {
      const start = now(), seen = {};
      let type = null, isTypedef = false, isStatic = false, isExtern = false;
      while (startsType()) {
        const word = now().value;
        if (type && !TYPE_WORDS.includes(word)) break;
        if (['struct', 'union'].includes(word)) { next(); type = readStruct(word === 'union'); continue; }
        if (word === 'enum') { next(); type = readEnum(); continue; }
        next();
        if (word === 'typedef') isTypedef = true;
        else if (word === 'static') isStatic = true;
        else if (word === 'extern') isExtern = true;
        else if (['const', 'register', 'volatile', 'inline', 'auto'].includes(word)) seen[word] = 1;
        else if (TYPE_WORDS.includes(word)) seen[word] = (seen[word] || 0) + 1;
        else type = find(word)?.type || TYPE_NAMES[word];
      }
      if (!type) {
        const signed = !seen.unsigned;
        if (seen.void) type = VOID;
        else if (seen.float) type = FLOAT;
        else if (seen.double) type = DOUBLE;
        else if (seen.char) type = int(1, signed);
        else if (seen.short) type = int(2, signed);
        else if (seen.long) type = int(8, signed);
        else if (seen.int || seen.signed || seen.unsigned) type = int(4, signed);
        else fail(`A type is missing here, like int or double.`, start.line);
      }
      return { type, isTypedef, isStatic, isExtern, isConst: !!seen.const };
    }

    function readStruct(isUnion) {
      const name = now().kind === 'name' ? next().value : '';
      let type = name && [...tags].reverse().map((one) => one.get(name)).find(Boolean);
      if (!is('{')) {
        if (!name) fail('This struct needs a name or a { }.', now().line);
        if (!type) { type = { k: 'struct', name, fields: null, size: 0, align: 1 }; tags.at(-1).set(name, type); }
        return type;
      }
      if (!type || type.fields) { type = { k: 'struct', name, fields: null, size: 0, align: 1 }; if (name) tags.at(-1).set(name, type); }
      next();
      const fields = new Map();
      let size = 0;
      while (!is('}')) {
        if (now().kind === 'end') need('}');
        if (!startsType()) fail(`Inside a struct, every line starts with a type, like int. I found ${show(now())}.`, now().line);
        const base = readType();
        do {
          const { name: field, type: kind, line } = readDeclarator(base.type);
          if (!field) fail('This part of the struct needs a name.', line);
          if (fields.has(field)) fail(`There are two parts called “${field}”.`, line);
          if (is('=')) fail('A struct only says what is inside. Give the values later.', line);
          checkSize(kind, line);
          const at = isUnion ? 0 : align(size, kind.align);
          fields.set(field, { at, type: kind });
          size = isUnion ? Math.max(size, kind.size) : at + kind.size;
          type.align = Math.max(type.align, kind.align);
        } while (take(','));
        need(';');
      }
      next();
      type.fields = fields;
      type.size = align(size, type.align);
      if (now().kind === 'end' || now().line > before().line && !is(';')) need(';');
      return type;
    }

    function readEnum() {
      const name = now().kind === 'name' ? next().value : '';
      if (!is('{')) return INT;
      next();
      let value = 0;
      while (!is('}')) {
        const word = next();
        if (word.kind !== 'name') fail('Between the { } of an enum there are only names, with commas.', word.line);
        if (take('=')) value = constant(readChoice(), word.line);
        scopes.at(-1).set(word.value, { what: 'value', type: INT, js: String(value++) });
        if (!take(',')) break;
      }
      need('}');
      if (name) tags.at(-1).set(name, INT);
      return INT;
    }

    function checkSize(type, line) {
      if (type.k === 'void') fail('Nothing can be stored in a “void”. Use a real type, like int.', line);
      if (type.k === 'struct' && !type.fields) fail(`I don’t know what is inside struct ${type.name}. Is it written further up?`, line);
      if (type.k === 'arr' && type.n === null) return;
      if (type.k === 'arr') checkSize(type.of, line);
    }

    // Reads what stands around a name: the stars, the [ ] and the ( ).
    function readDeclarator(type) {
      while (take('*')) { type = pointer(type); while (take('const')); }
      let name = '', line = now().line, inner = -1;
      if (is('(') && (is('*', ahead()) || (is('(', ahead())))) {
        // Something like int (*f)(int). Skip the inside first, read what is behind it, then come back.
        next();
        inner = position;
        for (let depth = 1; depth;) { const word = next(); if (word.kind === 'end') need(')'); if (is('(', word)) depth++; if (is(')', word)) depth--; }
      } else if (now().kind === 'name') {
        const word = next();
        name = word.value;
        if (TYPE_WORDS.includes(name) || OTHER_WORDS.includes(name)) fail(`“${name}” is a word that C uses itself. Choose another name.`, word.line);
      }
      type = readBehind(type);
      if (inner >= 0) {
        const after = position;
        position = inner;
        const result = readDeclarator(type);
        position = after;
        return result;
      }
      return { name, type, line, inputNames: type.inputNames };
    }

    // Reads [10] or (int a, int b) behind a name.
    function readBehind(type) {
      if (take('[')) {
        const line = before().line;
        let n = null, js = null;
        if (!is(']')) { const size = readChoice(); n = constantOrNull(size); if (n === null) js = convert(size, INT, line).js; else n = Number(n); }
        need(']');
        const of = readBehind(type);
        if (n !== null && n < 0) fail('A list can’t have less than 0 places.', line);
        if (js) { if (!frame) fail('Outside of a function, the size must be a fixed number.', line); return { ...array(of, 0), js }; }
        return n === null ? { ...array(of, 0), n: null, open: true } : array(of, n);
      }
      if (take('(')) {
        const inputs = [], inputNames = [];
        let more = false;
        if (is('void') && is(')', ahead())) next();
        while (!is(')')) {
          if (take('...')) { more = true; break; }
          if (!startsType()) fail(`Each input needs a type, like int ${now().kind === 'name' ? now().value : 'a'}.`, now().line);
          const one = readDeclarator(readType().type);
          let kind = one.type;
          if (kind.k === 'arr') kind = pointer(kind.of);
          if (kind.k === 'fn') kind = pointer(kind);
          inputs.push(kind);
          inputNames.push(one.name);
          if (!take(',')) break;
        }
        need(')');
        return { k: 'fn', ret: type, inputs, inputNames, more, size: 1, align: 1 };
      }
      return type;
    }

    // Reads a type alone, as in (double) or sizeof(int).
    const readTypeAlone = () => readDeclarator(readType().type).type;

    // ------------------------------------------------ changing one kind of value into another
    const load = (type, at) => {
      if (type.k === 'arr' || type.k === 'struct' || type.k === 'fn') return at;
      return `L.${memoryName(type)}(${at})`;
    };
    const memoryName = (t) => (t.k === 'ptr' ? 'p' : t.k === 'float' ? `f${t.size}` : `${t.signed ? 'i' : 'u'}${t.size}`);
    const store = (type, at, js) => (type.k === 'struct' ? `copy(${at},${js},${type.size})` : `S.${memoryName(type)}(${at},${js})`);

    // An array used as a value is a pointer to its first item. A function is a pointer too.
    function settle(value) {
      if (value.type.k === 'arr') return { js: value.at || value.js, type: pointer(value.type.of), text: value.text };
      if (value.type.k === 'fn') return { js: value.js, type: pointer(value.type) };
      return value;
    }

    function wrap(js, t) {
      if (t.bool) return `(${js}?1:0)`;
      if (t.size === 8) return `BigInt.as${t.signed ? 'Int' : 'Uint'}N(64,${js})`;
      if (t.size === 4) return t.signed ? `(${js}|0)` : `(${js}>>>0)`;
      const bits = 32 - t.size * 8;
      return t.signed ? `(${js}<<${bits}>>${bits})` : `(${js}&${2 ** (t.size * 8) - 1})`;
    }

    // Changes a value into another type, and complains if that makes no sense.
    function convert(value, to, line, forced = false) {
      value = settle(value);
      const from = value.type;
      if (from === to) return value;
      const as = (js) => ({ js, type: to, fixed: value.fixed });
      if (to.k === 'void') return as(value.js);
      if (from.k === 'void') fail('This gives back nothing, so it can’t be used as a value.', line);
      if (from.k === 'struct' || to.k === 'struct') {
        if (from === to) return value;
        fail(`A ${nameOf(from)} can’t become a ${nameOf(to)}.`, line);
      }
      if (to.k === 'ptr') {
        if (from.k === 'ptr') {
          if (!forced && to.to.k !== 'void' && from.to.k !== 'void' && nameOf(to) !== nameOf(from) && to.to.k !== 'fn' && from.to.k !== 'fn') {
            tips.push({ line, words: `This is a ${nameOf(from)}, but the place wants a ${nameOf(to)}. Are the stars and the & right?` });
          }
          return as(value.js);
        }
        if (from.k === 'float') fail('A number with a point can’t be an address.', line);
        if (!forced && value.fixed !== 0n) {
          fail(to.to.size === 1 && from.k === 'int' ? 'This needs a text or an address, and it got a single number or letter. A text needs double quotes.'
            : `This needs an address (${nameOf(to)}), and it got a number. Is an & missing in front?`, line);
        }
        return as(isBig(from) ? `Number(${value.js})` : value.js);
      }
      if (from.k === 'ptr') {
        if (to.bool) return as(`(${value.js}?1:0)`);
        if (!forced) {
          fail(value.text && to.k === 'int' && to.size === 1 ? "A char holds one letter, in single quotes: 'a'. For a whole text, use char name[] = \"hello\";"
            : value.text ? `This is a text, but the place wants a ${nameOf(to)}.`
              : `This is an address (${nameOf(from)}), but the place wants a ${nameOf(to)}. Is a * missing in front, or an [ ] behind?`, line);
        }
        return as(isBig(to) ? `BigInt(${value.js})` : wrap(value.js, to));
      }
      if (to.k === 'float') {
        const number = isBig(from) ? `Number(${value.js})` : value.js;
        return { js: to.size === 4 ? `Math.fround(${number})` : number, type: to };
      }
      if (from.k === 'float') return as(to.bool ? `(${value.js}?1:0)` : isBig(to) ? wrap(`toBig(${value.js})`, to) : wrap(`Math.trunc(${value.js})`, to));
      if (isBig(to)) return as(isBig(from) ? (from.signed === to.signed ? value.js : wrap(value.js, to)) : to.signed || !from.signed ? `BigInt(${value.js})` : wrap(`BigInt(${value.js})`, to));
      if (isBig(from)) return as(to.bool ? `(${value.js}?1:0)` : wrap(`Number(BigInt.asIntN(32,${value.js}))`, to));
      if (to.size > from.size && (to.signed || !from.signed)) return as(value.js);
      if (to.size === from.size && to.signed === from.signed && !to.bool) return as(value.js);
      return as(wrap(value.js, to));
    }

    // Small numbers become int before you calculate with them. That is a rule of C.
    const promote = (type) => (type.k === 'int' && type.size < 4 ? INT : type);
    function common(a, b) {
      if (a.k === 'float' || b.k === 'float') return (a.k === 'float' && a.size === 8) || (b.k === 'float' && b.size === 8) || a.k !== b.k && (a.size === 8 && a.k === 'float' || b.size === 8 && b.k === 'float') ? DOUBLE : FLOAT;
      a = promote(a); b = promote(b);
      if (a.size !== b.size) return a.size > b.size ? a : b;
      return a.signed ? b : a;
    }

    const constantOrNull = (value) => (value.fixed === undefined ? null : value.fixed);
    function constant(value, line) {
      if (value.fixed === undefined) fail('This must be a fixed number.', line);
      return Number(value.fixed);
    }

    const needNumber = (value, sign, line) => {
      if (!isNumber(value.type)) fail(value.type.k === 'void' ? 'This gives back nothing, so you can’t calculate with it.' : value.text ? `You can’t use ${sign} on a text in C.` : `You can’t use ${sign} on a ${nameOf(value.type)}.`, line);
    };

    // Writes one calculation: a + b, a < b and so on.
    function calculate(sign, a, b, line) {
      a = settle(a); b = settle(b);
      const compare = ['<', '>', '<=', '>=', '==', '!='].includes(sign);
      if (compare && (a.type.k === 'ptr' || b.type.k === 'ptr')) {
        if (a.text || b.text) fail('C can’t compare texts with ' + sign + '. Use strcmp(a, b) == 0 for “the same text”.', line);
        for (const [one, other] of [[a, b], [b, a]]) {
          if (one.type.k !== 'ptr' && one.fixed !== 0n) {
            fail(other.type.to.size === 1 && other.type.to.k === 'int' ? 'You compare a text with one letter or number. For one letter of the text, use [ ].' : 'You compare an address with a number. Is a * missing?', line);
          }
        }
        return { js: `+(${number(a)}${sign === '==' || sign === '!=' ? sign + '=' : sign}${number(b)})`, type: INT };
      }
      if ((sign === '+' || sign === '-') && (a.type.k === 'ptr' || (b.type.k === 'ptr' && sign === '+'))) {
        if (a.type.k === 'ptr' && b.type.k === 'ptr') {
          if (sign === '+') fail(a.text || b.text ? 'C can’t join texts with +. Use strcat, or two %s in printf.' : 'Two addresses can’t be added.', line);
          return { js: `BigInt((${a.js}-${b.js})/${a.type.to.size})`, type: LONG };
        }
        const [place, steps] = a.type.k === 'ptr' ? [a, b] : [b, a];
        if (steps.type.k !== 'int') fail('You can only add whole numbers to an address.', line);
        if (place.type.to.k === 'struct') checkSize(place.type.to, line);
        return { js: `(${place.js}${sign}${number(steps)}*${place.type.to.size})`, type: place.type };
      }
      needNumber(a, sign, line); needNumber(b, sign, line);
      if (['%', '&', '|', '^', '<<', '>>'].includes(sign) && (a.type.k === 'float' || b.type.k === 'float')) {
        fail(sign === '%' ? '% only works with whole numbers. For others there is fmod(a, b).' : `${sign} only works with whole numbers.`, line);
      }
      const type = sign === '<<' || sign === '>>' ? promote(a.type) : common(a.type, b.type);
      const x = convert(a, type, line).js, y = sign === '<<' || sign === '>>' ? number(b) : convert(b, type, line).js;
      let js, fixed;
      if (a.fixed !== undefined && b.fixed !== undefined && type.k === 'int') {
        const [p, q] = [a.fixed, b.fixed];
        if ((sign === '/' || sign === '%') && q === 0n) fail('You are dividing by zero.', line);
        const result = { '+': () => p + q, '-': () => p - q, '*': () => p * q, '/': () => p / q, '%': () => p % q, '<<': () => p << (q & 63n), '>>': () => p >> (q & 63n),
          '&': () => p & q, '|': () => p | q, '^': () => p ^ q, '<': () => p < q, '>': () => p > q, '<=': () => p <= q, '>=': () => p >= q, '==': () => p === q, '!=': () => p !== q }[sign]();
        fixed = compare ? BigInt(result) : BigInt[type.signed ? 'asIntN' : 'asUintN'](type.size * 8, result);
      }
      if (compare) js = `+(${x}${sign === '==' ? '===' : sign === '!=' ? '!==' : sign}${y})`;
      else if (type.k === 'float') js = type.size === 4 ? `Math.fround(${x}${sign}${y})` : `(${x}${sign}${y})`;
      else if (sign === '/' || sign === '%') js = wrap(`${sign === '/' ? 'divide' : 'rest'}(${x},${y},${line})`, type);
      else if (isBig(type)) js = wrap(sign === '<<' || sign === '>>' ? `${x}${sign}BigInt(${y})` : `${x}${sign}${y}`, type);
      else if (sign === '*') js = wrap(`Math.imul(${x},${y})`, type);
      else if (sign === '>>' && !type.signed) js = `(${x}>>>${y})`;
      else js = wrap(`(${x}${sign}${y})`, type);
      return { js: `(${js})`, type: compare ? INT : type, fixed };
    }
    // Any whole number or address as a plain JavaScript number.
    const number = (value) => (isBig(value.type) ? `Number(${value.js})` : value.js);
    // A value as yes or no.
    function yesNo(value, line) {
      value = settle(value);
      if (value.type.k === 'void' || value.type.k === 'struct') fail(`A ${nameOf(value.type)} can’t be a yes or no.`, line);
      return value.js;
    }

    // ------------------------------------------------ values, from the loosest to the tightest
    // a, b
    function readValue() {
      let value = readAssign();
      while (is(',')) { next(); const right = readAssign(); value = { js: `(${settle(value).js},${settle(right).js})`, type: settle(right).type }; }
      return value;
    }

    // a = b, a += b
    function readAssign() {
      const start = now();
      const left = readChoice();
      const word = now();
      if (word.kind !== 'sign' || !/^(?:[-+*/%&|^]|<<|>>)?=$/.test(word.value)) return left;
      next();
      const line = word.line;
      if (left.type.k === 'arr') fail(left.type.of.size === 1 ? 'A text can’t be filled with = after it was made. Use strcpy(name, "text").' : 'A whole array can’t be filled with =. Fill its items one by one.', line);
      if (!left.at) fail('On the left of = there must be a variable.', start.line);
      if (left.isConst) fail('This one is const, so it never changes.', line);
      const right = readAssign();
      if (word.value === '=') {
        if (left.type.k === 'struct') {
          if (right.type !== left.type) fail(`This is a ${nameOf(right.type)}, but the place wants a ${nameOf(left.type)}.`, line);
          return { js: `copy(${left.at},${right.js},${left.type.size})`, type: left.type };
        }
        return { js: store(left.type, left.at, convert(right, left.type, line).js), type: left.type, wasAssign: line };
      }
      const t = helper();
      const result = calculate(word.value.slice(0, -1), { js: load(left.type, t), type: left.type }, right, line);
      return { js: `(${t}=${left.at},${store(left.type, t, convert(result, left.type, line, true).js)})`, type: left.type };
    }

    // a ? b : c
    function readChoice() {
      const test = readSides(0);
      if (!is('?')) return test;
      const line = next().line;
      const yes = settle(readValue());
      need(':');
      const no = settle(readChoice());
      const type = isNumber(yes.type) && isNumber(no.type) ? common(yes.type, no.type) : yes.type.k === 'ptr' ? yes.type : no.type;
      const js = `(${yesNo(test, line)}?${convert(yes, type, line).js}:${convert(no, type, line).js})`;
      return { js, type, fixed: test.fixed === undefined ? undefined : test.fixed ? yes.fixed : no.fixed, text: yes.text && no.text };
    }

    // Everything with a sign in the middle. Later rows are done first, like * before +.
    const ROWS = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
    function readSides(row) {
      if (row === ROWS.length) return readFront();
      let left = readSides(row + 1);
      while (now().kind === 'sign' && ROWS[row].includes(now().value)) {
        const { value: sign, line } = next();
        const right = readSides(row + 1);
        if (row > 1) { left = calculate(sign, left, right, line); continue; }
        const fixed = left.fixed === undefined || right.fixed === undefined ? undefined : BigInt(row ? left.fixed && right.fixed ? 1 : 0 : left.fixed || right.fixed ? 1 : 0);
        left = { js: `(${yesNo(left, line)}${sign}${yesNo(right, line)}?1:0)`, type: INT, fixed };
      }
      return left;
    }

    // Everything with a sign in front: -a, !a, *a, &a, ++a, sizeof a, (int)a
    function readFront() {
      const word = now(), line = word.line;
      if (word.kind === 'name' && word.value === 'sizeof') {
        next();
        let type;
        if (is('(') && startsType(ahead())) { next(); type = readTypeAlone(); need(')'); } else type = readFront().type;
        if (type.js) fail('I can’t tell the size of this one yet, because its length is not fixed.', line);
        checkSize(type, line);
        return { js: `${type.size}n`, type: SIZE, fixed: BigInt(type.size) };
      }
      if (word.kind !== 'sign') return readBack();
      if (word.value === '(' && startsType(ahead())) {
        next();
        const type = readTypeAlone();
        need(')');
        if (is('{')) {
          // (struct Point){1, 2}
          const at = frame ? placeLocal(type) : placeFixed(type);
          const steps = fill(type, at, line);
          return { js: `(${[...steps, load(type, at)].join(',')})`, at: `(${[...steps, at].join(',')})`, type };
        }
        return convert(readFront(), type, line, true);
      }
      if (word.value === '++' || word.value === '--') {
        next();
        const value = readFront();
        return step(value, word.value[0], line, true);
      }
      if (word.value === '&') {
        next();
        const value = readFront();
        if (value.type.k === 'fn') return settle(value);
        if (!value.at) fail('& gives the address of a variable. This is not a variable.', line);
        return { js: value.address || value.at, type: pointer(value.type) };
      }
      if (word.value === '*') {
        next();
        const value = settle(readFront());
        if (value.type.k !== 'ptr') fail(`* follows an address, but this is a ${nameOf(value.type)}.`, line);
        return follow(value, line);
      }
      if (!['-', '+', '!', '~'].includes(word.value)) return readBack();
      next();
      const value = settle(readFront());
      if (word.value === '!') return { js: `(${yesNo(value, line)}?0:1)`, type: INT, fixed: value.fixed === undefined ? undefined : BigInt(!value.fixed) };
      needNumber(value, word.value, line);
      if (word.value === '~' && value.type.k === 'float') fail('~ only works with whole numbers.', line);
      const type = promote(value.type), js = convert(value, type, line).js;
      const fixed = value.fixed === undefined ? undefined : word.value === '-' ? BigInt[type.signed ? 'asIntN' : 'asUintN'](type.size * 8, -value.fixed) : word.value === '~' ? ~value.fixed : value.fixed;
      if (word.value === '+') return { js, type, fixed };
      return { js: type.k === 'float' ? `(-${js})` : wrap(`(${word.value}${js})`, type), type, fixed };
    }

    // What an address points to.
    function follow(value, line) {
      const type = value.type.to;
      if (type.k === 'fn') return { js: value.js, type };
      if (type.k === 'void') fail('A void* could be anything. Say what it is first, like *(int*)p.', line);
      checkSize(type, line);
      return { js: load(type, value.js), at: value.js, type };
    }

    // ++ and --, in front or behind.
    function step(value, sign, line, isFront) {
      if (!value.at || value.type.k === 'arr' || value.type.k === 'struct') fail(`${sign}${sign} needs a variable.`, line);
      if (value.isConst) fail('This one is const, so it never changes.', line);
      const t = helper(), old = helper();
      const result = convert(calculate(sign, { js: old, type: value.type }, { js: '1', type: INT, fixed: undefined }, line), value.type, line, true);
      const change = store(value.type, t, result.js);
      return { js: `(${t}=${value.at},${old}=${load(value.type, t)},${change}${isFront ? '' : `,${old}`})`, type: value.type };
    }

    // Everything that stands behind: a[1], a.b, a->b, a(), a++
    function readBack() {
      let value = readSmallest();
      for (;;) {
        const word = now(), line = word.line;
        if (word.kind !== 'sign') return value;
        if (word.value === '[') {
          next();
          const list = value;
          const index = settle(readValue());
          need(']');
          if (list.type.k !== 'arr' && list.type.k !== 'ptr') fail(`[ ] needs an array, but this is a ${nameOf(list.type)}.`, line);
          if (index.type.k !== 'int') fail('Between [ ] there must be a whole number.', line);
          const base = settle(list), type = base.type.to;
          checkSize(type, line);
          // For an array with a known size we look whether the number fits. Real C does not, and that is a famous trap.
          const known = list.type.k === 'arr' && list.type.n > 0 && !list.type.js;
          if (known && index.fixed !== undefined && (index.fixed < 0n || index.fixed > BigInt(list.type.n))) {
            fail(`There is no [${index.fixed}] here. This array has ${list.type.n} places: 0 to ${list.type.n - 1}.`, line);
          }
          const at = `(${base.js}+${known ? `inside(${number(index)},${list.type.n},${line})` : number(index)}*${type.size})`;
          value = { js: load(type, at), at, address: known ? `(${base.js}+${number(index)}*${type.size})` : null, type, isConst: list.isConst };
        } else if (word.value === '.' || word.value === '->') {
          next();
          const name = next();
          if (name.kind !== 'name') fail(`After ${word.value} comes the name of a part.`, line);
          if (word.value === '->') {
            value = settle(value);
            if (value.type.k === 'struct') fail('This is the struct itself, so use a dot: . and not ->', line);
            if (value.type.k !== 'ptr') fail('-> follows the address of a struct.', line);
            value = follow(value, line);
          } else if (value.type.k === 'ptr' && value.type.to.k === 'struct') fail('This is the address of a struct, so use -> and not a dot.', line);
          if (value.type.k !== 'struct') fail(`A ${nameOf(value.type)} has no parts.`, line);
          checkSize(value.type, line);
          const field = value.type.fields.get(name.value);
          if (!field) fail(`${nameOf(value.type)} has no part called “${name.value}”. It has: ${[...value.type.fields.keys()].join(', ')}.`, line);
          const at = `(${value.at || value.js}+${field.at})`;
          value = { js: load(field.type, at), at, type: field.type, isConst: value.isConst };
        } else if (word.value === '(') {
          next();
          value = call(value, line);
        } else if (word.value === '++' || word.value === '--') {
          next();
          value = step(value, word.value[0], line, false);
        } else return value;
      }
    }

    // A name, a number, a text, or something in brackets.
    function readSmallest() {
      const word = next(), line = word.line;
      if (word.kind === 'number') return readNumber(word);
      if (word.kind === 'letter') return { js: String(word.value << 24 >> 24), type: INT, fixed: BigInt(word.value << 24 >> 24) };
      if (word.kind === 'text') {
        const bytes = [...word.value];
        while (now().kind === 'text') bytes.push(...next().value);
        const at = placeText(bytes);
        return { js: at, at, type: array(CHAR, bytes.length + 1), text: bytes, isConst: true };
      }
      if (is('(', word)) { const value = readValue(); need(')'); return value; }
      if (word.kind === 'name') return readName(word);
      position--;
      const last = before();
      if (word.kind === 'end') fail('The code stops in the middle. Something is missing here.', last.line);
      return fail(is(';', word) || is(')', word) || is('}', word) || is(',', word) ? `Something is missing before ${word.value}` : `I don’t understand ${show(word)} here.`, line > last.line ? last.line : line);
    }

    function readNumber({ value: text, line }) {
      const parts = /^(0[xX][\da-fA-F]+|0[bB][01]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)(\w*)$/.exec(text);
      const [, digits, ending] = parts;
      const isPoint = !/^0[xXbB]/.test(digits) && /[.eE]/.test(digits);
      if (isPoint ? !/^[fFlL]?$/.test(ending) : !/^(?:[uU]?[lL]{0,2}|[lL]{1,2}[uU])$/.test(ending)) {
        fail(`“${text}” is not a number. A name can’t start with a digit.`, line);
      }
      if (isPoint) return { js: String(Number(digits)), type: /f/i.test(ending) ? FLOAT : DOUBLE, ...( /f/i.test(ending) ? { js: String(Math.fround(Number(digits))) } : {}) };
      let value = BigInt(/^0[0-7]+$/.test(digits) ? `0o${digits.slice(1)}` : /^0\d/.test(digits) ? fail('A number that starts with 0 means something special in C. Leave the 0 out.', line) : digits);
      const unsigned = /u/i.test(ending), long = /l/i.test(ending) || value > (unsigned ? 0xffffffffn : 0x7fffffffn);
      const type = int(long ? 8 : 4, !unsigned);
      value = BigInt[unsigned ? 'asUintN' : 'asIntN'](long ? 64 : 32, value);
      return { js: long ? `${value}n` : String(value), type, fixed: value };
    }

    function readName(word) {
      const { value: name, line } = word;
      const found = find(name);
      if (found) {
        if (found.what === 'type') fail(`“${name}” is a type. Here I need a value.`, line);
        if (found.what === 'value') return { js: found.js, type: found.type, fixed: BigInt(found.js) };
        found.used = true;
        if (found.type.k === 'fn') return { js: pointTo(name), type: found.type, name };
        const at = found.type.js ? `L.p(${found.at})` : found.at;
        return { js: load(found.type, at), at, type: found.type, isConst: found.isConst, name };
      }
      const home = homeOf(name);
      if (home) {
        if (!headers.has(home)) fail(`To use ${name}, add this line at the top: #include <${home}>`, line);
        const [ret, inputs, more] = LIBRARY[home][name];
        return { js: '0', type: { k: 'fn', ret, inputs, more: !!more, size: 1, align: 1 }, name, library: true };
      }
      if (Object.hasOwn(VALUES, name)) { const [type, js] = VALUES[name]; return { js: js[0] === '-' ? `(${js})` : js, type, fixed: type.k !== 'float' ? BigInt(js.replace('n', '')) : undefined }; }
      if (name === 'else') fail('This else has no if. Is there a ; too much, or are the { } around the if missing?', line);
      if (OTHER_WORDS.includes(name) || TYPE_WORDS.includes(name)) fail(`“${name}” doesn’t fit here. Look at the end of the line before.`, line);
      const near = closest(name);
      if (is('(')) fail(`I don’t know a function called “${name}”.${near ? ` Did you mean ${near}?` : ' It must be written further up.'}`, line);
      return fail(`I don’t know “${name}”.${near ? ` Did you mean ${near}?` : ` Make it first, like this: int ${name} = 0;`}`, line);
    }

    // Finds a known name that is only one letter off.
    function closest(name) {
      const known = [...scopes.flatMap((scope) => [...scope.keys()]), ...Object.values(LIBRARY).flatMap(Object.keys)];
      const common = { print: 'printf', println: 'printf', Printf: 'printf', cout: 'printf', string: 'char[]', String: 'char[]', null: 'NULL', True: 'true', False: 'false', length: 'strlen', input: 'scanf' };
      if (common[name]) return common[name];
      return known.find((one) => one !== name && (one.toLowerCase() === name.toLowerCase() || oneLetterOff(one, name)));
    }
    function oneLetterOff(a, b) {
      if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 3) return false;
      let i = 0;
      while (i < a.length && a[i] === b[i]) i++;
      return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)
        || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    }

    // Gives a function a number, so that a pointer can point to it.
    function pointTo(name) {
      if (!table.includes(name)) table.push(name);
      return String(table.indexOf(name) + 16);
    }

    // Writes a call. Reads everything between the brackets first.
    function call(what, line) {
      let type = what.type;
      if (type.k === 'ptr' && type.to.k === 'fn') type = type.to;
      if (type.k !== 'fn') fail(`This is a ${nameOf(type)}, not a function, so it can’t have ( ) behind it.`, line);
      const given = [];
      while (!is(')')) {
        if (startsType()) fail('When you use a function, leave out the types: add(2, 3) and not add(int 2, int 3).', now().line);
        given.push(readAssign());
        if (!take(',')) break;
      }
      need(')');
      const name = what.name || 'This function';
      if (given.length < type.inputs.length || (given.length > type.inputs.length && !type.more)) {
        const n = type.inputs.length;
        fail(`${name} needs ${n === 0 ? 'nothing' : `${n} thing${n > 1 ? 's' : ''}`} between its brackets, and it got ${given.length}.`, line);
      }
      if (what.library && /^(printf|scanf|sprintf|snprintf|fprintf|sscanf)$/.test(name)) checkPattern(name, given, type.inputs.length, line);
      const ready = given.map((value, i) => {
        if (name === 'assert') return `(${yesNo(value, line)}?1:0)`;
        if (i < type.inputs.length) return convert(value, type.inputs[i], line).js;
        value = settle(value);
        if (value.type.k === 'struct') fail('A whole struct can’t be printed. Print its parts one by one.', line);
        return convert(value, value.type.k === 'float' ? DOUBLE : promote(value.type), line).js;
      });
      const many = type.more ? `${ready.slice(0, type.inputs.length).join(',')}${type.inputs.length ? ',' : ''}[${ready.slice(type.inputs.length).join(',')}]` : ready.join(',');
      let js;
      if (what.library) js = WAITING.includes(name) ? `(yield* lib.${name}(${many}))` : `lib.${name}(${many}${name === 'assert' ? `,${line}` : ''})`;
      else if (what.name && !what.at) js = `(yield* f_${what.name}(${many}))`;
      else js = `(yield* pick(${settle(what).js},${line})(${many}))`;
      if (type.ret.k === 'struct') { const at = placeLocal(type.ret); js = `copy(${at},${js},${type.ret.size})`; return { js, at: js, type: type.ret }; }
      return { js, type: type.ret, fromCall: true };
    }

    // Looks whether %d, %s and the others fit to the values. This is the most common mistake with printf and scanf.
    function checkPattern(name, given, first, line) {
      const pattern = given[first - 1];
      if (!pattern.text) return;
      const text = new TextDecoder().decode(new Uint8Array(pattern.text));
      const reads = name.endsWith('scanf');
      let which = first;
      for (const [all, flags, wide, size, kind] of text.matchAll(/%([-+ #0*]*)(\d*(?:\.(?:\d+|\*)?)?)(hh|h|ll|l|z|j|t|L)?([a-zA-Z%]|\[[^\]]*\]?)?/g)) {
        if (kind === '%') continue;
        if (!kind) fail('After % there must be a letter, like %d for a whole number. For a real percent sign, write %%.', line);
        if (reads && flags.includes('*')) continue;
        for (let stars = (flags + wide).split('*').length - 1; stars > 0; stars--) which++;
        const value = given[which++] && settle(given[which - 1]);
        if (!value) fail(`There is a ${all}, but no value for it after the text.`, line);
        const inner = reads ? value.type.to : value.type;
        if (reads && value.type.k !== 'ptr') fail(`scanf needs to know where to put it. Write an & in front of the variable: &${given[which - 1].name || 'number'}`, line);
        const whole = 'dioxXuc'.includes(kind), point = 'fFeEgGaA'.includes(kind), isText = kind === 's' || kind[0] === '[';
        if (!whole && !point && !isText && kind !== 'p' && kind !== 'n') fail(`${all} is not a known pattern. %d is for whole numbers, %f for numbers with a point, %c for a letter and %s for a text.`, line);
        const right = { int: inner.k === 'int' && inner.size === 1 && reads ? '%c' : inner.size === 8 ? (inner.signed ? '%ld' : '%lu') : '%d', float: reads && inner.size === 8 ? '%lf' : '%f', ptr: '%s or %p', arr: '%s', struct: '' }[inner.k];
        const wrong = (point && inner.k !== 'float') || (whole && inner.k !== 'int') || (isText && !(reads ? inner.size === 1 : inner.k === 'ptr' && inner.to.size === 1))
          || (whole && kind !== 'c' && inner.k === 'int' && (inner.size === 8) !== ['l', 'll', 'z', 'j', 't'].includes(size))
          || (reads && point && inner.k === 'float' && (inner.size === 8) !== (size === 'l')) || (reads && kind !== 'c' && whole && inner.size < 4 && !(size || '').startsWith('h'));
        if (wrong) fail(`${all} doesn’t fit: the value is a ${nameOf(inner)}.${right ? ` Use ${right}.` : ''}`, line);
      }
      if (which < given.length) fail(`There are more values than % signs in the text.`, line);
    }

    // ------------------------------------------------ first values: = 5, = {1, 2, 3}, = "text"
    function fill(type, at, line) {
      if (type.k === 'arr' && type.of.size === 1 && type.of.k === 'int' && (now().kind === 'text' || (is('{') && ahead().kind === 'text'))) {
        const braces = take('{');
        const bytes = [...readSmallest().text, 0];
        if (braces) need('}');
        if (type.open) Object.assign(type, array(type.of, bytes.length), { open: false });
        if (bytes.length - 1 > type.n) fail(`This text has ${bytes.length - 1} letters, but there is only room for ${type.n - 1}. C needs one extra place at the end.`, line);
        const from = placeText(bytes.slice(0, -1));
        return [`clear(${at},${type.size})`, `copy(${at},${from},${Math.min(bytes.length, type.n)})`];
      }
      if (type.k === 'arr' || (type.k === 'struct' && is('{'))) {
        if (!is('{')) fail('An array gets its values between { }, like {1, 2, 3}.', line);
        return fillMany(type, at, line);
      }
      const braces = take('{');
      const value = readAssign();
      if (braces) { take(','); need('}'); }
      if (type.k === 'struct') {
        if (value.type !== type) fail(`This is a ${nameOf(value.type)}, but the place wants a ${nameOf(type)}.`, line);
        return [`copy(${at},${value.js},${type.size})`];
      }
      return [store(type, at, convert(value, type, line).js)];
    }

    // The values between { }. Without inner { }, they fill the parts one after the other.
    function fillMany(type, at, line, hasBraces = true) {
      if (hasBraces) next();
      const steps = [];
      const fields = type.k === 'struct' ? [...type.fields.values()] : null, names = type.k === 'struct' ? [...type.fields.keys()] : null;
      let which = 0, most = 0;
      while (!is('}')) {
        if (hasBraces && take('.')) {
          const name = next();
          which = names ? names.indexOf(name.value) : -1;
          if (which < 0) fail(`There is no part called “${name.value}”.`, name.line);
          need('=');
        } else if (hasBraces && is('[')) { next(); which = constant(readChoice(), line); need(']'); need('='); }
        const size = fields ? fields.length : type.open ? Infinity : type.n;
        if (which >= size) { if (!hasBraces) break; fail(`There are too many values. There is only room for ${size}.`, now().line); }
        const part = fields ? fields[which].type : type.of;
        const place = fields ? `(${at}+${fields[which].at})` : `(${at}+${which * part.size})`;
        const flat = (part.k === 'arr' || part.k === 'struct') && !is('{') && now().kind !== 'text';
        if (flat && part.k === 'struct') {
          // Either a whole struct, or its first number.
          const saved = position;
          let whole = null;
          try { const value = readAssign(); if (value.type === part) whole = value; } catch (problem) { if (!(problem instanceof CError)) throw problem; }
          if (whole) steps.push(`copy(${place},${whole.js},${part.size})`);
          else { position = saved; steps.push(...fillMany(part, place, line, false)); }
        } else steps.push(...(flat ? fillMany(part, place, line, false) : fill(part, place, line)));
        which++;
        most = Math.max(most, which);
        if (!hasBraces && which >= size) break;
        if (!is(',')) break;
        if (!hasBraces && is('}', ahead())) break;
        next();
      }
      if (!hasBraces) return steps;
      need('}');
      if (type.open) Object.assign(type, array(type.of, most), { open: false });
      return [`clear(${at},${type.size})`, ...steps];
    }

    // ------------------------------------------------ new names
    // Remembers a new name. The same name twice in the same { } is a mistake.
    function remember(name, thing, line) {
      const scope = scopes.at(-1), old = scope.get(name);
      if (old && !(old.type.k === 'fn' && thing.type.k === 'fn' && !(old.hasBody && thing.hasBody))) fail(`There are two things called “${name}”. If you want to change the first one, leave out the type.`, line);
      scope.set(name, thing);
      return thing;
    }

    // A line like: int a = 1, b[3];
    function readVariables(base) {
      const js = [];
      if (take(';')) return js;
      do {
        const { name, type, line } = readDeclarator(base.type);
        if (!name) fail(`A name is missing here${now().kind === 'number' ? '. A name can’t start with a digit' : ''}.`, line);
        if (base.isTypedef) { remember(name, { what: 'type', type }, line); continue; }
        if (type.k === 'fn') { remember(name, { what: 'function', type }, line); continue; }
        if (base.isExtern && !is('=')) { if (!find(name)) remember(name, { what: 'variable', type, at: placeFixed(type) }, line); continue; }
        if (type.js) {
          // The length is only known while running, so find the room then.
          const at = placeLocal(pointer(VOID));
          remember(name, { what: 'variable', type, at, line }, line);
          if (is('=')) fail('An array with a changing size can’t get its values with =. Fill it in a loop.', line);
          js.push(`S.p(${at},room(${type.js},${type.of.size},${line}))`);
          continue;
        }
        if (type.k !== 'arr' || !type.open) checkSize(type, line);
        else if (!is('=')) fail('How big should this array be? Write a number between the [ ].', line);
        const fixed = !frame || base.isStatic;
        if (type.open) {
          // The size comes from the values. Count them first, then find the room.
          const start = position, savedTips = tips.length, savedHelpers = frame?.helpers;
          next();
          fill(type, '0', line);
          position = start;
          tips.length = savedTips;
          if (frame) frame.helpers = savedHelpers;
        }
        const at = fixed ? placeFixed(type) : placeLocal(type);
        const thing = remember(name, { what: 'variable', type, at, line, isConst: base.isConst && type.k !== 'ptr', local: !!frame }, line);
        if (frame) frame.variables.push([name, thing]);
        if (take('=')) (fixed ? starters : js).push(...fill(type, at, line));
      } while (take(','));
      need(';');
      return js;
    }

    // ------------------------------------------------ sentences (statements)
    const inBlock = (work) => { scopes.push(new Map()); tags.push(new Map()); const result = work(); scopes.pop(); tags.pop(); return result; };

    // The question between ( ) of an if or a while.
    function readQuestion(word) {
      if (!is('(')) fail(`After ${word.value} comes a question in ( ), like ${word.value} (x > 5)`, word.line);
      next();
      if (is(')')) fail(`The question between ( ) is missing.`, word.line);
      const value = readValue();
      if (value.wasAssign) tips.push({ line: word.line, words: 'One = puts a value into a variable. To compare, use two: ==' });
      need(')');
      const js = yesNo(value, word.line);
      if (is(';') && now().line === before().line && word.value !== 'do') {
        if (word.value === 'if') tips.push({ line: word.line, words: 'This ; ends the if right away. Take it out.' });
      }
      return js;
    }
    const inLoop = (work) => { frame.loops++; frame.breaks++; const js = work(); frame.loops--; frame.breaks--; return js; };

    function readStatement() {
      const word = now(), { line, value: name } = word;
      if (word.kind === 'end') need('}');
      if (is('{')) return readBlock();
      if (take(';')) return ';';
      if (word.kind === 'name') {
        if (name === 'if') {
          next();
          const test = readQuestion(word);
          let js = `if(${test}){${readStatement()}}`;
          if (is('else')) { next(); js += `else{${readStatement()}}`; }
          return js;
        }
        if (name === 'while') { next(); const test = readQuestion(word); return `while(${test}){if(++L.ticks>9999)yield* rest_();${inLoop(readStatement)}}`; }
        if (name === 'do') {
          next();
          const body = inLoop(readStatement);
          if (!is('while')) fail('A do { } needs a while ( ) after it.', now().line);
          next();
          const test = readQuestion({ value: 'do', line });
          need(';');
          return `do{if(++L.ticks>9999)yield* rest_();${body}}while(${test});`;
        }
        if (name === 'for') { next(); return inBlock(() => readFor(line)); }
        if (name === 'switch') {
          next();
          const value = readQuestion(word);
          frame.breaks++;
          const saved = frame.cases;
          frame.cases = new Set();
          const body = is('{') ? readBlock(true) : fail('After switch ( ) comes a {', line);
          frame.cases = saved;
          frame.breaks--;
          return `switch(Number(${value}))${body}`;
        }
        if (name === 'case' || name === 'default') {
          next();
          if (!frame.cases) fail(`${name} only works inside a switch.`, line);
          const value = name === 'case' ? constant(readChoice(), line) : 'default';
          if (frame.cases.has(value)) fail(`There are two of this ${name}.`, line);
          frame.cases.add(value);
          need(':');
          return name === 'case' ? `case ${value}:` : 'default:';
        }
        if (name === 'break' || name === 'continue') {
          next();
          if (!(name === 'break' ? frame.breaks : frame.loops)) fail(`${name} only works inside a loop${name === 'break' ? ' or a switch' : ''}.`, line);
          need(';');
          return `${name};`;
        }
        if (name === 'return') return readReturn();
        if (name === 'goto') fail('goto doesn’t work here. A loop or a function is nearly always nicer.', line);
        if (startsType()) return readLocal();
        unknownType(word);
      }
      const value = readValue();
      const isPointless = value.name && !value.fromCall && is(';');
      if (isPointless) tips.push({ line, words: value.type.k === 'fn' ? `${value.name} needs ( ) behind it to do something.` : 'This line does nothing.' });
      need(';');
      return `L.line=${line};${value.js};`;
    }

    // Two names next to each other, like "string name": the first one should be a type.
    function unknownType(word) {
      const second = ahead();
      if (second.kind !== 'name' || find(word.value) || homeOf(word.value) || OTHER_WORDS.includes(word.value)) return;
      const known = { string: 'C has no string type. Write char name[50]; for a text.', String: 'C has no String type. Write char name[50]; for a text.', let: 'C has no let. Say the type: int x = 5;', var: 'C has no var. Say the type: int x = 5;', boolean: 'It is called bool, and it needs #include <stdbool.h>', Int: 'It is int, with small letters.', function: 'C has no word for functions. Start with the type it gives back: int add(int a, int b)', using: 'That is C++. This editor runs C. printf does the same job as cout.' };
      const struct = tags.some((one) => one.has(word.value));
      fail(known[word.value] || (struct ? `Write struct in front: struct ${word.value} ${second.value}` : `I don’t know the type “${word.value}”.`), word.line);
    }

    const readLocal = () => { const { line } = now(), steps = readVariables(readType()); return steps.length ? `L.line=${line};${steps.join(';')};` : ''; };

    function readFor(line) {
      if (!take('(')) fail('A for loop looks like this: for (int i = 0; i < 10; i++)', line);
      // Count the ; between the ( ) before anything else. Commas there are a common mix-up.
      let signs = 0;
      for (let i = position, depth = 1; depth && words[i].kind !== 'end'; i++) {
        if (is('(', words[i])) depth++;
        if (is(')', words[i])) depth--;
        if (is(';', words[i])) signs++;
        if (is('{', words[i])) break;
      }
      if (signs !== 2) fail('A for loop needs two ; between its ( ). Like this: for (int i = 0; i < 10; i++)', line);
      const one = () => (startsType() ? readLocal() : is(';') ? (next(), '') : (() => { const value = readValue(); forSign(); return `${value.js};`; })());
      const forSign = () => { if (!take(';')) fail('A for loop has two ; between its ( ). Like this: for (int i = 0; i < 10; i++)', line); };
      const start = one();
      const test = is(';') ? '1' : yesNo(readValue(), line);
      forSign();
      const after = is(')') ? '' : readValue().js;
      need(')');
      if (is(';') && now().line === line) tips.push({ line, words: 'This ; ends the loop right away, so it repeats nothing. Take it out.' });
      return `{${start}for(;${test};${after}){if(++L.ticks>9999)yield* rest_();${inLoop(readStatement)}}}`;
    }

    function readReturn() {
      const line = next().line;
      const type = frame.ret;
      if (take(';')) {
        if (type.k !== 'void') fail(`This function promises a ${nameOf(type)}. Put a value after return.`, line);
        return '{L.sp=fp;return}';
      }
      if (type.k === 'void') fail('A void function gives nothing back, so return stands alone: return;', line);
      frame.returns = true;
      const value = readValue();
      need(';');
      if (type.k === 'struct' && value.type !== type) fail(`This function promises a ${nameOf(type)}.`, line);
      const js = type.k === 'struct' ? value.js : convert(value, type, line).js;
      return `{const r=${js};L.sp=fp;return r}`;
    }

    function readBlock(isSwitch = false) {
      const open = next().line;
      return inBlock(() => {
        const js = [];
        while (!is('}')) {
          if (now().kind === 'end') fail('This { is never closed. Count your { and }.', open);
          if (isSwitch && !js.length && !is('case') && !is('default')) fail('Inside a switch, start with case.', now().line);
          js.push(readStatement());
        }
        next();
        return `{${js.join('\n')}}`;
      });
    }

    // ------------------------------------------------ the whole program
    function readFunction(name, type, line, inputNames) {
      const old = scopes[0].get(name);
      if (old?.hasBody) fail(`There are two functions called “${name}”.`, line);
      if (homeOf(name) && headers.has(homeOf(name))) fail(`C already has a function called ${name}. Choose another name.`, line);
      scopes[0].set(name, { what: 'function', type, hasBody: true });
      frame = { size: 0, helpers: 0, ret: type.ret, loops: 0, breaks: 0, cases: null, returns: false, variables: [] };
      scopes.push(new Map());
      tags.push(new Map());
      const inputs = type.inputs.map((kind, i) => {
        if (!inputNames[i]) fail('Every input needs a name here.', line);
        const at = placeLocal(kind);
        remember(inputNames[i], { what: 'variable', type: kind, at }, line);
        return `${store(kind, at, `a${i}`)};`;
      });
      const body = readBlock();
      scopes.pop();
      tags.pop();
      if (type.ret.k !== 'void' && !frame.returns && name !== 'main') tips.push({ line, words: `${name} promises a ${nameOf(type.ret)}, but there is no return.` });
      for (const [variable, thing] of frame.variables) if (!thing.used) tips.push({ line: thing.line, words: `“${variable}” is never used.` });
      const helpers = Array.from({ length: frame.helpers }, (_, i) => `t${i}`).join(',');
      functions.push(`function* f_${name}(${type.inputs.map((_, i) => `a${i}`).join(',')}){const fp=enter(${align(frame.size, 16)},${line});${helpers ? `let ${helpers};` : ''}\n`
        + `${inputs.join('')}${body}\nL.sp=fp;return ${type.ret.k === 'int' && type.ret.size === 8 ? '0n' : '0'}}`);
      frame = null;
    }

    while (now().kind !== 'end') {
      if (take(';')) continue;
      const word = now();
      if (is('}')) fail('There is one } too many.', word.line);
      if (!startsType()) {
        if (word.kind === 'name') unknownType(word);
        if (word.kind === 'name' && word.value === 'main') fail('Write int in front: int main(void)', word.line);
        fail(word.kind === 'name' && (homeOf(word.value) || find(word.value) || OTHER_WORDS.includes(word.value))
          ? 'This line stands outside of every function. Put it between the { } of main. Maybe there is a } too early.' : `I don’t understand ${show(word)} here.`, word.line);
      }
      const base = readType();
      if (is(';')) { next(); continue; }
      const start = position;
      const one = readDeclarator(base.type);
      if (one.type.k === 'fn' && is('{') && !base.isTypedef) { readFunction(one.name, one.type, one.line, one.inputNames); continue; }
      if (one.type.k === 'fn' && !is(';') && !is(',') && !base.isTypedef) fail(is(')') ? 'There is one ) too many.' : 'After the ( ) of a function comes a {', one.line);
      position = start;
      readVariables(base);
    }
    const main = scopes[0].get('main');
    if (!main?.hasBody) fail('Every C program needs a main. It starts there: int main(void) { }', 1);
    for (const [name, thing] of scopes[0]) if (thing.what === 'function' && !thing.hasBody && thing.used) fail(`“${name}” is announced, but its { } are missing.`, 1);

    // Global values can use helpers too, so they get their own small function.
    const js = `const table={${table.map((name, i) => `${i + 16}:f_${name}`).join(',')}};
function pick(n,line){return table[n]||crash('This points to no function.',line)}
${functions.join('\n')}
function* start(){${starters.join(';')};return yield* f_main(${main.type.inputs.map(() => '0').join(',')})}
return start();`;
    return { js, data, dataEnd: align(dataEnd, 16), tips };
  }

  // ---------------------------------------------------------------- #C-LIBRARY   everything a running program needs
  const MEMORY = 16 * 1024 * 1024, STACK = 1024 * 1024;

  // Runs a translated program. "print" gets the output, "ask" waits for a line that you type.
  async function run(code, { print, ask }) {
    const { js, data, dataEnd } = translate(code);
    const view = new DataView(new ArrayBuffer(MEMORY)), bytes = new Uint8Array(view.buffer);
    for (const [at, some] of data) bytes.set(some, at);
    const stackEnd = dataEnd + STACK;
    const crash = (words, line) => { throw new CError(words, line || L.line); };
    const good = (at, size) => { if (!(at >= 1024 && at + size <= MEMORY)) crash(at === 0 ? 'This pointer is NULL: it points nowhere. Give it an address first.' : 'This pointer points to a place that isn’t yours.'); return at; };

    // L reads from memory, S writes into it.
    const L = {
      ticks: 0, sp: dataEnd, line: 0,
      i1: (a) => view.getInt8(good(a, 1)), u1: (a) => view.getUint8(good(a, 1)), i2: (a) => view.getInt16(good(a, 2), true), u2: (a) => view.getUint16(good(a, 2), true),
      i4: (a) => view.getInt32(good(a, 4), true), u4: (a) => view.getUint32(good(a, 4), true), i8: (a) => view.getBigInt64(good(a, 8), true), u8: (a) => view.getBigUint64(good(a, 8), true),
      f4: (a) => view.getFloat32(good(a, 4), true), f8: (a) => view.getFloat64(good(a, 8), true), p: (a) => view.getFloat64(good(a, 8), true),
    };
    const S = {
      i1: (a, v) => { view.setInt8(good(a, 1), v); return v; }, u1: (a, v) => { view.setUint8(good(a, 1), v); return v; },
      i2: (a, v) => { view.setInt16(good(a, 2), v, true); return v; }, u2: (a, v) => { view.setUint16(good(a, 2), v, true); return v; },
      i4: (a, v) => { view.setInt32(good(a, 4), v, true); return v; }, u4: (a, v) => { view.setUint32(good(a, 4), v, true); return v; },
      i8: (a, v) => { view.setBigInt64(good(a, 8), v, true); return v; }, u8: (a, v) => { view.setBigUint64(good(a, 8), v, true); return v; },
      f4: (a, v) => { view.setFloat32(good(a, 4), v, true); return Math.fround(v); }, f8: (a, v) => { view.setFloat64(good(a, 8), v, true); return v; },
      p: (a, v) => { view.setFloat64(good(a, 8), v, true); return v; },
    };
    const copy = (to, from, size) => { good(to, size); good(from, size); bytes.copyWithin(to, from, from + size); return to; };
    const clear = (at, size) => { bytes.fill(0, good(at, size), at + size); return at; };
    const enter = (size, line) => { const fp = L.sp; if (fp + size > stackEnd) crash('Too many functions inside each other. Does this one call itself forever?', line); L.sp += size; return fp; };
    const room = (n, size, line) => { if (n < 0) crash('An array can’t have less than 0 places.', line); const at = L.sp; L.sp += Math.ceil(n * size / 16) * 16; if (L.sp > stackEnd) crash('This array is too big.', line); return at; };
    const inside = (i, n, line) => (i >= 0 && i < n ? i : crash(`You asked for number ${i}, but this array only has ${n} places: 0 to ${n - 1}.`, line));
    const divide = (a, b, line) => (b ? a / b : crash('You are dividing by zero.', line));
    const rest = (a, b, line) => (b ? a % b : crash('You are dividing by zero.', line));
    const toBig = (n) => (Number.isFinite(n) ? BigInt(Math.trunc(n)) : 0n);
    function* rest_() { L.ticks = 0; yield null; }

    const encoder = new TextEncoder(), decoder = new TextDecoder();
    const lengthOf = (at) => { let end = good(at, 1); while (bytes[end]) end++; return end - at; };
    const bytesAt = (at) => bytes.slice(at, at + lengthOf(at));
    const put = (at, some) => { good(at, some.length + 1); bytes.set(some, at); bytes[at + some.length] = 0; };
    const write = (some) => print(decoder.decode(some, { stream: true }));

    // What you typed and the program has not used yet.
    let typed = [];
    function* more() { typed.push(...encoder.encode(`${yield 'ask'}\n`)); }

    // Fills in a pattern like "%5.2f".
    function format(at, values) {
      const out = [];
      const pattern = bytesAt(at);
      const addText = (text) => out.push(...encoder.encode(text));
      let which = 0;
      for (let i = 0; i < pattern.length; i++) {
        if (pattern[i] !== 37) { out.push(pattern[i]); continue; }
        const [all, flags, width, , exact, size, kind] = /^%([-+ #0]*)(\d+|\*)?(\.(\*|\d*))?(hh|h|ll|l|z|j|t|L)?(.)/.exec(String.fromCharCode(...pattern.slice(i, i + 30))) || ['%', '', '', '', '', '', '%'];
        i += all.length - 1;
        if (kind === '%') { out.push(37); continue; }
        let wide = width === '*' ? Number(values[which++]) : Number(width || 0);
        const left = flags.includes('-') || wide < 0;
        wide = Math.abs(wide);
        const digits = exact === undefined ? -1 : exact === '*' ? Number(values[which++]) : Number(exact || 0);
        let value = values[which++];
        if (size === 'hh') value = 'di'.includes(kind) ? value << 24 >> 24 : value & 255;
        if (size === 'h') value = 'di'.includes(kind) ? value << 16 >> 16 : value & 65535;
        let sign = '', body;
        const isNegative = (n) => n < 0 || Object.is(n, -0);
        if (kind === 'c') body = [Number(value) & 255];
        else if (kind === 's') { body = Number(value) === 0 ? [...encoder.encode('(null)')] : [...bytesAt(Number(value))]; if (digits >= 0) body = body.slice(0, digits); }
        else if (kind === 'p') body = [...encoder.encode(Number(value) ? `0x${Number(value).toString(16)}` : '(nil)')];
        else {
          let text;
          if ('di'.includes(kind)) { text = String(value < 0 ? -value : value); if (value < 0) sign = '-'; if (digits >= 0) text = text.padStart(digits, '0'); }
          else if ('uxXo'.includes(kind)) {
            const whole = typeof value === 'bigint' ? BigInt.asUintN(64, value) : value >>> 0;
            text = whole.toString({ u: 10, x: 16, X: 16, o: 8 }[kind]);
            if (kind === 'X') text = text.toUpperCase();
            if (digits >= 0) text = text.padStart(digits, '0');
            if (flags.includes('#') && Number(whole)) sign = { x: '0x', X: '0X', o: '0', u: '' }[kind];
          } else {
            if (isNegative(value)) sign = '-';
            text = floatText(Math.abs(value), kind, digits < 0 ? 6 : digits, flags.includes('#'));
          }
          if (!sign && 'difFeEgG'.includes(kind)) sign = flags.includes('+') ? '+' : flags.includes(' ') ? ' ' : '';
          if (flags.includes('0') && !left && !(digits >= 0 && 'diuxXo'.includes(kind))) text = text.padStart(wide - sign.length, '0');
          body = [...encoder.encode(sign + text)];
        }
        const spaces = new Array(Math.max(0, wide - body.length)).fill(32);
        out.push(...(left ? [...body, ...spaces] : [...spaces, ...body]));
      }
      return new Uint8Array(out);
    }

    // Numbers with a point, the way printf writes them.
    function floatText(n, kind, digits, keep) {
      if (!Number.isFinite(n)) return Number.isNaN(n) ? 'nan' : 'inf';
      const withPower = (text) => text.replace(/e([+-])(\d)$/, 'e$10$2');
      let text;
      if (kind === 'f' || kind === 'F') text = exactFixed(n, digits);
      else if (kind === 'e' || kind === 'E') text = withPower(n.toExponential(Math.min(100, digits)));
      else {
        const p = digits || 1, power = n ? Number(n.toExponential(p - 1).split('e')[1]) : 0;
        text = power < -4 || power >= p ? withPower(n.toExponential(p - 1)) : exactFixed(n, p - 1 - power);
        if (!keep && text.includes('.')) text = text.replace(/\.?0+(?=e|$)/, '');
      }
      return kind === kind.toUpperCase() ? text.toUpperCase() : text;
    }
    // toFixed gives up on very large numbers, BigInt does not. It also rounds ties the way C does.
    function exactFixed(n, digits) {
      if (n >= 1e21) return BigInt(n).toString() + (digits ? `.${'0'.repeat(digits)}` : '');
      const text = n.toFixed(Math.min(100, digits)), scaled = n * 10 ** digits;
      if (digits < 16 && scaled < 2 ** 52 && scaled % 1 === 0.5 && scaled / 10 ** digits === n && Number.isInteger(n * 2 ** 40)) {
        const low = Math.floor(scaled), even = low % 2 ? low + 1 : low;
        const whole = String(even).padStart(digits + 1, '0');
        return digits ? `${whole.slice(0, -digits)}.${whole.slice(-digits)}` : whole;
      }
      return text;
    }

    // Reads values from text by a pattern, for scanf.
    function* scan(at, places, source, refill) {
      const pattern = String.fromCharCode(...bytesAt(at));
      const isSpace = (b) => b === 32 || (b >= 9 && b <= 13);
      function* peek() { while (!source.length) { if (!refill) return -1; yield* refill(); } return source[0]; }
      function* skip() { while (isSpace(yield* peek())) source.shift(); }
      let which = 0, count = 0;
      for (let i = 0; i < pattern.length; i++) {
        if (isSpace(pattern.charCodeAt(i))) { if (i < pattern.length - 1 || source.length) while (source.length && isSpace(source[0])) source.shift(); if (i < pattern.length - 1) yield* skip(); continue; }
        if (pattern[i] !== '%') {
          if ((yield* peek()) !== pattern.charCodeAt(i)) return count;
          source.shift();
          continue;
        }
        const [all, star, width, size, kind] = /^%(\*?)(\d*)(hh|h|ll|l|z)?(\[\^?\]?[^\]]*\]|.)/.exec(pattern.slice(i));
        i += all.length - 1;
        let left = Number(width) || (kind === 'c' ? 1 : Infinity);
        const take = [];
        if (kind[0] !== '[' && kind !== 'c') yield* skip();
        if ((yield* peek()) === -1) return count || -1;
        const text = () => String.fromCharCode(...take);
        const fits = (letter) => {
          if (kind === 'c') return true;
          if (kind === 's') return !isSpace(letter.charCodeAt(0));
          if (kind[0] === '[') return new RegExp(`${kind.replace(/\\/g, '\\\\')}`).test(letter);
          if (kind === 'd' || kind === 'u' || kind === 'i') return /^[+-]?\d*$/.test(text() + letter);
          if (kind === 'x') return /^(0[xX]?)?[\da-fA-F]*$/.test(text() + letter);
          return /^[+-]?\d*\.?\d*(?:[eE][+-]?\d*)?$/.test(text() + letter);
        };
        while (left-- > 0) { const b = yield* peek(); if (b === -1 || !fits(String.fromCharCode(b))) break; take.push(source.shift()); }
        if (!take.length || ('duifegx'.includes(kind) && !/\d/.test(text()))) return count;
        if (star) continue;
        const to = places[which++];
        if (kind === 's' || kind[0] === '[') put(to, take);
        else if (kind === 'c') take.forEach((b, n) => S.u1(to + n, b));
        else if ('dui'.includes(kind) || kind === 'x') {
          const n = kind === 'x' ? BigInt(parseInt(text(), 16)) : BigInt(text().replace('+', ''));
          if (size === 'l' || size === 'll' || size === 'z') S.i8(to, BigInt.asIntN(64, n));
          else S[size === 'h' ? 'i2' : size === 'hh' ? 'i1' : 'i4'](to, Number(BigInt.asIntN(32, n)));
        } else S[size === 'l' ? 'f8' : 'f4'](to, Number(text()));
        count++;
      }
      return count;
    }

    // malloc and free: a simple row of blocks. Each one has its size in front.
    let heapEnd = stackEnd;
    const blocks = new Map(), freed = [];
    function malloc(size) {
      const need = Math.max(16, Math.ceil(Number(size) / 16) * 16);
      const old = freed.findIndex((one) => one.size >= need && one.size <= need * 2);
      let at;
      if (old >= 0) at = freed.splice(old, 1)[0].at;
      else { if (heapEnd + need > MEMORY) return 0; at = heapEnd; heapEnd += need; }
      blocks.set(at, { size: need, asked: Number(size) });
      return at;
    }
    function free(at) {
      if (!at) return;
      const block = blocks.get(at);
      if (!block) crash('free only works once, and only on something that came from malloc.');
      blocks.delete(at);
      freed.push({ at, size: block.size });
    }

    // rand() with a simple recipe. srand() chooses where it starts.
    let seed = 1;
    let nextPart = 0;  // Where strtok goes on.
    const compare = (a, b, n = Infinity) => { for (let i = 0; i < n; i++) { const x = bytes[good(a + i, 1)], y = bytes[good(b + i, 1)]; if (x !== y) return x < y ? -1 : 1; if (!x) return 0; } return 0; };
    const kind = (pattern) => (letter) => (letter >= 0 && letter < 128 && pattern.test(String.fromCharCode(letter)) ? 1 : 0);
    const search = (a, some) => { const text = bytesAt(a); outer: for (let i = 0; i + some.length <= text.length; i++) { for (let j = 0; j < some.length; j++) if (text[i + j] !== some[j]) continue outer; return a + i; } return 0; };
    const lib = {
      printf: (at, values) => { const out = format(at, values); write(out); return out.length; },
      fprintf: (_, at, values) => lib.printf(at, values),
      sprintf: (to, at, values) => { const out = format(at, values); put(to, out); return out.length; },
      snprintf: (to, size, at, values) => { const out = format(at, values); if (size > 0n) put(to, out.slice(0, Number(size) - 1)); return out.length; },
      puts: (at) => { write(bytesAt(at)); print('\n'); return 1; },
      perror: (at) => { lib.puts(at); return 0; },
      putchar: (letter) => { write(new Uint8Array([letter & 255])); return letter; },
      fflush: () => 0,
      * scanf(at, places) { return yield* scan(at, places, typed, more); },
      sscanf: (from, at, places) => scan(at, places, [...bytesAt(from)], null).next().value,
      * getchar() { if (!typed.length) yield* more(); return typed.shift(); },
      * fgets(to, size) { if (!typed.length) yield* more(); const line = []; while (line.length < size - 1 && typed.length) { line.push(typed.shift()); if (line.at(-1) === 10) break; } put(to, line); return to; },
      malloc, free,
      calloc: (n, size) => { const at = malloc(n * size); if (at) clear(at, Number(n * size)); return at; },
      realloc: (at, size) => { if (!at) return malloc(size); const old = blocks.get(at) || crash('realloc only works on something that came from malloc.'); const to = malloc(size); if (to) { copy(to, at, Math.min(old.asked, Number(size))); free(at); } return to; },
      rand: () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; const high = seed >>> 16; seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return ((high << 15) ^ (seed >>> 16)) & 0x7fffffff; },
      srand: (n) => { seed = n >>> 0; }, abs: (n) => Math.abs(n) | 0, labs: (n) => (n < 0n ? -n : n),
      exit: (n) => { throw { exit: n }; },
      atoi: (at) => parseInt(decoder.decode(bytesAt(at)), 10) | 0, atol: (at) => toBig(parseInt(decoder.decode(bytesAt(at)), 10) || 0), atof: (at) => parseFloat(decoder.decode(bytesAt(at))) || 0,
      * qsort(at, n, size, which) {
        const width = Number(size), items = Array.from({ length: Number(n) }, (_, i) => bytes.slice(at + i * width, at + (i + 1) * width));
        const place = enter(width * 2 + 16, 0), test = program.pick(which);
        // Merge sort, because the comparing function has to be able to wait.
        function* sort(list) {
          if (list.length < 2) return list;
          const half = list.length >> 1, a = yield* sort(list.slice(0, half)), b = yield* sort(list.slice(half)), out = [];
          while (a.length && b.length) { bytes.set(a[0], place); bytes.set(b[0], place + width); out.push((yield* test(place, place + width)) <= 0 ? a.shift() : b.shift()); }
          return [...out, ...a, ...b];
        }
        (yield* sort(items)).forEach((item, i) => bytes.set(item, at + i * width));
        L.sp = place;
      },
      strlen: (at) => BigInt(lengthOf(at)), strcpy: (to, from) => { put(to, bytesAt(from)); return to; },
      strncpy: (to, from, n) => { const some = bytesAt(from).slice(0, Number(n)); clear(to, Number(n)); bytes.set(some, to); return to; },
      strcat: (to, from) => { put(to + lengthOf(to), bytesAt(from)); return to; }, strncat: (to, from, n) => { put(to + lengthOf(to), bytesAt(from).slice(0, Number(n))); return to; },
      strcmp: (a, b) => compare(a, b), strncmp: (a, b, n) => compare(a, b, Number(n)),
      strchr: (at, letter) => { const i = [...bytesAt(at), 0].indexOf(letter & 255); return i < 0 ? 0 : at + i; }, strrchr: (at, letter) => { const i = [...bytesAt(at), 0].lastIndexOf(letter & 255); return i < 0 ? 0 : at + i; },
      strstr: (a, b) => search(a, bytesAt(b)), strdup: (at) => { const some = bytesAt(at), to = malloc(some.length + 1); put(to, some); return to; },
      strtok: (at, stop) => {
        let from = at || nextPart;
        const ends = [...bytesAt(stop)];
        while (from && ends.includes(bytes[from])) from++;
        if (!from || !bytes[from]) { nextPart = 0; return 0; }
        let end = from;
        while (bytes[end] && !ends.includes(bytes[end])) end++;
        nextPart = bytes[end] ? end + 1 : 0;
        bytes[end] = 0;
        return from;
      },
      strtol: (at, rest, base) => {
        const text = decoder.decode(bytesAt(at)), digits = '0123456789abcdefghijklmnopqrstuvwxyz'.slice(0, base || 10);
        const found = text.match(new RegExp(`^\\s*[+-]?${base === 16 ? '(?:0x)?' : ''}[${digits}]+`, 'i'));
        if (rest) S.p(rest, at + (found ? found[0].length : 0));
        return found ? toBig(parseInt(found[0], base || 10)) : 0n;
      },
      strtod: (at, rest) => { const found = decoder.decode(bytesAt(at)).match(/^\s*[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i); if (rest) S.p(rest, at + (found ? found[0].length : 0)); return found ? Number(found[0]) : 0; },
      strcspn: (at, stop) => { const ends = bytesAt(stop), text = bytesAt(at), i = text.findIndex((b) => ends.includes(b)); return BigInt(i < 0 ? text.length : i); },
      memset: (at, value, n) => { bytes.fill(value & 255, good(at, Number(n)), at + Number(n)); return at; }, memcpy: (to, from, n) => copy(to, from, Number(n)), memmove: (to, from, n) => copy(to, from, Number(n)),
      memcmp: (a, b, n) => { for (let i = 0; i < Number(n); i++) if (bytes[a + i] !== bytes[b + i]) return bytes[a + i] < bytes[b + i] ? -1 : 1; return 0; },
      ...Object.fromEntries(['sqrt', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'exp', 'log', 'log10', 'log2', 'floor', 'ceil', 'trunc', 'cbrt', 'pow', 'atan2', 'hypot'].map((name) => [name, Math[name]])),
      fabs: Math.abs, fmax: Math.max, fmin: Math.min, fmod: (a, b) => a % b, round: (n) => Math.sign(n) * Math.floor(Math.abs(n) + 0.5),
      isalpha: kind(/[a-zA-Z]/), isdigit: kind(/\d/), isalnum: kind(/[a-zA-Z\d]/), isspace: kind(/\s/), isupper: kind(/[A-Z]/), islower: kind(/[a-z]/), ispunct: kind(/[!-/:-@[-`{-~]/), isxdigit: kind(/[\da-fA-F]/),
      toupper: (n) => (n >= 97 && n <= 122 ? n - 32 : n), tolower: (n) => (n >= 65 && n <= 90 ? n + 32 : n),
      time: (at) => { const n = BigInt(Math.floor(Date.now() / 1000)); if (at) S.i8(at, n); return n; }, clock: () => BigInt(Math.floor(performance.now() * 1000)),
      assert: (value, line) => { if (!value) crash('assert says: this is not true.', line); },
    };

    // The same functions for float and long double: sqrtf, sqrtl and so on.
    for (const name of Object.keys(LIBRARY['math.h'])) if (!lib[name]) { const real = lib[name.slice(0, -1)]; lib[name] = name.endsWith('f') ? (...some) => Math.fround(real(...some)) : real; }
    const tools = { L, S, lib, copy, clear, enter, room, inside, divide, rest, rest_, toBig, crash };
    const program = {};
    // The program is text until here. new Function turns it into something that runs. This only happens in the locked Result window.
    const start = new Function(...Object.keys(tools), 'program', js.replace(/return start\(\);$/, 'program.pick=pick;return start();'))(...Object.values(tools), program);
    let answer, slice = performance.now();
    try {
      for (;;) {
        const { done, value } = start.next(answer);
        answer = undefined;
        if (done) return Number(value);
        if (value === 'ask') { answer = await ask(); slice = performance.now(); } else if (performance.now() - slice > 40) {
          // A tiny break, so the screen can change and the Stop button works.
          await new Promise((go) => setTimeout(go));
          slice = performance.now();
        }
      }
    } catch (problem) {
      if (problem && Object.hasOwn(problem, 'exit')) return problem.exit;
      if (problem instanceof RangeError) crash('Too many functions inside each other. Does one call itself forever?');
      throw problem;
    }
  }

  // Checks the code without running it. Gives back a list of mistakes and tips.
  function check(code) {
    if (!code.trim()) return [];
    try {
      return translate(code).tips.map((tip) => ({ ...tip, level: 'tip' }));
    } catch (problem) {
      if (problem instanceof CError) return [{ line: problem.line, words: problem.message, level: 'mistake' }];
      console.warn('The C checker got stuck:', problem);
      return [];
    }
  }

  return { check, run, translate, CError };
})();
if (typeof module !== 'undefined') module.exports = CEngine;
