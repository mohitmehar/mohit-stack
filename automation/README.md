# MStack automation (optional)

The skill set works by itself. This folder adds the unattended layer for a project on GitHub: a work queue, one worker per job, and checks that run outside the agent.

**Status: written, not yet run.** The queue logic and the diff guard are covered by tests. The three workflows have never run on GitHub, because that needs an Anthropic key in the repository. Treat them as a first draft.

## How one job runs

1. You open an issue that names an approved plan in `docs/plans/`, and label it `mstack:ready`. Add `risk:reversible` only if a revert fully undoes it.
2. Every 30 minutes the **scheduler** picks the oldest ready issue. It takes only issues opened by the owner or a collaborator, runs one job at a time, and stops at the daily cap.
3. The **worker** runs one Claude Code session on its own branch with the MStack skills, under a spend cap. With nobody present, every risky command is refused.
4. A script decides whether the work is ready. If yes, the worker opens a pull request. If no, the issue gets `mstack:needs-decision` and a comment with where it stopped. That label is your decision inbox.
5. The **gates** run on the pull request from the base branch's rules: the project's checks, a secret scan, and a guard that fails any automated branch touching the gates, the check list or this folder.
6. You merge. Nothing merges by itself.

## Set it up in a project

1. Copy `automation/` into the project, and copy `automation/workflows/*.yml` into `.github/workflows/`.
2. Create `.mstack/config.json` on the main branch, for example `{"checks": ["npm test"]}`.
3. Add the repository secret `ANTHROPIC_API_KEY`.
4. Optional repository variables: `MSTACK_DAILY_JOBS` (default 3) and `MSTACK_JOB_BUDGET_USD` (default 10).
5. Create the labels `mstack:ready`, `mstack:running`, `mstack:needs-decision`, `mstack:done`, `risk:reversible`, `risk:irreversible`.
6. In the repository settings, protect the main branch and require the `gates` check.

## Not built yet

- A second model reviewing irreversible changes blind. For now every job not marked `risk:reversible` waits for you.
- A browser check on a preview deploy.
- A daily digest. The `mstack:needs-decision` label is the inbox for now.
- A test bench that compares each role with a plain prompt.

## Roles

`contracts/` holds one page per role: what it owns, reads and produces, what it must never do, and what it hands to you.
