---
name: freeze
description: Limit edits to one folder for the rest of the work. Run by the person, for "only touch this folder".
disable-model-invocation: true
argument-hint: "<folder>"
---
# Freeze: edits only inside one folder

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" freeze "$ARGUMENTS"
```

From now on, edits outside that folder are refused. Reading is still allowed everywhere, and the builder's own notes in `.mstack/` can still be written. The limit lasts until the person runs `/mohit-stack:unfreeze`.

If no folder was given, ask which one.
