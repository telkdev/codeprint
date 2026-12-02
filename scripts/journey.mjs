#!/usr/bin/env node
// Writes docs/journey-light.svg and docs/journey-dark.svg: the four stages of a
// codeprint run, A · Read → B · Ask → C · Build → D · Remember, each with one line
// of what happens and one concrete thing it produces.
//
//   node scripts/journey.mjs
//
// Plain SVG, no fonts or scripts loaded from anywhere, so GitHub shows it as an image.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

const THEMES = {
  light: { bg: '#ffffff', card: '#f6f8fb', line: '#cdd5e0', ink: '#121926', ink2: '#465166', ink3: '#5d6a7f', accent: '#1146b8', accentSoft: '#e2eafb', guess: '#8a4f00', guessSoft: '#fbeed3', add: '#0c6b43', addSoft: '#e3f4ea', del: '#a3261c' },
  dark: { bg: '#0d1117', card: '#141b26', line: '#2b3647', ink: '#e5eaf2', ink2: '#b4bfd0', ink3: '#8b97ab', accent: '#82aaff', accentSoft: '#192943', guess: '#ecb65c', guessSoft: '#33270f', add: '#7fd1a3', addSoft: '#13291d', del: '#ff9488' },
};

const W = 1200;
const H = 400;
const CARD_W = 264;
const GAP = 36;
const X0 = (W - (4 * CARD_W + 3 * GAP)) / 2;
const TOP = 24;
const CARD_H = 300;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";

function text(x, y, s, { size = 14, weight = 400, fill, font = SANS, anchor = 'start' } = {}) {
  return `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(s)}</text>`;
}

const STAGES = [
  { letter: 'A', name: 'Read', lines: ['Reads your repo and sorts each', 'habit: settled, mixed, no examples.'], artefact: 'read' },
  { letter: 'B', name: 'Ask', lines: ['One short set of questions, only on', 'what this feature touches. ~2 min.'], artefact: 'ask' },
  { letter: 'C', name: 'Build', lines: ['Writes the feature: settled habits,', 'your answers, best guesses.'], artefact: 'build' },
  { letter: 'D', name: 'Remember', lines: ['Saves what you confirmed as small,', 'cited edits. Next feature asks less.'], artefact: 'remember' },
];

function artefact(kind, x, y, t) {
  const w = CARD_W - 32;
  const out = [`<rect x="${x}" y="${y}" width="${w}" height="132" rx="6" fill="${t.bg}" stroke="${t.line}"/>`];
  const row = (i, label, value, tone) => {
    const yy = y + 28 + i * 34;
    const [fill, soft] = tone === 'settled' ? [t.accent, t.accentSoft] : tone === 'mixed' ? [t.guess, t.guessSoft] : [t.ink2, t.card];
    return [
      text(x + 12, yy, label, { size: 12.5, fill: t.ink }),
      text(x + 12, yy + 15, value, { size: 11, fill: t.ink3, font: MONO }),
      `<rect x="${x + w - 92}" y="${yy - 13}" width="80" height="20" rx="4" fill="${soft}"/>`,
      text(x + w - 52, yy + 1, tone, { size: 10.5, fill, font: MONO, anchor: 'middle' }),
    ].join('');
  };
  if (kind === 'read') {
    out.push(row(0, '<script setup>', '21 of 21 components', 'settled'), row(1, 'Props typed', '12 of 21 components', 'mixed'), row(2, 'v-model', '0 components use it', 'no examples'));
  } else if (kind === 'ask') {
    out.push(text(x + 12, y + 24, 'How should the new components', { size: 12.5, weight: 600, fill: t.ink }));
    out.push(text(x + 12, y + 41, 'declare their props?', { size: 12.5, weight: 600, fill: t.ink }));
    out.push(text(x + 12, y + 60, 'Your repo does both: 12 vs 9 files.', { size: 11, fill: t.ink3 }));
    const pane = (px, letter, code, guess) => [
      `<rect x="${px}" y="${y + 72}" width="${(w - 34) / 2}" height="48" rx="4" fill="${t.card}" stroke="${guess ? t.guess : t.line}"/>`,
      text(px + 8, y + 89, `${letter}`, { size: 11, weight: 700, fill: t.ink, font: MONO }),
      guess ? text(px + (w - 34) / 2 - 8, y + 89, 'best guess', { size: 10, fill: t.guess, font: MONO, anchor: 'end' }) : '',
      text(px + 8, y + 109, code, { size: 10.5, fill: t.accent, font: MONO }),
    ].join('');
    out.push(pane(x + 12, 'A', '<Props>()', true), pane(x + 22 + (w - 34) / 2, 'B', '({ ... })', false));
  } else if (kind === 'build') {
    const files = [['+', 'SavedFilters.vue'], ['+', 'useSavedFilters.ts'], ['+', 'SavedFilters.spec.ts'], ['~', 'OrdersTable.vue']];
    files.forEach(([mark, name], i) => {
      out.push(text(x + 14, y + 28 + i * 22, mark, { size: 12.5, weight: 700, fill: mark === '+' ? t.add : t.guess, font: MONO }));
      out.push(text(x + 32, y + 28 + i * 22, name, { size: 12.5, fill: t.ink, font: MONO }));
    });
    out.push(text(x + 14, y + 120, 'lint, type check, tests pass', { size: 11, fill: t.ink3 }));
  } else {
    out.push(text(x + 12, y + 22, '.codeprint/conventions.md', { size: 11, fill: t.ink3, font: MONO }));
    const diff = [['-', 'Props: typed (mixed)', t.del, t.card], ['+', 'Props: typed (confirmed)', t.add, t.addSoft], ['+', 'Loading: isLoading (guess)', t.add, t.addSoft]];
    diff.forEach(([mark, line, fill, soft], i) => {
      const yy = y + 36 + i * 26;
      out.push(`<rect x="${x + 8}" y="${yy}" width="${w - 16}" height="22" rx="3" fill="${soft}"/>`);
      out.push(text(x + 16, yy + 15, `${mark} ${line}`, { size: 11.5, fill, font: MONO }));
    });
    out.push(text(x + 12, y + 124, 'each edit cites the answer behind it', { size: 11, fill: t.ink3 }));
  }
  return out.join('');
}

