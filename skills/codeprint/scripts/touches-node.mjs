// The Node.js tables for `profile.mjs open` (touches.mjs), from the "Kinds of file"
// table, the "Touched by" lines and the index weights in stacks/node.md. The scanner
// (scan-node.mjs) uses the same fileKind, so a path means the same thing to both.
// Pure data with no Node imports.

const LAYER_DIRS = [
  ['handler', ['routes', 'controllers', 'handlers', 'api']],
  ['service', ['services', 'usecases']],
  ['repository', ['repositories', 'repos', 'dal', 'db', 'models', 'queries']],
  ['middleware', ['middleware', 'middlewares', 'plugins']],
  ['schema', ['schemas', 'validators', 'validation', 'dto']],
  ['config', ['config']],
  ['cli', ['bin', 'cli', 'commands', 'scripts']],
];
const BY_DIR = new Map(LAYER_DIRS.flatMap(([kind, dirs]) => dirs.map((d) => [d, kind])));
const JS = '[cm]?[jt]s';
// The kind word ends the file name, after a dot or a dash: orders.service.ts, orders-service.ts. Not -handler:
// async-handler.js and error-handler.js are middleware.
const BY_SUFFIX = [
  ['handler', new RegExp(`(?:\\.handler|[.-](?:routes?|controller))\\.${JS}$`)],
  ['service', new RegExp(`[.-]service\\.${JS}$`)],
  ['repository', new RegExp(`[.-](?:repository|repo|model|queries)\\.${JS}$`)],
  ['middleware', new RegExp(`[.-]middleware\\.${JS}$`)],
  ['schema', new RegExp(`[.-](?:schema|dto)\\.${JS}$`)],
  ['config', new RegExp(`(?:^|/|[.-])(?:config|env|settings)\\.${JS}$`)],
];
export const TEST_PATH = /\.(?:spec|test)\.[cm]?[jt]sx?$|(?:^|\/)(?:test|tests|spec|__tests__)\//;

/**
 * What kind of file a path is, matched from the most specific part: the file name's
 * suffix first, then the deepest folder that names a kind.
 * `src/modules/orders/orders.service.ts` is a service, whatever folder it sits in.
 */
export function fileKind(path) {
  const p = path.replace(/\\/g, '/');
  if (TEST_PATH.test(p)) return 'test';
  for (const [kind, pattern] of BY_SUFFIX) if (pattern.test(p)) return kind;
  const dirs = p.split('/').slice(0, -1);
  for (let i = dirs.length - 1; i >= 0; i -= 1) {
    const kind = BY_DIR.get(dirs[i]);
    if (kind) return kind;
  }
  return 'other';
}

const EVERY = ['handler', 'service', 'repository', 'middleware', 'schema', 'config', 'cli', 'test', 'other'];
// Which kinds of file touch each habit ("Touched by" in stacks/node.md).
const TOUCHED_BY = {
  'node.module-system': EVERY,
  'node.export-style': ['handler', 'service', 'repository', 'middleware', 'schema', 'cli', 'other'],
  'node.type-checking': EVERY,
  'node.folder-layout': EVERY.filter((k) => k !== 'test'),
  'node.handler-shape': ['handler', 'service'],
  'node.data-access': ['handler', 'service', 'repository'],
  'node.dependency-passing': ['service', 'repository', 'cli'],
  'node.validation': ['handler', 'schema'],
  'node.response-shape': ['handler'],
  'node.error-signalling': ['service', 'repository', 'cli'],
  'node.error-classes': ['service', 'repository', 'middleware'],
  'node.error-handling': ['handler', 'middleware'],
  'node.config-access': ['config', 'cli'],
  'node.logging': ['handler', 'service', 'middleware'],
  'node.async-style': ['handler', 'service', 'repository', 'middleware', 'cli'],
  'node.test-runner': ['test'],
  'node.test-doubles': ['test'],
  'node.test-location': ['test'],
};

// The habits each kind of new or changed file has to pick an option for.
export const BY_KIND = Object.fromEntries(EVERY.map((kind) => [kind, Object.keys(TOUCHED_BY).filter((id) => TOUCHED_BY[id].includes(kind))]));

// Words in the request that bring in habits no file name shows ("Words:" in stacks/node.md).
export const BY_WORD = [
  [/\b(endpoints?|routes?|api|handlers?)\b/i, ['node.handler-shape']],
  [/\b(load|loads|loading|save|saves|saving|store|stores|query|queries|database|create|creates|update|updates|delete|deletes)\b/i, ['node.data-access']],
  [/\b(form|input|body|payload|validate|validates|validation|create|creates|update|updates)\b/i, ['node.validation']],
  [/\b(endpoints?|routes?|api|respond|responds|response|responses)\b/i, ['node.response-shape']],
  [/\b(fail|fails|failure|error|errors|not found|conflict|retry|retries)\b/i, ['node.error-signalling']],
  [/\b(fail|fails|failure|error|errors|not found)\b/i, ['node.error-classes']],
  [/\b(fail|fails|failure|error|errors)\b/i, ['node.error-handling']],
  [/\b(env|environment|config|configuration|setting|settings|secret|secrets|key|keys|flag|flags|timeout|timeouts)\b/i, ['node.config-access']],
  [/\b(log|logs|logging|audit|trace|tracing|monitor|monitoring)\b/i, ['node.logging']],
];

// How much a wrong guess costs to undo (the index of stacks/node.md). 0: never worth a question.
export const WEIGHT = {
  'node.folder-layout': 9,
  'node.handler-shape': 9,
  'node.data-access': 8,
  'node.dependency-passing': 8,
  'node.error-signalling': 7,
  'node.validation': 6,
  'node.response-shape': 6,
  'node.error-handling': 5,
  'node.config-access': 4,
  'node.test-doubles': 4,
  'node.export-style': 3,
  'node.error-classes': 3,
  'node.logging': 3,
  'node.test-location': 2,
  'node.type-checking': 1,
  'node.async-style': 1,
  'node.test-runner': 1,
  'node.module-system': 0,
};

// Habits only reading can settle.
export const READ = new Set(['node.handler-shape', 'node.dependency-passing', 'node.response-shape', 'node.error-signalling']);
