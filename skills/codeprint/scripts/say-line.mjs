// The stage lines (A · Read, B · Ask, C · Build, D · Remember) are how the developer follows a run.
// Tool output is folded away in Claude Code, so a line a script prints is easy to miss unless
// Claude repeats it. Every script that produces a stage line ends its output with this marker,
// the last thing Claude reads before it writes its next message. No Node imports.

export const SAY = 'Say this line to the developer, word for word, as the first line of your next message (they do not see tool output):';

/** The closing marker and the line, for the end of a script's output. */
export const sayLine = (line) => `\n${SAY}\n${line}\n`;
