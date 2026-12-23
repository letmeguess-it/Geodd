---
name: web-design
description: Geodd's web design rulebook, the owner's two-page chart plus half a page of additions. Use when planning, designing, redesigning or design-reviewing a page or screen, or when turning vague feedback ("it looks cheap") into exact settings. The Web Designer agent follows it.
---

# Web design rulebook

**Read `chart.md`** (the owner's two-page chart), only the section the task needs, plus the additions below. That is the whole
rulebook. `reference/` holds the long guide, "The Web Designer's Vocabulary" (17 chapters): do not open it unless the
owner asks for it or names a term the chart does not have. `workflow.md` at the root of dev-test wins over this skill.

## Additions the chart does not have
**Moods to settings**
| Mood | Type | Colour | Space and shape | Motion |
|---|---|---|---|---|
| Calm | light, roomy lines | low chroma, close hues | large space, soft corners | slow fades, 300 to 500 ms |
| Premium | few sizes, tight large headline | dark or off-white, one accent | very large space, thin lines | smooth strong ease-out, no bounce |
| Playful | rounded, heavy | bright, 3 or more hues | big corners, tilted items | springs, a little overshoot |
| Technical | sans with mono details | cool neutrals, one sharp accent | dense, small corners | fast, 100 to 200 ms |
| Bold | huge, 800 or more | high contrast, flat | full-bleed blocks | quick, large moves |
| Trustworthy | plain sans or classic serif | blue or neutral | even, aligned | almost none |
| Adventurous | expressive headings | deep natural colours, warm light | overlap, full-bleed | travel, depth, camera moves |
| Warm | humanist sans, soft serif | warm neutrals | rounded, textured | gentle ease-in-out |

**More feedback words:** old: softer shadows, 17 px text, wider container. Childish: lower chroma, fewer hues, smaller corners, no
overshoot. Cold: tinted neutrals, softer corners. Heavy: lighter weights, more background. Pops too much: accent on
actions only, a third less chroma. Doesn't pop: quieten the neighbours first. Jerky: move only transform and opacity.
Feels off: snap to the grid and the spacing and type scales.

**Motion:** showpiece 600 to 1500 ms, once per visit, skippable; springs for things people drag or interrupt, able to turn back
half way; stagger 30 to 80 ms; entrance travel 8 to 24 px; hover scale at most 1.05; never flash more than 3 times a second.

**Words:** subheading 10 to 25 words, button 1 to 4, section heading 2 to 8, paragraph 1 to 3 sentences. Avoid seamless, powerful,
revolutionary, unlock, elevate, next-level, cutting-edge, all-in-one.

**Signs of a template look:** purple-to-blue gradients, three identical cards in a row, a tiny label over every heading, an icon in
a tinted square on each card, everything centred, every section fading up, headlines that could sell any product.

## Rules
1. **Decide, don't ask.** Take the smaller decisions yourself, say which in one line, and carry on.
2. **One design, not three.** Make one direction properly. More only when the owner asks for options.
3. **Name it and number it:** the chart's word and an exact value, never "bigger and nicer".
4. **Ranges are starting points;** leaving one needs a one-line reason. Contrast, tap size, focus, zoom, pause and Core Web Vitals are
   the limit for anything new. Exceptions the style guide lists, or things already on `main`, are only suggestions.
5. **Nothing invented:** no dark patterns, no made-up quotes, numbers or users.

## When two rules differ on Geodd
1. The owner's own words.
2. `workflow.md`: no new framework, build step, outside server or web font; works offline.
3. The style-guide skill (`.claude/skills/style-guide/`): the values Geodd uses today.
4. This rulebook, for everything the first three leave open.

For a page the owner asked to redesign, the design may propose values the style guide does not list. List each one in
the hand-over; only the lead adds it to the style guide, in the same task (workflow.md Rule 15).
