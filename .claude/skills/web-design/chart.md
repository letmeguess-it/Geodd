# Web Designer quick chart

The owner's two-page chart (23 December 2026), word for word. Defaults are guidance, not rigid laws. Read only the section the task needs.

## 1. WORK SEQUENCE

| Step | Do this | Deliver / decide |
|---|---|---|
| 1 · Understand | Identify audience, need, context, constraints and references. | Goal, audience, scope, acceptance criteria |
| 2 · Focus | Define one primary goal, one value proposition and one primary CTA. | What it is · who it helps · what to do next |
| 3 · Structure | Order content by visitor questions; remove sections that do not support the goal. | Page outline, user flow, wireframe |
| 4 · Direction | Choose one memorable, product-specific visual idea; set mood in 3 words. | Visual direction and design tokens |
| 5 · Design | Design real desktop and mobile layouts; include content and all component states. | Responsive high-fidelity design |
| 6 · Validate | Test comprehension, usability, accessibility, speed and edge cases. | Fix list and verified handoff |

## 2. PAGE & CONVERSION RULES

| Area | Rule |
|---|---|
| First screen | Within 5 seconds, visitors should understand what it is, who it is for and the next action. |
| Hero | Clear headline (3–10 words), specific subheading, primary CTA and relevant key visual. |
| CTA | One dominant action per page/screen area; secondary actions visibly quieter. Use verb-led labels (e.g. “Explore the map”). |
| Message | Match the promise that brought the visitor here. State benefits, not vague feature claims. |
| Trust | Use only real testimonials, statistics, logos and product claims. Never fabricate proof. |
| Sections | Use only what the goal needs: features, proof, details, FAQ, closing CTA, footer. No obligatory template sections. |
| Choice & friction | Reduce competing choices, unnecessary steps, uncertainty and time-to-value. |

## 3. LAYOUT & VISUAL HIERARCHY

| Element | Efficient defaults |
|---|---|
| Grid | 12 columns desktop / 8 tablet / 4 phone; align edges consistently. |
| Content width | 1100–1280 px overall; text column 600–720 px; body copy about 45–75 characters per line. |
| Spacing | Use a 4/8 px scale: 4, 8, 12, 16, 24, 32, 48, 64, 96. Within-group gap should be clearly smaller than between-group gap. |
| Margins / gutters | Desktop side margins 48–96 px, gutters 24–32 px; phone margins 16–24 px, gutters about 16 px. |
| Section rhythm | About 96–160 px desktop; 56–80 px phone. Adjust to content, not mechanically. |
| Hierarchy | One focal point per screen. Order: headline/key visual → CTA/subheading → supporting copy → details. |
| Composition | Use size, contrast, position, colour or whitespace to create emphasis; usually only 1–2 emphasis techniques at once. |

## 4. DESIGN TOKENS — QUICK START

| Token | Starting point |
|---|---|
| Typography | 1–2 font families; 2–3 weights. Body 16–18 px; small labels 13–14 px; phone headline 32–48 px; desktop headline 48–96 px. |
| Line height | Body 1.4–1.6; headline 0.95–1.15. Headline tracking often −0.01 to −0.04em. |
| Colour | 1–2 main hues + neutrals; reserve accent for actions/highlights (about 5–10%). Assign semantic roles; never rely on colour alone. |
| Contrast | Text ≥4.5:1; large text ≥3:1; meaningful controls/icons ≥3:1. |
| Corners | Use only 2–4 radii (e.g. 6, 12 and pill). Nested inner radius = outer radius minus padding. |
| Surface | Prefer subtle borders/space over heavy shadows. If needed: soft, background-tinted shadows; blur about 2–40 px. |
| Images | Use authentic, relevant visuals; art-direct separate phone/desktop crops and protect the focal area. |

## 5. COMPONENT & MOTION RULES

| Item | Rule / default |
|---|---|
| Component states | Specify default, hover, focus, pressed, loading, disabled and relevant empty/error states. |
| Buttons | Primary / secondary / tertiary hierarchy. Height 40–56 px; comfortable tap area 44–48 px; ≥8 px between targets. |
| Controls | Visible keyboard focus; logical focus order; keyboard operation. Never hide essential information on hover. |
| Navigation | Tabs suit 2–6 short labels; segmented controls 2–4 choices. Use accordions, modals and drawers only when they simplify the task. |
| Motion purpose | Animate only to explain response, change or spatial movement. Respect reduced-motion preferences. |
| Timing | Feedback ~100 ms; menus/panels 200–300 ms; large movement up to ~400 ms. Use ease-out for entrances and ease-in for exits. |
| Motion limits | Prefer transform/opacity; avoid layout animation and gratuitous bounce. Keep 60 fps where possible; pause moving content over 5 seconds. |

## 6. RESPONSIVE, ACCESSIBILITY & PERFORMANCE

| Area | Minimum operating rule |
|---|---|
| Responsive | Design mobile-first; test 360, 390, 768, 1366 and 1920 px. Also check short laptop heights and phone landscape. |
| Breakpoints | Use content-driven changes; typical bands: phone ≤640 px, tablet 641–1024 px, desktop ≥1025 px. |
| Touch | No hover dependency; keep controls reachable and comfortably sized; support safe areas and thumb reach. |
| Semantics | Use native HTML controls and headings; meaningful alt text; decorative images have empty alt. |
| Keyboard / zoom | All functions keyboard-accessible; focus visible and unobscured; usable at 200% zoom and 320 px width. |
| WCAG baseline | Target WCAG 2.2 AA. Do not use colour alone; provide non-drag alternatives; respect reduced motion. |
| Core Web Vitals | Good targets: LCP ≤2.5 s; INP ≤200 ms; CLS ≤0.1 (assess at 75th percentile). |
| Asset budget | Hero image <200 KB; other images <100 KB each where feasible. Use AVIF/WebP with fallbacks; lazy-load below-fold media, not hero. |
| Stability | Set media dimensions/placeholders to prevent layout shift. Compress assets; avoid unnecessary scripts and heavy 3D on phones. |

## 7. FEEDBACK → ACTION

| User says… | Likely action |
|---|---|
| “Cheap” | Simplify styles; increase whitespace; use fewer weights and one restrained accent. |
| “Boring” | Increase scale contrast; add one distinctive visual idea or deliberate asymmetry. |
| “Cluttered” | Remove/merge content; group related items; quiet secondary information. |
| “Templated” | Replace generic copy/cards with product-specific content and composition. |
| “Where do I look?” | Create one focal point; reduce competing emphasis. |
| “Hard to read” | Improve contrast; use 16–18 px body text, 1.4–1.6 line height and shorter lines. |
| “Slow / annoying motion” | Shorten animation; use ease-out; remove repeated movement; give users control. |

## 8. CLAUDE PROJECT EXECUTION

| When working | Agent rule |
|---|---|
| Before edits | Inspect only relevant project instructions, files, components and prior decisions. Do not reread this whole chart every task. |
| Minimise credits | Use this chart as a lookup: consult only the relevant section; do not restate the rules in chat. Avoid broad repo scans when targeted inspection is enough. |
| Preserve | Keep existing architecture, design tokens, naming, components and working behaviour unless change is requested. |
| Implement | Make the smallest coherent change; reuse components; avoid needless dependencies and speculative rewrites. |
| Verify | Check relevant viewport sizes, states, keyboard use, contrast and performance. Never claim checks you did not run. |
| Handoff | Briefly report changed files, key decisions, responsive/state behaviour, tests actually run and remaining limitations. |
| Clarify | Ask only when missing information blocks a correct result; otherwise state sensible assumptions and proceed. |
