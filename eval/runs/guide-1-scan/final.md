A · Read — 373 files, 180 components: 15 habits settled, 4 mixed, 1 with too few examples

I saved 15 rules to `.codeprint/conventions.md`. The examples and counts behind each rule are in `.codeprint/profile.json`. Some of the settled habits: components are written in TypeScript with `<script setup>`, the template comes before the script, styles are scoped, data is fetched in Pinia stores written as option stores, and event handlers are named `handleSomething`.

The repo has no `CLAUDE.md`, `AGENTS.md` or other style notes, so nothing contradicts what the code shows.

I can't ask you questions in this session, so I didn't create a `CLAUDE.md` with the import line. New sessions will only follow these rules once `CLAUDE.md` contains the line `@.codeprint/conventions.md`. You can add it yourself, or say yes the next time codeprint runs.

Commit `.codeprint/` (and `CLAUDE.md`, once it has the line) to give your team the same rules.

5 habits are still open (4 mixed, 1 with too few examples). To settle them now, run /codeprint:codeprint learn (about 3 minutes); otherwise codeprint asks when a feature touches them.

To read the rules in plain words, open the file or run `/codeprint:codeprint profile`.
