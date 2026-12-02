I added the component in two new files, but **I couldn't run the tests or the typecheck** because both commands were blocked waiting for approval. Nothing has been checked yet. I didn't change any existing files.

**`src/components/TeamCard.vue`**
- **What it shows:** the team's name and its member count ("1 member" or "N members"), plus a **Rename** button.
- **Inputs:** it takes the team (`team: Team`) and a separate `memberCount: number`. The `Team` type has no member count field, and you asked me not to change other files, so I didn't add one to `types.ts`.
- **Rename:** the button swaps the name for an inline form. The name field starts filled with the current name, and there are **Save** and **Cancel** buttons. Pressing Enter in the field also saves.
- **Saving:** it sends `rename` to the parent with the new name, with spaces trimmed off the ends, then closes the form. Save is disabled while the field is blank. Cancel closes the form without sending anything.
- **Style:** it follows the conventions the majority of components here use — typed props, typed events, `onX` handlers and scoped styles.

**`src/components/TeamCard.spec.ts`**
- One test, in the same style as the existing ones. It opens the form, enters a new name, saves, and checks that the parent receives `rename` with `'Platform'`.

To check it, run `npm test` and `npm run typecheck`, or approve those commands and I'll run them.
