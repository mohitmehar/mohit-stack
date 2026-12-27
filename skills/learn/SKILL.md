---
name: learn
description: Save a lesson from this build into the repo so the next build starts with it. Use for "remember this", "save that lesson", "what did we learn", or at the end of a build.
argument-hint: "[the lesson]"
---
# Learn: keep the lesson in the repo

Step 9 of MStack. Lessons live in `.mstack/lessons.md`, a file in the repo, so they reach every machine and every automated run. Planning and building skills read it before they start.

## Saving a lesson
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" learn "<the lesson in one sentence>"
```

A lesson worth saving is specific to this project and would change what the next build does: "Dates from the bank feed arrive as text in day-month order", not "test more carefully". Save:
- what the person corrected or stated, in their words;
- a mistake a check or the reviewer caught, with what to do instead.

Lessons the person stated stay. Your own observations are saved only after the person confirms them, so ask: "Save this as a lesson?"

## At the end of a build
List what the hidden checks and the reviewer caught. For each, ask whether a permanent test should cover it. A lesson that can be a test should become one, because a test is checked every time and a note is only read.

## Reading
Before planning or building, read `.mstack/lessons.md` and say which lessons apply. If a lesson is out of date, tell the person instead of following it.
