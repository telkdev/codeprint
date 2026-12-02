D · Remember — 7 confirmed, 0 left open; see .codeprint/conventions.md

I asked 7 questions over 2 rounds. Your answers came from the stand-in answers file, since nobody could answer live in this session. You picked against my best guess on 6 of the 7, so these rules now override what most of your code does.

New code will now:
- **Composables:** keep state in separate refs and return them one by one, not as one reactive object.
- **Object state:** use `reactive()` for objects like forms.
- **Props:** declare them with a runtime object, `defineProps({ ... })`.
- **Event handlers:** name them `handleX`.
- **Loading:** track it with one status value (`'idle' | 'loading' | 'ready' | 'failed'`), not an `isLoading` flag.
- **Failed actions:** keep the error in state and show it next to the control.
- **v-model:** use `defineModel()`.

Your code already answered 17 more habits, which were saved without asking. One of them, found by reading the composables: logic goes into its own composable early. `.codeprint/conventions.md` now holds 24 rules.

Existing code is left as it is; the rules only decide new code. Nothing is left open, and no source file was changed.

**Not done: the `CLAUDE.md` line.** I wasn't able to ask whether to add it, so I added nothing. New sessions only follow these rules once `CLAUDE.md` contains `@.codeprint/conventions.md`. You can add it yourself, or say yes the next time codeprint offers. Commit `.codeprint/` to share the rules with your team.
