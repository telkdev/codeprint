# Using codeprint in a team

codeprint keeps a repo's code style in two files under `.codeprint/`. One line in `CLAUDE.md` makes every Claude Code session in the repo read them. This page covers rolling it out to a team: who needs what installed, how the rules get agreed, and what happens when two branches change them.

## The short version

1. One person runs `/codeprint:codeprint scan` on a branch, answers yes to the `CLAUDE.md` line, and opens a pull request.
2. The team reviews `.codeprint/conventions.md` in that pull request, the same way it reviews any other code. The merge is the agreement.
3. After the merge, every teammate's Claude sessions follow the rules. **Teammates do not need to install anything.**
4. Optional: add `codeprint check` to CI, so the rules cannot quietly go out of date.

## Who needs what

| Person | Needs the plugin? | What they get |
| --- | --- | --- |
| Someone who only codes with Claude Code in the repo | **No** | `CLAUDE.md` imports `.codeprint/conventions.md`, so every new session reads the rules. Claude Code does this on its own. |
| Someone who answers questions or changes the rules (`scan`, `learn`, a feature run, `review`) | Yes | Questions while they build, and a change to `.codeprint/` in their pull request. |
| CI | No (Node.js 18+ only) | `profile.mjs check` fails the build when the rules are out of step. |

The rules reach every session through `CLAUDE.md`, not through the plugin. We measured how much that line matters: on a real project, new code followed the learned habits 12 of 12 times with the line and 0 of 24 without it. Committing `.codeprint/` without that line does nothing.

## Step 1: the first scan

One person, usually whoever owns the frontend's conventions:

```
/plugin marketplace add telkdev/codeprint
/plugin install codeprint@codeprint
```

Then, on a new branch, in the repo root:

```
/codeprint:codeprint scan
```

This asks no style questions. It saves the habits the code already shows. The command ends by offering the `CLAUDE.md` line. Say yes.

To settle the habits the code leaves open before anyone builds anything, also run `/codeprint:codeprint learn`. That is up to 3 short rounds of questions. Whoever answers is setting the team's rules, so it should be the person who would have the final say in a code review anyway.

Commit `.codeprint/` (its own `.gitignore` already keeps out `tmp/`) and `CLAUDE.md`, then open a pull request.

## Step 2: agree in the pull request

`.codeprint/conventions.md` is the readable part. Each rule says where it came from:

```markdown
- **Track a request with a boolean ref named loading.** (from your code, 8 of 8 files; high confidence)
- **Support v-model with defineModel().** (confirmed by you for new code; existing code stays as it is; high confidence)
```

If the team disagrees with a rule, do not edit the file. It is generated from `profile.json`, and `check` rejects hand edits. Instead, someone with the plugin runs `/codeprint:codeprint review` on the branch and changes the answer there. The pull request then shows the corrected rule and, in `profile.json`, the reason.

We recommend these two lines in `.gitattributes`, so reviewers see the rules and not the JSON behind them:

```gitattributes
.codeprint/profile.json linguist-generated=true
.codeprint/changes/** linguist-generated=true
```

GitHub then collapses those files in the diff and leaves `conventions.md` open.

To make sure the right person always sees rule changes, add to `CODEOWNERS`:

```
/.codeprint/ @your-org/frontend-leads
```

## Step 3: day to day

A teammate with the plugin who builds a feature with `/codeprint:codeprint <feature>` may get up to 5 questions about the habits that feature touches. Their answers change `.codeprint/` on their feature branch, so the rule change arrives in the same pull request as the code that follows it, and gets reviewed with it.

Teammates without the plugin are never asked anything. Their sessions just follow `conventions.md`.

## When two branches change the rules

If two people answer questions on two branches, git usually cannot merge `profile.json` and stops with a conflict. Don't edit the conflict markers. Run this instead:

```
/codeprint:codeprint resolve
```

Without Claude, run this from a clone of codeprint:

```bash
node <path-to-codeprint>/skills/codeprint/scripts/profile.mjs resolve --profile .codeprint/profile.json
```

It reads both versions and their common ancestor from git, merges them, rebuilds `conventions.md`, and stages both files. Then finish the merge as usual (`git commit`, or `git rebase --continue`).

