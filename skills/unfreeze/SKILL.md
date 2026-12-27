---
name: unfreeze
description: Lift the folder limit set by freeze. Run by the person.
disable-model-invocation: true
---
# Unfreeze: allow edits everywhere again

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" unfreeze
```

The guard asks the person to confirm, because this loosens a rule. In an automated run it is refused.
