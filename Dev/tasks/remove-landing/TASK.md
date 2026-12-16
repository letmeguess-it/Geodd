# remove-landing

Idea: Remove the landing/welcome screen (suggested activities) from the Globe; park it as an idea
Started: 2026-12-16T19:02:33+00:00
main at start: 4bfcada

## Layers (bottom to top: finish each before the next)
- [x] n/a 1. Data / backend
- [x] n/a 2. Middle
- [x] 3. Frontend (app.js): screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
- The start screen (welcome and suggested activities) no longer appears: opening the site, the Home link and `#home` go straight to the Globe. Everything else is unchanged. The code is left in place but switched off, and the idea is parked in Dev/IDEAS.md (start-screen).

## Task-specific tests the Tester should add
- Open the site with no hash, and `#home`, on desktop and phone: no start screen (#land hidden, stage not .landing), the Globe shows, search and filter work.
