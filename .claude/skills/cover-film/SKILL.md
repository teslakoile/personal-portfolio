---
name: cover-film
description: Make or change a project cover film, the short looping video that plays on a project's cover tile in the Projects section (a product UI that is used on screen, over a moving ground). Use this whenever Kyle asks for a cover to be animated, "motion graphics", a GIF or video cover, a splash that moves, or a film like the Zervo or VSenses one, even if he does not say "film". Read it before touching scripts/covers/scenes, scripts/covers/scene.mjs, CoverVideo.tsx, or the MOTION map in Projects.tsx. For the still cover underneath, read .claude/skills/project-cover/SKILL.md.
---

# Cover films

A cover film is a 6 to 9 second loop that plays over a project's still cover. One white card shows the product being used: a pointer clicks, text is typed, the card changes shape from scene to scene, and the last scene shows the change landing on another screen of the product. The ground behind it stays one colour and keeps moving. Kyle took Zervo and VSenses through about ten rounds on 2026-12-06, after pointing at the covers on rachelchen.tech, and approved both films as the standard. This file records what he accepted.

The two reference films:

- `scripts/covers/scenes/vsenses.html`: two scenes and a toast. Start from this one.
- `scripts/covers/scenes/zervo-table.html`: four scenes, typing with highlighted words, a price that rolls over. The film Kyle approved first.

Both are built on the shared `film.js` and `film.css`. Kyle approved the motion in them (the springs, the fade through, the corners), so a new film uses them as they are. Do not change `film.js` or `film.css` to suit one film: a change there changes every film. If a film needs a new kind of motion, add a helper beside the existing ones and leave their behaviour alone.

## Where things are

| Thing | Path |
|---|---|
| A film's source, one page per project | `scripts/covers/scenes/<name>.html` |
| Shared motion (ground, card, pointer, typing, easing) | `scripts/covers/scenes/film.js` |
| The pointer (hand movement, shapes, colour) | `scripts/covers/scenes/hand.js` |
| Shared frame (tile, ground, card, pointer, header) | `scripts/covers/scenes/film.css` |
| Renderer | `scripts/covers/scene.mjs` |
| Shipped films | `public/projects/covers/f-<name>.mp4` |
| Which film a project plays | `MOTION` in `app/_brand/sections/Projects.tsx` |
| Playback on the page | `app/_brand/sections/CoverVideo.tsx`, `.coverVideo` in `sections.module.css` |
| Films side by side | `/samples/cover-film` (`app/samples/cover-film/page.tsx`) |
| Films in the landing scroller | `app/page.tsx` (`motion: "loop"`), the same as option V on `/samples/projects-entry` |

## The standard

Each rule came from a round Kyle rejected or a change he asked for.

