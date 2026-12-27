---
name: autoplan
description: Turn a decision doc or feature request into one build plan with options and trade-offs, for the owner to approve. Use for "plan this", "autoplan", "build plan". Not for a bug fix.
argument-hint: "[decision doc or request]"
---
# Autoplan: one plan, one approval

Step 2 of MStack. Nothing is built before the owner says yes to the plan.

A bug fix needs no plan: say so, write a failing test, fix it.

## 1. Read
The decision doc in `docs/decisions/` if there is one, `.mstack/lessons.md`, CLAUDE.md, `DESIGN.md`, and the code the work touches. Check every claim about the code against the code. If there is no decision doc and the idea is new, suggest `/mohit-stack:office-hours` first and carry on only if the person wants to.

## 2. Think it through once
One pass, in your own head, no subagents. Answer each in the plan:
- **Product:** Is this the right problem? What already solves part of it? What is the smallest version that does everything asked?
- **Engineering:** What can fail, and what happens then? What existing code is reused? For each new moving part, what simpler thing was rejected, and why? What will it cost to run each month?
- **Design** (only if people see it): What do they see first, and when it is empty, loading, broken, finished?
- **Security:** What data, secrets or access does this touch?

Do everything that was asked, tests included. Cut moving parts, never a requirement, a safety check or a test. Extras go in as choices, recommended off.

## 3. Write the plan
Write `docs/plans/YYYY-MM-DD-<short-name>.md` in plain words the owner can read on a phone:

```markdown
# <what this does>
## In short
## Before and after
## Decisions for the owner
<numbered: the choice, the options, your pick, why>
## Options and trade-offs
<at least two real ways to build it, what each costs, why this one>
## What is built, in order
<small steps, each one checkable>
## How we will know it works
<behaviour a check can test, written so someone who never sees the code could write the checks>
## What can't be undone
<"Nothing: why", or data lost, access widened, money spent, messages sent>
## What is still uncertain
```

"How we will know it works" feeds `/mohit-stack:hidden-checks`, so write behaviour, inputs and expected results, not file names.

## 4. One approval
Show the owner the decisions with your pick for each, in one message. Ask once. If something in "What can't be undone" is not "Nothing", say so in that message.

## Finish line
A plan file exists and the owner has answered. Then, in order: `/mohit-stack:three-designs` if there is a screen, `/mohit-stack:hidden-checks`, `/mohit-stack:build-steps`.
