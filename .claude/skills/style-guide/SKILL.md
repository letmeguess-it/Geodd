---
name: style-guide
description: Geodd's shared look (colours, fonts, text sizes, spacing, corners, buttons, motion, contrast). Read it before changing anything under site/ that people see, and when reviewing a UI change. One copy for every helper; only the lead changes it.
---

# Geodd style guide (one copy, read by every helper)

The ruleset is `workflow.md` at the root of dev-test; where this skill and it differ, `workflow.md` wins.

**Who may change what.** Every helper uses what this page lists, without asking. A brand-new colour, text size,
button style or animation is a lead job (workflow.md Rule 15): the lead adds it to the shared styles and to this
page in the same task, so the two never drift apart. A helper that needs one says so in its hand-over instead of
inventing it. That includes the Web Designer (Rule 15A): in a redesign it proposes new values, and the lead adds them here.

Where the values live today: the `:root` block at the top of the `<style>` in `site/index.html` (after the file
split, the shared stylesheet; this page names the variables, so it stays right when the file moves). Phone-only rules
live in `site/mobile/mobile.css`, scoped to `[data-ui="mobile"]`.

## Colours: always the variables, never a typed hex code
| Variable | Light | Dark | Use |
|---|---|---|---|
| `--surface` / `--surface-2` / `--surface-3` | `#fcfcfb` / `#f3f2ee` / `#e9e7e1` | `#1a1a19` / `#232322` / `#2d2c2a` | page, raised panels and hover, pressed |
| `--line` / `--line-2` | `#dedcd5` / `#c9c7bf` | `#383734` / `#4a4944` | borders; `--line-2` for controls |
| `--text` / `--text-2` / `--muted` | `#0b0b0b` / `#52514e` / `#7a7972` | `#f0efec` / `#c3c2b7` / `#97968d` | main text, secondary text, counters and hints |
| `--s1` / `--s2` | `#2a78d6` / `#eb6834` | `#3987e5` / `#d95926` | the two highlight colours (selection, links, the two sides in a comparison) |
| `--ok` / `--bad` | `#1f8a4c` / `#c33a32` | same | right/done and wrong: the only green and red |
| `--brand` | `#e8323b` | same | only the link to the official GeoGuessr game |
| `--focus` | `#0b0b0b` | `#f0efec` | focus outline |
| `--pop`, `--shadow` | | | pop-ups and their shadow |
| `--sea`, `--ctx` | | | map sea and countries outside the selection |

- Each view has its own icon colour (`--ic` on `.tab`): globe blue, study amber, look-alikes pink, practice red.
  Use it for that view's round icon, at 15% with `color-mix(in srgb, var(--ic) 15%, transparent)`, and for the open view's
  pill in the desktop top bar and the phone's bottom tabs: `color-mix(in srgb, var(--ic) 72%, var(--text))` with `--surface` text (4.5:1 in both themes).
