"""A flat coloring-book drawing -> a coloring page for the tablet: black lines only, plus its pencil colours.

    lineart.py <drawing.png> <out.json> [pencils=6]

1. the drawing's background (white joined to the edges) is cut away;
2. lines: every dark pixel; a big dark part (a wheel) keeps only a rim 9 px wide (at 2x), so it is
   coloured in like the rest; traced in black as one shape set (vtracer, enlarged 2x for smooth lines);
3. pencils: from a box of clearly different crayons, the ones the drawing uses (at least 4% of it), plus black;
4. out.json = {"svg": line drawing, "ref": small colour picture (data URL), "colors": ["#rrggbb", ...]}.
It goes to the family server as toys/coloring-<toy>.b64 (never the public repo: the drawing is of Noyan's toy).
"""
import base64
import io
import json
import sys

import numpy as np
import vtracer
from PIL import Image
from scipy import ndimage


def lab(rgb):
    x = rgb / 255.0
    x = np.where(x > 0.04045, ((x + 0.055) / 1.055) ** 2.4, x / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = x @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


src, out = sys.argv[1], sys.argv[2]
PENCILS = int(sys.argv[3]) if len(sys.argv) > 3 else 6
im = Image.open(src).convert("RGB")
rgb = np.asarray(im).astype(float)
L = lab(rgb)
white = (L[..., 0] > 92) & (np.abs(L[..., 1]) < 6) & (np.abs(L[..., 2]) < 6)
comp, _ = ndimage.label(white)
edge = set(np.unique(np.concatenate([comp[0], comp[-1], comp[:, 0], comp[:, -1]]))) - {0}
toy = ~np.isin(comp, list(edge))
ys, xs = np.where(toy)
y0, y1, x0, x1 = max(0, ys.min() - 8), ys.max() + 9, max(0, xs.min() - 8), xs.max() + 9
rgb, L, toy = rgb[y0:y1, x0:x1], L[y0:y1, x0:x1], toy[y0:y1, x0:x1]
H, W = toy.shape

chroma = np.hypot(L[..., 1], L[..., 2])
dark = toy & (L[..., 0] < 45) & (chroma < 18)  # black or dark grey only: a dark blue or red part is a colour, not a line
big = Image.fromarray((dark * 255).astype(np.uint8)).resize((W * 2, H * 2), Image.LANCZOS)
d2 = ndimage.median_filter(np.asarray(big) > 127, size=5)  # no specks or ragged edges
thick = ndimage.binary_opening(d2, structure=np.ones((3, 3)), iterations=10)  # parts wider than ~20 px (a wheel), not the lines
tc, tn = ndimage.label(thick)  # only big ones: where lines meet is thick too, and must stay solid (no little square holes)
tsz = ndimage.sum(np.ones_like(tc), tc, index=np.arange(1, tn + 1)) if tn else np.array([])
thick = np.isin(tc, np.where(tsz > 4000)[0] + 1)
lines = (d2 & ~thick) | (thick & ~ndimage.binary_erosion(thick, iterations=9))  # lines stay whole; a wheel keeps a rim
lc, ln = ndimage.label(lines)  # and no stray dots
if ln:
    lsz = ndimage.sum(np.ones_like(lc), lc, index=np.arange(1, ln + 1))
    lines &= np.isin(lc, np.where(lsz >= 150)[0] + 1)
buf = io.BytesIO()
Image.fromarray(np.where(lines, 0, 255).astype(np.uint8)).convert("RGB").save(buf, format="PNG")
cfg = vtracer.Config.bw()
cfg.filter_speckle, cfg.mode, cfg.corner_threshold, cfg.length_threshold, cfg.path_precision = 8, "spline", 60, 4.0, 1
svg = vtracer.convert_bytes(buf.getvalue(), cfg)
inner = svg[svg.index(">", svg.index("<svg")) + 1:svg.rindex("</svg>")]
inner = inner.replace('fill="#000000"', 'fill="#3a3632"')
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W * 2} {H * 2}">{inner}</svg>'

# pencils: a box of clearly different crayons; each pixel of the drawing goes to the nearest one, and a
# crayon is in the case only if it covers at least 4% of the toy. Never two alike (two reds, two yellows):
# a small child can't tell which one to take.
CRAYONS = {"red": "#e0302b", "orange": "#f28c1e", "yellow": "#fbd31c", "green": "#3fa34d", "lightblue": "#8fcdf0",
           "blue": "#2f6fd6", "pink": "#f47fb0", "purple": "#8a55c4", "brown": "#8b5a2b", "skin": "#f3c99a",
           "grey": "#b9b9b9", "black": "#3a3632"}
names = list(CRAYONS)
cl = lab(np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in CRAYONS.values()], float))
clear = toy & ~dark & ~((L[..., 0] > 92) & (np.abs(L[..., 1]) < 6) & (np.abs(L[..., 2]) < 6))
clear = ndimage.binary_erosion(clear, iterations=4)  # not the blend at the edge of a line (it looks brown)
near = np.argmin(((L[clear][:, None, :] - cl[None]) ** 2).sum(-1), axis=1)
share = np.bincount(near, minlength=len(names)) / max(1, len(near))
colors = [CRAYONS[names[i]] for i in np.argsort(-share) if share[i] >= 0.04 and names[i] != "black"][:PENCILS]
colors.append("#3a3632")  # and a dark one for the wheels and black parts

ref = Image.fromarray(np.dstack([rgb.astype(np.uint8), (toy * 255).astype(np.uint8)]), "RGBA")
ref.thumbnail((320, 320))
b = io.BytesIO(); ref.save(b, format="PNG", optimize=True)
data = {"svg": svg, "ref": "data:image/png;base64," + base64.b64encode(b.getvalue()).decode(), "colors": colors}
open(out, "w").write(json.dumps(data))
print(f"{out}: {len(svg) // 1024} KB lines, ref {len(b.getvalue()) // 1024} KB, pencils {colors}")
