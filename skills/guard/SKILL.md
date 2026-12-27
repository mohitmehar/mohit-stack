---
name: guard
description: Switch on every protection at once for a piece of work, one folder to edit plus time and repair limits. Run by the person.
disable-model-invocation: true
argument-hint: "<folder> [minutes]"
---
# Guard: every protection on

These are fixed rules enforced by a script before each tool call, not instructions the builder could forget.

1. Limit edits to the folder given (ask if none was given):
   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" freeze "<folder>"
   ```
2. Start the limits, 120 minutes and three repairs unless the person gave other numbers:
   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" limits start --minutes 120 --repairs 3
   ```
3. Show the result:
   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" status
   ```

The check for risky commands is always on (see `/mohit-stack:careful`). Only the person can lift the folder limit or the other limits.
