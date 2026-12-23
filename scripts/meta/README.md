# Clue data (`site/shared/data/data.js`)

`build_data.py` builds `site/shared/data/data.js` from the sheet tables in `data/csv/`:
- **All Countries:** domain, driving side, calling code and plate text;
- **2D Visual Clues:** the drawing specs for poles, bollards, road lines and plates, plus their captions;
- **Language Clues:** language, sample words and look-alike note;
- **Visual Clue Sources:** the pole, bollard, architecture and road-line text.

`meta_extra.json` holds what is not in those tables: camera notes, look-alike pairs, the groups those pairs are drawn in (hand-picked; the build stops if a paired country is in no group or in two), our own photos (`photos`: a few freely licensed pictures kept in `site/shared/data/photos/`, shown before the Plonk It ones for a clue where Plonk It has no fitting photo), and a few per-country overrides (a sheet export drops a leading apostrophe).

`americas_2026_11.py` holds the North and South American clue text added on 2026-11-19 and writes it into the tables. Its header lists the sources. The same values went into the Google Sheet.

`africa_2026_11.py` holds the African clue text added on 2026-11-24 (18 coverages) and writes it into the tables, plus Google car notes into `meta_extra.json` (`cam`, shown as a chip on the Key Card: the text before the colon is the chip label, such as Google car, Follow car or No car). Its header lists the sources.

`geocoach_2026_11.py` holds the bollard and utility pole drawings reviewed against GeoCoach on 2026-11-24 (58 bollard and 40 pole specs with their captions) and writes them into **2D Visual Clues**, refreshing that table's spec legend. Bollard specs with a `b=` value draw the front and back side by side; the spec keys are listed in the legend columns of the table.

`top50_2026_11.py` (release 2026-11-24) and `all_gaps_2026_11.py` (release 2026-11-30) fill the remaining pole and bollard gaps; their headers list the sources.

```
python3 -I scripts/meta/build_data.py         # rebuild site/shared/data/data.js from the tables (snapshot from meta_extra.json, now 2026-11-30)
```

The tables in `data/csv/` already hold every release, so the scripts below are only for re-applying one. They write over cells, so the order matters: a later script corrects an earlier one. **Re-applying one means running it and every script after it, in this order**, then `build_data.py`. Running `americas_2026_11.py` alone puts back 9 older pole and bollard drawings (Argentina, Canada, Chile, Curaçao, Ecuador, Guatemala and others) that `geocoach_2026_11.py` replaced.

```
python3 -I scripts/meta/americas_2026_11.py
python3 -I scripts/meta/africa_2026_11.py
python3 -I scripts/meta/geocoach_2026_11.py
python3 -I scripts/meta/top50_2026_11.py
python3 -I scripts/meta/all_gaps_2026_11.py
python3 -I scripts/meta/build_data.py
```

Check: after the full chain, `git diff data/csv site/shared/data/data.js` is empty.