How it merges:

| Situation | Result |
| --- | --- |
| The branches changed different habits | Both changes are kept |
| Both gave the same answer | Kept, with both entries in its history |
| One branch answered a habit and the other only rescanned it | The answer wins. A scan never outvotes a person, which matches the rule for a single branch |
| **Both answered the same habit differently** | **Neither answer wins silently.** The habit moves from Rules to Tentative in `conventions.md`, marked "two branches answered this differently". codeprint asks about it again the next time a feature touches it. `resolve` prints which habit and both answers, so you can also settle it in review right away |

The last row is deliberate. A rule half the team never agreed to should not reach every teammate's sessions just because its branch happened to merge second.

### Optional: let git merge it on its own

Each developer can register codeprint as a merge driver once. Git stores this config per clone, so it cannot be committed:

```bash
git config merge.codeprint.name "codeprint profile merge"
git config merge.codeprint.driver "node <path-to-codeprint>/skills/codeprint/scripts/profile.mjs merge --profile %A --base %O --theirs %B --write"
```

Then commit this to `.gitattributes`:

```gitattributes
.codeprint/profile.json merge=codeprint
```

A merge driver sees one file at a time, so git may still merge `conventions.md` as plain text. CI's `check` catches the case where that text no longer matches `profile.json`. Fix it with `/codeprint:codeprint resolve`, which rebuilds `conventions.md` even when nothing is in conflict. For most teams, `resolve` alone is enough.

## Step 4 (optional): a CI check

`check` fails when:

- `profile.json` is not valid JSON or still has conflict markers;
- `conventions.md` is not exactly what `profile.json` renders to, because it was hand-edited or merged as text;
- `CLAUDE.md` does not import the rules.

Each failure comes with the command that fixes it. GitHub Actions:

```yaml
# .github/workflows/codeprint.yml
name: codeprint
on:
  pull_request:
    paths: ['.codeprint/**', 'CLAUDE.md']
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/checkout@v5
        with:
          repository: telkdev/codeprint
          ref: main # pin to a commit SHA you have reviewed
          path: .codeprint-tool
      - uses: actions/setup-node@v5
        with:
          node-version: 20
      - run: node .codeprint-tool/skills/codeprint/scripts/profile.mjs check --profile .codeprint/profile.json
```

It has no dependencies and runs in well under a second.

## Optional: offer the plugin to everyone

To give teammates codeprint without each of them adding the marketplace, commit this in `.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "codeprint": { "source": { "source": "github", "repo": "telkdev/codeprint" } }
  },
  "enabledPlugins": {
    "codeprint@codeprint": true
  }
}
```

This makes the marketplace known once a teammate trusts the folder. It does not download the plugin. Each person who wants the questions still runs `claude plugin install codeprint@codeprint --scope project` once per clone. Cloud sessions ignore `extraKnownMarketplaces`. The rules still reach every session through `CLAUDE.md`, so this step only matters for the people who answer questions. Source: the Claude Code docs on [plugins for organisations](https://code.claude.com/docs/en/plugins/org).

## Limits worth knowing before you recommend it

- **Vue 3 and Node.js only.** Vue 3 apps, and Node.js servers (Express, Fastify, Koa, plain `node:http`) and command-line tools. NestJS, React, Next.js, Nuxt and other stacks get only a few general habits. Node.js has less behind it than Vue: four real projects scanned and one feature recorded on one of them, where Vue has features recorded on three; see "How we measure it" in the README.
- **The person who answers sets the rule.** codeprint does not vote, and it records no names. Who answered is what git blame and the pull request show. Review is the gate, and that is why rule changes travel in pull requests.
- **Start sessions in the repo root.** `@.codeprint/conventions.md` is resolved relative to `CLAUDE.md`. A session started in a subfolder still loads the root `CLAUDE.md`, but Claude Code may ask once before it reads an import from outside the folder the session started in.
- **The rules are instructions, not a linter.** Claude follows them very consistently in our measurements, but nothing blocks code that breaks them. Keep your linter for what a linter can check.
- **Old code is not rewritten.** A rule changed in review applies to new code. `review` lists the files written the old way and changes them only if you say yes.
