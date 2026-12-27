---
name: ship
description: Open a pull request once the checks and the fresh review have passed on exactly this code. Run by the person, for "ship it" or "open the pull request".
disable-model-invocation: true
argument-hint: "[base branch]"
---
# Ship: open the pull request

Step 7 of MStack. The decision that the work is ready is made by a script, not by the builder.

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" ship-check
```

It answers six questions with yes or no: on its own branch, everything committed, checks passed on exactly this code, a fresh reviewer cleared exactly this code, no secrets in the changes, merges without conflicts.

## If any answer is NO
Fix that thing and nothing else. Run `/mohit-stack:build-check` or `/mohit-stack:fresh-review` again if the code changed. If the scan reports a secret, take it out of the code and tell the person: a key that was committed should be replaced with a new one, even if the commit is later removed.

Do not open a pull request while any answer is NO, and do not edit state to turn a NO into a yes.

## When every answer is yes
1. Push the branch.
2. Open a pull request whose description says: what changed and why, the plan it follows, the check summary line, the reviewer's findings and what was done about each, and anything from the plan's "What can't be undone".
3. Give the person the link.

Merging and deploying are the person's decisions. Do not merge.
