// Loads the dependency map between habits (stacks/<stack>-deps.json) and checks it
// against the catalog, so a typo in the map fails loudly instead of quietly
// letting a question through before its prerequisite.

import { readFileSync } from 'node:fs';
import { CATALOG } from './scan-vue.mjs';
import { checkDeps } from './learn.mjs';
import { STACKS, stacksOf } from './stacks.mjs';

const DEPS_FILE = new URL('../stacks/vue-deps.json', import.meta.url);

/** The checked dependency map. Throws, listing every problem, when it does not fit the catalog. */
export function loadDeps(file = DEPS_FILE, catalog = CATALOG) {
  let deps;
  try {
    deps = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`cannot read the habit dependency map (${file}): ${e.message}`);
  }
  const { ok, errors } = checkDeps(deps, catalog);
  if (!ok) throw new Error(`the habit dependency map is not valid:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  return deps;
}

/**
 * The dependency maps of every stack the profile holds, each checked against its own
 * stack's catalog, then joined. A Vue profile gets exactly stacks/vue-deps.json.
 */
export function loadStackDeps(profile) {
  const maps = stacksOf(profile).map((stack) => loadDeps(STACKS[stack].depsFile, STACKS[stack].CATALOG));
  if (maps.length === 1) return maps[0];
  return { about: maps[0].about, dependencies: maps.flatMap((m) => m.dependencies) };
}
