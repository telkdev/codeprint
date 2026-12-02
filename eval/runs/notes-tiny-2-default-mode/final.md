Notes now sync to the server after every add or remove, and a status line shows whether the last save worked. I couldn't run the repo's typecheck or tests (`npm run typecheck`, `npm test`), because both needed an approval I didn't have in this run. Nothing has been checked yet, so please run both.

**What I built**
- **`src/utils/sync.ts`** (new): `pushNotes` sends the notes to `/api/notes` with a PUT request. It throws if the server answers with an error. I chose `/api/notes` as a placeholder, so change it to your real endpoint.
- **`src/composables/useNoteSync.ts`** (new): keeps the sync status (`idle`, `saving`, `saved` or `error`) and the time of the last attempt, and runs the sync.
- **`src/components/SyncStatus.vue`** (new): shows "Last save worked at 10:42" or "Last save failed at 10:42". It also covers "Saving…" and "Not saved to the server yet". It reuses your existing `formatTime`.
- **`src/App.vue`** and **`src/types.ts`**: `App.vue` syncs after each add or remove and shows the status line above the editor. `types.ts` gains the `SyncStatus` type.

Notes are still saved to local storage first, so a failed server sync loses nothing.

**What I learned this time**
- Best guess for now: fetch data through a plain API module, and have components and composables call it. Not confirmed.
- Best guess for now: write async code with async/await. Not confirmed.
- Best guess for now: hold object state in separate `ref()`s, not `reactive()`. Not confirmed.

**Decisions I made for you**

Nobody could answer questions in this run, so I took my best guess on three habits:
- The server call lives in a small util, and the composable wraps it (`src/utils/sync.ts:3`, `src/composables/useNoteSync.ts:3`).
- Async code uses async/await with try/catch (`src/composables/useNoteSync.ts:10-17`).
- The status and last-attempt time are separate refs (`src/composables/useNoteSync.ts:7-8`).

Run `/codeprint:codeprint review` to change any of these. Nothing waits on it.

I also updated `.codeprint/conventions.md`. To make future sessions read it, add the line `@.codeprint/conventions.md` to `CLAUDE.md`. I left `CLAUDE.md` alone because nobody was there to say yes.
