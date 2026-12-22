# language-list-lighter

Idea: Picking a language on the Key Card no longer downloads the town list
Started: 2026-12-22T19:03:17+00:00
main at start: 44e2c2a

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: n/a
- [x] 2. Middle: map.js names a region's country in its tooltip without the search index
- [x] 3. Frontend: langHighlight in site/desktop/keycard.js waits for the region names only

Mark a layer "n/a" if the task does not touch it.

Design change: no
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

Owner's go-ahead: "Let's fix that as well in this thread itself" (project thread, 23 Dec 2026).

## Expected result (what the owner should see)
- Picking a language on a Key Card still lights up and zooms to where it is spoken, without downloading the 1.2 MB town list.
- Resting the mouse on a lit region names its country ("Region · Switzerland"). Since faster-first-load the country was missing there until the search had been used (found by the UI reviewer).
- Picking another language, or a nationwide one, before the region names have arrived: the last pick wins.

## Task-specific tests the Tester should add
- test_language_list: picking a language, also before the region names have arrived, selects its regions and fetches no town list; the last of several early picks wins; the hover tooltip names the country.
