#!/usr/bin/env python3
"""Freeze-frame sheet for a cover film: the frames at given times, four across,
so you can judge each one as a still (.claude/skills/cover-film/SKILL.md).

  python3 scripts/covers/freeze.py <name> 2.2 2.26 2.32 ...   frames at these seconds
  python3 scripts/covers/freeze.py <name> --cuts 2.2 3.0 ...   every 2nd frame through
                                                                each scene change

Reads output/covers/scenes/<name>/ (render with scene.mjs first) and writes
output/covers/scenes/<name>-freeze.png.
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
name, rest = sys.argv[1], sys.argv[2:]
FPS = 30
d = ROOT / "output/covers/scenes" / name
if rest and rest[0] == "--cuts":
    frames = []
    for c in map(float, rest[1:]):
        start = round(c * FPS) - 1
        frames += range(start, start + 12, 2)
else:
    frames = [round(float(x) * FPS) for x in rest]
last = len(list(d.glob("*.png"))) - 1
frames = [min(max(f, 0), last) for f in frames]
args = []
for f in frames:
    args += ["-i", str(d / f"{f:04d}.png")]
n, c = len(frames), 4
layout = "|".join(f"{(i % c) * 912}_{(i // c) * 570}" for i in range(n))
out = ROOT / f"output/covers/scenes/{name}-freeze.png"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *args, "-filter_complex",
                f"xstack=inputs={n}:layout={layout}:fill=black,scale=1368:-1", str(out)], check=True)
print(f"{n} frames ({', '.join(map(str, frames))}) -> {out.relative_to(ROOT)}")
