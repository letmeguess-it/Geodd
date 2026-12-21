# How the split was made (and can be made again)

The split is generated from main's `site/index.html` and `site/desktop/app.js`, so if main changes before it is merged,
run these again on the newer files instead of fixing the split by hand:

```
npm install --prefix /tmp/tools postcss acorn eslint-scope      # the scripts load them from /tmp/tools
node tools/css.cjs site/index.html <out> tools/overrides.json    # the 9 stylesheets (+ _assign.txt: which rule went where)
python3 tools/js.py site/desktop/app.js <out>                    # app.js and the 8 screen scripts
python3 tools/htmlcss.py site/index.html <out>/index.html        # index.html: <link>s instead of <style>, the script tags
node tools/cmprules.cjs site/index.html <out>/{shared,topbar,globe,keycard,compare,lookalikes,study,practice,start}.css
node tools/styles.cjs <main url> <task url>                      # computed style of every element, 20 screens x 6 setups
```

- `css.cjs` sends each rule to the screen its classes belong to (`.kc-`/`.pk-` Key Card, `.cmp` Compare, `.tw-` Look-alikes,
  `.sd-` Study, `.pl-` Practice, `.land` start screen, search box and sidebar to topbar, map controls to globe, the rest
  to shared). A list of selectors from several screens goes to the last-loaded of them, so it still overrides what it
  did before. `overrides.json` places five rules by hand.
- `js.py` cuts app.js at its section headers (`/* ---------- GLOBE ---------- */` and so on) and makes four edits:
  the look-alike labels move to app.js, `mountScreen` / `loadScreen` load Look-alikes and Study on first open, and the
  parked start screen loads study.js before it paints.
- `styles.cjs` is the check: the two pages side by side, every element's computed style compared.

## Hand edit after generating
- `study.css`: `.sd3-prog` and `.sd3-lv .sd-sc` use `var(--text-2)` instead of `var(--muted)` (the UI review found 4.3:1
  contrast on the light theme, under WCAG AA). Apply it again after re-generating. The tests allow exactly this change.
