---
name: fresh-review
description: Have a new agent that did not write the code try to break it, before a pull request. Use for "review this", "fresh review", "second look".
---
# Fresh review: someone who did not write it

Step 6 of MStack. In our tests a reviewer who had not written the code found real bugs after every hidden check had passed. The builder reviewing its own work found fewer. So the review is done by a separate agent with a fresh start.

## Steps
1. Make sure the work is committed and `node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" check` has passed.
2. Hand the job to the **fresh-reviewer** agent (`mohit-stack:fresh-reviewer`). Give it the path of the plan and the name of the base branch. Do not explain the code, defend choices, or say what you are worried about.
3. It reports findings, each with proof, and records the result itself: clear or serious. You cannot record it for it.

## After the review
- **Serious findings:** fix each one, add a test that would have caught it, run `/mohit-stack:build-check`, then ask for a fresh review again. The earlier clearance no longer counts once the code changes.
- **Findings you think are wrong:** do not argue them away. Show the person the finding and your reason, and let them decide.
- **Small findings:** fix or list them in the pull request. They do not block.

## Finish line
`node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" status` shows "Fresh review cleared this code: yes". Then `/mohit-stack:ship`.
