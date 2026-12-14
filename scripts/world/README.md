# World facts for the World & Brain games

`build_world.py` builds `site/shared/data/world_facts.js` and `site/shared/data/world_shapes.js` from:

- Natural Earth 1:50m admin-0 countries and 1:10m rivers (public domain), from the natural-earth-vector repository on GitHub;
- World Bank population (CC BY 4.0), from the `datasets/population` mirror on GitHub;
- Wikidata (CC0): area, highest point, capitals and UN membership, queried by each country's Wikidata id;
- our own `site/shared/data/capitals.js` (the capital drawn on the globe comes first) and `site/shared/geo/places.js` (cities of 300,000 or more).

```
python3 scripts/world/build_world.py --stamp 2026-12-14a
```

Downloads are cached in `/tmp/world-build` (change with `--cache`); delete the cache to refetch. After a rebuild, change `V` at the top of `site/desktop/brain.js` to the new stamp so browsers fetch the new files.

Choices made in the script, so the games stay fair:
- Countries: UN members plus Vatican and Palestine (observers) and Taiwan and Kosovo; dependencies are kept as territories.
  The Netherlands and Denmark are UN members through their kingdoms; Israel and Western Sahara are marked Disputed / Indeterminate in Natural Earth and added by hand (Western Sahara as a territory).
- Population: the latest World Bank year; Wikidata's latest dated figure, then Natural Earth's estimate, where the World Bank has none (Taiwan, Vatican).
- Area: of Wikidata's area statements, the one nearest the size of the Natural Earth outline.
- Coast: the outline not shared with a neighbour; Kazakhstan, Turkmenistan and Azerbaijan (Caspian Sea only) count as landlocked.
- Rivers: named major rivers (rank 0–6) of at least 150 km, renamed to their usual English names, with the countries they cross for at least 15 km.
