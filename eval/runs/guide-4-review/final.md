I've changed the rule. New components will now support `v-model` with `defineModel()` instead of a `modelValue` prop plus an `update:modelValue` emit.

- **Saved:** the rule in `.codeprint/conventions.md` now reads "Support v-model with defineModel()". `CLAUDE.md` already pulls that file in, so new sessions will pick it up. Nothing else in your style rules changed.
- **No code to update:** nothing in `src/` uses either pattern yet, so there was nothing written under the old rule to change.
- **One thing to know:** `defineModel()` needs Vue 3.4 or later. The installed Vue is 3.5.27, so it works now. But `package.json` still allows `"vue": "^3.2.45"`, so a fresh install could in principle resolve an older version. Raising that floor to `^3.4.0` would rule this out. I haven't touched `package.json`; tell me if you want it changed.
