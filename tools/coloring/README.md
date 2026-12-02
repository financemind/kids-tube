# Toy pictures -> coloring SVG (research, 2026-12-02)

Tried on three of Noyan's toys (Skye, the robot, the fire truck). "match" = share of the toy whose
colour in the SVG is within dE 10 of the source; "shapes" = filled paths.

| route | match | shapes | colourable? |
|---|---|---|---|
| photo -> SVG, vtracer detailed | 78-91% | 1,300-4,300 | no (too many pieces) |
| photo -> SVG, vtracer with few colours | 40-85% | 60-400 | poorly (shading breaks colours) |
| photo -> SVG, Recraft vectorize (fal, $0.01) | 75-85% | 440-2,200 | no |
| **flat redraw (nano-banana) -> SVG, ours (layers.py)** | 75-79%* | 72-280 areas + lines | **yes: one shape per area, ~9-10 colours** |
| **flat redraw -> SVG, Recraft vectorize** | 88% | 260-1,130 | yes, keeps the thin lines best |

\* lower than it looks: the source's thin anti-aliased lines count against it; by eye Skye and the robot are 90%+.

Findings
- A shaded photo cannot become a colouring SVG: light and shadow split each colour into many pieces.
- The model redraw (prompt below) works very well for simple toys (Skye, robot): same shape, flat colours, outlines.
- Busy toys (the fire truck: chrome, stickers, text) stay too detailed even when asked to simplify; they
  need a stronger model or a two-step redraw.

Prompt that worked (nano-banana/edit, from the clean product photo in toys/hq):
"Redraw this exact toy as a clean flat-colour illustration for a children's colouring book. Keep the toy
exactly the same: same shape, proportions, angle, parts, stickers and details, nothing added or removed.
Paint every part with ONE solid, even colour (use the toy's own colours, about 6 to 10 colours in total):
no gradients, no shading, no shine, no highlights, no texture, no shadow under it. Separate every coloured
part with a clean, smooth dark outline of even width. Plain white background."

Tools (uv run --with vtracer --with cairosvg --with pillow --with numpy --with scipy; cairo from Homebrew,
DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib):
- cutwhite.py <in> <out.png>: removes the plain white background (white connected to the edges)
- layers.py <cut.png> <out> [colours]: colour areas (one shape each) under crisp traced outlines
- bench.py <out-dir> <pngs...>: vtracer settings scored; score_svg.py <ref.png> <svg>: scores any SVG

## Update 2026-12-03: Muse, two prompts, tablet pages

meta/muse-image/edit (fal) follows "few colours" far better than nano-banana. Two prompts:
- **simple**: "...a very simple coloring-book picture for a 3-year-old... at most 5 flat colours... merge small parts..."
  (Skye 15, robot 34, fire truck 53 areas; but it may change the toy, e.g. the robot's head became a duck);
- **similar** (the one the family chose for Noyan): "...as close to this real toy as possible... faces and figures
  drawn as they really are... about 6 to 8 flat colours... outlines around every part, including black parts such as wheels."

`lineart.py <drawing.png> <out.json>` turns a drawing into the tablet's colouring page: its black lines only
(thick black parts such as wheels keep a rim, so they can be coloured), a small colour picture, and the pencil
colours. The JSON goes to the family server as `toys/coloring-<toy>.b64`; tablet.html makes a "رنگ کن" page
for each toy that has one (up to 3), coloured in with pencils like paper.
