# Real-photo links (`site/shared/data/refs.js`)

The explorer draws plates, bollards, poles and road lines from descriptions. `site/shared/data/refs.js` adds links that open the real
photos on three community guides, per country and per clue. No photos are copied; the site only links to them.

## Format
`window.REFS = {pk: {...}, gm: {...}, gc: {...}}`, keyed by our country code (`UK` for the United Kingdom).
Each value is `site-slug:entries`, entries comma-separated: a category letter, then the anchor.

| Letter | Clue |
|---|---|
| p | number plates |
| b | bollards |
| o | utility poles |
| c | Google car and camera |
| h | houses and roofs |
| r | road lines |
| v | chevrons |

| Key | Site | Link built in `app.js` (`refLinks`) |
|---|---|---|
| pk | Plonk It | `https://www.plonkit.net/<slug>#<tip id>` (4-character tip anchor on the country guide) |
| gm | Geometas | `https://www.geometas.com/metas/detail/<uuid>/` (one photo per page) |
| gc | GeoCoach | `https://www.geocoach.me/theory/<slug>/identify#feature-<id>`; `<id>@n` = `https://www.geocoach.me/theory/meta/<page n>#feature-<id>` with pages `bollards, poles, license-plate, chevron` |

At most two links per clue per site.

## How it was gathered (2026-11-30)
- **Plonk It:** each country guide loaded in the browser; every tip block (`div` with a 4-character id and an image)
  was classified by its image file name (`tr_bollard.png`, `tr_licenceplate.png`, `tr_gen4car.png`, …), else by its text.
- **Geometas:** the pre-rendered country pages (`/metas/countries/<slug>/`, multi-word slugs use underscores);
  each meta's text was classified by keyword (bollard, pole, plate, car/camera/generation, chevron, house/roof, lines).
- **GeoCoach:** the JSON embedded in each `/theory/<slug>/identify` page (`script#vike_pageContext`), using each
  feature's `l1_feature_type` (Road Bollards, Utility Poles, Private/Commercial, Google Car, Roof Style, Lane Lines, Chevrons);
  the `/theory/meta/*` pages fill countries whose page lists nothing.

Countries with no link from any site: Afghanistan, Åland, Armenia, Aruba, Belize, Georgia, Kosovo, Maldives, Midway,
Palestine (Geometas plate only), Paraguay (GeoCoach only) and a few small territories.

## Plonk It photos in the Key Card (`site/shared/data/plonkit/`)
The Key Card's Clues tab shows every tip of a country's Plonk It guide (except houses): its photo (from plonkit.net) and caption, one sub-tab per clue. These replace the drawn roadside clues and the visible-text list; a country without a guide keeps those.

- **Data:** `site/shared/data/plonkit/<CODE>.js`, one file per country (130), loaded when that country's card opens, plus
  `index.js` (code → guide slug and tip count, loaded with the page). Row: `[tip id, clue, image path(s) under /images/ joined by |,
  caption, guide section, 1 = marked important]`. Captions are plain text (Plonk It's `**bold**` marks and link targets removed).
- **Licence:** Plonk It content is CC BY-NC-SA 4.0 (footer of every guide). These files keep that licence and are not part of
  our CC BY 4.0 data; every card credits the guide and links each photo to its tip. Credits: `CREDITS.md`.
- **Photos:** not copied. `app.js` builds `https://www.plonkit.net/images/resize/<450|600>/80/<path>` (the widths Plonk It
  serves); the CSP allows images from `https://www.plonkit.net`.
- **Clues:** Plonk It's own tags first (license plates, bollard, pole, roadline, chevron/sign, guardrail, language, coverage,
  architecture, landscape/vegetation), then the image file name, then the text; untagged tips in "Regional…" or "Spotlight"
  sections become `region`, the rest `other`. Tips tagged `important` also appear under "Key tips".
- **Rebuild (12 Dec 2026: 130 guides, 5,088 tips):** in a browser on plonkit.net, for each slug in `refs.js` (`pk`), fetch
  `/<slug>` and read `<script id="__PRELOADED_DATA__">` → `data.public.steps`; collect every item with an `id` and
  `data.image`/`data.images` as `[id, imageUrl(s) joined by |, text lines joined by \n, section title, tags joined by ,]`
  into `{CODE: {slug, upd: updatedAt, rows}}`. Wait 1.5 s between pages (faster requests get empty pages). Then:
  `python3 scripts/refs/build_plonkit.py tips.json site/shared/data/plonkit`.
  No guide exists for AF, AX, AM, AW, BZ, BA, GE, IL, XK, MV, PS, PY, GS; UM uses `us-minor-outlying-islands`.
