# phone-search-zoom

Idea: Fix iPhone auto-zoom when the search circle is tapped: inputs under 16px make iOS Safari zoom the page
Started: 2026-12-16T18:52:11+00:00
main at start: 36b76db

## Layers (bottom to top: finish each before the next)
- [x] n/a 1. Data / backend
- [x] n/a 2. Middle
- [x] 3. Frontend (mobile.css): screens, layout and styles (site/index.html, site/desktop, site/mobile)

Mark a layer "n/a" if the task does not touch it.

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).

## Expected result (what the owner should see)
- iPhone: tapping the search circle (or any field or dropdown) no longer zooms the page in, so nothing is left zoomed after closing it. Cause: fields smaller than 16px make iPhone Safari zoom in on focus. Phone fields are now 16px. Desktop and tablets unchanged.

## Task-specific tests the Tester should add
- Phone: search, Practice, Look-alikes and Key Card fields are at least 16px; no page zoom after tapping search; desktop search field unchanged.
