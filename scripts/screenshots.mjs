#!/usr/bin/env node
// Regenerates the README screenshots from the real UI running on the example batch.
//
//   node scripts/screenshots.mjs                 every shot
//   node scripts/screenshots.mjs learn-light     only the shots named
//
// Needs Playwright with Chromium installed somewhere Node can find it. It is
// deliberately not a dependency of this repo.

import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const PAUSE = 1700; // the UI moves on by itself a little over a second after an answer

function startServer(batch = 'batch.json') {
  const child = spawn('node', [
    join(ROOT, 'skills/codeprint/scripts/scorer.mjs'), 'ask', '--no-open', '--timeout', '120',
    '--batch', join(ROOT, 'examples/vue-demo', batch), '--profile', join(ROOT, 'examples/vue-demo/profile.json'),
  ], { env: { ...process.env, CODEPRINT_ANSWERS: '' } });
  const url = new Promise((resolve) => child.stderr.on('data', (d) => {
    const found = String(d).match(/http:\S+/);
    if (found) resolve(found[0]);
  }));
  return { url, stop: () => child.kill() };
}

// name, viewport, colour scheme, keys pressed before the shot (each followed by a pause), batch
const SHOTS = [
  ['scorer-light', { width: 1280, height: 800 }, 'light', ['a']],
  ['scorer-dark', { width: 1280, height: 800 }, 'dark', []],
  ['scorer-mobile', { width: 400, height: 860 }, 'light', []],
  ['summary', { width: 1280, height: 720 }, 'light', ['a', 'b', 's', '4']],
  ['learn-light', { width: 1280, height: 800 }, 'light', [], 'learn-batch.json'],
  ['learn-dark', { width: 1280, height: 800 }, 'dark', [], 'learn-batch.json'],
];
const only = process.argv.slice(2);

const browser = await chromium.launch();
try {
  for (const [name, viewport, colorScheme, keys, batch] of SHOTS) {
    if (only.length && !only.includes(name)) continue;
    const server = startServer(batch);
    const context = await browser.newContext({ viewport, colorScheme, deviceScaleFactor: 2 });
    const page = await context.newPage();
    await page.goto(await server.url);
    await page.waitForSelector('h1');
    for (const key of keys) {
      await page.keyboard.press(key);
      await page.waitForTimeout(PAUSE);
    }
    await page.mouse.move(0, 0);
    await page.screenshot({ path: join(ROOT, 'docs', `${name}.png`) });
    await context.close();
    server.stop();
    process.stdout.write(`docs/${name}.png\n`);
  }
} finally {
  await browser.close();
}
