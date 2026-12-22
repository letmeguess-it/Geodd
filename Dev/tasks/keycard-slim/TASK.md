# keycard-slim

Idea: Key Card: remove the Compare tab and Shift-click, and shorten its text
Started: 2026-12-22T18:33:11+00:00
main at start: 4e39871

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: n/a
- [x] 2. Middle: n/a (map.js still sends a Shift-click to pick(), which now just opens the country; the Map helper is working in that file)
- [x] 3. Frontend: site/desktop (keycard.js, keycard.css, compare.css, app.js, study.js), site/mobile/mobile.css, docs/notes.md

Mark a layer "n/a" if the task does not touch it.

Design change: yes
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

## Expected result (what the owner should see)
- The Key Card has two tabs, Clues and Routes. The Compare tab is gone, on desktop and phone.
- Shift-clicking a second country opens that country's Key Card, instead of a comparison.
- Long clue and route texts show their first sentence; More opens the rest and Less closes it. No fact is lost.
- Tooltips, the state line, the photo credit (still naming Plonk It and its licence) and the route notes are shorter.
- Look-alikes and a wrong Practice answer still compare. About and Study no longer mention the Key Card's Compare.

## Task-specific tests the Tester should add
- Two tabs, arrow keys move between them; no Compare tab or picker in the card.
- Shift-click in the globe sets no comparison and opens the second country.
- For every country, each route text and each clue summary is still in the card word for word, open or folded.
- More works by mouse, keyboard and touch; the page never scrolls sideways; no script errors.
- The photo credit names Plonk It and links CC BY-NC-SA 4.0; Compare in Look-alikes still opens.
