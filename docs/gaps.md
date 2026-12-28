# Open gaps

Leftovers to pick up later. Remove a line in the pull request that closes it.

## Open

- The Android app builds here since 2026-12-28 but is not tried on a phone: installing over the one from the main project, the settings kept, the floater, the singer, Listen, Me, Games › Dice.
- After that the main project publishes one last app that looks for updates here, and the start page's "Get the app" (`repo` in `home.js`) points here.
- The signing key `WEB_SIGN_KEY` is not set here yet ([resources.md](resources.md), "The key"): no small updates and no list in Settings › Packs until it is.
- Games › Dice opens the dice app, or without it the dice table's page in the browser; it was a screen inside the app before. *Choice made while building.*
- `android/shell` is a copy of the main project's: `ReleaseCheck.REPO` is the one line that differs.
- Shared files are copies: `ui/brand.css`, `ui/brand.js`, `ui/fullscreen.js`, `ui/icons.js`, `games/playfield.js` and the parts of `src/face/` the main project's characters use. A change goes in both.
- `ui/icons.js` still holds every icon of Last Man Standing; the start page needs about ten.
- Some docs copied on 2026-12-28 still name pages of the main project (`docs/ui-patterns.md`, `docs/brand.md`, `docs/playfield.md`).

## Solved
