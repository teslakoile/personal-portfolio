"""Draws one cover ground into a drafts folder, to try colours and seeds
without rewriting the shipped grounds. Takes the same arguments as a
ground(...) line in grounds.py, as JSON.

  python3 scripts/covers/ground-one.py <name> '<json>' [out dir, default output/covers/drafts/]
  e.g. python3 scripts/covers/ground-one.py mise '{"seed": 143, "stops": [[0,"#7e5b0e"],[0.4,"#c99a1e"],[0.72,"#edcb62"],[1,"#f7e9b8"]], "cells": [3,2], "warp": 0.2, "tilt": [0.3,0.2], "centre": 0.5}'

Writes <out dir>/bg-<name>.webp. When the ground is chosen, copy the same
values into a ground(...) line in grounds.py.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from grounds import ground

name, spec = sys.argv[1], json.loads(sys.argv[2])
dest = sys.argv[3] if len(sys.argv) > 3 else "output/covers/drafts/"
os.makedirs(dest, exist_ok=True)
kw = {k: (tuple(v) if isinstance(v, list) else v) for k, v in spec.items() if k not in ("seed", "stops")}
ground(name, spec["seed"], [tuple(s) for s in spec["stops"]], dest=dest.rstrip("/") + "/", **kw)
print(f"{dest.rstrip('/')}/bg-{name}.webp")
