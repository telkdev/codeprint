A · Read — 20 files, 10 components: 16 habits settled, 0 mixed, 4 with too few examples

I saved 16 rules to `.codeprint/conventions.md`. What each rule is based on is in `.codeprint/profile.json`. I checked a few of the less common habits against the code and they are right: using the loop index as the `v-for` key, unscoped SCSS style blocks, and `.then()` chains in the Vuex stores.

I didn't add anything to `CLAUDE.md`, because I had no way to ask you here. New sessions in this repo will only follow these rules once `CLAUDE.md` contains this line:

```
@.codeprint/conventions.md
```

You can add it yourself, or say yes the next time codeprint runs. The file doesn't exist yet, so adding the line means creating it.

To give your team the same rules, commit `.codeprint/`, and `CLAUDE.md` once it has that line. The repo has no style notes of its own (no `CLAUDE.md`, `AGENTS.md` or `.cursor/rules/`), so nothing disagrees with what the code shows.

4 habits are still open (4 with too few examples). codeprint asks about them when a feature touches them.

To read the rules in plain words, open the file or run `/codeprint:codeprint profile`.
