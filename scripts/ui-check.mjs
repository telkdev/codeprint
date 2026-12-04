#!/usr/bin/env node
// Drives the real question UI in a headless browser and checks that it works:
// mouse and keyboard answers, write-my-own, going back, best guesses for the
// rest, sending, light and dark, wide and narrow, with no console errors and
// no sideways page scroll. Runs against scorer.mjs and against demo/artifact.html.
//
//   node scripts/ui-check.mjs
//
// Needs Playwright with Chromium installed somewhere Node can find it. It is
// deliberately not a dependency of this repo, and not part of `npm test`.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const REVEAL_WAIT = 1700; // a little longer than the UI's own pause before moving on

/** Start scorer.mjs on the example batch (or the example learn round). */
function startServer(batch = 'batch.json') {
  const child = spawn('node', [
    join(ROOT, 'skills/codeprint/scripts/scorer.mjs'), 'ask', '--no-open', '--timeout', '120',
    '--batch', join(ROOT, 'examples/vue-demo', batch), '--profile', join(ROOT, 'examples/vue-demo/profile.json'),
  ], { env: { ...process.env, CODEPRINT_ANSWERS: '' } });
  let stdout = '';
  child.stdout.on('data', (d) => (stdout += d));
  const result = new Promise((resolve) => child.on('close', () => resolve(stdout ? JSON.parse(stdout) : null)));
  const url = new Promise((resolve) => child.stderr.on('data', (d) => {
    const found = String(d).match(/http:\S+/);
    if (found) resolve(found[0]);
  }));
  return { url, result, stop: () => child.kill() };
}

/** demo/artifact.html inside the kind of minimal document a host would wrap it in. */
function wrappedArtifact(theme) {
  const content = readFileSync(join(ROOT, 'demo/artifact.html'), 'utf8');
  assert.doesNotMatch(content, /<!doctype|<html|<head|<body/i, 'the artifact brings no document tags of its own');
  assert.match(content, /^<title>codeprint<\/title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<style>/);
  const html =
    `<!doctype html><html${theme ? ` data-theme="${theme}"` : ''}><head><meta charset="utf-8">` +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' +
    '<style>:root{color-scheme:light}body{margin:0;font:14px system-ui}[hidden]{display:none!important}</style>' +
    `</head><body>${content}</body></html>`;
  const file = join(mkdtempSync(join(tmpdir(), 'codeprint-artifact-')), 'index.html');
  writeFileSync(file, html);
  return pathToFileURL(file).href;
}

const FEATURE_STAGES = ['A Read ✓', 'B Ask', 'C Build', 'D Remember'];
const LEARN_STAGES = ['A Read ✓', 'B Ask', 'D Remember'];

async function openPage(browser, url, { width, scheme, reducedMotion = 'no-preference', stages: expected = FEATURE_STAGES }) {
  const context = await browser.newContext({ viewport: { width, height: 860 }, colorScheme: scheme, reducedMotion, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`error: ${e.message}`));
  page.on('request', (r) => {
    const target = new URL(r.url());
    if (target.origin !== new URL(url).origin && target.protocol !== 'file:') problems.push(`outside request: ${r.url()}`);
  });
  await page.goto(url);
  await page.waitForSelector('h1');
  // Every page starts at stage B, with A done. Learning has no C: nothing is built.
  const stages = await page.locator('.stages li').allInnerTexts();
  assert.deepEqual(stages.map((s) => s.replace(/\s+/g, ' ').trim()), expected);
  return { page, problems, close: () => context.close() };
}

const title = (page) => page.locator('h1').innerText();
const reveal = (page) => page.locator('.reveal p').innerText();
const status = (page) => page.locator('.status').innerText();
const waitForTitle = (page, text) => page.waitForFunction((t) => document.querySelector('h1')?.textContent === t, text, { timeout: REVEAL_WAIT + 1500 });

async function noSidewaysScroll(page, where) {
  const { scroll, client } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  assert.ok(scroll <= client, `${where}: the page scrolls sideways (${scroll} > ${client})`);
}

