# 15. Screens, accessibility and speed

A beautiful page that is slow, or that some people cannot use, is not finished.

## Responsive design

- **Responsive**: One page that adapts to any width.
- **Mobile-first**: Designing the small screen first, then adding.
- **Breakpoint**: The width at which the layout changes.
- **Viewport**: The visible part of the page.
- **Safe area**: The part of a phone screen clear of the notch and home bar.
- **Thumb zone**: The lower part of a phone, easy to reach with one hand.
- **Container query**: A part adapts to its own box, not the whole window.
- **Retina / pixel density**: Screens with 2 or 3 real dots per pixel. Pictures need that much more detail.

| Device | Design at | Common breakpoint | Watch for |
|---|---|---|---|
| Phone | 360 to 414 px wide | up to 640 px | Thumb reach, one column, no hover |
| Phone sideways | about 800 × 360 px | short height | Very little height |
| Tablet | 768 to 1024 px | 641 to 1024 px | Both touch and wide space |
| Laptop | 1366 × 768 and 1536 × 864 | 1025 px and up | Low height: is the button visible? |
| Desktop | 1920 × 1080 | 1440 px and up | Cap the content width |

★ StatCounter, November 2026: 1920 × 1080 is the most common desktop size (32%), then 1536 × 864 (9%) and 1366 × 768
(7%). With phones included, 414 × 896 and 360 × 800 follow 1920 × 1080.

## Accessibility

- **WCAG**: The international accessibility rules. Version 2.2, level AA, is the usual target.
- **Screen reader**: Software that reads the page aloud.
- **Alt text**: A description of a picture for people who cannot see it.
- **Semantic HTML**: Using the right element, so a button really is a button.
- **ARIA**: Extra labels for custom controls. Used only when plain HTML is not enough.
- **Keyboard navigation**: Everything works with Tab, Enter, Esc and the arrows.
- **Focus order**: The order Tab moves in. It should follow the reading order.
- **Colour blindness**: Never use colour as the only signal. Add a word, icon or shape.

| Check | Target |
|---|---|
| Text contrast ★ | 4.5:1, or 3:1 for large text |
| Tap area ★ | at least 24 × 24 px, or enough space around it |
| Keyboard focus ★ | always visible, never hidden behind something |
| Dragging ★ | also possible without dragging |
| Zoom ★ | text can grow to 200%, and the page works at 320 px wide |
| Movement ★ | can be paused if it lasts over 5 seconds |

## Speed

| Measure | Plain meaning | Good | Poor |
|---|---|---|---|
| LCP, Largest Contentful Paint ★ | When the main thing appears | 2.5 s or less | over 4 s |
| INP, Interaction to Next Paint ★ | How fast it answers a click | 200 ms or less | over 500 ms |
| CLS, Cumulative Layout Shift ★ | How much things jump while loading | 0.1 or less | over 0.25 |

These are judged at the 75th percentile: three out of four visits must reach the target. Other useful words are **page
weight** (total download, try to stay under 1 to 2 MB), **critical path** (what must load before anything shows),
**preload**, **cache**, **CDN** (copies near the visitor) and **perceived performance** (how fast it feels).
