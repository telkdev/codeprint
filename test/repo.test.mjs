// Checks that the things people read (docs, manifests, the built demo) agree with the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDemo } from '../scripts/build-demo.mjs';
import { scanVue } from '../skills/codeprint/scripts/scan-vue.mjs';
import { CATALOG as NODE_CATALOG, READ_HABITS as NODE_READ, scanNode } from '../skills/codeprint/scripts/scan-node.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const json = (path) => JSON.parse(read(path));

function markdownFiles(dir = ROOT) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return ['.git', 'node_modules', 'fixtures', 'runs'].includes(entry.name) ? [] : markdownFiles(full);
    return entry.name.endsWith('.md') ? [full] : [];
  });
}

test('every relative link and image in the docs points at a file in the repo', () => {
  const broken = [];
  for (const file of markdownFiles()) {
    const text = readFileSync(file, 'utf8');
    const targets = [
      ...[...text.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]),
      ...[...text.matchAll(/(?:src|srcset)="([^"]+)"/g)].map((m) => m[1]),
    ];
    for (const target of targets) {
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const path = join(dirname(file), target.split('#')[0]);
      if (!existsSync(path)) broken.push(`${relative(ROOT, file)} -> ${target}`);
    }
  }
  assert.deepEqual(broken, []);
});

test('the plugin and marketplace manifests agree with each other and with the README', () => {
  const plugin = json('.claude-plugin/plugin.json');
  const marketplace = json('.claude-plugin/marketplace.json');
  const [entry] = marketplace.plugins;
  assert.equal(entry.name, plugin.name);
  assert.equal(entry.source, './');
  assert.equal(plugin.version, json('package.json').version);
  assert.equal(plugin.author.name, 'codeprint contributors');
  assert.equal(plugin.repository, 'https://github.com/telkdev/codeprint');

  const readme = read('README.md');
  assert.ok(readme.includes('/plugin marketplace add telkdev/codeprint'));
  assert.ok(readme.includes(`/plugin install ${plugin.name}@${marketplace.name}`));
  assert.match(readme, /\]\(https:\/\/claude\.ai\/artifact\/[A-Za-z0-9]+\)/, 'README links the live demo');
  assert.match(read('LICENSE'), /^MIT License\n\nCopyright \(c\) \d{4} codeprint contributors\n/);
});

