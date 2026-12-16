# Hand-over to testing: phone-search-zoom

Time: 2026-12-16T18:52:29+00:00
main: 36b76db

## Expected result
- iPhone: tapping the search circle (or any field or dropdown) no longer zooms the page in, so nothing is left zoomed after closing it. Cause: fields smaller than 16px make iPhone Safari zoom in on focus. Phone fields are now 16px. Desktop and tablets unchanged.

## Tests asked for
- Phone: search, Practice, Look-alikes and Key Card fields are at least 16px; no page zoom after tapping search; desktop search field unchanged.

## Files to test (2)
- `site/index.html`
- `site/mobile/mobile.css`

## Development logs
- `Dev/logs/developer_2026-12-16_18-52-29.txt`
