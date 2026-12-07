// Shared motion for cover films (scripts/covers/scenes/*.html). A film calls
// these from its own window.frame(t); scripts/covers/scene.mjs renders it.
// See .claude/skills/cover-film/SKILL.md.
window.Film = (() => {
  const W = 304, H = 190;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  /** how far t is through [a, a + d], 0 to 1 */
  const p = (t, a, d) => clamp((t - a) / d);
  const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
  /** a damped spring, s seconds after release, going from 0 to 1 with an
      overshoot: f is its frequency in Hz, zeta its damping (0.5 overshoots
      about 16%, 0.7 about 5%). It reaches exactly 1 by SETTLE seconds, so a
      film can loop on a frame where every spring has stopped. */
  const SETTLE = 0.7;
  const dspring = (s, f = 2.4, zeta = 0.5) => {
    if (s <= 0) return 0;
    if (s >= SETTLE) return 1;
    const w = 2 * Math.PI * f, wd = w * Math.sqrt(1 - zeta * zeta);
    const r = Math.exp(-zeta * w * s) * (Math.cos(wd * s) + (zeta * w / wd) * Math.sin(wd * s));
    const taper = 1 - Math.pow(s / SETTLE, 4); // fades the last of the wobble to zero
    return 1 - r * taper;
  };
  /** minimum-jerk ease: starts and stops with no jolt; peak speed 1.9x the average */
  const smooth = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
  const inOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  /** a spring settling from 0 to 1, with a small overshoot */
  const spring = (x) => { x = clamp(x); return 1 - Math.exp(-6 * x) * Math.cos(9 * x) * (1 - x * 0.2) * (x < 1 ? 1 : 0); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(" ")})`; };
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  /** a press that dips and comes back, from any of the click times */
  const bump = (t, clicks, len = 0.2) => Math.max(0, ...clicks.map((c) => Math.sin(Math.PI * p(t, c - 0.02, len))));

  /* the ground: one colour all film; four blobs sweep wide loops and breathe,
     each once or twice per T, and a band of light crosses once per T, so
     frame T is frame 0. pal = [base, blob, blob, blob, blob] */
  const BLOBS = [[60, 40], [250, 40], [90, 170], [240, 160]];
  const SPEED = [1, -1, 2, -1];
  function ground(t, T, pal) {
    $("#ground").style.background = pal[0];
    $$(".blob").forEach((el, i) => {
      const ph = (t / T) * Math.PI * 2 * SPEED[i] + i * 1.7;
      const [x, y] = BLOBS[i];
      el.style.background = pal[i + 1];
      el.style.left = `${x - 95 + Math.cos(ph) * 78}px`;
      el.style.top = `${y - 95 + Math.sin(ph) * 50}px`;
      el.style.scale = String(1 + 0.22 * Math.sin((t / T) * Math.PI * 4 + i * 1.3));
      el.style.opacity = "0.9";
    });
    const sw = ((t / T) * 1.6) % 1.6 - 0.3;
    $("#sheen").style.transform = `translateX(${sw * (W + 160) - 80}px) rotate(18deg)`;
  }

  /* scene changes. cuts are [time, from, to]; the first cut's `from` is the
     opening scene, and the last cut returns to it. A change is a fade
     through on springs: the card dips a touch just before the cut (the
     anticipation), then springs to its new size and overshoots it; the old
     layer fades and shrinks away over OUT, and the new one pops in after
     it, from IN_AT, scaling up from 94% on its own spring. The two layers
     never overlap, since two screens on top of each other is the ghost a
     paused frame shows. Leave SETTLE (0.7 s) after the last cut before the
     film loops. Each layer scales to fit the card while it resizes, so
     no frame crops a row. A new layer comes in whole: no row-by-row
     staggers inside it. */
  const OUT = 0.09, IN_AT = 0.07, IN = 0.14;
  function scene(t, cuts) {
    let from = cuts[0][1], to = from, at = null;
    for (const [c, a, b] of cuts) if (t >= c) { from = a; to = b; at = c; }
    return { from, to, at };
  }

  /* the one white card. size = {scene: [w, h]} (read every frame, so a film
     may change a scene's size as it plays), layer = {scene: selector}.
     press (0 to 1) sinks the card a touch; lift (px) raises it, to make
     room for a toast. Returns the card's current size. */
  function card(t, cuts, size, layer, press = 0, lift = 0) {
    const { from, to, at } = scene(t, cuts);
    const ks = at === null ? 0 : dspring(t - at, 2.3, 0.52);
    // anticipation: a small dip in the 0.1 s before the cut, released by the spring
    const pre = scene(t + 0.1, cuts).at;
    const antic = pre !== null && pre > t ? Math.sin(Math.PI * p(t, pre - 0.1, 0.1)) * 0.5 : 0;
    const [w0, h0] = size[from], [w1, h1] = size[to];
    const c = $("#card");
    const w = lerp(w0, w1, ks), h = lerp(h0, h1, ks);
    c.style.width = `${w}px`;
    c.style.height = `${h}px`;
    c.style.scale = String(1 - 0.015 * press - 0.03 * antic);
    c.style.transform = `translateY(${-lift}px)`;
    for (const [name, sel] of Object.entries(layer)) {
      const el = $(sel);
      let o = 0, dy = 0, sc = 1;
      if (at === null) o = name === from ? 1 : 0;
      else if (name === to) { const k = dspring(t - at - IN_AT, 2.6, 0.55); o = ease(p(t, at + IN_AT, IN)); dy = 6 * (1 - k); sc = 0.94 + 0.06 * k; }
      else if (name === from) { const k = inOut(p(t, at, OUT)); o = 1 - k; dy = -3 * k; sc = 1 - 0.04 * k; }
      // while the card is smaller than a layer, the layer scales to fit it,
      // so no frame shows a row cut off by the card's edge
      const [lw, lh] = size[name];
      const fit = Math.min(1, w / lw, h / lh);
      el.style.transformOrigin = el.querySelector(".who") ? "0 27px" : "0 0"; // under the header
      el.style.opacity = String(o);
      el.style.transform = `translateY(${dy}px) scale(${fit * sc})`;
      // while the spring overshoots wider than the layer, the layer stretches
      // with the card, so header bands and rows reach its edges
      el.style.width = `${Math.max(lw, name === to || at === null ? w : lw)}px`;
      el.style.visibility = o > 0 ? "visible" : "hidden";
    }
    return { from, to, at, w, h };
  }

  /* the toast (#toast, on the tile): it overlaps the card's bottom edge, and
     the card rises by LIFT px while it shows. Call lift() before card() and
     toast() after it. It comes in at `a` and leaves with the cut at `outAt`. */
  const LIFT = 8; // half the toast's overhang, so card and toast are centred together
  const lift = (t, a, outAt) => LIFT * dspring(t - a + 0.04, 2.2, 0.6) * (1 - dspring(t - outAt, 2.3, 0.7));
  function toast(t, a, outAt, cardH, cardLift) {
    const k = ease(p(t, a, 0.12)) * (1 - inOut(p(t, outAt, OUT)));
    const s = dspring(t - a, 2.6, 0.45);
    const el = $("#toast");
    el.style.top = `${H / 2 + cardH / 2 - cardLift - 11}px`;
    el.style.opacity = String(k);
    el.style.transform = `translate(-50%, ${(1 - s) * 14}px) scale(${0.9 + 0.1 * s})`;
    const chk = el.querySelector(".chk");
    if (chk) chk.style.transform = `scale(${0.6 + 0.4 * spring(p(t, a + 0.08, 0.45))})`;
  }

  /* the persistent header (#hd): fades out with the layers when the card
     turns into another screen at outAt, and comes back with the opening
     layer after the cut at backAt */
  function header(t, outAt, backAt) {
    const out = inOut(p(t, outAt, OUT)), back = ease(p(t, backAt + IN_AT, IN));
    const k = dspring(t - backAt - IN_AT, 2.6, 0.55);
    const hd = $("#hd");
    hd.style.opacity = String(t < backAt ? 1 - out : back);
    hd.style.transform = `translateY(${t < backAt ? -3 * out : 6 * (1 - k)}px)`;
  }

  /** a child of a layer coming in: opacity and a short rise, from time a */
  function rise(el, t, a, d = 0.24, y = 4) {
    const k = ease(p(t, a, d));
    el.style.opacity = String(k);
    el.style.transform = `translateY(${(1 - k) * y}px)`;
  }

  /** the centre of an element, in tile px, once its scene's card has settled */
  function at(sel, name, size, layer) {
    const el = $(sel), lay = $(layer[name]);
    let x = 0, y = 0, n = el;
    while (n && n !== lay) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    const [w, h] = size[name];
    return [W / 2 - w / 2 + x + el.offsetWidth / 2, H / 2 - h / 2 + y + el.offsetHeight / 2];
  }

  /** splits each matching element's text into one span per character, for typing */
  function chars(sel) {
    const out = [];
    for (const s of $$(sel)) {
      const text = s.textContent; s.textContent = "";
      for (const c of text) { const x = document.createElement("span"); x.textContent = c; s.append(x); out.push(x); }
    }
    return out;
  }

  /* the pointer: path is [[time, x, y], ...], eased between stops; it shrinks
     a little on each click and a white ring grows from the tip */
  const OFF = [W + 30, H + 20];
  /* the pointer moves like a hand on a mouse: each move starts and stops
     smoothly (minimum-jerk timing) and bows slightly to one side instead of
     running on a ruler line. Keep every move under about 800 px/s at its
     peak (scripts/covers/pointer-speed.mjs checks): faster, and at 30 fps it
     jumps 30 px or more between frames and reads as a teleport. */
  function along(t, path) {
    for (let i = 0; i < path.length - 1; i++) {
      const [a, ax, ay] = path[i], [b, bx, by] = path[i + 1];
      if (t <= b) {
        const k = smooth(p(t, a, b - a));
        const dx = bx - ax, dy = by - ay, bow = 0.08 * Math.sin(Math.PI * k);
        return [lerp(ax, bx, k) - dy * bow, lerp(ay, by, k) + dx * bow];
      }
    }
    return path[path.length - 1].slice(1);
  }
  function pointer(t, path, clicks) {
    const [x, y] = along(t, path);
    const down = bump(t, clicks.map((c) => c - 0.01), 0.16);
    $("#ptr").style.transform = `translate(${x - 1.5}px, ${y - 1.5}px) scale(${1 - 0.14 * down})`;
    // the ring stays where the click happened while the pointer moves on
    const c = clicks.find((c) => t > c && t < c + 0.27);
    const r = c === undefined ? 0 : p(t, c, 0.27);
    const [rx, ry] = c === undefined ? [x, y] : along(c, path);
    const ring = $("#ring");
    ring.style.left = `${rx}px`; ring.style.top = `${ry}px`;
    ring.style.opacity = String(r ? 0.8 * (1 - r) : 0);
    ring.style.transform = `scale(${0.4 + 0.7 * ease(r)})`;
  }

  return { W, H, OFF, IN_AT, SETTLE, clamp, p, ease, smooth, dspring, inOut, spring, lerp, mix, $, $$, bump, ground, scene, card, lift, toast, header, rise, at, chars, pointer };
})();
