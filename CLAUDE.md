# Pointella Floater

A face drawn as dots (WebGL2, plain ES modules, no build step): the floater (overlay.html), the singer
(tests/test-sing.html), its mini-games (games/). Split off from phexdsa-ui/pointella on 2026-12-28 (Phex: "yes head out").

## Tests are a must for new features

- Every new feature and every change to how one behaves comes with tests in the same pull request. No tests, no merge.
- A test page lives in `tests/` and gets an entry at the TOP of `tests.js`. It writes `ok   ...` / `FAIL ...` lines to
  `<pre id="out">`, starts with "running" and ends with `N checks, all passed` (or `N checks, K FAILED`).
- Test what the person does: tap, hold and drag with `tests/test-touch.js`. Put a page back the way it was.
- Android-only parts: a fake `window.Android` that records calls. What only a phone shows, say so in the pull request.
- A bug fix gets a check that fails without the fix.
- A frame under test stays on screen (`position: fixed`): offscreen frames stop rAF. Stub `requestFullscreen` to refuse.
- `PW_MODULES=<folder>/node_modules node tests/run-all.mjs [pages at once] [name]` runs them; GitHub runs the pages a
  pull request touches and all of them at night ([docs/testing.md](docs/testing.md)). Wait for **Browser tests** before merging.
- Phex runs Run all on the phone in a Firefox-style browser: avoid WebKit-only checks.

## Look

All UI follows [docs/brand.md](docs/brand.md): night ground, the face's blue as the only glow of the controls, mood dots,
Fredoka + Bungee, discs and pills, dots instead of lines. Use the tokens and `.pt-*` classes in `ui/brand.css`. Controls
never overlap (Phex: "overlaps like those are a nogo"). Every page has a full screen key (`ui/fullscreen.js`).

## Conventions

- Only "Phex" may appear as a name in files, commits, branches and pull requests: no other name, no local home path.
  In every clone once: `node tools/names.mjs setup` turns on the check before each commit; GitHub checks too ([docs/names.md](docs/names.md)).
- Never name other companies' games, apps or brands in samples and screenshots.
- Pull requests: Phex's standing word is "just merge them when they are done": finished and green may be merged.
- `tests.js`, `home.js`, `docs/gaps.md`, `docs/README.md` merge by keeping both sides; run `node tests/check-lists.mjs` after.
- Pages load `test-errors.js` as a plain script first. Import code by a literal relative path (the site stamps it, [docs/fresh-files.md](docs/fresh-files.md)).
- App WebViews never navigate away from the app's own pages.
- Shared copies with phexdsa-ui/pointella are listed in [docs/gaps.md](docs/gaps.md): a change to one goes in both.
- The root keeps only the entry pages, the lists, `test-errors.js`, `version.js` and licence files.
- Code is MIT; names, icons, thumbs and face art are reserved (`NOTICE.md`).

## Docs

Every pull request keeps `docs/` true and says which docs changed. What stays open goes into `docs/gaps.md`.
