# UI review 2: opening-and-glide (after the fix)

## Verdict
**PASS.** The hidden phone buttons are out of reach, the four smaller points are fixed, and I found nothing worse. One small old point is left as a suggestion.

## Method
- Delegated, read-only second review, limited to what the fix touched. Design change: yes.
- **The standard script did not finish.** I stopped it at 110 seconds; scripts here were to stay under a minute. It gave the detector result and 15 of 16 task pictures (all but Globe, phone, dark). It gave no text checks and no new `checks.md`.
- I compared those 15 pictures with main's pictures from the first review. All 12 Study, Look-alikes and Practice screens show 0% change. The three Globe screens differ in the map, as in the first review, plus 0.03% outside it on the computer in dark mode. I did not open these pictures.
- **Unverified in this round:** the standard text checks, and Globe on a phone in dark mode. The first review found no new problems in either.
- I measured the landing page itself in a browser and opened its picture at all five sizes asked for.
- Not verified: a real phone, a real screen reader, and smoothness (no graphics chip here).

## The first review's points
1. **Hidden phone buttons (was P1): fixed.** At all five sizes, everything behind the page is out of reach, including the bottom bar and its More list. Tab reaches the four links only, and the browser's accessibility list holds only those four. After leaving, Study, Look-alikes, Practice and More all work by tap at the four phone sizes.
2. **Short sideways phones: fixed.** Everything is inside the window. Top of "Geodd" to bottom of the last link: 36 to 295 px at 667x331, 30 to 290 at 568x320, 20 to 280 at 844x300 and 568x300. Just above the new limit it also fits: 4 to 347 at 667x351, 16 to 344 at 740x360. Links stay at least 44 px tall.
3. **Words on the Earth: better, now enough.** I redrew three words with the new edge over two pale land colours. Contrast right beside the letters, middle value: "شارع" and "гудамж" at least 12.6:1 (need 4.5:1), "?" at least 5.5:1 (needs 3:1). This is a calculation, a different method from the first review's, so the numbers do not compare directly. In the pictures the words are easy to read.
4. **"Click" on a phone: fixed.** The main link now says "Pick any country to see its clues"; the line by the Earth says "Tap" on a phone and "Click" on a computer.
5. **Focus after returning: fixed.** By the title (computer) and by the Back button (computer and phone), focus lands on "Open the Globe".

## Nothing got worse
- 1366x768, 390x780 and 844x390: nothing cut off or overlapping, no sideways overflow, no script errors.
- With motion on, the page opens once and Open the Globe leaves for `#globe` in about 1.75 s on phone and computer.
- Detector: the same 6 warnings as before, none new. They are false positives, explained in the first review (the words sit on `#060b18`, not on the light page colour; the "halo" is the simple drawn Earth for old browsers).

## Blocking problems
None.

## Suggestions
- **P3, phone with a keyboard:** after "Open the Globe" by Enter, focus lands nowhere, and the next Tab goes to the search box. On a computer it lands on the Globe tab. Cause: `leave()` in `site/shared/opening/opening.js` looks for `aria-selected="true"`, but the phone's bar marks its open tab with `aria-current="page"`. Looking for either one would settle it.
- **P3, still open from the first review:** the words on the Earth cannot be reached by keyboard. Search on the Globe opens the same countries.

## Already on main
Unchanged; see the first review.

## Evidence
- First review: `Test/ui-reviews/opening-and-glide_2026-12-23_03-28-26.md` and its folder. It is still the newest full evidence folder, so a batch page would show its pictures.
- This review: temporary pictures, scripts and the unfinished run in `/tmp/uir2/`.
