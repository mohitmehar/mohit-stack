---
name: build-steps
description: Build an approved plan in small saved steps with a progress file, so a long build can stop and pick up again. Use for "build it", "start the build", "continue the build".
argument-hint: "[plan file]"
---
# Build steps: small steps, saved as you go

Step 4 of MStack. Long builds go wrong when the builder loses track. The cure is small steps and a file that says where things stand.

## Start
1. Read the approved plan, `DESIGN.md`, and `.mstack/lessons.md`. If `.mstack/progress.md` exists, read it and pick up from the first step not done. Do not redo finished steps.
2. Work on a branch, never on main.
3. Turn on the limits if they are off: `node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" limits start`. Only the person can lift them.

## The loop
For each step in the plan, in order:
1. Write the test for the step, see it fail, then write the code until it passes.
2. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" check`. It runs the project's checks, then the hidden ones, and prints only names and pass or fail.
3. Commit the step with a message that says what now works.
4. Update `.mstack/progress.md`: steps done, the step in hand, anything the next session must know.

Keep each step small enough to finish and check in one go. If a step grows, split it and write the split into the progress file.

## When a check fails
Find the cause before changing code. Read the error, form one theory, test it. A hidden check gives you only its name: go back to the plan and reread what the behaviour should be. Never guess at what the check contains, never weaken a test to pass, and never edit `.mstack/config.json` to drop a check.

## Stops
- The same failure after three repairs: the limits stop you. Save the progress file and tell the person what is blocking and what you tried.
- The plan turns out wrong or incomplete: stop and ask. Do not improvise a new plan.
- Anything listed in the plan under "What can't be undone": ask before doing it.

## Finish line
Every step is committed, `node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" check` passes, and the progress file says done. Then `/mohit-stack:fresh-review`.
