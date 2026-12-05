// Is a folder inside a scanned package a package of its own? The scanners skip
// such folders, so a Vue app in web/ is not counted as the Node.js code of the
// repo root, and a server in server/ is not counted as the Vue app's code. Each
// package is scanned in its own folder (profile.mjs detect lists them).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * True when `dir` holds a package.json that makes it a package: one with a name or
 * dependencies. A package.json that only sets `type` (src/package.json with
 * {"type": "module"}) belongs to the package around it.
 */
export function isOwnPackage(dir) {
  let pkg;
  try {
    pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  } catch {
    return false;
  }
  return Boolean(pkg && (pkg.name || pkg.dependencies || pkg.devDependencies || pkg.workspaces));
}
