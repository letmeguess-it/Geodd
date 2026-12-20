# Hand-over to testing: study-desktop-layout

Time: 2026-12-20T08:16:46+00:00
main: 4049592

## Expected result
- Desktop Study tab has three panes. Left: "Meta learning order" at the top left (it does not scroll away), then
  Beginner, arrow down, Amateur, arrow down, Pro, stacked vertically, each listing its steps.
- Clicking a step opens it in the centre pane: its title, short points, example countries, Done and Next step.
- The right pane is exactly as wide as the Key Card; clicking a country opens its Key Card inside that pane.
- Less text: no intro paragraph, no "why" line, no "Next up" tag, no "Continue to" button.
- Phone layout unchanged.

## Tests asked for
- Desktop #study: .sd3 has three columns; the right column is 537px; .sd3-left h2 reads "Meta learning order".
- The three .sd3-lv sections are in Beginner, Amateur, Pro order, one above the other.
- Clicking a step button (data-pick) changes the centre title; scrolling the centre does not move the left title.
- Clicking a country chip opens #card.open and its left edge lines up with the right pane.
- Phone (data-ui=mobile) still renders the old .sd-stages layout.

## Files to test (2)
- `site/desktop/app.js`
- `site/index.html`

## Development logs
- `Dev/logs/claude_2026-12-20_08-09-58.txt`
- `Dev/logs/claude_2026-12-20_08-16-45.txt`
