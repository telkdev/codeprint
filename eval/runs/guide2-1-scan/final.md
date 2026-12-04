A · Read — 373 files, 180 components: 14 habits settled, 5 mixed, 1 with too few examples

I saved 14 rules to `.codeprint/conventions.md`. The evidence behind each rule is in `.codeprint/profile.json`. Here are a few of the main ones:
- Components use `<script setup>` with TypeScript, and the template comes before the script.
- Props are declared as a runtime object, and styles are scoped CSS.
- Shared state lives in Pinia option stores, and data fetching happens inside the stores.
- Component files are named in PascalCase and grouped by feature.
- Code uses async/await instead of `.then`.
- Component tests use Vue Test Utils with `mount()` and `it(...)`.

The repo has no style notes (no CLAUDE.md, AGENTS.md or CONTRIBUTING.md), so nothing contradicts these rules.

I couldn't ask you questions in this session, so I didn't add the import line to `CLAUDE.md`, and the repo doesn't have one yet. New sessions will only follow these rules once a `CLAUDE.md` contains the line `@.codeprint/conventions.md`. You can create it yourself, or say yes the next time codeprint offers. Commit `.codeprint/` (and `CLAUDE.md`, once it exists) so your team gets the same rules.

6 habits are still open (5 mixed, 1 with too few examples). To settle them now, run /codeprint:codeprint learn (about 3 minutes); otherwise codeprint asks when a feature touches them.
