# opening-and-glide

Idea: An interactive landing page whose links lead into the tabs (the Globe first), and one smooth glide for every zoom and pin drop
Started: 2026-12-22T20:13:13+00:00
main at start: 3232c5c

## Layers (bottom to top: finish each before the next)
- [x] 1. Data / backend: site/shared/opening/countries.js: twelve countries from Geodd's own data, three Plonk It photos each
- [x] 2. Middle: site/shared/opening/plate.js (the plate and the flag); map.js: one glide for every zoom and flight
- [x] 3. Frontend: the landing page (site/shared/opening/, index.html) and its place in the navigation (app.js, boot.js, start.js)

Mark a layer "n/a" if the task does not touch it.

Design change: yes
(write "yes" if the task changes how a screen looks on purpose: a new layout, colours, spacing or motion; the UI Reviewer
then looks at every changed screen's pictures, not only the ones its checks flag)

## Files in this task
Working copies live in `files/`, at their repository path (files/site/desktop/app.js = site/desktop/app.js).
`base/` keeps main's copy of each file as it was at checkout, so main's later changes can be merged in (refresh).

Owner's go-ahead: "Alright, let's do both. But, I dont want the landing page to be a random AI slop. I want the best motion,
graphics, animations, etc in it yet, have it less than 1mb, so that the landing page is instant and the background loading
happens smoothly and quickly." (project thread, 23 Dec 2026, answering "build both on dev-test")

Owner's second message (23 Dec 2026): "Geodd (In Unique color) / write "Adventure" and then strike it out visually and write next to
it "Oddventure" and color 'Odd' in different color. / Below that the subject line or a description: "Let's learn the countries based
on their meta, shall we?" / 1. opening shot is, a man & a woman along with their dog & a cat carrying backpacks with a map on their
hand trying to figure out the location. 2. as they point out a location on their map (Which says 'Geodd' by the way), the flate map
should turn into a glbe and then open the Globe tab automatically. / This animation should be light weight, more detailed and smooth.
Use blender to create something beautful."

Owner's third message (23 Dec 2026), which replaces the travellers: "This looks ugly. Forget it. Just create an interactive landing page
within navigations that takes the user to the Globe tab". The words from the second message (Geodd, Adventure struck out, Oddventure,
the line below) are kept.

Owner's fourth message (23 Dec 2026), on the first landing page: "Remove 'Adventure, 'Oddventure', 'short description line'. Instead
vertical sliding or expanding tabs below the Title "Geodd" with each sliding tab featuring what it has within it and make the sliding
smoother and fluid in motion."

Owner's fifth message (23 Dec 2026), after the Web Designer agent was added: "Use Web Designer agent and create something new and
original with what our dashboard serves in mind." Owner's sixth message (23 Dec 2026), on the country pieces draft: "I thought we removed the illustrated or drawn metas completely from
our project. From where did you bring it? I want them completely gone. I liked the previous version of what you were building.
Continue with that only Ignore the latest chart pdf that I shared with you." 

Owner's seventh message (23 Dec 2026): "Stop working on the sliding tabs again and again. [...] I like the way when you added geode as a
text on a number plate with every country's domain, and I like the background as well. So maybe continue with that direction in
mind, and we'll see where it goes." The new landing page is the number plate in `design/plate/`; the sliding panels below are replaced
by it once the owner says yes to the finished draft.

Owner's eighth message (23 Dec 2026), on the number plate draft: "I like the number plate page and it's design. But, I would rather have a
subtle national flag as the background instead of random colors. Also, why only number plates? Nothing else to work with or add
to it? Instead of closing the landing page on it's own, how about we make something like that the official site's landing page and
navigate to the Globe and other tabs from there?"

Owner's ninth message (23 Dec 2026), on the finished draft (flags, photos, the four tabs, no closing by itself), answering "Shall I build this into
the test copy of the site, with the real tabs behind it?": "This looks awesome. Let's build on this and see where it goes."

## Expected result (what the owner should see)
- Opening the site with no tab in the address: the home page. "GEODD" is pressed into a Dutch number plate on the toned Dutch flag, with three
  real roadside photos, their captions, the driving side, domain, calling code, language and sample words. It changes to Germany and Japan,
  then rests. Drag, the arrow keys or the row of domains lead to twelve countries.
- It stays until a tab is picked: Globe, Study, Look-alikes and Practice at the top, and again below with a picture of each.
- Open the Globe: the page closes into the Earth on the map's own first view, the plate goes to the title, the Globe tab is open.
- The "Geodd" title in the top bar and the Back button lead to the home page again, on the country it was left on. Links to a tab or a country skip it.
- Works on a phone upright and sideways, by keyboard, in light and dark, and without WebGL (a plain plate). Reduce motion: nothing moves by
  itself. Under 1 MB without the photos, which come from plonkit.net after the first paint.
- A pin drop is one continuous flight (no slide, stop, fly). The + and - buttons, the slider, the wheel and flights to a place in
  view share one soft glide; pressing again on the way bends it. Streets are fetched at the click and fade in on arrival.
- The spin from the Americas at the start is gone, and a missing imagery tile is sea blue, not cream.

## Task-specific tests the Tester should add
- test_opening: the home page shows, changes twice and rests, its words, photos and links are right, drag, keys and domains change the country,
  the flight lands on the map's own view, under 1 MB, title and Back return to it, keyboard, phone, no WebGL, skipped for links, Reduce
  motion; a pin drop is one unbroken movement; the wheel keeps the place under the pointer.