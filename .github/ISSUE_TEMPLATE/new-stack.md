---
name: Propose a stack
about: Add support for a language or framework (a habit catalog, a scanner, fixtures)
title: "Stack: "
labels: stack
---

<!-- Read "Contributing a stack" in CONTRIBUTING.md first. A stack is a catalog plus the evidence that it works. -->

## Stack

Name and versions covered (for example "React 18+, function components"):

How a repo is recognised as this stack (which `package.json` dependencies, files or config):

## Habits

List the judgment calls developers on this stack actually disagree about. Leave out anything a formatter or linter already settles. Aim for 15 or more.

| Habit, as a plain question | Options | Can files be counted for it? How? |
| --- | --- | --- |
| | | |

## Which of these are worth a question

Which three or four would change the most code in a typical feature if guessed wrong:

Which should never be asked, only followed:

## Fixtures

Which repos will you build under `eval/fixtures/` (at least: one consistent, one split on two or three habits, one too small to show most habits):

## Checklist

- [ ] `skills/codeprint/stacks/<stack>.md` in the same form as `vue.md`
- [ ] `skills/codeprint/scripts/scan-<stack>.mjs`, no dependencies, with tests
- [ ] At least three fixture repos with `expected.json`, and two tasks each
- [ ] `npm test` and `npm run eval` pass; scan accuracy on the new fixtures is reported in the pull request
- [ ] Stack detection added to `reference/workflow.md`
- [ ] README table and roadmap updated
