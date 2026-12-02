#!/usr/bin/env node
// Builds docs/anatomy-{light,dark}.png: a screenshot of the real question page
// with numbered callouts on its parts, so the README can explain the page at a glance.
//
//   node scripts/anatomy.mjs [--batch <batch.json>] [--profile <profile.json>]
//
// By default it uses a batch that the skill wrote during a recorded run on a real
// project (eval/runs/real-v3-admin-vite-1). It starts scorer.mjs, screenshots the
// page with Playwright, measures where each part is, and renders an HTML page that
// puts numbered badges on the screenshot with a key underneath. Then it answers the
// questions through the page (B on the first, skip on the second), sends them,
// and checks what scorer.mjs printed, so the page is exercised on a model-written batch.
//
// Needs Playwright with Chromium installed somewhere Node can find it. It is
// deliberately not a dependency of this repo.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const { values } = parseArgs({
  options: {
    batch: { type: 'string', default: join(ROOT, 'eval/runs/real-v3-admin-vite-1/batch.json') },
    profile: { type: 'string', default: join(ROOT, 'eval/runs/real-v3-admin-vite-1/profile-before.json') },
  },
});

// The parts of the page, in reading order. Labels stay short and plain.
// Each callout rings one or more elements; its badge sits outside the first ring, on the given side.
const CALLOUTS = [
  ['The question', ['h1'], 'right'],
  ['Why I ask: what your repo shows', ['.context dd:nth-of-type(1)'], 'right'],
  ['What it changes in this feature', ['.context dd:nth-of-type(2)'], 'right'],
  ['Option A and B: the code about to be written, two ways; marked lines are the difference', ['.panes'], 'right'],
  ['Best guess, pre-selected', ['.tag-guess'], 'left'],
  ['Ways out: write your own, skip, or best guesses for the rest', ['.question > .actions', '.rest'], 'right'],
  ['Your style so far: settled, confirmed, still guessing', ['.style-title'], 'left'],
];

function startServer() {
  const child = spawn('node', [join(ROOT, 'skills/codeprint/scripts/scorer.mjs'), 'ask', '--no-open', '--timeout', '120', '--batch', values.batch, '--profile', values.profile]);
  let stdout = '';
  child.stdout.on('data', (d) => (stdout += d));
  const result = new Promise((resolve) => child.on('close', () => resolve(stdout ? JSON.parse(stdout) : null)));
  const url = new Promise((resolve) => child.stderr.on('data', (d) => {
    const found = String(d).match(/http:\S+/);
    if (found) resolve(found[0]);
  }));
  return { url, result, stop: () => child.kill() };
}

const THEMES = {
  light: { bg: '#f1f3f7', ink: '#121926', ink2: '#465166', badge: '#c2410c', badgeInk: '#ffffff', frame: '#cdd5e0', card: '#ffffff' },
  dark: { bg: '#0d1219', ink: '#e5eaf2', ink2: '#a9b4c6', badge: '#fb923c', badgeInk: '#0d1219', frame: '#2b3647', card: '#141b26' },
};

function anatomyPage(png, size, marks, theme) {
  const t = THEMES[theme];
  const badges = marks.map((m, i) => {
    // Badges sit just outside the first ring, never on the text they point at.
    const [first] = m.boxes;
    const x = m.side === 'right' ? first.x + first.width + 10 : first.x - 34;
    const y = first.y + Math.min(first.height, 40) / 2 - 12;
    const rings = m.boxes.map((b) => `<span class="ring" style="left:${b.x - 4}px;top:${b.y - 4}px;width:${b.width + 8}px;height:${b.height + 8}px"></span>`).join('');
    return `${rings}<span class="badge" style="left:${x}px;top:${y}px">${i + 1}</span>`;
  }).join('');
  const key = marks.map((m, i) => `<li><span class="badge static">${i + 1}</span>${m.label}</li>`).join('');
  return `<!doctype html><meta charset="utf-8"><style>
  body{margin:0;background:${t.bg};font:15px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:${t.ink}}
  .wrap{padding:28px 36px 30px}
  .shot{position:relative;width:${size.width}px;height:${size.height}px;border:1px solid ${t.frame};border-radius:8px;overflow:hidden;background:${t.card}}
  .shot img{display:block;width:${size.width}px;height:${size.height}px}
  .badge{position:absolute;width:24px;height:24px;border-radius:50%;background:${t.badge};color:${t.badgeInk};font:700 14px/24px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 3px ${t.bg}}
  .badge.static{position:static;display:inline-block;margin-right:10px;flex:none;box-shadow:none}
  .ring{position:absolute;border:2px solid ${t.badge};border-radius:6px;opacity:.85}
  ol{list-style:none;margin:20px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 36px;width:${size.width}px}
  li{display:flex;align-items:center;color:${t.ink2}}
  </style><div class="wrap"><div class="shot"><img src="data:image/png;base64,${png}">${badges}</div><ol>${key}</ol></div>`;
}

const browser = await chromium.launch();
try {
  for (const theme of ['light', 'dark']) {
    const server = startServer();
    const size = { width: 1280, height: 860 };
    const context = await browser.newContext({ viewport: size, colorScheme: theme, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(await server.url);
    await page.waitForSelector('h1');
    await page.mouse.move(0, 0);
    const marks = [];
    for (const [label, selectors, side] of CALLOUTS) {
      const boxes = [];
      for (const selector of selectors) {
        const box = await page.locator(selector).first().boundingBox();
        assert.ok(box, `${selector} is on the page`);
        // Clip boxes to the viewport so a ring never runs off the screenshot.
        boxes.push({ x: box.x, y: box.y, width: Math.min(box.width, size.width - box.x - 6), height: Math.min(box.height, size.height - box.y - 6) });
      }
      marks.push({ label, side, boxes });
    }
    const png = (await page.screenshot()).toString('base64');

    // Exercise the page on this model-written batch: B on the first question, skip the second, send.
    const questions = (await (await fetch(new URL('api/batch', await server.url))).json()).questions;
    await page.keyboard.press('b');
    await page.waitForTimeout(1700);
    for (let i = 1; i < questions.length; i += 1) {
      await page.keyboard.press('s');
      await page.waitForTimeout(1700);
    }
    await page.getByRole('button', { name: 'Send to Claude' }).click();
    await page.getByText('What happens next', { exact: false }).waitFor();
    const result = await server.result;
    assert.equal(result.status, 'submitted');
    assert.equal(result.answers[0].source, 'pick');
    assert.equal(result.answers[0].choice, 1);
    assert.deepEqual(result.guessed, questions.slice(1).map((q) => q.id));
    assert.deepEqual(errors, []);
    await context.close();

    const out = await browser.newContext({ viewport: { width: size.width + 72, height: 600 }, colorScheme: theme, deviceScaleFactor: 2 });
    const sheet = await out.newPage();
    await sheet.setContent(anatomyPage(png, size, marks, theme));
    await sheet.locator('.wrap').screenshot({ path: join(ROOT, 'docs', `anatomy-${theme}.png`) });
    await out.close();
    process.stdout.write(`docs/anatomy-${theme}.png (answered ${questions.length} questions through the page: ${result.status})\n`);
  }
} finally {
  await browser.close();
}