test('SKILL.md is lean, has its frontmatter, and names the skill the way the README invokes it', () => {
  const skill = read('skills/codeprint/SKILL.md');
  const frontmatter = skill.match(/^---\n([\s\S]*?)\n---\n/)[1];
  assert.match(frontmatter, /^name: codeprint$/m);
  assert.match(frontmatter, /^description: .{80,}$/m);
  assert.ok(skill.split('\n').length < 150, 'details belong in reference/');
  for (const script of ['scan-vue.mjs', 'scan-node.mjs', 'scorer.mjs', 'profile.mjs']) {
    assert.ok(skill.includes(`"\${CLAUDE_SKILL_DIR}/scripts/${script}"`), `${script} is run from the skill folder`);
    assert.ok(frontmatter.includes(`Bash(node "\${CLAUDE_SKILL_DIR}/scripts/${script}":*)`), `${script} is in allowed-tools`);
  }
  assert.match(skill, /profile\.mjs" detect/, 'stage A detects the stack with the script');
  assert.ok(read('README.md').includes(`/${json('.claude-plugin/plugin.json').name}:codeprint `));
});

test('the Vue catalog covers every habit the scanner counts, and at least 18 in all', () => {
  const catalog = read('skills/codeprint/stacks/vue.md');
  const entries = [...catalog.matchAll(/^### \d+\. `(vue\.[a-z-]+)`: (.+)$/gm)].map((m) => m[1]);
  assert.ok(entries.length >= 18, `${entries.length} habits`);
  assert.equal(new Set(entries).size, entries.length, 'no habit is listed twice');

  const scanned = scanVue(join(ROOT, 'test/fixtures/vue-app')).habits;
  for (const habit of scanned) {
    assert.ok(entries.includes(habit.id), `${habit.id} is in the catalog`);
    const section = catalog.slice(catalog.indexOf(`\`${habit.id}\`: `)).split('\n### ')[0];
    for (const option of habit.options) assert.ok(new RegExp(`(\`|// |<!-- )${option.id}\\b`).test(section), `${habit.id} lists option ${option.id}`);
  }

  const indexRows = [...catalog.matchAll(/^\| \d+ \| `(vue\.[a-z-]+)` \|/gm)].map((m) => m[1]);
  assert.deepEqual([...indexRows].sort(), [...entries].sort(), 'the index table matches the entries');
  const readmeRows = read('README.md').split('## The Vue habits it knows')[1].split('\n## ')[0].match(/^\| .+ \| .+ \| (counted|read) \|$/gm);
  assert.equal(readmeRows.length, entries.length, 'the README table has one row per habit');
});

test('the Node.js catalog matches the scanner: every habit, option and rule sentence, and the index and README tables', () => {
  const catalog = read('skills/codeprint/stacks/node.md');
  assert.doesNotMatch(catalog, /not usable yet|Status: planned/i);
  const entries = [...catalog.matchAll(/^### \d+\. `(node\.[a-z-]+)`: (.+)$/gm)].map((m) => m[1]);
  assert.ok(entries.length >= 12 && entries.length <= 18, `${entries.length} habits`);
  assert.equal(new Set(entries).size, entries.length, 'no habit is listed twice');
  assert.deepEqual([...entries].sort(), Object.keys(NODE_CATALOG).sort(), 'the catalog and the scanner know the same habits');
  const readIds = NODE_READ.map((h) => h.id);
  assert.ok(entries.length - readIds.length >= 9, 'at least 9 counted');

  for (const [id, habit] of Object.entries(NODE_CATALOG)) {
    const section = catalog.slice(catalog.indexOf(`\`${id}\`: `)).split('\n### ')[0];
    for (const option of habit.options) {
      const line = section.split('\n').find((l) => l.startsWith(`- \`${option.id}\``));
      assert.ok(line, `${id} lists option ${option.id}`);
      const quoted = [...line.matchAll(/"([^"]+)"/g)].map((m) => m[1]).pop();
      assert.equal(quoted, option.rule, `${id}.${option.id}: the rule sentence in node.md is the scanner's`);
    }
  }

  const index = [...catalog.matchAll(/^\| \d+ \| `(node\.[a-z-]+)` \| .+ \| (Counted|Read) \| \d+ \|$/gm)];
  assert.deepEqual(index.map((m) => m[1]).sort(), [...entries].sort(), 'the index table matches the entries');
  for (const [, id, how] of index) assert.equal(how === 'Read', readIds.includes(id), `${id} is ${how} in the index`);

  const scanned = scanNode(join(ROOT, 'eval/fixtures/node-api-layered')).habits.map((h) => h.id);
  assert.deepEqual(scanned.sort(), entries.filter((id) => !readIds.includes(id)).sort(), 'the scanner counts every counted habit');

  const readmeRows = read('README.md').split('## The Node.js habits it knows')[1].split('\n## ')[0].match(/^\| .+ \| .+ \| (counted|read) \|$/gm);
  assert.equal(readmeRows.length, entries.length, 'the README table has one row per habit');
  assert.equal(readmeRows.filter((r) => r.endsWith('| read |')).length, readIds.length, 'the README says which are read');
});

test('demo/ is up to date with the sources (run `npm run demo`)', () => {
  const built = buildDemo();
  assert.equal(read('demo/artifact.html'), built.artifact);
  assert.equal(read('demo/index.html'), built.index);
});

test('demo/artifact.html follows the page contract: content only, self-contained, three-state theme', () => {
  const page = read('demo/artifact.html');
  assert.ok(page.startsWith('<title>codeprint</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<style>\n'));
  assert.doesNotMatch(page, /<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i);
  assert.doesNotMatch(page, /https?:\/\//, 'no outside URLs at all');
  assert.doesNotMatch(page, /\b(alert|confirm|prompt)\s*\(/);
  assert.doesNotMatch(page, /localStorage|sessionStorage|innerHTML|document\.write/);
  assert.equal(page.match(/<script/g).length, 1);

  assert.match(page, /padding-left: max\(16px, env\(safe-area-inset-left, 0px\)\);\n\s*padding-right: max\(16px, env\(safe-area-inset-right, 0px\)\);/);
  assert.match(page, /\nbody \{\n\s*margin: 0;\n\s*background: var\(--bg\)/);

  // Every colour token is defined on bare :root, and both dark blocks redefine the same set.
  const tokens = (block) => [...block.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((m) => m[1]);
  const base = page.match(/\n:root \{\n([\s\S]*?)\n\}/)[1];
  const media = page.match(/@media \(prefers-color-scheme: dark\) \{\n\s*:root:not\(\[data-theme='light'\]\) \{\n([\s\S]*?)\n\s*\}\n\}/)[1];
  const explicit = page.match(/\n:root\[data-theme='dark'\] \{\n([\s\S]*?)\n\}/)[1];
  assert.deepEqual(tokens(media), tokens(explicit));
  assert.ok(tokens(media).length > 10);
  for (const token of tokens(media)) assert.ok(tokens(base).includes(token), `${token} has a light value`);
  assert.match(media, /color-scheme: dark/);
  assert.match(explicit, /color-scheme: dark/);
});

test('the UI source never puts code into the page as markup and makes no outside requests', () => {
  for (const file of ['app.js', 'highlight.js', 'transport.js', 'main.js', 'index.html', 'styles.css']) {
    const source = read(`skills/codeprint/ui/${file}`);
    assert.doesNotMatch(source, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/, file);
    assert.doesNotMatch(source, /https?:\/\//, file);
  }
});

test('words that belong to the insides stay out of what the developer reads', () => {
  const strings = [...read('skills/codeprint/ui/app.js').matchAll(/'([^'\n]{12,})'|`([^`\n]{12,})`/g)].map((m) => m[1] ?? m[2]);
  const shown = strings.filter((s) => /\s/.test(s) && !s.startsWith('.') && !/^[a-z-]+( [a-z-]+)*$/.test(s));
  assert.ok(shown.length > 15, 'found the UI copy');
  for (const text of shown) assert.doesNotMatch(text, /hypothes|dimension|heuristic|frontier|\bprofile\b|\bbatch\b|\btrait\b/i, text);
});

test('the repo carries no personal names or email addresses', () => {
  const files = ['README.md', 'CONTRIBUTING.md', 'package.json', '.claude-plugin/plugin.json', '.claude-plugin/marketplace.json', 'LICENSE'];
  for (const file of files) assert.doesNotMatch(read(file), /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, file);
});

test('the four stages read the same in the README, the skill, the question page and the demo', () => {
  const stages = ['A · Read', 'B · Ask', 'C · Build', 'D · Remember'];
  const readme = read('README.md');
  const at = stages.map((s) => readme.indexOf(`**${s}.**`));
  assert.ok(at.every((i) => i > 0) && at.every((i, n) => n === 0 || i > at[n - 1]), 'README explains A to D in order');
  for (const s of stages) assert.ok(read('skills/codeprint/SKILL.md').includes(`### ${s}`), `SKILL.md has ${s}`);
  for (const s of stages) assert.ok(read('skills/codeprint/reference/workflow.md').includes(`## ${s}`), `workflow.md has ${s}`);
  const ui = read('skills/codeprint/ui/app.js');
  assert.match(ui, /\['A', 'Read'\],\s*\['B', 'Ask'\],\s*\['C', 'Build'\],\s*\['D', 'Remember'\]/);
  assert.ok(read('demo/artifact.html').includes("['D', 'Remember']"));
});

test('the README shows the journey and the anatomy of a question, light and dark, with a numbered key', () => {
  const readme = read('README.md');
  for (const image of ['journey-light.svg', 'journey-dark.svg', 'anatomy-light.png', 'anatomy-dark.png']) {
    assert.ok(readme.includes(`docs/${image}`), image);
    assert.ok(existsSync(join(ROOT, 'docs', image)), image);
  }
  assert.doesNotMatch(readme, /docs\/flow-/);
  const key = readme.split('## The question page')[1].split('\n## ')[0].match(/^\d\. \*\*/gm);
  assert.equal(key.length, 7, 'one key entry per callout in scripts/anatomy.mjs');
  assert.equal([...read('scripts/anatomy.mjs').matchAll(/^  \['[^']+', \[/gm)].length, 7);
});

test('no model names in the repo: recorded runs say "default"', () => {
  const runs = join(ROOT, 'eval/runs');
  for (const name of readdirSync(runs)) {
    const run = JSON.parse(readFileSync(join(runs, name, 'run.json'), 'utf8'));
    if (!run.handWritten && run.model !== undefined) assert.match(run.model, /^(default|larger)$/, name);
  }
  for (const file of ['README.md', 'CONTRIBUTING.md', 'eval/README.md']) assert.doesNotMatch(read(file), /\b(sonnet|opus|haiku)\b|claude-[a-z]+-\d/i, file);
});

test('the walkthrough: linked from the README, its images there, the commands and stage lines the skill uses', () => {
  const guide = read('docs/guide.md');
  const readme = read('README.md');
  assert.match(readme.split('\n## ')[0], /\[walkthrough\]\(docs\/guide\.md\)/, 'linked near the top of the README');
  assert.match(readme, /## Quick start/);
  const images = [...guide.matchAll(/(?:src|srcset)="([^"]+)"|!\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1] ?? m[2]);
  assert.ok(images.length >= 2, 'the guide shows the question page');
  for (const image of images) assert.ok(existsSync(join(ROOT, 'docs', image)), image);
  for (const command of ['scan', 'learn', 'review', 'profile', '--terminal']) assert.ok(guide.includes(`/codeprint:codeprint ${command}`), command);
  for (const install of ['/plugin marketplace add telkdev/codeprint', '/plugin install codeprint@codeprint', 'claude plugin install codeprint@codeprint']) assert.ok(guide.includes(install), install);
  for (const stage of ['A · Read', 'B · Ask', 'C · Build', 'D · Remember']) assert.ok(guide.includes(stage), stage);
  assert.ok(guide.includes('@.codeprint/conventions.md'));
  const headings = [...guide.matchAll(/^## (\d)\. /gm)].map((m) => Number(m[1]));
  assert.deepEqual(headings, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  // Every run the guide quotes is recorded.
  for (const [, name] of guide.matchAll(/`(guide-\d-[a-z]+)`/g)) assert.ok(existsSync(join(ROOT, 'eval/runs', name)), name);
  assert.doesNotMatch(guide, /\b(sonnet|opus|haiku)\b|claude-[a-z]+-\d/i);
  assert.doesNotMatch(guide, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
  assert.doesNotMatch(guide, /RESULTS_/, 'no placeholder left');
});
