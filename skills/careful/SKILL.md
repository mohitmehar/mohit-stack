---
name: careful
description: Show what the safety guard asks about or refuses, and what is switched on for this project. Run by the person.
disable-model-invocation: true
---
# Careful: ask before anything destructive

In MStack this is always on. Before every command the guard checks for actions that are hard to undo.

**Asked first:** deleting a folder, throwing away uncommitted work, force pushing, pushing straight to main, dropping or emptying a database table, running a script straight from the internet, publishing a package, a production deploy, changing live infrastructure, merging a pull request.

**Always refused:** deleting the home or root folder, formatting or overwriting a disk.

**When nobody is there to answer** (an automated run, or a mode that skips questions) every "asked first" becomes a refusal, and the work is left for the person.

The guard reads commands as text. It stops accidents and shortcuts. It is not a sandbox and will not stop someone determined to get around it.

Show the current state:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" status
```
