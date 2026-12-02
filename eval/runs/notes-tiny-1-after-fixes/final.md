Notes can now have tags, and there's a tag filter above the list. The type check and all 3 new tests pass. The repo has no lint script, so nothing was linted, and I haven't tried it in a browser.

**How it works**
- When you add a note, there's a new tags field where tags are typed separated by commas. They're made lowercase and repeats are dropped.
- The filter shows "All" plus one button per tag in use. Clicking a tag shows only the notes that have it.
- Each note in the list shows its tags.
- Notes saved before this change load with no tags. If you delete the last note with the selected tag, the filter goes back to "All".

**Files**
- **Added:** `src/components/TagFilter.vue`, `src/utils/tags.ts`, `src/utils/tags.spec.ts`
- **Changed:** `src/types.ts`, `src/utils/storage.ts`, `src/components/NoteEditor.vue`, `src/components/NoteList.vue`, `src/App.vue`

**About your style**

This run couldn't put questions to you, so the answers came from a file of answers recorded in advance. That file picked one of the four style questions and left the other three to my best guess. I dropped a fifth question, how object state is held, because the filter only holds one string, so both options would give the same code.

What I learned this time:
- Now sure: props are declared with a TypeScript type, `defineProps<Props>()`.
- Best guess, not confirmed: new files are grouped by type (`components/`, `utils/`).
- Best guess, not confirmed: v-model is supported with `defineModel()`.
- Best guess, not confirmed: components are styled with `<style scoped>`.

**Decisions I made for you**
- The new files go in the existing type folders (`src/components/TagFilter.vue:1`, `src/utils/tags.ts:1`).
- TagFilter supports v-model with `defineModel` (`src/components/TagFilter.vue:3`).
- The tag styles use `<style scoped>` (`src/components/TagFilter.vue:25`, `src/components/NoteList.vue:35`).
- Emitted events are typed, and `add` now sends the text and the tags (`src/components/NoteEditor.vue:5`).
- Event handlers start with `on`, like `onSelect` (`src/components/TagFilter.vue:5`).
- Tests use `it(...)` inside `describe`, next to the file they test (`src/utils/tags.spec.ts:5`).
- Tags have no id, so the tag lists use the tag text as the v-for key (`src/components/TagFilter.vue:15`).
- Simple template conditions are written straight in the template (`src/components/NoteList.vue:16`).
- Tags are made lowercase and repeats are dropped (`src/utils/tags.ts:4`).

Run `/codeprint:codeprint review` to change any of these. Nothing waits on it.

Your style notes are in `.codeprint/conventions.md`. I didn't touch `CLAUDE.md` because I couldn't ask you first. If you want every session to read the notes, add this line to `CLAUDE.md`: `@.codeprint/conventions.md`.
