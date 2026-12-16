# Hand-over to testing: phone-layout-3

Time: 2026-12-16T16:38:39+00:00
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
- Not included: tapping a Compare photo to enlarge it (photos still open their Plonk It page, as before).

## Tests asked for
- Key Card facts: three cells on one line, equal height, at most 32px; Drives and Call joined; language cell inside the card
  (Japan, India with a language dropdown, Mongolia), upright and sideways.
- Compare: full screen; Differs · n / All · m switch starts on Differs; same rows hidden with a fold line; title row and
  names pinned after scrolling; All shows every row and hides the fold line; the fold line brings the rows back.
- Desktop Compare unchanged.

## Files to test (4)
- `site/desktop/app.js`
- `site/index.html`
- `site/mobile/keycard.js`
- `site/mobile/mobile.css`

## Development logs
- `Dev/logs/developer_2026-12-16_16-38-38.txt`
