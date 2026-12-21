# Plonk It photos and notes

The photo links of 30 Nov (`site/shared/data/refs.js`, the Key Card's Photos tab) were removed on 15 Dec: the
Key Card, the Compare view and Look-alikes now show the Plonk It photos themselves (below).

## Plonk It photos in the Key Card (`site/shared/data/plonkit/`)
The Key Card's Clues tab shows every tip of a country's Plonk It guide (except houses): its photo (from plonkit.net) and caption, one sub-tab per clue. Compare and Look-alikes show one photo per country and clue (the tip marked important, else the first). These replace the drawn roadside clues and the visible-text list; a country without a guide keeps those.

- **Data:** `site/shared/data/plonkit/<CODE>.js`, one file per country (130), loaded when that country's card opens, plus
  `index.js` (code → guide slug and tip count, loaded with the page). Row: `[tip id, clue, image path(s) under /images/ joined by |,
  caption, guide section, 1 = marked important]`. Captions are plain text (Plonk It's `**bold**` marks and link targets removed).
- **Licence:** Plonk It content is CC BY-NC-SA 4.0 (footer of every guide). These files keep that licence and are not part of
  our CC BY 4.0 data; every card credits the guide and links each photo to its tip. Credits: `CREDITS.md`.
- **Photos:** not copied. `site/desktop/keycard.js` (`PK_IMG`) builds `https://www.plonkit.net/images/resize/<450|600>/80/<path>` (the widths Plonk It
  serves); the CSP allows images from `https://www.plonkit.net`.
- **Clues:** Plonk It's own tags first (license plates, bollard, pole, roadline, chevron/sign, guardrail, language, coverage,
  architecture, landscape/vegetation), then the image file name, then the text; untagged tips in "Regional…" or "Spotlight"
  sections become `region`, the rest `other`. Tips tagged `important` also appear under "Key tips".
- **Rebuild (12 Dec 2026: 130 guides, 5,088 tips):** in a browser on plonkit.net, for each slug in `site/shared/data/plonkit/index.js`, fetch
  `/<slug>` and read `<script id="__PRELOADED_DATA__">` → `data.public.steps`; collect every item with an `id` and
  `data.image`/`data.images` as `[id, imageUrl(s) joined by |, text lines joined by \n, section title, tags joined by ,]`
  into `{CODE: {slug, upd: updatedAt, rows}}`. Wait 1.5 s between pages (faster requests get empty pages). Then:
  `python3 scripts/refs/build_plonkit.py tips.json site/shared/data/plonkit`.
  `index.js` holds each country's slug, tip count and tips per clue (Practice uses the counts); rebuild just it
  from the per-country files with `python3 scripts/refs/build_plonkit.py --index-only site/shared/data/plonkit`.
  No guide exists for AF, AX, AM, AW, BZ, BA, GE, IL, XK, MV, PS, PY, GS; UM uses `us-minor-outlying-islands`.
