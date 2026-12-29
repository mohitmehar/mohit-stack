# Changelog

## 0.1.1 (30 December 2026)
`/autoplan` now starts with a grill step: up to seven questions that would change the plan, each with a recommended answer, asked before the plan is written. The answers are recorded in the plan, and the ones that hold for later builds are saved as lessons. Skipped for small changes; in an unattended run the recommended answers are used and marked as assumed.

Added `automation/`: the issue queue scheduler, the worker and gate workflows, and one-page role contracts. Not yet run on GitHub.

## 0.1.0 (27 December 2026)
First version: 16 skills, two agents (exam-writer and fresh-reviewer), the guard that runs before every tool call, and the scripts for checks, limits, the secret scan and the ship check.
