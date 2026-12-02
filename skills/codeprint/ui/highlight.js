// Light syntax colouring for the code panes. A small scanner, not a parser:
// it only claims what it is sure about (comments, strings, numbers, keywords,
// tags, attributes) and leaves everything else plain. The one hard rule is
// that the tokens always join back into exactly the input text.

const KEYWORDS = new Set(
  ('async await break case catch class const continue delete do else enum export extends false finally for ' +
    'function if implements import in instanceof interface let new null readonly return static super switch this throw ' +
    'true try typeof undefined var void while yield').split(' '),
);
// Also ordinary names (`{ type: String }`, `default: false`), so they only count
// as keywords when what follows could not follow a plain property name.
const CONTEXTUAL = new Set(['as', 'default', 'from', 'of', 'type']);
const AFTER_KEYWORD = /^\s*[A-Za-z_$'"`{*]/;

// One alternative per token kind; together they match every possible character.
const SCRIPT_TOKEN =
  /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|`(?:[^`\\]|\\[\s\S])*`?)|(\d[\w.]*)|([A-Za-z_$][\w$]*)|(\s+)|([\s\S])/g;

function scanScript(code, out) {
  for (const m of code.matchAll(SCRIPT_TOKEN)) {
    const [text, comment, string, number, word] = m;
    if (comment) out.push({ type: 'com', text });
    else if (string) out.push({ type: 'str', text });
    else if (number) out.push({ type: 'num', text });
    else if (word) {
      const keyword = KEYWORDS.has(word) || (CONTEXTUAL.has(word) && AFTER_KEYWORD.test(code.slice(m.index + word.length)));
      out.push({ type: keyword ? 'kw' : 'plain', text });
    }
    else out.push({ type: 'plain', text });
  }
}

const CSS_TOKEN = /(\/\*[\s\S]*?(?:\*\/|$))|("[^"\n]*"?|'[^'\n]*'?)|(@[\w-]+)|([\w-]+)(?=\s*:[^:{]*[;}\n])|([\s\S])/g;

function scanCss(code, out) {
  for (const m of code.matchAll(CSS_TOKEN)) {
    const [text, comment, string, atRule, property] = m;
    if (comment) out.push({ type: 'com', text });
    else if (string) out.push({ type: 'str', text });
    else if (atRule) out.push({ type: 'kw', text });
    else if (property) out.push({ type: 'attr', text });
    else out.push({ type: 'plain', text });
  }
}

const TAG_OPEN = /^<\/?[A-Za-z][\w.:-]*/;
const ATTR_NAME = /^[^\s=>/"']+/;
const ATTR_VALUE = /^(?:"[^"]*"?|'[^']*'?)/;

/** HTML or a Vue single-file component: tags and attributes, with script and style blocks handed on. */
function scanMarkup(code, out, isVue) {
  let i = 0;
  const take = (type, length) => {
    out.push({ type, text: code.slice(i, i + length) });
    i += length;
  };

  while (i < code.length) {
    const rest = code.slice(i);
    if (rest.startsWith('<!--')) {
      const end = rest.indexOf('-->');
      take('com', end < 0 ? rest.length : end + 3);
    } else if (isVue && rest.startsWith('{{')) {
      const end = rest.indexOf('}}');
      take('punct', 2);
      if (end < 0) continue;
      scanScript(code.slice(i, i + end - 2), out);
      i += end - 2;
      take('punct', 2);
    } else if (TAG_OPEN.test(rest)) {
      const tag = rest.match(TAG_OPEN)[0];
      take('tag', tag.length);
      // Attributes, up to the end of the tag.
      while (i < code.length && code[i] !== '>') {
        const inner = code.slice(i);
        const space = inner.match(/^\s+/);
        const name = inner.match(ATTR_NAME);
        const value = inner.match(ATTR_VALUE);
        if (space) take('plain', space[0].length);
        else if (inner.startsWith('/>')) break;
        else if (name) take('attr', name[0].length);
        else if (value) take('str', value[0].length);
        else take('plain', 1);
      }
      if (i < code.length) take('tag', code.startsWith('/>', i) ? 2 : 1);

      // <script> and <style> bodies are not markup.
      const raw = tag.toLowerCase();
      if (raw === '<script' || raw === '<style') {
        const close = code.toLowerCase().indexOf(`</${raw.slice(1)}`, i);
        const end = close < 0 ? code.length : close;
        (raw === '<script' ? scanScript : scanCss)(code.slice(i, end), out);
        i = end;
      }
    } else {
      // Plain text up to the next thing that could start a token.
      const next = rest.slice(1).search(isVue ? /<|\{\{/ : /</);
      take('plain', next < 0 ? rest.length : next + 1);
    }
  }
}

/** @returns {{ type: string, text: string }[]} tokens whose text joins back into `code` */
export function tokenize(code, lang) {
  const out = [];
  if (lang === 'vue' || lang === 'html') scanMarkup(code, out, lang === 'vue');
  else if (lang === 'ts' || lang === 'js') scanScript(code, out);
  else if (lang === 'css') scanCss(code, out);
  else out.push({ type: 'plain', text: code });
  return out;
}

/** Regroup tokens into lines, splitting any token that spans a line break. */
export function toLines(tokens) {
  const lines = [[]];
  for (const token of tokens) {
    token.text.split('\n').forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ type: token.type, text: part });
    });
  }
  return lines;
}

/**
 * For each code sample, the line numbers that do not appear in every other
 * sample. Used to point the eye at what actually differs between options.
 */
export function differingLines(codes) {
  const lineSets = codes.map((code) => new Set(code.split('\n').map((l) => l.trim())));
  return codes.map((code, i) => {
    const differing = new Set();
    code.split('\n').forEach((line, n) => {
      const text = line.trim();
      if (text && lineSets.some((set, j) => j !== i && !set.has(text))) differing.add(n);
    });
    return differing;
  });
}
