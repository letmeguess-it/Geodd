# 12. Motion and interaction

Motion explains what changed and where it went. If you notice the animation more than the content, it is too much.

(Picture in the PDF: Easing curves. Time runs left to right, distance bottom to top. A steep line is fast movement.)

- **Duration**: How long the movement takes.
- **Easing**: How speed changes during it. This gives motion its character.
- **Cubic-bezier**: Four numbers that describe an easing curve.
- **Spring**: Motion set by stiffness, damping and mass instead of time. Feels natural and can be interrupted.
- **Damping**: How quickly a spring settles. High means no bounce.
- **Overshoot**: Goes slightly past the end, then returns.
- **Delay**: The wait before it starts.
- **Stagger**: Items start one after another, 30 to 80 ms apart.
- **Choreography**: The planned order in which parts move.
- **Keyframe**: A set point in an animation.
- **Transition**: A change from one state to another.
- **Microinteraction**: A tiny response to one action, such as a heart filling.
- **Interruptible**: Can change direction half way without a jump.
- **Shared element**: One object travels from the old view to the new one.
- **Morph**: One shape turns into another.
- **Parallax**: Layers move at different speeds, for depth.
- **Scroll-triggered**: Plays once when it comes into view.
- **Scroll-linked**: Moves exactly with the scroll.
- **Scroll snapping**: Scrolling settles on set positions.
- **Scrolljacking**: Taking over normal scrolling. Usually disliked.
- **Marquee**: A strip that scrolls without end.
- **Hover intent**: Waiting until the mouse rests before reacting.
- **Inertia**: Carries on moving after you let go.
- **Page transition**: How one page turns into the next.
- **Jank**: Visible stutter, from missed frames.
- **Frame rate**: Pictures per second. 60 is smooth, so each has about 16 ms.
- **Ambient motion**: Slow background movement. Keep it faint.
- **Reduced motion**: A system setting for people whom movement makes ill. Respect it.

| Parameter | Usual range | Note |
|---|---|---|
| Small feedback ★ | about 100 ms | Toggles, checkboxes, presses |
| Panels, menus, dialogs ★ | 200 to 300 ms | Leaving a little faster than entering |
| Large movement ★ | up to about 400 ms | Near 500 ms starts to drag |
| Showpiece moment | 600 to 1500 ms | Once per visit, and it can be skipped |
| Travel of an entrance | 8 to 24 px | Larger distances look like slides |
| Hover scale | 1.02 to 1.05 | More looks cheap |
| What to animate | Position, scale, rotation, opacity | Animating size or layout stutters |
| Moving by itself ★ | over 5 seconds needs a pause | Also never flash more than 3 times a second |

Example request: “The panel opens in 300 ms with a strong ease-out. The content fades in 80 ms later. It must be interruptible, with no bounce.”
