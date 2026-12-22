# Hand-over to testing: keycard-slim

Time: 2026-12-22T18:36:13+00:00
main: 4e39871

## Expected result
- The Key Card has two tabs, Clues and Routes. The Compare tab is gone, on desktop and phone.
- Shift-clicking a second country opens that country's Key Card, instead of a comparison.
- Long clue and route texts show their first sentence; More opens the rest and Less closes it. No fact is lost.
- Tooltips, the state line, the photo credit (still naming Plonk It and its licence) and the route notes are shorter.
- Look-alikes and a wrong Practice answer still compare. About and Study no longer mention the Key Card's Compare.

## Tests asked for
- Two tabs, arrow keys move between them; no Compare tab or picker in the card.
- Shift-click in the globe sets no comparison and opens the second country.
- For every country, each route text and each clue summary is still in the card word for word, open or folded.
- More works by mouse, keyboard and touch; the page never scrolls sideways; no script errors.
- The photo credit names Plonk It and links CC BY-NC-SA 4.0; Compare in Look-alikes still opens.

## Files to test (7)
- `docs/notes.md`
- `site/desktop/app.js`
- `site/desktop/compare.css`
- `site/desktop/keycard.css`
- `site/desktop/keycard.js`
- `site/desktop/study.js`
- `site/mobile/mobile.css`

## Development logs
- `Dev/logs/developer_2026-12-22_18-34-27.txt`
- `Dev/logs/developer_2026-12-22_18-36-12.txt`
