---
name: hidden-checks
description: Set the exam before the build. A separate agent writes checks from the plan and seals them where the builder cannot see them. Use after the plan is approved and before building.
argument-hint: "[plan file]"
---
# Hidden checks: set the exam first

Step 3 of MStack. A builder who can read the tests can build to the tests. Here a separate agent writes the checks from the plan alone, and the builder only ever learns each check's name and whether it passed.

## Steps
1. Find the approved plan in `docs/plans/`. If there is none, stop and suggest `/mohit-stack:autoplan`.
2. Make sure `.mstack/config.json` names the project's own checks, for example `{"checks": ["npm test", "npm run lint"]}`. Ask the person if you cannot tell what they are.
3. Hand the job to the **exam-writer** agent (`mohit-stack:exam-writer`). Give it the path of the plan and the command that starts the app or runs the code. Give it nothing else: not your ideas for the build, and not the code you intend to write.
4. When it reports back, it gives a count and the names of the checks. Do not ask it for more, and do not open the folder they are kept in. The guard blocks that anyway.
5. Tell the person how many checks were sealed and list their names.

## Stops
If the plan's "How we will know it works" is too thin to test, the exam-writer says so. Take that back to the person and fix the plan. Do not pad the checks yourself.

## Finish line
`node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" status` shows "Hidden checks: sealed". Then `/mohit-stack:build-steps`.
