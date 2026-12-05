// Where in a file a Node.js habit shows: the line `profile.mjs excerpt` starts an
// excerpt from, and the pattern `profile.mjs uses` tells Claude to search for.
// One pattern per option, or one for the whole habit ('*'). Pure data with no
// Node imports, so learn.mjs can hold it beside the Vue anchors.

export const ANCHORS = {
  'node.module-system': { esm: /^\s*(?:import|export)\s/, commonjs: /\brequire\s*\(|\bmodule\.exports\b/ },
  'node.export-style': { named: /^\s*export\s+(?:const|let|function|class|async\s+function|\{)|\bexports\.\w+\s*=/, default: /^\s*export\s+default\b|\bmodule\.exports\s*=/ },
  'node.type-checking': { ts: /^\s*(?:export\s+)?(?:interface|type)\s|\)\s*:\s*\w/, jsdoc: /@(?:param|returns?|type)\s*\{|@ts-check/, none: /^\s*(?:export\s+)?(?:async\s+)?function\s/ },
  'node.folder-layout': { '*': /^\s*(?:import|export)\s|\brequire\s*\(/ },
  'node.handler-shape': { '*': /\.(?:get|post|put|patch|delete|route)\s*\(/ },
  'node.data-access': { '*': /\bprisma\.\w+|\bknex\s*\(|\bdb[.(]|\b(?:pool|client)\.query\s*\(|\b[A-Z]\w*\.(?:find\w*|create|update\w*|delete\w*|destroy)\s*\(|\bgetRepository\s*\(|\.collection\s*\(/ },
  'node.dependency-passing': { injected: /\bfunction\s+create\w*\s*\(\s*\{|\bconstructor\s*\(/, imported: /^\s*import\s.+from\s+['"]\.{1,2}\// },
  'node.validation': { schema: /(?<!JSON)\.(?:parse|safeParse|validate)\s*\(|^\s*schema\s*:/, manual: /\btypeof\s+[\w$.]+\s*[!=]==|\.status\s*\(\s*400\s*\)/ },
  'node.response-shape': { '*': /\.(?:json|send)\s*\(/ },
  'node.error-signalling': { throw: /\bthrow\s/, result: /return\s*\{\s*ok\s*:/ },
  'node.error-classes': { custom: /\bthrow\s+new\s+(?!Error\b)[A-Z]\w*|\bclass\s+\w+\s+extends\s+\w*Error\b/, plain: /\bthrow\s+new\s+Error\s*\(/ },
  'node.error-handling': { edge: /\.(?:get|post|put|patch|delete)\s*\(/, local: /\btry\s*\{|\.catch\s*\(/ },
  'node.config-access': { 'config-module': /(?:from\s+|require\s*\(\s*)['"][^'"]*\b(?:config|env|settings)(?:\/index)?(?:\.[cm]?[jt]s)?['"]/, 'process-env': /\bprocess\.env\b/ },
  'node.logging': { structured: /\b(?:log|logger)\.(?:info|warn|error|debug)\s*\(\s*[{\w]/, message: /\b(?:log|logger)\.(?:info|warn|error|debug)\s*\(\s*['"`]/, console: /\bconsole\.(?:log|info|warn|error)\s*\(/ },
  'node.async-style': { 'async-await': /\bawait\s/, then: /\.then\s*\(/, callback: /\(\s*(?:err|error)\s*[,)]/ },
  'node.test-runner': { 'node-test': /['"]node:test['"]/, vitest: /['"]vitest['"]/, jest: /\b(?:describe|test|it)\s*\(/, mocha: /\b(?:describe|it)\s*\(/ },
  'node.test-doubles': { mocks: /\b(?:vi|jest)\.(?:mock|fn|spyOn)\s*\(|\bsinon\.|\bmock\.(?:method|fn)\b/, real: /\b(?:test|it)\s*\(/ },
  'node.test-location': { '*': /\b(?:describe|test|it)\s*\(/ },
};
