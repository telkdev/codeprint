// How long answering takes, said one way everywhere: the B lines from `open`, `frontier` and
// the scorer, the hint after a scan, and the question page (which loads this file too).
// No Node imports: the browser and the demo build use it as it is.

/** About how long one question takes to answer: read the two versions, press a key. */
export const SECONDS_PER_QUESTION = 30;

/** "under a minute", "about 1 minute", "about 3 minutes" for this many questions. */
export function answerTime(questions) {
  const seconds = Math.max(0, questions) * SECONDS_PER_QUESTION;
  if (seconds <= 30) return 'under a minute';
  const m = Math.round(seconds / 60);
  return `about ${m} minute${m === 1 ? '' : 's'}`;
}
