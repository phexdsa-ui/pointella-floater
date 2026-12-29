# Open gaps

Leftovers to pick up later. Remove a line in the pull request that closes it.

## Open

- Small updates (pages only, no install) with this project's own key: the first one comes with the next change to the pages, not yet seen on a phone. Settings › Update and Settings › Packs work there (Phex, 2026-12-28).
- Games › Dice opens the dice app, or without it the dice table's page in the browser; it was a screen inside the app before. *Choice made while building.*
- `android/shell` is a copy of the main project's: `ReleaseCheck.REPO` and `WebSet.KEY` are the lines that differ.
- Shared files are copies: `ui/brand.css`, `ui/brand.js`, `ui/fullscreen.js` (there `games/lms/fullscreen.js`), `ui/icons.js` (there `games/lms/icons.js`), `games/playfield.js`, `games/kit.js`, `tools/names.mjs` with its test, hooks and workflow, `src/core/` and the parts of `src/face/` the main project's characters use. A change goes in both.
- `ui/icons.js` still holds every icon of Last Man Standing; the start page needs about ten.
- Some docs copied on 2026-12-28 still name pages of the main project (`docs/ui-patterns.md`, `docs/brand.md`, `docs/playfield.md`).
- The singer's Library over other apps ([rings.md](rings.md), "Where rings are used"): not tried on a phone: the keyboard
  on the first tap on the search box, Back, ⬇ into Music/Pointella and the song in a music app, the question for the
  music permission. Before Android 10 a saved song stays in the app's own folder, where music apps don't see it.
- Center rings (tap / hold the middle) on the floater and the singer.
- Singer: flick throw, tap outside to shrink, ✕ closing the window, Android
  15 full-screen switch, split-voice speed, live AI filter speed. If centred
  taps on the big singer's ring still open Mood, suspect a native touch
  offset in `SingerOverlay`.
- Dot sculpt editing; the playfield on the mini-games.
- Rugged and Fierce faces: confirm the choices in [faces.md](faces.md#rugged-and-fierce)
  (names, icons, how far each goes, the look held on top); not yet seen on a phone.
- Pool: the face is wider than the pockets, so the cushions stop it before a corner pocket; it only drops now and then
  (worked out from the sizes in `games/pool.js`, 2026-12-23). Fine as it is, or should it drop like a cue ball? Phex's choice.
- Mini-games: when a game ends, `overlay.html` clears `game` before
  `closeMenu`, so the app gets `closeMenu`, never `gameOver`.

## Solved
