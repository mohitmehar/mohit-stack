# MStack

Stress-test an idea, plan the build, then build it with checks the agent cannot edit.

MStack is a plugin for [Claude Code](https://code.claude.com). It gives Claude a short path from an idea to a reviewed pull request, and it puts the three things an AI builder should not control (the exam, the review and the limits) outside the builder's reach.

## Install

Pick the way that fits how you use Claude. No terminal is needed for the first two.

**In your Claude account (every device, including cloud sessions)**

1. Open [claude.ai/customize/plugins](https://claude.ai/customize/plugins).
2. Add the marketplace `mohitmehar/mohit-stack`, then add the plugin **mohit-stack**.
3. Start a new session.

**In the Claude desktop app**

1. In the **Code** tab, start a session on a local folder.
2. Click **+** next to the prompt box and choose **Add plugins** (or **Plugins**, then **Browse plugins**).
3. Add the marketplace `mohitmehar/mohit-stack`, select **mohit-stack** and choose your user account as the scope.

**In the terminal**

```
/plugin marketplace add mohitmehar/mohit-stack
/plugin install mohit-stack@mohit-stack
```

To check it worked, type `/mohit-stack:` in a new session. The skills should list. `/mohit-stack` alone is not a command: every skill has its own name after the colon. The build skills need Node 20 or later and git on the machine.

## The path

| Step | Skill | What you get |
| --- | --- | --- |
| 1. Worth building? | `/mohit-stack:office-hours` | A decision doc in `docs/decisions/`. The verdict can be "don't build this". |
| 2. Plan | `/mohit-stack:autoplan` | First the few questions that would change the plan, each with a recommended answer. Then one build plan in `docs/plans/` with options and trade-offs, for you to approve. |
| 2. Design | `/mohit-stack:three-designs` | Three different looks from three references. You pick. |
| 3. Set the exam | `/mohit-stack:hidden-checks` | A separate agent writes checks from the plan and seals them where the builder cannot read them. |
| 4. Build | `/mohit-stack:build-steps` | Small committed steps and a progress file, so a long build can stop and resume. |
| 4. Outside services | `/mohit-stack:digital-twin` | Tests for payments, email, sign-in and webhooks against a local stand-in, with no live keys. |
| 5. Run every check | `/mohit-stack:build-check` | The project's checks, then the hidden ones. Only names and pass or fail come back. |
| 6. Fresh review | `/mohit-stack:fresh-review` | An agent that did not write the code tries to break it, and records the result itself. |
| 7. Ship | `/mohit-stack:ship` | A pull request, opened only when a script says the work is ready. |
| 9. Learn | `/mohit-stack:learn` | Lessons saved in `.mstack/lessons.md` in the repo, read by the next build. |

Protection, on from the start or switched on by you:

| Skill | What it does |
| --- | --- |
| `/mohit-stack:careful` | Always on. Asks before destructive commands, refuses the catastrophic ones. |
| `/mohit-stack:freeze` and `/mohit-stack:unfreeze` | Limit edits to one folder, and lift that. |
| `/mohit-stack:guard` | Folder limit plus time and repair limits in one go. |
| `/mohit-stack:limits` | Caps on time and failed repairs. Work stops after three failed repairs in a row. |
| `/mohit-stack:upgrade` | Updates MStack only after the new version passes its tests on your machine. |

Start with `/mohit-stack:office-hours` and each skill names the next one.

## What the builder cannot do

These are enforced by a script that runs before every tool call, not by instructions.

- **Read the exam.** Hidden checks live in `~/.mohit-stack/`, outside the repo. Only the exam-writer agent may open that folder or seal the checks. If the checks change after sealing, the run stops.
- **Mark its own work.** Only the fresh-reviewer agent may record a review. A pass and a review count only for exactly the code they were given, so any later change needs both again.
- **Lift its own limits.** Clearing the limits or the folder limit is a question for you. When nobody is there to answer, as in an automated run, the answer is no.
- **Decide it is ready.** `/mohit-stack:ship` runs a script with six yes or no answers: own branch, everything committed, checks passed, review cleared, no secrets, merges cleanly.

## Honest limits

- The guard reads commands as text. It stops accidents and shortcuts, but it is not a sandbox and a determined attacker can get around it. For automated runs, also run the checks in CI, where the builder has no access.
- The builder can still edit `.mstack/config.json`, which lists the project's own checks. You will see that in the diff. The hidden checks are the part it cannot touch.
- **Tested:** the scripts and the guard, by the suite in `tests/` (`npm test`). **Not yet tested:** the skills and agents in a full real build. Treat 0.1.x as a first version and tell us what breaks.
- The automated layer for GitHub (work queue, worker, outside checks) is in [`automation/`](automation/README.md). It is written but has not run yet.

## Files MStack keeps in your project

| Path | What |
| --- | --- |
| `.mstack/config.json` | The project's own checks, for example `{"checks": ["npm test"]}` |
| `.mstack/progress.md` | Where the build stands |
| `.mstack/lessons.md` | Lessons for the next build |
| `docs/decisions/`, `docs/plans/`, `docs/designs/` | Decision docs, plans and design options |
| `DESIGN.md` | The chosen look |

## Develop

```
git clone https://github.com/mohitmehar/mohit-stack
cd mohit-stack && npm test
claude --plugin-dir .
```

## Credits and license

MIT. Built on ideas from gstack and Superpowers: see [CREDITS.md](CREDITS.md).