function svg(theme) {
  const t = THEMES[theme];
  const parts = [`<rect width="${W}" height="${H}" fill="${t.bg}"/>`];
  STAGES.forEach((stage, i) => {
    const x = X0 + i * (CARD_W + GAP);
    parts.push(`<rect x="${x}" y="${TOP}" width="${CARD_W}" height="${CARD_H}" rx="10" fill="${t.card}" stroke="${t.line}"/>`);
    parts.push(`<rect x="${x + 16}" y="${TOP + 16}" width="28" height="28" rx="6" fill="${t.accent}"/>`);
    parts.push(text(x + 30, TOP + 36, stage.letter, { size: 16, weight: 700, fill: t.bg, anchor: 'middle' }));
    parts.push(text(x + 54, TOP + 36, stage.name, { size: 18, weight: 650, fill: t.ink }));
    stage.lines.forEach((line, n) => parts.push(text(x + 16, TOP + 72 + n * 19, line, { size: 13, fill: t.ink2 })));
    parts.push(artefact(stage.artefact, x + 16, TOP + 150, t));
    if (i < 3) {
      const ax = x + CARD_W + 8;
      const ay = TOP + CARD_H / 2;
      parts.push(`<path d="M${ax} ${ay} h${GAP - 18}" stroke="${t.ink3}" stroke-width="2" fill="none"/><path d="M${ax + GAP - 18} ${ay - 5} l8 5 l-8 5 z" fill="${t.ink3}"/>`);
    }
  });
  // D feeds the next feature's A.
  const left = X0 + CARD_W / 2;
  const right = X0 + 3 * (CARD_W + GAP) + CARD_W / 2;
  const by = TOP + CARD_H + 10;
  parts.push(`<path d="M${right} ${by} v26 H${left} v-18" stroke="${t.ink3}" stroke-width="2" fill="none" stroke-dasharray="5 4"/><path d="M${left - 5} ${by + 10} l5 -8 l5 8 z" fill="${t.ink3}"/>`);
  parts.push(`<rect x="${W / 2 - 150}" y="${by + 16}" width="300" height="22" fill="${t.bg}"/>`);
  parts.push(text(W / 2, by + 32, 'the next feature starts from what D saved', { size: 13, fill: t.ink2, anchor: 'middle' }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Four stages: A Read, B Ask, C Build, D Remember">\n${parts.join('\n')}\n</svg>\n`;
}

for (const theme of ['light', 'dark']) {
  writeFileSync(`${ROOT}docs/journey-${theme}.svg`, svg(theme));
  process.stdout.write(`docs/journey-${theme}.svg\n`);
}
