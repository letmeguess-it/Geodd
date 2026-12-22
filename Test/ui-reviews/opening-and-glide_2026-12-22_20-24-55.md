# UI review: opening-and-glide

## Verdict
**PASS.** The opening looks finished on a computer, a phone and a phone held sideways, in light and dark. It lands on the real globe with no visible jump. The task adds no serious problem.

## Method
- Delegated, read-only run of Impeccable's critique and audit, plus the style guide. This is a design change made by the lead, who also updated the style guide.
- The detector, the text checks and the pixel comparison all ran. Flagged screens: Globe on computer and phone, light and dark. I opened their task, main and difference pictures. No other screen changed.
- Those pictures use Reduce motion, which skips the opening. I took extra stills without it: 1440x900, 390x844 and 844x390, each light and dark, from the first second until just after it leaves.
- I also checked that a key press during the opening works (it leaves, and the next Tab shows a clear focus outline on the site) and that a link to Study skips the opening. No script errors in either check or in the stills.
- Not verified: how smooth it is, because this machine has no graphics chip. The pin drop, wheel and zoom glide were judged from the code only.

## Checks explained
- `checks.md`: 0 new problems.
- `detector.md`: 2 warnings, both false positives. It compares the opening's pale text with the light page colour (1.1:1 and 1.4:1), but the text sits on the opening's own night sky `#04070f`. Measured there: 17.9:1 for the name and 13.8:1 for the line.
- Globe pictures: imagery tiles are missing in both the task's and main's, so land shows cream in both. On the phone the globe now starts larger and nothing overlaps it. On the computer it starts at 2% zoom instead of 12%. Both match the new arrival in the code.

## Blocking problems
None.

## Suggestions (not blocking)
- P2, computer, light mode: about halfway through the pull-back the name "Geodd" nearly disappears for a moment (pale grey on light blue). Start its colour change earlier in `site/shared/opening/opening.css` (`#opening.go .op-t`, colour delay now 35% of the pull-back). Dark mode is fine.
- P2, all screens: the first visit waits at least 2.5 s plus the 1.9 s pull-back, and nothing says a click or key hurries it. Add a small quiet hint, or shorten the 2.5 s (`MIN` in `opening.js`).
- P3, phone upright: the sun itself was not in any still, only its glow on the edge.
- P3, all screens: the "street" words are mostly readable only during the pull-back, for about a second, so many visitors will miss them.
- P3, style guide: it gives 1.9 s for the opening but does not mention the 2.5 s wait before it.

## Already on main
25 text-check items (small grey `--muted` text at 3.9 to 4.3:1, one 18 px checkbox) and 5 detector items. None come from this task.

## Evidence
`Test/ui-reviews/opening-and-glide_2026-12-22_20-24-55/` (in `task/`, `S1` to `S4` and `N` are the opening stills; pictures are not committed).
