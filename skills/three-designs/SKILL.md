---
name: three-designs
description: Make three different looks for a screen from three different references, so the owner picks one. Use before building any user-facing screen, or for "three designs", "design options".
argument-hint: "[screen or plan]"
---
# Three designs: the owner picks

Our tests showed that one design pass gives nearly the same screen with or without a design skill. A look that stands out comes from several different directions and a person choosing. This skill makes the directions. It never picks.

## Steps
1. Read the plan, `DESIGN.md` if it exists, and any screens already in the app.
2. Choose three references that differ in kind, not in colour. For example: a dense professional tool, an editorial page, a playful consumer app. Name each reference and say in one line what you take from it. If the owner named a taste or a product they like, one direction follows it.
3. Build each direction as one self-contained HTML file in `docs/designs/<name>/a.html`, `b.html`, `c.html`, using the real content from the plan, not filler text. Include the empty state and one error state in each.
4. Open each one and look at it. With a browser tool, take a screenshot of each. Fix anything broken before showing them.
5. Show the three side by side with one line each: what it is good at and what it costs.

## Judgement
The three must be different enough that the owner can tell them apart at a glance. If two look alike, replace one. Layout, type and density should change, not just the palette.

## Stops
The owner chooses. Do not recommend unless asked. Mixing is allowed: "A's layout with C's type".

## Finish line
The chosen direction is written into `DESIGN.md` (type, colour, spacing, the layout rule, one do and one don't) and the plan links to the chosen file. Then `/mohit-stack:hidden-checks`.
