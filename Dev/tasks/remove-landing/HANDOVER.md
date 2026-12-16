# Hand-over to testing: remove-landing

Time: 2026-12-16T19:03:00+00:00
main: 4bfcada

## Expected result
- The start screen (welcome and suggested activities) no longer appears: opening the site, the Home link and `#home` go straight to the Globe. Everything else is unchanged. The code is left in place but switched off, and the idea is parked in Dev/IDEAS.md (start-screen).

## Tests asked for
- Open the site with no hash, and `#home`, on desktop and phone: no start screen (#land hidden, stage not .landing), the Globe shows, search and filter work.

## Files to test (2)
- `site/desktop/app.js`
- `site/index.html`

## Development logs
- `Dev/logs/developer_2026-12-16_19-02-59.txt`
