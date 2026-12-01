"""Add each video's length (seconds, "sec") to videos.json, so the TV can pick a
next video that fits the time left in the child's turn.

First, one list per channel with yt-dlp (fast: one request gives hundreds of
lengths). Then, for the few still missing, the video's own page, slowly.
Lengths already known are kept. Run: python3 kids-tube/tools/add_lengths.py
"""
import json
import os
import re
import subprocess
import sys
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
PATH = os.path.join(HERE, "..", "videos.json")


def channel_lengths(channel, upto=800):
    out = {}
    try:
        r = subprocess.run(["yt-dlp", "--flat-playlist", "--no-warnings", "-q", "--playlist-end", str(upto),
                            "--print", "%(id)s %(duration)s", f"https://www.youtube.com/channel/{channel}/videos"],
                           capture_output=True, text=True, timeout=600)
        for line in r.stdout.splitlines():
            vid, _, dur = line.partition(" ")
            if dur and dur not in ("NA", "None"):
                out[vid] = int(float(dur))
    except Exception as e:
        print("  failed:", e, file=sys.stderr)
    return out


def page_length(vid):
    try:
        req = urllib.request.Request(f"https://www.youtube.com/watch?v={vid}", headers={"User-Agent": "Mozilla/5.0"})
        html = urllib.request.urlopen(req, timeout=20).read().decode("utf8", "ignore")
        m = re.search(r'"lengthSeconds":"(\d+)"', html)
        return int(m.group(1)) if m else None
    except Exception:
        return None


def main():
    data = json.load(open(PATH))
    videos = [v for c in data["categories"] for v in c["videos"]] + [v for t in data.get("topics", []) for v in t["videos"]]
    known = {v["id"]: v["sec"] for v in videos if v.get("sec")}
    for c in data["categories"]:
        need = [v for v in c["videos"] if v["id"] not in known]
        if need and c.get("channel"):
            print(f"{c['key']}: {len(need)} without a length", flush=True)
            known.update(channel_lengths(c["channel"]))
    missing = sorted({v["id"] for v in videos if v["id"] not in known})
    print(f"{len(missing)} left for their own pages", flush=True)
    for i, vid in enumerate(missing):
        s = page_length(vid)
        if s:
            known[vid] = s
        time.sleep(1.2)
        if i % 25 == 0:
            print(f"  {i}/{len(missing)}", flush=True)
    for v in videos:
        if v["id"] in known:
            v["sec"] = known[v["id"]]
    open(PATH, "w").write(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
    print("with a length:", sum(1 for v in videos if v.get("sec")), "of", len(videos))


if __name__ == "__main__":
    main()