- **Show the product being used, then the effect.** Open on the input (a composer, a form), let the pointer use it, and end on the screen the action changed: Zervo's price change ends on the Service Master table with the row lit and the price rolling over. Kyle asked for this after a film that ended on a plain "done" card.
- **One white card that changes shape.** Every scene is a layer inside the same card; the card dips about 3% just before the cut (anticipation), then springs to the new size and overshoots it; the old layer fades out and the new one pops in after it, scaling up from 94% on its own spring (`Film.card`). Kyle rejected an eased morph with no overshoot as "very linear, no pop" (2026-12-06). Use `Film.dspring` for anything that arrives (the toast, a new booking, a value picked in a field, a number rolling over); keep plain easing for fades. Every spring stops within `Film.SETTLE` (0.7 s), so leave that long between the last cut and T. The two layers never overlap: a crossfade leaves a frame with two screens on top of each other. A hard cut with no fade was also tried and rejected: Kyle found the motion worse. A version where a separate page slid up from the bottom of the tile looked "quite terrible".
- **A header that stays.** The product's name or panel title (with its mark) sits at the top of the card from the first frame through every scene that belongs to it ("Zervo AI", "Quick Booking"). It leaves only when the card turns into another screen with its own title, and comes back with the opening scene.
- **One ground colour, always moving.** Use the project's ground colours from `scripts/covers/grounds.py`. The colour does not change between scenes; the blobs sweep wide loops, breathe, and a band of light crosses once per loop (`Film.ground`). Small drifts were too subtle to see: Kyle asked "is the bg even changing?".
- **Real strings, made-up records.** Labels, buttons, busy states, and success messages come from the product's code as it is today (`git fetch`, then `git show origin/main:<path>`; never pull or check out in Kyle's other repos). Names, prices, and times are made up. Name the source files in the film's header comment.
- **Do not linger at the end.** Once the effect lands, hold about 1.3 seconds and return. Zervo's table first held 2.7 seconds and "takes too much time there".
- **A seamless loop.** Frame T must equal frame 0: every state the film sets (typed text, highlights, a button's ready colour, a busy label) is reset before the card returns to the opening scene. Two films jumped on the restart because the Send button stayed blue and an empty highlight left a thin line.
- **Every frame is a good still.** Kyle paused the films and found frames that "look really weird and bad". Any frame, paused at random, must look like a finished product screenshot. That rules out:
  - text cut off by the card's edge while the card resizes (a layer scales to fit the card instead, which `Film.card` does);
  - blurred or ghosted text (no `filter: blur` on text, and no frame with two layers on top of each other). A frame partway through a short fade is fine: smooth motion matters more than a perfect still in the 0.2 s of a scene change;
  - a blank or half-built card (a new layer comes in whole, never row by row);
  - the pointer resting on a label, or a click ring floating where nothing was clicked (click a button beside its label, and move the pointer off the card right after);
  - a toast squeezed into the card (`Film.toast` sets it on the card's bottom edge and `Film.lift` raises the card 8px, so card and toast are centred together);
  - columns that run together in a table (drop a column, such as Zervo's Code, before shrinking the gaps);
  - content touching or cut by the card's bottom edge (leave at least 10px under the last row).
- **No empty placeholder states.** A "thinking" card of grey skeleton bars read as empty. Show something real instead: Zervo shows the user's request as a chat bubble with typing dots.
- **Tight corners, the same as the still covers.** The card is 5px, which matches the still covers' `2.56cqh` on a 190px tile; anything inside it is rounder than nothing and no rounder than the card: fields, buttons, and table frames 4px, small blocks and the toast's button 3px, the toast 5px. Only circles (avatars, the send button, dots) go to 50%. The first films used 12px, and Kyle asked to make sure the corners are not too round.
- **Readable at tile size.** The tile is 304 x 190 CSS px. Body text 9.5 to 12.5px, nothing smaller; the card at most about 270 x 165. Cut fields and rows until it fits, and leave room for anything that pops in (a toast, a note) so it never covers a row.

## Workflow

### 1. Write the storyboard

Pick the one action the product is known for (the still cover's feature is usually right) and write the scenes with times in the film's header comment, as `vsenses.html` does. A typical shape:

| Scene | Time | What happens |
|---|---|---|
| Input | 0 to about 3 s | The pointer clicks a field, text is typed, a value is picked, the main button is pressed and shows its busy label |
| Working (optional) | about 0.7 s | A short state such as Zervo's "thinking" card |
| Effect | about 3 s | The card becomes the screen the action changed; the changed item drops in, lights up, or rolls over; a success note or toast appears |
| Return | 0.7 s (`Film.SETTLE`) | The card springs back into the input, empty again; T is the return cut plus 0.7 s |

### 2. Get the product's strings and colours

Read the feature's component, its message file, and its colour tokens. Use the logo in `public/projects/marks/`.

### 3. Build the film

Copy `scripts/covers/scenes/vsenses.html` to `<name>.html` and change, in order:

1. The header comment: scenes, sources, what is made up.
2. The layer markup inside `#card`, one `.L` element per scene, plus `#hd` and a hidden `.who` copy in each layer that shows the header.
3. The layer CSS. Keep all type at 9.5px or more.
4. In the script: `T`, `PAL` (base plus four blob colours), `CUTS`, `SIZE` (each layer's width and height, matching its CSS), `LAYER`, `RESET` (just before the return cut), `CLICKS`, the pointer path, and each scene's own animation.

`film.js` gives you `Film.ground`, `Film.card` (the scene swap; cuts are `[time, from, to]`), `Film.lift` and `Film.toast` (a toast on the card's edge), `Film.header`, `Film.pointer`, `Film.chars` (splits text for typing), `Film.at` (an element's position once its scene has settled, for the pointer path), `Film.bump` (a press), `Film.dspring` (a damped spring for anything that arrives), `Film.SETTLE`, and the easings `ease`, `smooth`, and `inOut`. Everything is a pure function of `t`, so any frame can be rendered alone.

Pointer rules: load `hand.js` after `film.js` and call `Film.hand({ color, hand, text })` first. `color` is the product's own colour, `hand` selects what it can click (the arrow turns into a hand), and `text` selects its fields (a text beam). Kyle picked this on 2026-12-27 (option C on `/samples/film-cursor`), after finding the old pointer "too basic and robotic" and the same in every film: that one was a black arrow on an even glide that always bent the same way. Now each move is fast, lands a little off, and is corrected, on its own curve; `seed` draws another set if a path crosses text badly. The shape changes in one frame, as a real cursor does: a morph showed jagged blobs. Keep moves at most about 800 px/s at their peak: faster ones jump 30 px or more between frames and look like teleporting, which Kyle rejected. Give a move across the card at least 0.55 s and a short move at least 0.35 s, and check with `node scripts/covers/pointer-speed.mjs <name>`. It does not visit a spot just to wait there: while text is typed it moves on to the next control. It enters from just off the tile, clicks a field before typing in it, waits somewhere it covers no text while typing, presses the main button, then leaves before the effect scene.

### 4. Render and check

```bash
node scripts/covers/scene.mjs <name> --sheet
```

It writes `public/projects/covers/f-<name>.mp4` (30 fps, H.264), the frames in `output/covers/scenes/<name>/`, and a 4 x 4 contact sheet in `output/covers/scenes/<name>-sheet.png`. The contact sheet shows the settled scenes; it skips most in-between frames, which is where the bad stills were. Check both:

```bash
python3 scripts/covers/freeze.py <name> --cuts 2.2 3.0 5.1 7.5   # every 2nd frame through each scene change
python3 scripts/covers/freeze.py <name> 0.9 1.8 3.9 5.6          # any moments, such as clicks and a toast arriving
```

Open each sheet with the Read tool and judge every frame as a still:

- the pointer never covers text being typed or read, and its click ring sits where it clicked;
- consecutive frames through each pointer move and scene change (`freeze.py <name>` with every frame's time) show smooth steps, with no jump;
- no label touches its value, no text wraps or is cut off, nothing is blurred or ghosted;
- no card is blank or half built, and nothing that pops in covers a row;
- the last frame matches frame 0 (`freeze.py <name> 0 <T minus one frame>`).

Then check the pointer: `node scripts/covers/pointer-speed.mjs <name>` must report every move under 800 px/s.

Then have a fresh agent review the frames, as the project-cover skill does for stills: give it the frame folders, what the product is, and the bar ("any frame paused at random looks like a polished product screenshot"), and ask for frame numbers, the element, and a fix. On Zervo and VSenses this found the blank cards, the cut-off rows, and the pointer on labels.

Then view it playing: add it to `FILMS` in `app/samples/cover-film/page.tsx` and open `/samples/cover-film` in Kyle's Chrome. Chrome pauses a muted video that is off screen, so scroll a film into view before checking that it plays.

A film is about 70 to 110 KB per second, mostly from the moving ground and grain.

### 5. Register it

Set the project's entry in `MOTION` in `Projects.tsx` to `"f-<name>"`. A name that starts with `f-` draws the whole tile, so `CoverVideo` shows it at every tile width. The landing page plays it in the Projects scroller (on since 2026-12-07). With a mouse over a cover, the film fades to the still cover, the cursor turns into the pointing hand, and the scroller stops stepping until the mouse leaves the cover.

### 6. Show Kyle

Send the MP4 and the contact sheet, give the scene table with times, and list what differs from the real product: made-up records, shortened labels, placeholder shapes. When trying a new idea, keep the current film and add the new one as another option on `/samples/cover-film`, so he can compare them playing.

Before calling it done: `npm run lint`, `npx tsc --noEmit`, `npm run build`.
