# 7. Typography

Most of a web page is text, so type choices shape the whole feeling. Two good decisions about size and spacing beat
ten fonts.

- **Sans serif**: Modern, clear, neutral
- **Serif**: Editorial, trusted, classic
- **Monospace**: Technical, precise
- **Display**: For headlines only

(Picture in the PDF: A font with a taller x-height reads larger at the same size.)

- **Typeface / font**: The family (Georgia), and one member of it (Georgia Bold).
- **Weight**: Thickness, from 100 thin to 900 black. 400 is normal, 700 is bold.
- **Variable font**: One file that holds every weight, so weights can animate.
- **Leading (line height)**: Distance between lines.
- **Tracking (letter spacing)**: Space between all letters. Tighten large text, loosen small capitals.
- **Kerning**: Space between one pair of letters, such as A and V.
- **Measure**: Line length.
- **Type scale**: A fixed set of sizes, each a steady step above the last.
- **Font pairing**: Two typefaces that differ clearly. Similar ones look like an error.
- **Fallback font**: What shows if the main font is missing or still loading.
- **Widow / orphan**: A lonely word or line at an end. Balanced wrapping fixes most.
- **Small caps**: Capitals drawn at small-letter height.
- **Tabular figures**: Digits of equal width, so columns of numbers line up.
- **Ligature**: Letters joined into one shape, such as fi.
- **Hanging punctuation**: Quote marks set outside the edge, so text lines up optically.
- **Fluid type**: Text that grows smoothly with the window.

| Parameter | Usual range | Note |
|---|---|---|
| Body text | 16 to 18 px | Below 16 px is tiring for long reading |
| Small text | 13 to 14 px | For captions and labels only |
| Headline, desktop | 48 to 96 px | Over 100 px becomes a graphic element |
| Headline, phone | 32 to 48 px | Test with the longest word |
| Line height, body | 1.4 to 1.6 | Longer lines need more |
| Line height, headline | 0.95 to 1.15 | Large text needs less |
| Line length | 45 to 75 characters | About 35 to 45 on a phone |
| Tracking, headline | −0.01 to −0.04em | Tight looks confident, too tight looks cramped |
| Tracking, small capitals | +0.04 to +0.1em | Helps short labels only |
| Weights used | 2 or 3 | For example 400, 600 and 800 |
| Typefaces used | 1 or 2 | One family done well is enough |

## Type scales

| Name | Ratio | Sizes from 16 px | Feels |
|---|---|---|---|
| Minor third | 1.2 | 16 19 23 28 33 40 | Calm, for apps and dense pages |
| Major third | 1.25 | 16 20 25 31 39 49 | A safe all-rounder |
| Perfect fourth | 1.333 | 16 21 28 38 51 67 | Clear drama for landing pages |
| Golden ratio | 1.618 | 16 26 42 68 110 177 | Bold, few sizes, posters |

Example request: “Headline 72 px, weight 800, tracking −0.03em, line height 1. Body 17 px at 1.55, lines no longer than 65 characters.”
