# 10. Images, icons and 3D

A strong picture explains faster than text. A generic one costs loading time and says nothing.

- **Art-directed crop**: A different crop for phone and desktop, not only a smaller one.
- **Aspect ratio**: Width to height: 16:9 wide, 4:3 classic, 1:1 square, 4:5 tall.
- **Focal area**: The part that must stay visible when the picture is cropped.
- **Scrim / overlay**: A dark or light layer over a photo so text stays readable.
- **Raster / vector**: Made of dots (photos), or of shapes that stay sharp at any size (SVG).
- **Illustration style**: Flat, line, isometric, hand-drawn, 3D, collage.
- **Isometric**: 3D drawn without perspective.
- **Icon set**: Icons from one family: same stroke, corners and size.
- **Outline / filled icon**: Often used as “off” and “on”.
- **Stock photo**: Bought pictures. Choose real situations over smiling at laptops.
- **Product shot**: The real thing in use. Usually the most convincing picture.
- **WebGL / WebGPU**: Live 3D in the browser. Can respond to the visitor, but works the phone hard.
- **Shader**: A small program that colours each pixel: light, water, noise, glow.
- **Lottie**: Light vector animation exported from motion software.
- **Sprite**: Many small pictures in one file.
- **Poster image**: The still shown before a video or 3D scene is ready.
- **Lazy loading**: Loading pictures only as they come near the screen.
- **Placeholder**: A blurred or plain stand-in that holds the space.

| Format | Best for | Avoid for |
|---|---|---|
| AVIF | Photos at the smallest size | Very old browsers, give a fallback |
| WebP | Photos and pictures with transparency | Little to avoid today |
| JPEG | Photos, universal fallback | Text, sharp lines, transparency |
| PNG | Screenshots and exact transparency | Large photos |
| SVG | Logos, icons, diagrams | Photos |
| MP4 / WebM | Moving pictures, instead of GIF | Anything a still can do |

| Parameter | Usual range | Note |
|---|---|---|
| Hero image weight | under 200 KB | The first picture decides how fast a page feels |
| Other images | under 100 KB each | Send sizes that fit the screen |
| Background video | under 2 MB, 5 to 10 s loop | No sound, with a pause button |
| Icon size | 16, 20, 24 or 32 px | Draw or pick for the size used |
| Icon stroke | 1.5 to 2 px | Match the weight of the text beside it |
| Overlay strength | 30 to 60% | Measure text contrast on the lightest spot |
