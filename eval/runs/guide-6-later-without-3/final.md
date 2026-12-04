I added a `RefreshPresets` component and put it next to the auto refresh interval input in Settings > General. The type check, lint and tests all pass, including 8 new unit tests for the component.

**The component** (`src/components/RefreshPresets.vue`)
- It shows 5s, 10s, 30s and 60s as small buttons. You can pass a different list through a `presets` prop.
- It works with `v-model` for the number of seconds. Clicking the preset that's already selected does nothing.
- The selected preset is highlighted.
- Clicking Custom emits `custom` and doesn't change the value.
- If the current value isn't one of the presets, Custom is highlighted instead. The page opens at 6 seconds, so Custom is what you'll see highlighted on first load.
- I added one new text label, "Custom", in English, Spanish and Chinese.

**In General** (`src/views/settings/components/General.vue`)
- Picking a preset sets the interval and then runs the same handler the number input uses when you type. So the restart rules are identical: the reload timer restarts if auto refresh is on, and nothing happens if it's off.
- Clicking Custom puts the cursor in the number input and selects its contents.

**Unit test** (`src/components/__tests__/RefreshPresets.spec.ts`): covers what's shown, which button is highlighted, the events it emits, and a round trip through `v-model`.

**Checks**
- **Type check:** no errors.
- **Lint:** ESLint and Stylelint report no problems. Prettier only reformatted my new and changed files. I ran these tools without `--fix` rather than `npm run lint`, which rewrites files across the whole repo.
- **Tests:** all 32 files pass (611 tests, 1 skipped).

I haven't committed anything.
