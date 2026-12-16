# Hand-over to testing: phone-layout-1

Time: 2026-12-16T16:11:11+00:00
main: 31e891d

## Expected result
Step 1 of the phone layout plan (mock-up v2 in /mnt/project-files/phone-layout/):
- Upright phone: the bottom bar has 5 tabs, Globe, Study, Look-alikes, Practice, More. Study is no longer inside More.
- Phone turned sideways (screen 500px tall or less): the mobile layout stays on (it used to switch to the desktop layout).
  The tab bar becomes a slim rail on the left; the Key Card is a panel on the right (about 360px) that slides in; the map
  frames the country in the space left of the panel; Compare fills the screen to the right of the rail.
- Tablets on their side keep the desktop layout. Desktop is unchanged.
- Not in this step (later steps): keycard redesign, Compare redesign, floating Globe buttons, Study/Look-alikes/Practice
  re-layouts, animations beyond the card's slide-in.

## Tests asked for
- Phone upright: 5 tabs in order, bar along the bottom, Key Card opens, no sideways scroll.
- Phone sideways (844x390): data-orient=landscape, rail on the left, Key Card is a side panel inside the screen, rail labels fit.
- Tablet sideways (1024x768): still the desktop layout.
- Changed files have a 2026-12-16 ?v= stamp.

## Files to test (7)
- `site/desktop/app.js`
- `site/index.html`
- `site/mobile/keycard.js`
- `site/mobile/mobile.css`
- `site/mobile/nav.js`
- `site/shared/engine/layout.js`
- `site/shared/engine/map.js`

## Development logs
- `Dev/logs/developer_2026-12-16_16-11-10.txt`
