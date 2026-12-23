---
name: web-design
description: Geodd's web design rulebook, made from "The Web Designer's Vocabulary" (17 chapters of design terms, usual ranges, a design sheet and a review checklist). Use when planning, designing, redesigning or design-reviewing a page or screen, or when turning vague feedback ("it looks cheap") into exact settings. The Web Designer agent follows it.
---

# Web design rulebook

This is the full text of the owner's PDF, "The Web Designer's Vocabulary" (23 December 2026), one file per chapter in
`reference/`, plus how to use it on Geodd. `workflow.md` at the root of dev-test wins over this skill.

## Which chapter to read (the one or two the job needs, never the whole guide)
| Job | Chapters |
|---|---|
| Start any design | `17-design-sheet-and-review-checklist.md` (the sheet), `03-goals-message-and-conversion.md`, `13-styles-and-moods.md` |
| A landing page | the row above, and `04-the-parts-of-a-landing-page.md`, `06-visual-hierarchy-and-composition.md` |
| Layout, spacing, corners, shadows | `05-layout-and-grid.md`, `09-space-shape-and-depth.md` |
| Text and colour | `07-typography.md`, `08-colour.md`, `14-words-on-the-page.md` |
| Pictures, icons, 3D | `10-images-icons-and-3d.md` |
| Buttons, tabs, menus, states | `11-components-and-states.md` |
| Animation and interaction | `12-motion-and-interaction.md` |
| Phones, access, speed | `15-screens-accessibility-and-speed.md` |
| The owner says how something feels | `16-feedback-from-vague-to-precise.md` |
| Any review | `17-design-sheet-and-review-checklist.md` (the checklist), then the chapter behind each finding |
| The process, the units | `02-how-a-senior-designer-works.md`, `01-how-to-use-this-guide.md` |

## Rules
0. **Decide, don't ask, and make one design, not three.** Take the smaller decisions yourself and say which in one line.
   Several directions only when the owner asks for options. Keep the design sheet under 20 lines.
1. **Sheet first.** No design starts without the chapter 17 design sheet filled in. Every answer comes from the owner's
   words, the page's real content or a stated reason. Mark your own guesses "my suggestion".
2. **Name it and number it.** Every design decision and every finding uses the vocabulary's word and an exact value:
   "headline 72 px, tracking −0.03em", never "bigger and nicer".
3. **One goal, one main action, one focal point per screen, one memorable idea** (chapters 3 and 6).
4. **Ranges are starting points.** Leaving a usual range is allowed with a one-line reason. Numbers marked ★ come from a
   published standard and are the limit for anything new. Exceptions the style guide already lists, or things already on
   `main`, are reported as suggestions.
5. **Every state and size.** Hover, focus, pressed, loading, disabled and error where they apply (chapter 11), at 360,
   390, 768, 1366 and 1920 px, a phone on its side, light and dark, and with reduced motion.
6. **Not a template.** Check the design against "Signs of a template look" (chapter 13) and change what matches.
7. **No drawn metas.** Never draw or illustrate number plates, bollards, poles, road lines or signs, and no characters or
   mascots. Clues are shown as the site's own photos or as words (owner, 23 December 2026).
8. **No tricks and nothing invented:** no dark patterns, no made-up quotes, numbers or users.

## When two rules differ on Geodd
1. The owner's own words.
2. `workflow.md`: no new framework, build step, outside server or web font; works offline.
3. The style-guide skill (`.claude/skills/style-guide/`): the values Geodd uses today.
4. This rulebook, for everything the first three leave open.

For a page the owner asked to redesign, the design may propose values the style guide does not list. List each one in the
design sheet and the hand-over; only the lead adds it to the style guide, in the same task (workflow.md Rule 15).

## Sources of the ★ numbers (read 23 December 2026)
web.dev (Core Web Vitals thresholds), W3C (What's New in WCAG 2.2), Nielsen Norman Group (Scrolling and Attention;
Animation Duration), StatCounter (screen sizes, November 2026). The contrast, zoom, pause and flashing limits are
long-standing WCAG rules, and the 44 and 48 px tap sizes Apple's and Google's advice; these, and the "laws" in chapter
3, were written from general knowledge and not looked up again.
