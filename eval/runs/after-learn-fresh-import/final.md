I added a `TeamCard` component in three new files and didn't touch any existing ones. I couldn't run the tests or the type check because the commands needed approval this session, so none of this has been run yet.

- **`src/components/TeamCard.vue`** takes `team` and `memberCount` as props. It shows the team name, a member count ("1 member" or "3 members") and a Rename button.
- **Rename form:** clicking Rename opens an inline form with a name field already holding the current name, plus Save and Cancel. Save emits `rename` with the new name (trimmed) and closes the form. Cancel closes it without emitting.
- **Empty name:** I added a check you didn't ask for. If the name is empty, Save shows "Name cannot be empty." next to the field and doesn't emit.
- **`src/composables/useTeamRename.ts`** holds the form logic: whether the form is open, the draft name and the error. That follows the repo's rule that anything beyond wiring goes into a composable.
- **`src/components/TeamCard.spec.ts`** has four tests: what the card displays, saving, cancelling and the empty-name error.

The parent should save the name when the event fires, like this: `<TeamCard :team="team" :member-count="n" @rename="name => …" />`. The component doesn't change the team itself.

To check it, run `npm test` and `npm run typecheck`.
