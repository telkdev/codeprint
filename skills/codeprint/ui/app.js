// The question UI. One state object, one render() that rebuilds the page
// from it. Code from the batch only ever reaches the DOM as text nodes.

import { tokenize, toLines, differingLines } from './highlight.js';
import { answerTime } from './answer-time.mjs';

// Same labels as RATINGS in scripts/batch.mjs.
const RATING_LABELS = ['Not me', 'Off', 'Close', "That's me"];
const LETTERS = ['A', 'B', 'C'];
const REVEAL_MS = 1300;
// The four stages of a codeprint run. The page is stage B; the letters match the README and the terminal.
const STAGES = [
  ['A', 'Read'],
  ['B', 'Ask'],
  ['C', 'Build'],
  ['D', 'Remember'],
];
// Learning your style before anything is built has no C: nothing is built.
const LEARN_STAGES = STAGES.filter(([letter]) => letter !== 'C');
const GROUPS = [
  ['known', 'Settled in your code'],
  ['confirmed', 'Confirmed by you'],
  ['guessing', 'Still guessing'],
];

/** Small DOM builder: h('button', { class: 'x', onclick: fn }, 'text', child). */
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

const key = (label) => h('kbd', {}, label);

/** A · Read ✓  B · Ask  C · Build  D · Remember, with the current stage marked. */
function stageStrip(current, stages = STAGES) {
  const at = stages.findIndex(([letter]) => letter === current);
  return h(
    'ol',
    { class: 'stages', 'aria-label': 'Stages' },
    stages.map(([letter, name], i) =>
      h(
        'li',
        { class: i < at ? 'stage is-past' : i === at ? 'stage is-current' : 'stage', 'aria-current': i === at ? 'step' : null },
        h('b', {}, letter),
        ` ${name}`,
        i < at && h('span', { class: 'stage-tick', 'aria-label': 'done' }, ' ✓'),
      ),
    ),
  );
}

/** "Props typed with…" reads better mid-sentence as "props typed with…"; names like TypeScript stay as they are. */
function midSentence(label) {
  return /^[A-Z][a-z]+(\s|$)/.test(label) ? label[0].toLowerCase() + label.slice(1) : label;
}

/** Columns of leading whitespace (a tab is 2, as tab-size in the CSS), so a wrapped line can hang under its own start. */
const indentOf = (text) => [...(text.match(/^[ \t]*/)?.[0] ?? '')].reduce((n, c) => n + (c === '\t' ? 2 : 1), 0);

/**
 * A code pane. Long lines wrap rather than run off the pane (a screenshot or a narrow
 * window never shows a sideways scroll); a wrapped part hangs in from where
 * its line starts (four columns, so it does not read as a nested line), and the whole line, wrapped parts too, keeps its diff marking.
 */
function codeBlock(option, differing) {
  const lines = toLines(tokenize(option.code.trimEnd(), option.lang));
  return h(
    'pre',
    { class: 'code', tabindex: '0', 'aria-label': `Code for: ${option.label}` },
    h(
      'code',
      {},
      lines.map((tokens, n) => {
        const line = h(
          'span',
          { class: differing?.has(n) ? 'ln ln-diff' : 'ln' },
          tokens.length ? tokens.map((t) => (t.type === 'plain' ? t.text : h('span', { class: `t-${t.type}` }, t.text))) : '​',
          '\n',
        );
        // Through the CSSOM: the page's CSP allows no inline style attributes.
        line.style.setProperty('--indent', String(Math.min(40, indentOf(tokens.map((t) => t.text).join('')))));
        return line;
      }),
    ),
  );
}

function meter(confidence) {
  const filled = Math.round(confidence * 5);
  const word = confidence >= 0.8 ? 'high' : confidence >= 0.55 ? 'medium' : 'low';
  return h(
    'span',
    { class: 'meter', role: 'img', 'aria-label': `Confidence: ${word}` },
    [0, 1, 2, 3, 4].map((i) => h('i', { class: i < filled ? 'on' : null })),
  );
}

/**
 * Start the UI inside `root`.
 * @param {HTMLElement} root
 * @param {{ load: Function, save: Function, submit: Function, demo: boolean }} transport
 */
