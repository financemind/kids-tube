"""A 2x2 picture of four framed steps (drawn in Persian order: 1 top right, 2 top left, 3 bottom right,
4 bottom left) -> four square pictures book/crafts/<name>-1..4.jpg for a craft page of the tablet book.

    cut_steps.py <grid.png> <name> [check.jpg]
"""
import sys

import numpy as np
from PIL import Image

im = Image.open(sys.argv[1]).convert("RGB")
dark = np.asarray(im).astype(int).sum(2) < 200


def frames(share):  # the frame lines: runs of rows or columns that are mostly dark, at least 3 px thick
    idx, out = np.where(share > 0.35)[0], []
    s = p = idx[0]
    for v in idx[1:]:
        if v != p + 1:
            out.append((s, p)); s = v
        p = v
    out.append((s, p))
    return [r for r in out if r[1] - r[0] >= 3]


c, r = frames(dark.mean(0)), frames(dark.mean(1))
assert len(c) == 4 and len(r) == 4, (c, r)
xs, ys = [(c[0][1], c[1][0]), (c[2][1], c[3][0])], [(r[0][1], r[1][0]), (r[2][1], r[3][0])]
sheet = Image.new("RGB", (1120, 280), "white")
for n, (ci, ri) in enumerate([(1, 0), (0, 0), (1, 1), (0, 1)], 1):
    (x0, x1), (y0, y1) = xs[ci], ys[ri]
    p = im.crop((x0 + 8, y0 + 8, x1 - 7, y1 - 7)).resize((560, 560), Image.LANCZOS)
    p.save(f"kids-tube/book/crafts/{sys.argv[2]}-{n}.jpg", quality=84)
    sheet.paste(p.resize((280, 280)), (280 * (n - 1), 0))
if len(sys.argv) > 3:
    sheet.save(sys.argv[3])
