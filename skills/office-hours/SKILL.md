---
name: office-hours
description: Stress-test an idea before anything is built. Use for "is this worth building", "stress test this idea", or a new product or feature idea with no decision doc yet.
argument-hint: "[the idea]"
---
# Office hours: is this worth building?

Step 1 of MStack. The output is a decision doc. No code, no scaffold and no plan come out of this skill. "Don't build this" is a good result when the evidence says so.

## Start
Read what exists first: `docs/decisions/`, `.mstack/lessons.md`, the README and, if there is code, the part the idea touches. Do not ask what the files already answer.

## The evidence questions
Ask them one at a time. Each question needs an answer with evidence, not a feeling. When the answer is a guess, write it down as a guess.

1. **Who has this problem, by name?** A person or a named group you could message today. "Everyone" and "users" are not answers.
2. **What do they do about it now, and what does that cost them?** Time, money, mistakes. A problem nobody works around is usually not painful enough.
3. **What have they already done that shows they want it?** Paid, asked twice, built a workaround. Words of interest do not count.
4. **What is the smallest version one of them would use this week?** One screen or one command, not a platform.
5. **Why will this be noticeably better than what exists?** Search for existing tools before answering, and name the closest two.
6. **What would make this a waste of a month?** The single assumption that, if wrong, kills it.

For a personal tool, learning project or open source utility, questions 1 to 3 are about the builder: say so and keep going.

## Stress test the approach
Before writing the doc, argue against the idea once, honestly:
- State the strongest reason not to build it.
- Name what is already good enough.
- Give two other ways to get the same outcome, one of them with no new code.

## Stops
Stop and ask the person when an answer needs a fact only they have. Never invent a user, a number or a quote.

## Finish line
Write `docs/decisions/YYYY-MM-DD-<short-name>.md`:

```markdown
# <idea in one line>
Verdict: build | build smaller | don't build | find out first
## The problem and who has it
## Evidence (what we know, what we are guessing)
## The smallest useful version
## Options considered
## The assumption that could sink it, and how to test it cheaply
## Open questions for the owner
```

End by telling the person the verdict in two sentences and the one question they should answer next. If the verdict is build, the next step is `/mohit-stack:autoplan`.
