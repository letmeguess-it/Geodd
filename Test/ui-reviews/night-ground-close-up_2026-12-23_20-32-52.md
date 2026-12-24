# UI review: night-ground-close-up

## Verdict
PASS. The ground keeps its picture past 100% in 3D view, and nothing else was found to look different.

## Method
- Delegated read-only run (Impeccable critique and audit inline). Design change: no.
- Detector ran: 0 findings added. Text checks and pixel comparison ran on 16 screens: 0.00% changed, no new problems, none flagged.
- **Limit of the standard pictures:** this computer counts as a slow device, so the site turned its satellite imagery off in the
  Globe pictures. The new layer never ran there, and their 0% says nothing about this change. I opened phone-dark-globe to confirm it.
- So I also compared the task with main with imagery forced on (390 x 640 window, desktop layout, made-up flat elevation tiles,
  outside services blocked), at 7 places from the whole globe to zoom 18.5, in four settings.
- Pictures opened: phone-dark-globe (task), two of my own (task: zoom 8 and zoom 18.5, day) and the Munnar before/after picture supplied with the task.

| Setting | Zoom 18.5 | Zoom 13.8 to 16.5, and a coast at 15 |
|---|---|---|
| Medium device, 3D on, day (photo service down) | sea blue on main, ground colour with the task | same |
| Medium device, 3D on, Day and night on | sea blue on main, dark ground with the task | same |
| High device, 3D off, day (photo service down) | same | same |
| High device, 3D off, Day and night on | same | same |

"Same" means no pixel differed by more than 4 of 255. There were no script errors.

- Whole-globe pictures differed by 0.05% to 2.13%, below the zoom where the new layer starts. I did not trace the cause; small
  differences in the globe's position between runs are likely.
- Zoom 8 matched in three settings. In the first one, the task copy was sea blue in one picture. It did not come back in 24 more
  looks at each copy (4 fresh page loads, 6 looks each). Zoom 8 is also below the new layer's start (14). Most likely the picture
  was taken while the map was swapping layers after the photo service failed; that cause is not proven.

## Blocking problems
None.

## Suggestions (P2/P3, not blocking)
- P3, `Test/ui_review.py` (not this task): take one Globe picture with imagery forced on, so map changes like this are really compared.

## Audit summary
- No change to controls, text, colours, motion or layout. Layer order is right: base picture, new close-up copy, sharp photo.
- Downloads: by day, no extra imagery files. With Day and night on, the task run fetched 2 to 4 more small base tiles than main;
  the code asks only for tiles of the existing base picture, so this looks like run-to-run variation, not proven.
- Geodd's rules: no new library, outside server, font or build step.

## Not checked
- With the real sharp photo and real mountains (both blocked or replaced here), on a real phone, or 3D on with a high device in my own
  comparison (the task's own test covers that at night).

## Already on main (not blocking)
- 33 text-check items (mostly `--muted` text at 3.9:1 or 4.3:1) and 7 detector findings, listed in checks.md and detector.md.

## Evidence
`Test/ui-reviews/night-ground-close-up_2026-12-23_20-32-52/` (`extra/` holds my own pictures: 8101 = main, 8102 = task)
