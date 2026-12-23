# UI review: german-plate-notes (second review)

## Verdict
PASS. Compare and Look-alikes now name the German plate photo's real source, the link names and picture descriptions match, and nothing in this change blocks the task.

## Method
- Delegated read-only run (Impeccable critique and audit, inline, one reviewer), limited to what changed since the first review (`german-plate-notes_2026-12-23_03-33-32.md`). The Key Card was not reviewed again.
- Detector ran: 0 findings added, 0 fixed, 5 already on main.
- Text checks and pixel comparison ran on 16 screens: 0 new problems. Flagged: Look-alikes on the phone, light and dark, because the credit line is now three lines instead of two.
- Pictures opened: phone dark Look-alikes (task, main, changes), phone light Look-alikes (task), and the two supplied pictures of Germany and Austria compared in Look-alikes (desktop and phone, light). The light "main" and "changes" pictures were not opened.
- Also opened in a browser from the staged copy: Germany and Japan in the Globe's Compare (desktop light, phone dark). No script errors, no sideways scrolling, and the credit links to the photo's Wikimedia Commons page.
- Practice: the wording was read from the page, with test data that gave the plate to every country so it would come up. Question and answer both name Wikimedia Commons; ordinary photos still name Plonk It. The look of the plate in Practice was not checked by eye.
- Motion: this task adds no animation, transition or CSS.

## Blocking problems
None.

## First review's suggestions
- Fixed: the credit line in Compare (P2) and in Look-alikes (P2).
- Fixed: the picture description in Practice (P3).
- Fixed in the code: the link name in Look-alikes (P3). Germany has no number-plate pair there today, so it does not show yet.
- Still open, both optional (P3): on North Macedonia's Poles the "Greek lamps" part sits behind "More"; on the phone Germany's plate caption is cut short.

## Suggestions
- P3, phone, Look-alikes, `site/desktop/lookalikes.js` line 17: the credit stays fixed above the bottom buttons and now takes about 16 px more height, on every group, even ones without Germany. It is readable and covers nothing for good, since the list scrolls. If more of our own photos are added, show only the credits for the countries on screen, or the line will keep growing.

## Already on main
- The credit lines' grey text (`--muted`) is about 3.9:1 in light mode, under the 4.5:1 goal. The new words use the same style.
- Links in these credit lines use the browser's own blue, not the site's colours. The new link matches the one beside it and is readable in light and dark.
- The other items are in `checks.md` and `detector.md`.

## Evidence
`Test/ui-reviews/german-plate-notes_2026-12-23_03-40-39/`