/**
 * Code panes never hide part of a line behind a sideways scroll (a screenshot cannot show it):
 * long lines wrap, a wrapped part starts further in than its line, and the diff marking covers it.
 */
async function codeWraps(page, where) {
  const panes = await page.locator('.pane .code').evaluateAll((els) => els.map((el) => ({ scroll: el.scrollWidth, client: el.clientWidth })));
  for (const { scroll, client } of panes) assert.ok(scroll <= client + 1, `${where}: a code pane scrolls sideways (${scroll} > ${client})`);
  const wrapped = await page.locator('.pane .ln').evaluateAll((lines) => lines.map((ln) => {
    const range = document.createRange();
    range.selectNodeContents(ln);
    const rows = [...range.getClientRects()].filter((r) => r.width > 0);
    const tops = [...new Set(rows.map((r) => Math.round(r.top)))];
    if (tops.length < 2) return null;
    const firstText = ln.textContent.match(/^\s*/)[0].length;
    const left = (top) => Math.min(...rows.filter((r) => Math.round(r.top) === top).map((r) => r.left));
    const box = ln.getBoundingClientRect();
    return { firstRow: left(tops[0]), nextRow: left(tops[1]), indent: firstText, diff: ln.classList.contains('ln-diff'), bg: getComputedStyle(ln).backgroundColor, height: box.height, rows: tops.length };
  }).filter(Boolean));
  for (const w of wrapped) {
    assert.ok(w.nextRow > w.firstRow, `${where}: a wrapped row hangs in from the start of its line`);
    assert.ok(w.height > 30, `${where}: the line box (and its diff marking) covers every wrapped row`);
  }
  return wrapped.length;
}

const Q = [
  'How should the new components declare their props?',
  'How should useSavedFilters hold its state?',
  'How should loading the saved filters be tracked?',
  'Is this how you would handle a save that fails?',
];

