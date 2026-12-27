---
name: limits
description: Cap the time and the number of failed repairs for a build, enforced outside the agent. Use for "set limits", "how much is left", or at the start of a long build.
argument-hint: "[start|show|clear] [--minutes N] [--repairs N]"
---
# Limits: caps the builder cannot lift

An agent that keeps trying the same fix wastes money and makes the code worse. The limits are kept outside the repo and enforced by the guard before every tool call.

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" limits start --minutes 120 --repairs 3   # begin
node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" limits show                              # what is used
node "${CLAUDE_PLUGIN_ROOT}/scripts/stack.mjs" limits clear                             # the person only
```

- **Time:** when the minutes are used up, every tool call is refused except reading, saving `.mstack/progress.md`, and asking the person.
- **Repairs:** the first failed check is not a repair. After three failed repairs in a row, work stops the same way. A passing check resets the count.
- **Spend:** in an automated run the money cap is set on the run itself (`--max-budget-usd` and the scheduler's daily cap), because a session cannot be trusted to count its own spend.

When a limit is reached: save where you are in `.mstack/progress.md`, then tell the person what is blocking, what you tried, and what you would try next. Do not look for a way around it. Starting the limits again while they are running is refused, and clearing them needs the person's yes.
