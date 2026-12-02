// How the UI talks to whoever asked the questions. The app only knows this
// interface:
//
//   load()           -> Promise<batch>
//   save(answers)    -> void       answers so far, kept in case the tab closes
//   submit(answers)  -> Promise<{ conventions?: string }>
//   demo             -> boolean
//
// `answers` is { [questionId]: { source: 'pick'|'rate'|'own'|'guess', choice?, rating?, text? } }.

/** Talks to scorer.mjs on the same origin. `base` is the page URL, which carries the token. */
export function httpTransport(base = new URL('.', window.location.href)) {
  const post = (path, answers) =>
    fetch(new URL(path, base), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers }),
    });

  return {
    demo: false,
    async load() {
      const res = await fetch(new URL('api/batch', base));
      if (!res.ok) throw new Error(`could not load the questions (${res.status})`);
      const batch = await res.json();
      // A request the server never finishes: when this tab goes away the
      // connection drops, which tells the server to stop waiting for us.
      fetch(new URL('api/alive', base))
        .then((r) => r.text())
        .catch(() => {});
      return batch;
    },
    save(answers) {
      post('api/progress', answers).catch(() => {});
    },
    async submit(answers) {
      const res = await post('api/submit', answers);
      if (!res.ok) throw new Error(`the answers were not accepted (${res.status})`);
      return {};
    },
  };
}

/** Everything in memory, nothing sent anywhere. `finish(answers)` plays the part of Claude. */
export function demoTransport(batch, finish) {
  return {
    demo: true,
    load: async () => batch,
    save() {},
    submit: async (answers) => finish(answers),
  };
}