/** Every way of answering, then send. Returns the text of the done screen. */
async function fullRun(page, { width }) {
  const where = `${width}px`;
  assert.equal(await title(page), Q[0]);
  assert.equal(await status(page), 'Question 1 of 4 · about 2 minutes in all');
  assert.equal(await page.locator('.pane').count(), 2);
  assert.equal(await page.locator('.tag-guess').innerText(), 'Best guess');
  assert.ok((await page.locator('.ln-diff').count()) > 0, 'differing lines are marked');
  await noSidewaysScroll(page, `${where} question 1`);
  const wrappedLines = await codeWraps(page, `${where} question 1`);
  if (width <= 400) assert.ok(wrappedLines > 0, `${where}: the sample has lines long enough to wrap at this width`);

  // Code is text, never markup: the "<script setup>" in the sample must not become an element.
  assert.equal(await page.locator('.pane script').count(), 0);
  assert.match(await page.locator('.pane').first().innerText(), /<script setup lang="ts">/);

  // 1. Click a pane (B), let it move on by itself.
  await page.locator('.pane').nth(1).locator('.code').click();
  assert.equal(await reveal(page), 'You prefer: props as a runtime object.');
  await waitForTitle(page, Q[1]);

  // 2. Keyboard: A, then Enter on the focused Next button skips the pause.
  await page.keyboard.press('a');
  assert.equal(await reveal(page), 'You prefer: separate refs, returned as an object.');
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Next');
  await page.keyboard.press('Enter');
  assert.equal(await title(page), Q[2]);

  // 3. Back with the arrow key: the earlier answer is shown, and can be changed.
  await page.keyboard.press('ArrowLeft');
  assert.equal(await title(page), Q[1]);
  assert.equal(await page.locator('.pane.is-chosen .pane-name').innerText(), 'Separate refs, returned as an object');
  assert.equal(await page.locator('.tag-chosen').innerText(), 'Your answer');
  await page.keyboard.press('b');
  assert.equal(await reveal(page), 'You prefer: one reactive object.');
  await waitForTitle(page, Q[2]);

  // 4. Write my own: starts from the best guess, cannot be sent unchanged, letter keys type instead of answering.
  await page.keyboard.press('e');
  const own = page.locator('#own-version');
  assert.ok(await own.evaluate((el) => el === document.activeElement), 'the editor has focus');
  assert.match(await own.inputValue(), /^const filters = ref<SavedFilter\[\]>\(\[\]\)/);
  assert.ok(await page.getByRole('button', { name: 'Use my version' }).isDisabled());
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#own-version').count(), 0, 'Esc cancels');
  await page.keyboard.press('e');
  await page.locator('#own-version').press('End');
  await page.keyboard.type('\n// a b s 1 e');
  assert.equal(await title(page), Q[2], 'typing letters in the editor answers nothing');
  await noSidewaysScroll(page, `${where} editor`);
  await page.keyboard.press('Control+Enter');
  assert.equal(await reveal(page), 'Your own version it is. Claude will follow it for tracking loading and failure.');
  await waitForTitle(page, Q[3]);

  // 5. Rate: one pane, letter keys do nothing, a number answers.
  assert.equal(await page.locator('.pane').count(), 1);
  assert.equal(await page.locator('.rate').count(), 4);
  await page.keyboard.press('a');
  assert.equal(await page.locator('.reveal').count(), 0);
  await noSidewaysScroll(page, `${where} rating`);
  await page.keyboard.press('3');
  assert.equal(await reveal(page), 'Close to you: catch it and show a toast.');
  await waitForTitle(page, 'Ready to send');

  // 6. Summary, change an answer from it, come back.
  assert.equal(await status(page), '4 of 4 done');
  assert.equal(await page.locator('.answers li').count(), 4);
  assert.match(await page.locator('.lede').innerText(), /^4 answered by you\./);
  await page.getByRole('button', { name: 'Change answer 4' }).click();
  assert.equal(await title(page), Q[3]);
  await page.getByRole('button', { name: /That's me/ }).click();
  await waitForTitle(page, 'Ready to send');
  assert.match(await page.locator('.answers li').nth(3).innerText(), /Rated 4 of 4/);
  await noSidewaysScroll(page, `${where} summary`);

  // 7. The side panel reflects the answers.
  if (width < 980) {
    assert.ok(!(await page.locator('.style-body').isVisible()), 'the panel starts folded on a narrow screen');
    await page.locator('.style-toggle').click();
  }
  const confirmed = await page.locator('.group-confirmed').innerText();
  assert.match(confirmed, /Props as a runtime object/);
  assert.match(confirmed, /Your own version/);
  await noSidewaysScroll(page, `${where} panel`);

  // 8. Send. Enter on the focused button would do; click to cover the mouse path.
  await page.getByRole('button', { name: 'Send to Claude' }).click();
  await waitForTitle(page, 'Done');
  await noSidewaysScroll(page, `${where} done`);
  // The stage strip moves on to C, and the end screen says what C and D will do.
  assert.match(await page.locator('.stages .is-current').innerText(), /C\s+Build/);
  const next = await page.locator('.next').innerText();
  assert.match(next, /C · Build/);
  assert.match(next, /D · Remember[\s\S]*\.codeprint\/conventions\.md/);
  return page.locator('main').innerText();
}

/** One answer, then the exit: best guesses for everything else. */
async function quickRun(page) {
  // Keyboard only: Tab to the first pane's button and press Enter.
  for (let i = 0; i < 6 && !(await page.evaluate(() => document.activeElement?.classList.contains('pane-pick'))); i += 1) await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.key), 'A', 'Tab reaches the first pane');
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  assert.notEqual(outline, 'none', 'keyboard focus is visible');
  await page.keyboard.press('Enter');
  assert.equal(await reveal(page), 'You prefer: props typed with a TypeScript type.');
  await waitForTitle(page, Q[1]);

  await page.keyboard.press('s');
  assert.match(await reveal(page), /^Going with the best guess: separate refs, returned as an object\./);
  await waitForTitle(page, Q[2]);

  await page.getByRole('button', { name: 'Use best guesses for the rest' }).click();
  assert.equal(await title(page), 'Ready to send');
  assert.match(await page.locator('.lede').innerText(), /^1 answered by you, 3 left to Claude's best guess\./);
  assert.equal(await page.locator('.answers .tag-guess').count(), 3);
  assert.equal(await page.getByRole('button', { name: 'Use best guesses for the rest' }).count(), 0);
  assert.ok(await page.evaluate(() => document.activeElement?.textContent === 'Send to Claude'), 'Send has focus');
  await page.keyboard.press('Enter');
  await waitForTitle(page, 'Done');
}

const L = [
  'New components declare props with a TypeScript type; existing code stays as it is?',
  'When a component supports v-model, which do you want?',
  'When something loads, how should it be tracked?',
];

/** A learn round: the round in the header, the A · B · D strip, "existing code stays", skipping leaves a habit open. */
async function learnRun(page, { width }) {
  const where = `${width}px learn`;
  assert.equal(await title(page), L[0]);
  assert.equal(await status(page), 'Round 1 of up to 3 · Question 1 of 3 · about 2 minutes in all');
  assert.equal(await page.locator('.feature-label').textContent(), 'Learning');
  // A habit the code is mixed on is a direction for new code: the page says the rest stays.
  const context = await page.locator('.context').evaluate((el) => [...el.children].map((c) => c.textContent).join('\n'));
  assert.match(context, /Your existing code\s+Stays as it is\. This decides only what new code does\./);
  assert.equal(await page.locator('.tag-guess').innerText(), 'Best guess');
  await noSidewaysScroll(page, `${where} question 1`);

  // "Yes" to the recommended answer: the pre-selected option, one key.
  await page.keyboard.press('a');
  assert.equal(await reveal(page), 'You prefer: props typed with a TypeScript type.');
  await waitForTitle(page, L[1]);
  assert.doesNotMatch(await page.locator('.context').textContent(), /Your existing code/, 'too few examples: no direction line');

  // Skip leaves it open; it does not become a guess.
  assert.ok(await page.getByRole('button', { name: /Skip, leave it open/ }).isVisible());
  await page.keyboard.press('s');
  assert.match(await reveal(page), /^Left open\. Nothing is saved for this one/);
  await waitForTitle(page, L[2]);

  // Stop here: the rest stays open.
  await page.getByRole('button', { name: 'Stop here, leave the rest open' }).click();
  assert.equal(await title(page), 'Ready to send');
  assert.equal(await status(page), 'Round 1 of up to 3 · 3 of 3 done');
  assert.match(await page.locator('.lede').innerText(), /^1 answered by you, 2 left open\. Nothing is guessed/);
  assert.equal(await page.locator('.answers .tag-guess').count(), 2);
  assert.match(await page.locator('.answers li').nth(1).innerText(), /Left open\s+nothing saved/);
  await noSidewaysScroll(page, `${where} summary`);
  const panel = await page.locator('.style').innerText();
  assert.doesNotMatch(panel, /best guess, not confirmed/, 'nothing skipped shows up as a guess');

  await page.getByRole('button', { name: 'Send to Claude' }).click();
  await waitForTitle(page, 'Done');
  assert.match(await page.locator('.stages .is-current').innerText(), /D\s+Remember/);
  const next = await page.locator('.next').innerText();
  assert.match(next, /D · Remember[\s\S]*existing code is left as it is[\s\S]*The 2 questions you skipped stay open\./);
  assert.match(next, /B · Ask[\s\S]*one more short round/);
  assert.doesNotMatch(await page.locator('body').innerText(), /C · Build|Building|frontier/);
  await noSidewaysScroll(page, `${where} done`);
}

const background = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const LIGHT = 'rgb(241, 243, 247)';
const DARK = 'rgb(13, 18, 25)';

async function main() {
  const browser = await chromium.launch();
  const log = (line) => process.stdout.write(`${line}\n`);
  try {
    for (const width of [1280, 400]) {
      for (const scheme of ['light', 'dark']) {
        // The real server.
        let server = startServer();
        let session = await openPage(browser, await server.url, { width, scheme });
        assert.equal(await background(session.page), scheme === 'dark' ? DARK : LIGHT);
        assert.match(await fullRun(session.page, { width }), /You can close this tab\. What happens next/);
        const result = await server.result;
        assert.equal(result.status, 'submitted');
        assert.deepEqual(result.answers.map((a) => [a.source, a.value, a.rating ?? null]), [
          ['pick', 'runtime', null], ['pick', 'reactive', null], ['own', null, null], ['rate', 'toast', 4],
        ]);
        assert.match(result.answers[2].text, /\/\/ a b s 1 e$/);
        assert.deepEqual(session.problems, []);
        await session.close();
        log(`ok  server    ${width}px ${scheme}: every answer type, back, change, send`);

        server = startServer();
        session = await openPage(browser, await server.url, { width, scheme, reducedMotion: 'reduce' });
        await quickRun(session.page);
        const quick = await server.result;
        assert.deepEqual([quick.status, quick.guessed], ['submitted', ['q2', 'q3', 'q4']]);
        assert.deepEqual(session.problems, []);
        await session.close();
        log(`ok  server    ${width}px ${scheme}: keyboard only, skip, best guesses for the rest (reduced motion)`);

        // The single-file demo.
        session = await openPage(browser, wrappedArtifact(), { width, scheme });
        assert.equal(await background(session.page), scheme === 'dark' ? DARK : LIGHT);
        assert.match(await session.page.locator('.demo-tag').innerText(), /^Demo/);
        const done = await fullRun(session.page, { width });
        assert.match(done, /\.codeprint\/conventions\.md/);
        assert.match(done, /\*\*Declare props with a runtime object: defineProps\(\{ \.\.\. \}\)\.\*\* \(confirmed by you; high confidence\)/);
        assert.match(done, /\/\/ a b s 1 e/, 'the conventions show the code the visitor wrote');
        await session.page.getByRole('button', { name: 'Start the demo again' }).click();
        assert.equal(await title(session.page), Q[0]);
        await quickRun(session.page);
        assert.match(await session.page.locator('main').innerText(), /\*\*Track requests with an isLoading ref and an error ref\.\*\* \(best guess, not confirmed; low confidence\)/);
        assert.deepEqual(session.problems, []);
        await session.close();
        log(`ok  artifact  ${width}px ${scheme}: both runs, conventions shown, no outside requests`);
      }
    }

    // A learn round, on the real server, wide and narrow, light and dark.
    for (const [width, scheme] of [[1280, 'light'], [400, 'dark']]) {
      const server = startServer('learn-batch.json');
      const session = await openPage(browser, await server.url, { width, scheme, stages: LEARN_STAGES });
      await learnRun(session.page, { width });
      const result = await server.result;
      assert.deepEqual([result.mode, result.round, result.status, result.guessed], ['learn', 1, 'submitted', ['q2', 'q3']]);
      assert.deepEqual(result.answers.map((a) => [a.source, a.value, a.direction ?? false]), [['pick', 'type-based', true], ['guess', 'prop-emit', false], ['guess', 'flags', false]]);
      assert.deepEqual(session.problems, []);
      await session.close();
      log(`ok  learn     ${width}px ${scheme}: round shown, A·B·D, existing code stays, skip and stop leave habits open`);
    }

    // An explicit theme on the host document wins over the system setting, both ways.
    for (const [theme, scheme, expected] of [['light', 'dark', LIGHT], ['dark', 'light', DARK]]) {
      const session = await openPage(browser, wrappedArtifact(theme), { width: 1280, scheme });
      assert.equal(await background(session.page), expected);
      await session.close();
    }
    log('ok  artifact  data-theme overrides the system colour scheme in both directions');

    // The answer pause must not animate for people who asked for less motion.
    const server = startServer();
    const session = await openPage(browser, await server.url, { width: 1280, scheme: 'light', reducedMotion: 'reduce' });
    await session.page.keyboard.press('a');
    assert.equal(await session.page.locator('.reveal').evaluate((el) => getComputedStyle(el).animationName), 'none');
    await session.close();
    server.stop();
    log('ok  server    no animation with prefers-reduced-motion');
  } finally {
    await browser.close();
  }
  log('all UI checks passed');
}

main().catch((e) => {
  process.stderr.write(`UI check failed: ${e.stack ?? e}\n`);
  process.exit(1);
});
