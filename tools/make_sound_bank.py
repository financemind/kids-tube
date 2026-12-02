"""Makes a sound bank for the worksheet pencil or eraser (tablet.html) from recordings.

    python3 make_sound_bank.py [--flat] [--clean] <name> <out-dir> <recording> [<recording> ...]

--clean keeps only the plain hiss: every 50 ms piece with a whistle-like tone in it (one frequency far
above the rest, which AI-made recordings have here and there and which sounds "alien") is left out.
--flat takes the recording's own strokes out completely (its loudness rises and falls about
9 times a second): only the paper's texture is left, and the hand alone sets the loudness.

Writes <out-dir>/<name>.m4a and <out-dir>/<name>.json.

What it does, so the tablet can follow the hand exactly:
1. Cuts out every pause: only the parts where the pencil really touches the paper
   are kept, joined with short crossfades, so the bank never has silence in it.
2. Evens out the loudness (a little, not flat), so the tablet sets the loudness
   from the hand's speed, not from the recording.
3. Marks every 20 ms how bright the sound is there (fast strokes sound brighter and
   a little louder than slow ones): a number 0-99, written to the json. The tablet
   plays the bright parts when the hand is fast and the soft parts when it is slow.
Needs ffmpeg and numpy.
"""
import json
import subprocess
import sys

import numpy as np

SR = 44100
FRAME = int(SR * 0.01)  # 10 ms
HOP = 0.02  # the brightness mark, every 20 ms


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype="<f4").astype(np.float64)


def highpass(x, f=150.0):
    a = np.exp(-2 * np.pi * f / SR)
    y = np.zeros_like(x)
    prev_x = prev_y = 0.0
    for i, v in enumerate(x):
        prev_y = a * (prev_y + v - prev_x)
        prev_x = v
        y[i] = prev_y
    return y


def active_parts(x):
    """The pieces where the pencil is on the paper (no pauses), 60 ms or longer."""
    n = len(x) // FRAME
    rms = np.sqrt(np.mean(x[: n * FRAME].reshape(n, FRAME) ** 2, axis=1) + 1e-12)
    on = rms > rms.max() * 10 ** (-26 / 20)
    parts, start = [], None
    for i, v in enumerate(list(on) + [False]):
        if v and start is None:
            start = i
        elif not v and start is not None:
            if i - start >= 6:
                parts.append(x[(start + 1) * FRAME:(i - 1) * FRAME])  # 10 ms off each edge: no clicks
            start = None
    return parts


def join(parts, fade=int(SR * 0.015)):
    out = parts[0].copy()
    ramp = np.linspace(0, 1, fade)
    for p in parts[1:]:
        if len(p) < 2 * fade or len(out) < fade:
            continue
        out[-fade:] = out[-fade:] * (1 - ramp) + p[:fade] * ramp
        out = np.concatenate([out, p[fade:]])
    return out


def level(x, flat=False):
    """Even the loudness out a little (the tablet sets it from the hand's speed); flat: fully."""
    win = int(SR * (0.025 if flat else 0.08))
    env = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, mode="same") + 1e-12)
    target = np.median(env)
    gain = np.clip((target / env) ** (1.0 if flat else 0.7), 0.15 if flat else 0.3, 8.0 if flat else 6.0)
    y = x * gain
    return y / (np.abs(y).max() + 1e-9) * 0.89


def clean(x):
    """Only the plain hiss: 50 ms pieces without a whistle-like peak, in runs of 100 ms or more, rejoined."""
    n, hop = 2048, int(SR * 0.05)
    win, f = np.hanning(n), np.fft.rfftfreq(n, 1 / SR)
    peak, noisy = [], []
    for s in range(0, len(x) - n, hop):
        m = np.abs(np.fft.rfft(x[s:s + n] * win)) + 1e-12
        band = m[(f > 300) & (f < 12000)]
        peak.append(band.max() / np.median(band))
        noisy.append(np.exp(np.mean(np.log(m))) / np.mean(m))
    peak, noisy = np.array(peak), np.array(noisy)
    ok = (peak < np.median(peak) * 1.4) & (noisy > np.median(noisy) * 0.8)
    runs, start = [], None
    for i, v in enumerate(list(ok) + [False]):
        if v and start is None:
            start = i
        elif not v and start is not None:
            if i - start >= 2:
                runs.append(x[start * hop:(i - 1) * hop + n])
            start = None
    print(f"clean: kept {ok.sum()} of {len(ok)} pieces in {len(runs)} runs")
    return join(runs)


def brightness(x):
    """Every 20 ms: 0 (soft, dark) to 99 (bright, a fast stroke)."""
    hop, n = int(SR * HOP), 1024
    win = np.hanning(n)
    freqs = np.fft.rfftfreq(n, 1 / SR)
    cent, loud = [], []
    for s in range(0, max(1, len(x) - n), hop):
        seg = x[s:s + n] * win
        mag = np.abs(np.fft.rfft(seg))
        cent.append(float((freqs * mag).sum() / (mag.sum() + 1e-9)))
        loud.append(float(np.sqrt(np.mean(seg ** 2))))
    rank = lambda v: np.argsort(np.argsort(v)) / max(1, len(v) - 1)
    score = 0.7 * rank(np.array(cent)) + 0.3 * rank(np.array(loud))
    return [int(v) for v in np.round(rank(score) * 99)]


def main():
    args = sys.argv[1:]
    flat, keep_clean = "--flat" in args, "--clean" in args
    args = [a for a in args if a not in ("--flat", "--clean")]
    name, out_dir, files = args[0], args[1], args[2:]
    parts = []
    for f in files:
        parts += active_parts(highpass(decode(f)))
    x = level(join(parts), flat)
    if keep_clean:
        x = clean(x)
    if flat:  # it plays round and round: the end fades into the beginning, no click at the seam
        fade = int(SR * 0.05)
        ramp = np.linspace(0, 1, fade)
        x[:fade] = x[:fade] * ramp + x[-fade:] * (1 - ramp)
        x = x[:-fade]
    q = brightness(x)
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-c:a", "aac", "-b:a", "160k", f"{out_dir}/{name}.m4a"], input=pcm, check=True)
    json.dump({"hop": HOP, "dur": round(len(x) / SR, 3), "q": q}, open(f"{out_dir}/{name}.json", "w"), separators=(",", ":"))
    print(name, f"{len(parts)} pieces, {len(x) / SR:.1f} s of sound, {len(q)} marks")


if __name__ == "__main__":
    main()
