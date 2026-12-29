---
name: autoplan
description: Turn a decision doc or feature request into one build plan with options and trade-offs, for the owner to approve. Asks the few questions that would change the plan first. Use for "plan this", "autoplan", "build plan", "grill me on this". Not for a bug fix.
argument-hint: "[decision doc or request]"
---
# Autoplan: settle the questions, then one plan, one approval

Step 2 of MStack. Nothing is built before the owner says yes to the plan. The plan is what the hidden checks are written from, so a gap in the plan becomes a gap in the exam. Close the gaps before writing it.

A bug fix needs no plan: say so, write a failing test, fix it.

## 1. Read
The decision doc in `docs/decisions/` if there is one, `.mstack/lessons.md`, CLAUDE.md, `DESIGN.md`, and the code the work touches. Check every claim about the code against the code. If there is no decision doc and the idea is new, suggest `/mohit-stack:office-hours` first and carry on only if the person wants to.

## 2. Grill: settle what would change the plan
After reading, list what the request leaves open. Keep a question only if a different answer would give a different plan: what is in and out, who uses it, what it must do when something fails, what it may spend, touch or send. Drop every question that the decision doc, `.mstack/lessons.md`, CLAUDE.md or the code already answers. Never ask the owner what a file can tell you.

Then ask, in one message:
- At most seven questions, numbered, the one that changes the plan most first.
- Each with your recommended answer and one line on why.
- End with: "Reply with the numbers you want changed, or 'go with your picks'."

If an answer opens a new question that changes the plan, ask one more round, and stop there. Anything still open after two rounds goes into "What is still uncertain" with the assumption you made.

Skip this step and say so in one line when nothing open would change the plan, or when the change is small: one behaviour, no new moving part, nothing that can't be undone.

When no one is there to answer (a scheduled or automated run), do not wait. Take your recommended answers, mark each one "assumed" in the plan, and put them at the top of "Decisions for the owner".

An answer that will hold for the next build too ("we never store card details", "phone first") is a lesson. Save it in the owner's words with `/mohit-stack:learn`, so the next plan does not ask it again.

## 3. Think it through once
One pass, in your own head, no subagents, with the settled answers as fixed. Answer each in the plan:
- **Product:** Is this the right problem? What already solves part of it? What is the smallest version that does everything asked?
- **Engineering:** What can fail, and what happens then? What existing code is reused? For each new moving part, what simpler thing was rejected, and why? What will it cost to run each month?
- **Design** (only if people see it): What do they see first, and when it is empty, loading, broken, finished?
- **Security:** What data, secrets or access does this touch?

Do everything that was asked, tests included. Cut moving parts, never a requirement, a safety check or a test. Extras go in as choices, recommended off.

## 4. Write the plan
Write `docs/plans/YYYY-MM-DD-<short-name>.md` in plain words the owner can read on a phone:

```markdown
# <what this does>
## In short
## Before and after
## Settled with the owner
<each question from the grill, the answer, and "owner" or "assumed">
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

## 5. One approval
Show the owner the decisions with your pick for each, in one message. Ask once. Do not ask again what the grill settled; list only the answers marked "assumed" and the decisions that came up while planning. If something in "What can't be undone" is not "Nothing", say so in that message.

## Finish line
A plan file exists and the owner has answered. Then, in order: `/mohit-stack:three-designs` if there is a screen, `/mohit-stack:hidden-checks`, `/mohit-stack:build-steps`.
