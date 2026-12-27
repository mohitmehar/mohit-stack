---
name: build-check
description: Run every check, the project's own and the hidden ones, and repair until they pass. Use for "run the checks", "is it green", "make the tests pass".
argument-hint: "[quick]"
---
# Build check: run every check

Step 5 of MStack.

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" check
```

It runs each command in `.mstack/config.json`, then the hidden checks if any are sealed. For hidden checks it prints names and pass or fail, nothing else. A pass is recorded against exactly the code as it stands, so any later change means running it again.

With `quick`: run it once, report the result, change nothing.

## When something fails
1. Read the failure. For a project check, the output says what broke. For a hidden check, the name is all you get: reread the plan for that behaviour.
2. Find the cause, fix it, add a test of your own that would have caught it, run the check again.
3. Do not weaken, skip or delete a test, and do not remove a command from `.mstack/config.json`. If a test is wrong, say so and ask the person.

## Stops
After three failed repairs in a row the limits stop the work. Save `.mstack/progress.md` and tell the person what fails and what you tried.

## Finish line
"All checks passed." Quote the summary line to the person. Then `/mohit-stack:fresh-review`.
