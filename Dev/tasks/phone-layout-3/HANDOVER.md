# Hand-over to testing: phone-layout-3

Time: 2026-12-16T16:52:38+00:00
main: 808d57b

## Expected result
Step 3 of the phone layout plan, plus a fix the owner asked for on the step 2 Key Card:
- Key Card (phones): the three facts are ONE slim row, 30px high like the old pills. Drives and Call share one tile split by a
  thin divider (small caption, then the value); Language is the tile beside it (no caption: it needs the room). Peek is shorter again.
- Compare (phones): full screen above the tab bar; a "Differs · n | All · m" switch; the title row and the two country names stay
  pinned while the rows scroll; it opens on the differences, and the rows that are the same fold into one line ("8 rows are the
  same · show them"); the look-alike note is three lines with tap for all; photos are smaller; the rows slide in one after another
  the first time (not on later redraws); all motion off under "reduce motion".
- Phone sideways: the switch sits in the title row, only 52px stay pinned, photos 120px high.
- Desktop and tablets unchanged (old "Differences only" chip, nothing folded).
- Key Card type (phones): only three sizes: title 19.6px, text 13px, small labels 11.2px (the Plonk It chips and counts were 12px bold capitals, which looked big).
- Photos (phones/touch): no photo carries a link address, so a long press only shows the enlarged tooltip (no link menu); a short tap opens the Plonk It page. Mouse devices keep links and hover.
- Practice: no photo is a link (questions, answers, look-alike photos); a small credit line sits under each photo.
- Not included: tapping a Compare photo to enlarge it (photos still open their Plonk It page, as before).

## Tests asked for
- Key Card facts: three cells on one line, equal height, at most 32px; Drives and Call joined; language cell inside the card
  (Japan, India with a language dropdown, Mongolia), upright and sideways.
- Compare: full screen; Differs · n / All · m switch starts on Differs; same rows hidden with a fold line; title row and
  names pinned after scrolling; All shows every row and hides the fold line; the fold line brings the rows back.
- Desktop Compare unchanged.
- Photos: Key Card and Compare photos have no href on touch, long press shows the tip and opens nothing, tap opens the page; desktop keeps links; Practice has no photo links and has credit lines; Key Card text sizes limited to 11.2/13px.

## Files to test (5)
- `site/desktop/app.js`
- `site/desktop/play.js`
- `site/index.html`
- `site/mobile/keycard.js`
- `site/mobile/mobile.css`

## Development logs
- `Dev/logs/developer_2026-12-16_16-38-38.txt`
- `Dev/logs/developer_2026-12-16_16-52-37.txt`
