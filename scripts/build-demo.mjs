#!/usr/bin/env node
// Builds the interactive demo: the real question UI and the real profile logic
// with an in-memory transport, as single files that make no network requests.
//
//   demo/artifact.html  page content only (no doctype/html/head/body), for hosts
//                       that wrap it in their own document, such as a claude.ai Artifact
//   demo/index.html     the same thing as a normal HTML document (GitHub Pages, local open)
//
// There is no bundler. Each source module becomes a function that returns its
// exports; that only works because the sources keep to one-line
// `import { a, b } from './file.js'` and top-level `export function/const`.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), 'utf8');

// In dependency order.
const MODULES = [
  'skills/codeprint/scripts/answer-time.mjs',
  'skills/codeprint/scripts/batch.mjs',
  'skills/codeprint/scripts/profile-core.mjs',
  'skills/codeprint/ui/highlight.js',
  'skills/codeprint/ui/transport.js',
  'skills/codeprint/ui/app.js',
];

const BOOT = `
const { buildResult } = modules['batch'];
const { applyAnswers, renderConventions, styleSummary } = modules['profile-core'];
const { demoTransport } = modules['transport'];
const { mount } = modules['app'];

batch.style = styleSummary(profile);
// Plays the part of Claude: turn the answers into the conventions file a real run would write.
const finish = (answers) => {
  const result = buildResult(batch, answers);
  const { profile: learned } = applyAnswers(profile, result, { date: new Date().toISOString().slice(0, 10) });
  return { conventions: renderConventions(learned) };
};
mount(document.getElementById('app'), demoTransport(batch, finish));
`;

const moduleName = (path) => path.split('/').pop().replace(/\.m?js$/, '');

function wrapModule(path) {
  const source = read(path);
  const exported = [...source.matchAll(/^export (?:async )?(?:function|const|class) (\w+)/gm)].map((m) => m[1]);
  const body = source
    .replace(/^import \{([^}]+)\} from '\.\/([\w-]+)\.m?js';$/gm, (_, names, from) => `const {${names}} = modules['${from}'];`)
    .replace(/^export /gm, '');
  if (/^import /m.test(body)) throw new Error(`${path}: an import the demo build cannot inline`);
  return `modules['${moduleName(path)}'] = (() => {\n${body}\nreturn { ${exported.join(', ')} };\n})();\n`;
}

/** JSON that is safe inside a <script> element (the example code contains "</script>"). */
const inlineJson = (path) => JSON.stringify(JSON.parse(read(path))).replace(/</g, '\\u003c');

/** @returns {{ artifact: string, index: string }} */
export function buildDemo() {
  const script = [
    '(() => {',
    "'use strict';",
    'const modules = {};',
    ...MODULES.map(wrapModule),
    `const batch = ${inlineJson('examples/vue-demo/batch.json')};`,
    `const profile = ${inlineJson('examples/vue-demo/profile.json')};`,
    BOOT,
    '})();',
  ]
    .join('\n')
    // The sources mention "<!--" and "<script" in string literals (the highlighter looks for them).
    // Inside a <script> element that pair can change how HTML reads the rest of the block, so spell
    // them with an escape that means the same thing to JavaScript.
    .replaceAll('<!--', '<\\x21--')
    .replaceAll('<script', '<\\x73cript');
  if (script.includes('</script')) throw new Error('the inlined script would end its own <script> element');

  const head = `<title>codeprint</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<style>\n${read('skills/codeprint/ui/styles.css')}</style>\n`;
  const body = `<div id="app"></div>\n<noscript>The demo needs JavaScript.</noscript>\n<script>\n${script}\n</script>\n`;

  return {
    artifact: head + body,
    index:
      '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
      '<meta name="description" content="Try codeprint: answer four questions about how you write Vue code and see the conventions file it would keep.">\n' +
      `${head}</head>\n<body>\n${body}</body>\n</html>\n`,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { artifact, index } = buildDemo();
  writeFileSync(new URL('demo/artifact.html', ROOT), artifact);
  writeFileSync(new URL('demo/index.html', ROOT), index);
  const kb = (text) => `${(Buffer.byteLength(text) / 1024).toFixed(1)} kB`;
  process.stdout.write(`demo/artifact.html ${kb(artifact)}\ndemo/index.html    ${kb(index)}\n(${fileURLToPath(new URL('demo/', ROOT))})\n`);
}