- Tints: mix a variable with `color-mix(in srgb, var(--s1) N%, var(--surface))`; do not invent new colours.
- Dark mode comes free when only variables are used. Any typed colour must also get a dark value, and needs the lead.
- No gradients on text or bars, and no purple or violet accents (the UI review's detector flags them as "AI colour palette").

## Type
- Fonts: `var(--sans)` for everything; `var(--serif)` only for the title (`h1`) and big headings. Never add a web font
  (the site must work offline and loads no outside fonts).
- Sizes, only these steps: `--fs-xs` .8rem (short UPPERCASE labels and counters only), `--fs-sm` .86rem (normal small
  text starts here), `--fs-md` .93rem, `--fs-base` 1rem, `--fs-lg` 1.15rem, `--fs-xl` 1.4rem. Nothing under 11 px.
- Base: 14 px, line height 1.4. Weights 400, 500 (tabs), 600 (selected or headings); 700 rarely.
- Numbers in lists and counters: `font-variant-numeric: tabular-nums`.

## Spacing and corners
- Gaps and padding on a 2 px grid, mostly 4, 6, 8, 10, 12 px; panels 10 to 12 px inside.
- Screen edges: everything that touches the side of a view starts and ends on one line, 12px from the edge on desktop
  (top bar, panels, Key Card, map buttons) and 10px on the phone.
- Corners, one shape per kind of item, the same on every screen:
  - circle (`50%`): buttons that hold only an icon (close, zoom, layers, filter, About, sign-in), all the same size within a group;
  - pill (`999px`): small choices, tags and labels (chips, clue types, counts, search box, sliders, switches);
  - `--r-md` 9px: buttons with words, photos, rows in a menu or list, and boxes inside a panel;
  - `--r-lg` 12px: panels, cards, menus, lists, pop-ups, tooltips; a two-part switch is 12px outside and 9px inside;
  - `--r-xl` 16px: only the top of a sheet that slides up on the phone;
  - `--r-sm` 6px: tick boxes, number keys and tiny fields; `--r-xs` 3px: flags, colour squares, thin bars.
  The one exception: the phone Key Card's Drives / Call / Language boxes hold two lines, so they are 9px, not pills.

- No drawn or illustrated clues (number plates, bollards, poles, road lines, signs), anywhere: photos or words only (owner,
  23 December 2026). Two drawings are kept: the small car that shows the driving side in a comparison, and the landing page's number plate.

## Controls
- Button (`.btn`): 1px `--line-2` border, `--surface` background, `--r-md` corners, 7px 14px padding, at least 38 px
  tall (34 px in tight rows), `--fs-sm`.
- Icon button (`.ib`): 28 x 28 px on desktop. On the phone every tap target is at least 24 x 24 px, 44 px for the main
  ones (bottom tabs, sheet handle).
- Chip (`.chip`): pill, `--surface-2` background, `--line` border, `--fs-sm`, at least 32 px tall when it can be tapped.
- Pressed or selected: `aria-pressed` / `aria-selected="true"` with `--surface-2`/`--surface-3` and a `--s1` marker,
  never colour alone.
- Every control has a name (its text, or `aria-label`), works with the keyboard, and shows
  `outline: 2px solid var(--focus); outline-offset: 2px` on `:focus-visible`.

## Motion
- "Expand Pill" (desktop top bar, `.tabs`; upright phone's bottom tabs, `.mnav`): the open view grows into a pill with its name while the last one closes, 0.4 s
  `cubic-bezier(.2,.8,.2,1)`; the group keeps one width. The only longer motion, and only in these two.
- Short and calm: 0.15 to 0.26 s. Easing `ease` or `cubic-bezier(.2,.8,.2,1)`. No bounce or elastic overshoot,
  no endless animation on controls or text.
- Animate `transform` and `opacity`, not layout sizes, where possible.
- Every animation and transition has a `@media (prefers-reduced-motion: reduce)` rule that turns it off.

- One exception, the landing page (`site/shared/opening/`, 23 Dec): the name is pressed into a number plate once (1.4 s), the page changes
  country twice by itself in five seconds and then rests; after that only the visitor moves it (drag, arrow keys, the row of domains).
  "Open the Globe" is one 1.35 s flight. Reduce motion: plain swaps, a plain change of page. Used there only: the system's monospace
  (`--op-mono`), white text on a country's flag toned dark enough for 4.5:1 in light and dark, one white button (`#fff`, text
  `#15181b`, 8 px corners, a 2 px inner line), night `#0b1326` behind the Globe picture; below the first screen the usual colour tokens.
  The number plate is the one drawn clue the owner allows, there only; the photos beside it come from plonkit.net with their credit.
- The map camera moves only through `glide()` / `goTo()` in `map.js` (a spring with no overshoot); never call `easeTo` for a new control.

## Contrast and text
- Text at least 4.5:1 against its background (3:1 for 24 px or 18.66 px bold and up), in light and dark.
  `--muted` measures about 3.9:1 on `--surface` and `--surface-2`, under AA: keep it for counters and hints next to
  stronger text, and use `--text-2` for any new sentence. (The UI review lists today's `--muted` text as "already on
  main"; it does not block a task.)
- Keep text short: a line or two per block; longer facts go in a tooltip or a fold-out (`<details>`).
- Text that comes from data is escaped before it goes into HTML.

## How the UI review uses this page
The reviewer checks a change against this page: a typed colour, a new size or corner, a bouncing or endless animation,
or a missing reduced-motion rule is a finding. A brand-new style that this page does not list fails the review unless
the task is the lead's and updates this page too.
