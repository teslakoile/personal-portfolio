// The cover films' pointer (Kyle picked it on 2026-12-27, option C on
// /samples/film-cursor): it moves like a person's hand, takes the product's
// colour, and leans into each move. Load it after film.js, where it replaces
// Film.pointer, and tell it what the pointer can act on:
//   Film.hand({ color: "#1E7A4F", hand: ".go, .cite", text: ".txt" });
//
// Why: film.js spreads one minimum-jerk glide over a whole move and bows every
// move 8% to the same side. People surge at the target, land a little off it,
// and finish with a small correction (Fischer et al., arxiv.org/abs/2002.11596).
// ghost-cursor (Xetera, MIT) has the same parts, a curved path and a miss that
// is corrected, but picks them at random on every run. Here each move draws
// them from a seed, so a film renders the same every time and still loops.
//
// The arrow turns into a hand over buttons and an I-beam over fields. The
// three outlines come from cursor.js (github.com/cursor-js/cursor.js, MIT;
// its notice is in hand.LICENSE.txt).
(() => {
  const { W, H, clamp, p, ease, smooth, $ } = Film;
  /** hand and text are selectors inside the card; seed draws another set of paths */
  const opt = { color: "#111", hand: "button", text: "", seed: 1 };
  const SIZE = 1.12, LEAN = 10; // the lean is in degrees, at full speed
  Film.hand = (o) => Object.assign(opt, o);

  /* ---- the path ---- */
  const rng = (n) => { let s = (n * 2654435761) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
  const outside = (x, y) => x < 0 || y < 0 || x > W || y > H;
  function move(i, [a, ax, ay], [b, bx, by], t) {
    const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
    if (d < 1) return [bx, by];
    const r = rng(opt.seed * 97 + i), u = p(t, a, b - a);
    const side = r() < 0.5 ? -1 : 1, bend = (0.09 + 0.12 * r()) * d, wave = (r() < 0.5 ? -1 : 1) * (0.03 + 0.05 * r()) * d;
    const nx = -dy / d, ny = dx / d;
    // leaving the tile: one surge, nothing to aim at
    const aims = !outside(bx, by);
    const over = r() < 0.5 ? 1 : -1;
    const miss = aims ? Math.min(11, Math.max(2.5, d * (0.07 + 0.06 * r()))) * over : 0;
    const off = aims ? Math.min(6, d * 0.06) * (r() < 0.5 ? -1 : 1) : 0;
    const mx = bx + (dx / d) * miss + nx * off, my = by + (dy / d) * miss + ny * off;
    // the surge is quickest early and takes the first 64% of the move, longer
    // if it would pass the 800 px/s limit (pointer-speed.mjs); a pause of a
    // few frames follows, then the correction
    const part = clamp(Math.max(0.64, (1.875 * d * 1.25) / ((b - a) * 760)));
    const v = Math.min(1, u / (aims ? part : 1));
    const s = smooth(v * (1 + 0.22 * (1 - v))), c = aims ? smooth((u - 0.6) / 0.4) : 0;
    const arc = side * bend * Math.sin(Math.PI * Math.pow(s, 0.75)) + wave * Math.sin(2 * Math.PI * s);
    return [ax + (mx - ax) * s + (bx - mx) * c + nx * arc, ay + (my - ay) * s + (by - my) * c + ny * arc];
  }
  function along(t, path) {
    for (let i = 0; i < path.length - 1; i++) if (t <= path[i + 1][0]) return move(i, path[i], path[i + 1], t);
    return path[path.length - 1].slice(1);
  }

  /* ---- the shape ---- */
  // d, the hotspot in the drawing's own units, and its scale to tile px
  const SHAPES = {
    arrow: { d: "M24.9062 17.8506L14.3359 21.5273L14.2256 21.5664L14.1436 21.6494L6.91113 28.9932L0.762695 1.13574L24.9062 17.8506Z", at: [0.76, 1.14], k: 0.62 },
    hand: { d: "M23.4998 18.4814C23.4998 18.977 23.3973 19.5705 23.243 20.127C23.0885 20.6838 22.8709 21.2429 22.6209 21.665C22.3 22.2 21.7287 23.1686 21.4334 23.7158C21.1373 24.2647 20.8456 24.8427 20.6297 25.3525C20.4033 25.8872 20.2949 26.2683 20.2948 26.459V28.5H8.17854V26.459C8.17837 26.4263 8.16048 26.3279 8.06721 26.1494C7.9787 25.9801 7.84452 25.7795 7.67073 25.5547C7.32342 25.1055 6.85151 24.6042 6.36799 24.1289C5.88666 23.6558 5.40411 23.2179 5.04084 22.8984L4.43049 22.374C3.7144 21.752 2.8779 20.5534 2.53987 19.6787L0.59065 14.6357C0.391417 14.1199 0.531278 13.527 0.909986 13.1455L1.25374 12.9189C2.98409 12.2534 5.07437 12.8876 6.10139 14.457L6.59065 15.2041V2.58789C6.59067 1.4361 7.51816 0.500155 8.67854 0.5C9.81797 0.5 10.793 1.39936 10.8651 2.55957L11.1864 7.75293C11.4789 7.56878 11.8269 7.46292 12.1951 7.46289C13.2955 7.46289 14.2792 8.00349 14.8553 8.83398C15.1973 8.46339 15.6945 8.23344 16.2362 8.2334C17.3364 8.2334 18.3202 8.77406 18.8963 9.60449C19.2384 9.23394 19.7355 9.00396 20.2772 9.00391C22.0209 9.00391 23.4651 10.3557 23.4998 12.0625V18.4814Z", lines: "M11.6 17v5.4M15.3 17v5.4M19 17v5.4", at: [8.7, 0.6], k: 0.68 },
    text: { d: "M0.25 2.38333H3.25V14.1167H0.25V16.25H4.25V15.1833H5.25V16.25H9.25V14.1167H6.25V2.38333H9.25V0.25H5.25V1.31667H4.25V0.25H0.25V2.38333Z", at: [4.75, 8.25], k: 0.94 },
  };
  function kindAt(x, y) {
    if (outside(x, y)) return "arrow";
    const els = document.elementsFromPoint(x, y);
    const on = (sel) => sel && els.some((e) => e.closest("#card") && e.matches(sel) && getComputedStyle(e).visibility !== "hidden");
    return on(opt.hand) ? "hand" : on(opt.text) ? "text" : "arrow";
  }
  Film.pointer = (t, path, clicks) => {
    const [x, y] = along(t, path);
    // the shape changes in one frame, as the system cursor does, and stays an
    // arrow while the pointer only crosses a button on its way elsewhere
    const [qx, qy] = along(Math.max(0, t - 1 / 60), path);
    const kind = Math.hypot(x - qx, y - qy) * 60 > 260 ? "arrow" : kindAt(x, y);
    const g = SHAPES[kind];
    const svg = $("#ptr");
    svg.setAttribute("viewBox", "0 0 1 1");
    svg.style.cssText = "width:1px;height:1px;overflow:visible;transform-origin:0 0";
    svg.innerHTML = `<g transform="scale(${g.k}) translate(${-g.at[0]} ${-g.at[1]})" stroke="#fff" stroke-linejoin="round" stroke-linecap="round"><path d="${g.d}" fill="${opt.color}" stroke-width="${1.3 / g.k}" paint-order="stroke"/>${g.lines ? `<path d="${g.lines}" fill="none" stroke-width="${0.8 / g.k}"/>` : ""}</g>`;
    // the press: down fast, back up slower, about the tip
    const down = Math.max(0, ...clicks.map((c) => (t < c ? ease(p(t, c - 0.05, 0.05)) : 1 - ease(p(t, c + 0.03, 0.2)))));
    const [x0] = along(Math.max(0, t - 0.04), path), [x1] = along(t + 0.01, path);
    const lean = LEAN * Math.max(-1, Math.min(1, (x1 - x0) / 0.05 / 450));
    svg.style.transform = `translate(${x}px, ${y}px) rotate(${lean}deg) scale(${SIZE * (1 - 0.14 * down)})`;
    const c = clicks.find((c) => t > c && t < c + 0.27), r = c === undefined ? 0 : p(t, c, 0.27);
    const [rx, ry] = c === undefined ? [x, y] : along(c, path);
    const ring = $("#ring");
    ring.style.left = `${rx}px`; ring.style.top = `${ry}px`;
    ring.style.opacity = String(r ? 0.8 * (1 - r) : 0);
    ring.style.transform = `scale(${0.4 + 0.7 * ease(r)})`;
  };
})();