export function mount(root, transport) {
  const state = {
    phase: 'loading', // loading | asking | sending | done | failed
    batch: null,
    index: 0, // question being shown; batch.questions.length means the summary
    answers: {},
    reveal: null, // the line shown after answering, before moving on
    editing: false,
    panelOpen: false,
    error: null,
    result: null,
  };
  let revealTimer = null;

  const questions = () => state.batch.questions;
  // In learn mode nothing is built, so nothing is guessed: a skipped question stays open.
  const learning = () => state.batch.mode === 'learn';
  const current = () => questions()[state.index] ?? null;
  const guessOf = (q) => q.options[q.guess ?? 0];
  const isAnswered = (q) => Boolean(state.answers[q.id]);
  const unanswered = () => questions().filter((q) => !isAnswered(q));

  // --- actions ---------------------------------------------------------------

  function goTo(index, focus = 'title') {
    clearTimeout(revealTimer);
    const moved = index !== state.index;
    Object.assign(state, { index, reveal: null, editing: false });
    render(focus);
    // A new screen starts at its top, wherever the last one was scrolled to.
    if (moved) window.scrollTo(0, 0);
  }

  /** Record an answer, show what it told us for a moment, then move on. */
  function answer(q, value, reveal) {
    clearTimeout(revealTimer);
    state.answers[q.id] = value;
    state.reveal = reveal;
    state.editing = false;
    transport.save(state.answers);
    revealTimer = setTimeout(() => goTo(state.index + 1), REVEAL_MS);
    render('next');
  }

  function pick(q, i) {
    answer(q, { source: 'pick', choice: i }, `You prefer: ${midSentence(q.options[i].label)}.`);
  }

  function rate(q, rating) {
    const label = midSentence(q.options[0].label);
    const text = rating >= 3 ? `${rating === 4 ? "That's you" : 'Close to you'}: ${label}.` : `Not how you'd write it: ${label}. Claude will avoid it.`;
    answer(q, { source: 'rate', rating }, text);
  }

  function skip(q) {
    if (learning()) answer(q, { source: 'guess' }, 'Left open. Nothing is saved for this one; it can come up again when a feature needs it.');
    else answer(q, { source: 'guess' }, `Going with the best guess: ${midSentence(guessOf(q).label)}. You can correct it later.`);
  }

  function useOwn(q, text) {
    answer(q, { source: 'own', text }, `Your own version it is. Claude will follow it for ${q.traitRevealed}.`);
  }

  function guessTheRest() {
    unanswered().forEach((q) => (state.answers[q.id] = { source: 'guess' }));
    transport.save(state.answers);
    goTo(questions().length, 'send');
  }

  async function send() {
    state.phase = 'sending';
    render();
    try {
      state.result = await transport.submit(state.answers);
      state.phase = 'done';
    } catch {
      state.phase = 'asking';
      state.error =
        'Could not reach Claude. The questions may have timed out, in which case Claude has already carried on with its best guesses. You can close this tab and run /codeprint:codeprint review later to correct anything.';
    }
    render('title');
  }

  function restart() {
    Object.assign(state, { phase: 'asking', index: 0, answers: {}, reveal: null, editing: false, error: null, result: null });
    render('title');
  }

  // --- pieces of the page ------------------------------------------------------

  function header() {
    const total = questions().length;
    const left = unanswered().length;
    const onSummary = state.index >= total;
    // The same estimate as the B line in the terminal, for the questions still unanswered.
    const time = `${answerTime(left)} ${left === total ? 'in all' : 'left'}`;

    const { round: roundNumber } = state.batch;
    const round = learning() ? `Round ${roundNumber} of up to 3 · ` : '';
    let status = `${round}Question ${state.index + 1} of ${total}`;
    if (state.phase === 'done') status = 'Sent';
    else if (onSummary) status = `${round}${total} of ${total} done`;
    else if (left > 0) status += ` · ${time}`;

    return h(
      'header',
      { class: 'head' },
      h(
        'div',
        { class: 'head-top' },
        h('span', { class: 'brand' }, 'codeprint'),
        learning() ? stageStrip(state.phase === 'done' ? 'D' : 'B', LEARN_STAGES) : stageStrip(state.phase === 'done' ? 'C' : 'B'),
        transport.demo && h('span', { class: 'demo-tag' }, 'Demo · example data, nothing is sent'),
      ),
      h('p', { class: 'feature' }, h('span', { class: 'feature-label' }, learning() ? 'Learning' : 'Building'), state.batch.feature),
      h(
        'div',
        { class: 'head-bar' },
        h(
          'ol',
          { class: 'steps', 'aria-label': 'Progress' },
          questions().map((q, i) => {
            const a = state.answers[q.id];
            const cls = ['step', a && (a.source === 'guess' ? 'is-guess' : 'is-done'), i === state.index && 'is-current'].filter(Boolean).join(' ');
            const what = a ? (a.source === 'guess' ? (learning() ? 'left open' : 'best guess') : 'answered') : 'not answered';
            return h('li', { class: cls }, h('span', { class: 'sr' }, `Question ${i + 1}: ${what}`));
          }),
        ),
        h('span', { class: 'status' }, status),
        state.phase === 'asking' &&
          left > 0 &&
          h('button', { class: 'btn btn-quiet rest', type: 'button', onclick: guessTheRest }, learning() ? 'Stop here, leave the rest open' : 'Use best guesses for the rest'),
      ),
    );
  }

  function pane(q, i, differing) {
    const option = q.options[i];
    const a = state.answers[q.id];
    const chosen = a && (a.source === 'pick' || a.source === 'rate') && (a.choice ?? 0) === i;
    const isGuess = (q.guess ?? 0) === i;
    const pickable = q.kind === 'pick';
    const name = h('span', { class: 'pane-name' }, option.label);

    return h(
      'article',
      {
        class: `pane${chosen ? ' is-chosen' : ''}${pickable ? ' is-pickable' : ''}`,
        // Clicking anywhere on a pane chooses it, unless the click ended a text selection.
        onclick: pickable ? () => String(window.getSelection()) === '' && pick(q, i) : null,
      },
      h(
        'div',
        { class: 'pane-head' },
        pickable
          ? h('button', { class: 'pane-pick', type: 'button', 'aria-pressed': String(Boolean(chosen)), 'data-key': LETTERS[i] }, key(LETTERS[i]), name)
          : name,
        chosen && pickable && h('span', { class: 'tag tag-chosen' }, 'Your answer'),
        isGuess && pickable && h('span', { class: 'tag tag-guess' }, 'Best guess'),
      ),
      codeBlock(option, differing),
      option.note && h('p', { class: 'pane-note' }, option.note),
    );
  }

  function ratingRow(q) {
    const a = state.answers[q.id];
    return h(
      'fieldset',
      { class: 'rating' },
      h('legend', {}, "How close is this to what you'd write?"),
      RATING_LABELS.map((label, i) =>
        h(
          'button',
          {
            class: `btn rate${a?.rating === i + 1 ? ' is-chosen' : ''}`,
            type: 'button',
            'aria-pressed': String(a?.rating === i + 1),
            'data-key': String(i + 1),
            onclick: () => rate(q, i + 1),
          },
          key(String(i + 1)),
          label,
        ),
      ),
    );
  }

  function editor(q) {
    const a = state.answers[q.id];
    const start = a?.source === 'own' ? a.text : guessOf(q).code.trimEnd();
    const area = h('textarea', {
      id: 'own-version',
      class: 'own-text',
      spellcheck: 'false',
      autocapitalize: 'off',
      autocomplete: 'off',
      rows: String(Math.min(22, start.split('\n').length + 2)),
    });
    area.value = start;
    const use = h('button', { class: 'btn btn-primary', type: 'button', onclick: () => useOwn(q, area.value) }, 'Use my version');
    // Unchanged text would just be the best guess again, so there is nothing to send yet.
    const sync = () => (use.disabled = area.value.trim() === '' || (a?.source !== 'own' && area.value.trim() === start.trim()));
    area.addEventListener('input', sync);
    area.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !use.disabled) useOwn(q, area.value);
    });
    sync();

    return h(
      'section',
      { class: 'own' },
      h('label', { for: 'own-version' }, 'Your version'),
      h('p', { class: 'own-hint' }, 'Starts from the best guess. Change it into what you would actually write.'),
      area,
      h(
        'div',
        { class: 'actions' },
        use,
        h('button', { class: 'btn', type: 'button', onclick: () => goTo(state.index, 'own') }, 'Cancel'),
        h('span', { class: 'key-hint' }, key('Ctrl'), key('Enter'), ' to use it, ', key('Esc'), ' to cancel'),
      ),
    );
  }

  function questionView(q) {
    const differing = q.kind === 'pick' ? differingLines(q.options.map((o) => o.code.trimEnd())) : [];
    const a = state.answers[q.id];

    let controls;
    if (state.reveal) {
      controls = h(
        'div',
        { class: 'reveal', role: 'status' },
        h('p', {}, state.reveal),
        h('button', { class: 'btn btn-primary', type: 'button', 'data-focus': 'next', onclick: () => goTo(state.index + 1) }, 'Next'),
      );
    } else if (state.editing) {
      controls = editor(q);
    } else {
      controls = h(
        'div',
        { class: 'actions' },
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            'data-focus': 'own',
            'data-key': 'E',
            onclick: () => {
              state.editing = true;
              render('editor');
            },
          },
          key('E'),
          a?.source === 'own' ? 'Edit my version' : 'Write my own',
        ),
        h('button', { class: 'btn', type: 'button', 'data-key': 'S', onclick: () => skip(q) }, key('S'), learning() ? 'Skip, leave it open' : 'Skip, use best guess'),
        h(
          'button',
          { class: 'btn btn-quiet back', type: 'button', disabled: state.index === 0, onclick: () => goTo(state.index - 1) },
          key('←'),
          'Back',
        ),
        isAnswered(q) && h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => goTo(state.index + 1) }, 'Next', key('→')),
      );
    }

    return h(
      'main',
      { class: 'question' },
      h('h1', { tabindex: '-1', 'data-focus': 'title' }, q.title),
      h(
        'dl',
        { class: 'context' },
        h('dt', {}, 'Why I ask'),
        h('dd', {}, q.why),
        h('dt', {}, 'What it changes'),
        h('dd', {}, q.affects),
        q.direction && h('dt', {}, 'Your existing code'),
        q.direction && h('dd', {}, 'Stays as it is. This decides only what new code does.'),
      ),
      a?.source === 'own' && !state.editing && h('p', { class: 'own-saved' }, 'You wrote your own version for this one.'),
      h(
        'div',
        { class: `panes panes-${q.options.length}` },
        q.options.map((_, i) => pane(q, i, differing[i])),
      ),
      q.kind === 'rate' && !state.editing && !state.reveal && ratingRow(q),
      controls,
    );
  }

  function answerText(q) {
    const a = state.answers[q.id];
    if (!a || a.source === 'guess') return learning() ? ['Left open', 'nothing saved'] : ['Best guess', guessOf(q).label];
    if (a.source === 'own') return ['Your own version', `${a.text.trim().split('\n').length} lines you wrote`];
    if (a.source === 'rate') return [`Rated ${a.rating} of 4`, `${RATING_LABELS[a.rating - 1]}: ${q.options[0].label}`];
    return ['You chose', q.options[a.choice].label];
  }

  function summaryView() {
    const left = questions().filter((q) => !isAnswered(q) || state.answers[q.id].source === 'guess').length;
    const answered = questions().length - left;
    const sending = state.phase === 'sending';
    return h(
      'main',
      { class: 'summary' },
      h('h1', { tabindex: '-1', 'data-focus': 'title' }, 'Ready to send'),
      h(
        'p',
        { class: 'lede' },
        `${answered} answered by you`,
        left > 0
          ? learning()
            ? `, ${left} left open. Nothing is guessed: an open habit can come up again when a feature needs it.`
            : `, ${left} left to Claude's best guess. Guesses are listed again when the feature is done, and you can correct them then.`
          : '.',
      ),
      state.error && h('p', { class: 'error', role: 'alert' }, state.error),
      h(
        'ol',
        { class: 'answers' },
        questions().map((q, i) => {
          const [how, what] = answerText(q);
          const guessed = how === 'Best guess' || how === 'Left open';
          return h(
            'li',
            { class: guessed ? 'is-guess' : null },
            h('span', { class: 'answer-q' }, q.title),
            h('span', { class: 'answer-a' }, h('span', { class: `tag ${guessed ? 'tag-guess' : 'tag-chosen'}` }, how), what),
            h('button', { class: 'btn btn-quiet', type: 'button', disabled: sending, 'aria-label': `Change answer ${i + 1}`, onclick: () => goTo(i) }, 'Change'),
          );
        }),
      ),
      h(
        'div',
        { class: 'actions' },
        h('button', { class: 'btn btn-primary', type: 'button', 'data-focus': 'send', disabled: sending, onclick: send }, sending ? 'Sending…' : 'Send to Claude'),
        h('button', { class: 'btn btn-quiet back', type: 'button', disabled: sending, onclick: () => goTo(questions().length - 1) }, key('←'), 'Back'),
      ),
    );
  }

  /** What happens after this page: stages C and D, in one line each. */
  function nextSteps() {
    const guessed = questions().filter((q) => !isAnswered(q) || state.answers[q.id].source === 'guess').length;
    if (learning()) {
      return h(
        'ol',
        { class: 'next' },
        h(
          'li',
          {},
          h('b', {}, 'D · Remember'),
          ` What you confirmed goes into .codeprint/conventions.md as small edits, each tied to your answer. Claude writes new code that way from now on; existing code is left as it is.${guessed ? ` ${guessed === 1 ? 'The question you skipped stays' : `The ${guessed} questions you skipped stay`} open.` : ''}`,
        ),
        state.batch.round < 3 && h('li', {}, h('b', {}, 'B · Ask'), ' If your answers open up more of your style, Claude asks one more short round. You can stop at any time.'),
      );
    }
    return h(
      'ol',
      { class: 'next' },
      h('li', {}, h('b', {}, 'C · Build'), ' Claude writes the feature: the habits your code already settles, your answers, and its best guess for the rest.'),
      h(
        'li',
        {},
        h('b', {}, 'D · Remember'),
        ` What you confirmed goes into .codeprint/conventions.md as small edits, each tied to your answer.${guessed ? ` The ${guessed === 1 ? 'guess is' : `${guessed} guesses are`} listed at the end, with where ${guessed === 1 ? 'it shows' : 'they show'}, so you can correct ${guessed === 1 ? 'it' : 'them'} later.` : ''} The next feature asks less.`,
      ),
    );
  }

  function doneView() {
    if (!transport.demo) {
      return h(
        'main',
        { class: 'done' },
        h('h1', { tabindex: '-1', 'data-focus': 'title' }, 'Done'),
        h('p', { class: 'lede' }, 'You can close this tab. What happens next, in the terminal:'),
        nextSteps(),
      );
    }
    return h(
      'main',
      { class: 'done' },
      h('h1', { tabindex: '-1', 'data-focus': 'title' }, 'Done'),
      h('p', { class: 'lede' }, 'In a real session you would close this tab now. What happens next:'),
      nextSteps(),
      h('p', { class: 'lede' }, 'With your answers, .codeprint/conventions.md would be:'),
      h('p', { class: 'file-name' }, '.codeprint/conventions.md'),
      h('pre', { class: 'code file', tabindex: '0' }, h('code', {}, state.result?.conventions ?? '')),
      h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: restart }, 'Start the demo again')),
    );
  }

  /** The profile as it stood, overlaid with what has been answered in this sitting. */
  function styleItems() {
    const items = (state.batch.style ?? []).map((item) => ({ ...item }));
    questions().forEach((q, i) => {
      let item = items.find((it) => it.habitId === q.habitId);
      if (!item) {
        item = { habitId: q.habitId, title: q.traitRevealed[0].toUpperCase() + q.traitRevealed.slice(1), group: 'guessing', choice: null, confidence: 0, evidence: 'no examples yet' };
        items.push(item);
      }
      item.current = state.phase === 'asking' && i === state.index;
      const a = state.answers[q.id];
      if (!a) return;
      if (a.source === 'guess' && learning()) return;
      if (a.source === 'guess') {
        Object.assign(item, { group: 'guessing', choice: guessOf(q).label, confidence: Math.max(item.confidence, 0.4), evidence: 'best guess, not confirmed' });
      } else if (a.source === 'own') {
        Object.assign(item, { group: 'confirmed', choice: 'Your own version', confidence: 0.95, evidence: 'you wrote this just now' });
      } else if (a.source === 'rate' && a.rating <= 2) {
        Object.assign(item, { group: a.rating === 1 ? 'confirmed' : 'guessing', choice: `Not: ${q.options[0].label}`, confidence: a.rating === 1 ? 0.8 : 0.3, evidence: 'you rated this just now' });
      } else {
        const close = a.source === 'rate' && a.rating === 3;
        Object.assign(item, { group: 'confirmed', choice: q.options[a.choice ?? 0].label, confidence: close ? 0.65 : 0.8, evidence: a.source === 'rate' ? 'you rated this just now' : 'you chose this just now' });
      }
    });
    return items;
  }

  function stylePanel() {
    const items = styleItems();
    return h(
      'aside',
      { class: `style${state.panelOpen ? ' is-open' : ''}`, 'aria-label': 'Your style so far' },
      h(
        'button',
        {
          class: 'style-toggle',
          type: 'button',
          'aria-expanded': String(state.panelOpen),
          onclick: () => {
            state.panelOpen = !state.panelOpen;
            render('panel');
          },
          'data-focus': 'panel',
        },
        'Your style so far',
        h('span', { class: 'style-count' }, `${items.length} habits`),
      ),
      h('h2', { class: 'style-title' }, 'Your style so far'),
      h(
        'div',
        { class: 'style-body' },
        GROUPS.map(([id, title]) => {
          const group = items.filter((it) => it.group === id);
          if (group.length === 0) return null;
          return h(
            'section',
            { class: `group group-${id}` },
            h('h3', {}, title, h('span', { class: 'group-count' }, String(group.length))),
            h(
              'ul',
              {},
              group.map((it) =>
                h(
                  'li',
                  { class: it.current ? 'is-current' : null },
                  h('span', { class: id === 'known' ? 'sr' : 'habit-title' }, it.title),
                  meter(it.confidence),
                  h('span', { class: 'habit-choice' }, it.choice ?? 'No answer yet'),
                  h('span', { class: 'habit-evidence' }, it.current ? 'this question' : id === 'known' ? it.evidence.replace(' files', '') : it.evidence),
                ),
              ),
            ),
          );
        }),
      ),
    );
  }

  // --- render ------------------------------------------------------------------

  function render(focus) {
    if (state.phase === 'loading' || state.phase === 'failed') {
      root.replaceChildren(
        h(
          'div',
          { class: 'cp' },
          h('p', { class: state.phase === 'failed' ? 'error' : 'lede', role: 'status' }, state.phase === 'failed' ? state.error : 'Loading the questions…'),
        ),
      );
      return;
    }
    const q = current();
    const view = state.phase === 'done' ? doneView() : q ? questionView(q) : summaryView();
    root.replaceChildren(h('div', { class: 'cp' }, header(), h('div', { class: 'body' }, view, stylePanel())));

    const target = focus === 'editor' ? root.querySelector('#own-version') : focus && root.querySelector(`[data-focus="${focus}"]`);
    if (target) target.focus();
  }

  function onKey(e) {
    if (state.phase !== 'asking' || e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement;
    if (e.key === 'Escape' && state.editing) return goTo(state.index, 'own');
    if (typing) return;

    const q = current();
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'ArrowLeft' && state.index > 0) return goTo(state.index - 1);
    if (!q) return;
    if (k === 'ArrowRight' && isAnswered(q)) return goTo(state.index + 1);
    if (state.editing) return;

    const letter = LETTERS.indexOf(k.toUpperCase());
    if (q.kind === 'pick' && letter >= 0 && q.options[letter]) pick(q, letter);
    else if (q.kind === 'rate' && k >= '1' && k <= '4') rate(q, Number(k));
    else if (k === 's') skip(q);
    else if (k === 'e') {
      state.reveal = null;
      clearTimeout(revealTimer);
      state.editing = true;
      render('editor');
    } else return;
    e.preventDefault();
  }

  document.addEventListener('keydown', onKey);
  render();
  transport.load().then(
    (batch) => {
      Object.assign(state, { batch, phase: 'asking' });
      render('title');
    },
    (error) => {
      Object.assign(state, { phase: 'failed', error: `${error.message}. Go back to the terminal: Claude will ask there instead.` });
      render();
    },
  );
}
