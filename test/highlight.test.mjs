import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tokenize, toLines, differingLines } from '../skills/codeprint/ui/highlight.js';

const batch = JSON.parse(readFileSync(new URL('../examples/vue-demo/batch.json', import.meta.url), 'utf8'));
const join = (tokens) => tokens.map((t) => t.text).join('');
const typesOf = (tokens, text) => tokens.filter((t) => t.text === text).map((t) => t.type);

test('tokens always join back into the input', () => {
  const samples = batch.questions.flatMap((q) => q.options.map((o) => [o.code, o.lang]));
  samples.push(
    ['<div class="a" :b="c > d" @click="go">{{ x + 1 }} <!-- note --> a < b</div>', 'vue'],
    ['<p>unclosed {{ mustache', 'vue'],
    ['<!-- unclosed comment', 'html'],
    ['const s = "unterminated\nlet t = `multi\nline ${x}`; // done\n/* open', 'ts'],
    ['<style scoped>\n.a { color: red; } /* c */\n@media (min-width: 1px) { .b { margin: 0 } }\n</style>', 'vue'],
    ['.a::before { content: "x"; }', 'css'],
    ['anything <at> all', 'text'],
    ['', 'ts'],
  );
  for (const [code, lang] of samples) assert.equal(join(tokenize(code, lang)), code, `${lang}: ${code.slice(0, 30)}`);
});

test('script: keywords, strings, comments and numbers are recognised', () => {
  const tokens = tokenize("const n = 42 // answer\nreturn 'it\\'s'", 'ts');
  assert.deepEqual(typesOf(tokens, 'const'), ['kw']);
  assert.deepEqual(typesOf(tokens, '42'), ['num']);
  assert.deepEqual(typesOf(tokens, '// answer'), ['com']);
  assert.deepEqual(typesOf(tokens, "'it\\'s'"), ['str']);
  assert.deepEqual(typesOf(tokens, 'n'), ['plain']);
});

test('script: words that are only sometimes keywords are judged by what follows', () => {
  const tokens = tokenize("import type { A } from 'a'\nconst p = { type: String, default: false, from: 1 }\nconst b = a as B", 'ts');
  assert.deepEqual(typesOf(tokens, 'type'), ['kw', 'plain']);
  assert.deepEqual(typesOf(tokens, 'from'), ['kw', 'plain']);
  assert.deepEqual(typesOf(tokens, 'default'), ['plain']);
  assert.deepEqual(typesOf(tokens, 'as'), ['kw']);
});

test('script: keywords inside strings and comments stay strings and comments', () => {
  const tokens = tokenize('const a = "return if" /* const */', 'js');
  assert.deepEqual(tokens.filter((t) => t.type === 'kw').map((t) => t.text), ['const']);
});

test('vue: tags, attributes, mustaches and the script block', () => {
  const code = '<script setup lang="ts">\nconst a = 1\n</script>\n<template>\n  <Item v-if="a > 0" :key="a">{{ a }}</Item>\n</template>';
  const tokens = tokenize(code, 'vue');
  assert.deepEqual(typesOf(tokens, '<script'), ['tag']);
  assert.deepEqual(typesOf(tokens, 'setup'), ['attr']);
  assert.deepEqual(typesOf(tokens, '"ts"'), ['str']);
  assert.deepEqual(typesOf(tokens, 'const'), ['kw']);
  assert.deepEqual(typesOf(tokens, '<Item'), ['tag']);
  assert.deepEqual(typesOf(tokens, 'v-if'), ['attr']);
  // The ">" inside the attribute value must not end the tag.
  assert.deepEqual(typesOf(tokens, '"a > 0"'), ['str']);
  assert.deepEqual(typesOf(tokens, '{{'), ['punct']);
});

test('toLines splits tokens that span lines and keeps empty lines', () => {
  const lines = toLines(tokenize('/* a\nb */\n\nconst x = 1', 'js'));
  assert.equal(lines.length, 4);
  assert.deepEqual(lines[0], [{ type: 'com', text: '/* a' }]);
  assert.deepEqual(lines[1], [{ type: 'com', text: 'b */' }]);
  assert.deepEqual(lines[2], []);
  assert.equal(lines[3][0].text, 'const');
});

test('differingLines marks only lines the other option does not have', () => {
  const [a, b] = differingLines(['same\n  only a\n\nsame too', 'same\nonly b\nextra b\nsame too']);
  assert.deepEqual([...a], [1]);
  assert.deepEqual([...b], [1, 2]);
});

test('differingLines ignores indentation and blank lines', () => {
  const [a, b] = differingLines(['x\n\n  y', '  x\ny\n']);
  assert.equal(a.size + b.size, 0);
});
