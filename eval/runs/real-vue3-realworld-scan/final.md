I scanned the repo and saved what it shows about your style to `.codeprint/profile.json`. Nothing in your code was changed.

**What your code already answers (I'll just follow these):**
- Components use `<script setup>` with TypeScript, and the template comes before the script.
- Props and emitted events are declared with TypeScript types.
- Component files are PascalCase and grouped by type (`components/`, `pages/`).
- Async code uses `async`/`await`.
- Imports from other folders use the alias. The scan's label says `@/...`, but your alias is `src/...` (128 imports), and I'll use that.
- Object state uses `reactive()`, shared state lives in Pinia, `v-for` keys use the item's id, and event handlers are named `onSomething`.
- Tests use Testing Library and are written as `it('does something')`.
- Styling: the label says scoped CSS, but that comes from only 3 components (`ArticleDetailMeta`, `Article`, `Profile`). Most of the look comes from the shared `main.css` theme. So new UI should use the theme's classes, with a small `<style scoped>` block only when something needs a tweak.

**What it leaves open (I'll ask only if a feature needs it):**
- **Where data is fetched:** your code does both. 8 files fetch inside the component, 4 in a composable and 1 in the store.
- **How Pinia stores are written:** there's only one store, `user.ts`, written as a function. That's too little to call it a habit.
- **How tests render a component:** I found no examples to go on.
- **How a component supports `v-model`:** no component does this yet.

Next time you ask for a feature, I'll ask about any of these it touches, all at once before I start, up to 5 questions.
