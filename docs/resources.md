# Big files: downloaded once

The voice filter, the face tracking and the library songs are not in the APK.
The app downloads a file when it is first needed, keeps it, and after an
update downloads only what changed.

Phex 2026-12-22: "shall we create a resource bundle which gets only downloaded
once and extended if the hash doesnt match?" The Pointella app had grown to
359 MB, and every update downloaded all of it again.

## What is where

| App | In the APK | Downloaded once, when first needed |
| --- | --- | --- |
| Pointella | all pages and scripts, the faces, the singer's first song | the voice filter (Listen, 26 MB), the face tracking (Me, 19 MB), the two library songs (one at a time) |

- So the floater works offline right after installing. Offline before its first download, Listen uses its light filter.

## How it works

- **The list.** The build (`android/tools/split-res.mjs`) takes the files named
  in `android/tools/res-bundles.mjs` out of the app's web folder and writes
  `res-list.json` into the APK: for each path its SHA-256, size and bundle.
- **The store.** The workflow puts each file into the GitHub release `res`,
  named by its hash (`android/tools/upload-res.sh`), before the APK goes out,
  and stops if one is missing. The same content has the same name in every
  build, so nothing is uploaded or downloaded twice.
- **The app.** `WebAssets.open` looks in the APK, then in the list
  (`ResFiles.java`). A page or `VoiceModel` just reads its file and need not
  know. The first read downloads it into `files/res/<hash>`; the rest of its
  bundle follows in the background (`each: true`: only the file asked for).
- **Pointella Assets** (in the main project): with that app on the phone the files are kept there, once for all our apps; without it everything
  here is as described.
- **After an update** the app opens with the new list: files it does not name
  are deleted; on Wi-Fi the changed files of bundles in use come at once,
  otherwise when they are needed. *Choice made while building.*
- **What the person sees.** The voice filter
  and the face tracking say "Getting the voice filter, 26 MB, only this once",
  or that it needs the internet once. Meanwhile Listen uses the light filter.
- **Safety.** The list is inside the APK, so the release can only give the
  bytes that build was made with. Anything else is refused and not kept.

## Adding files

- A new big file: add it to `copyWeb` (`android/app/build.gradle.kts`) and, when no pattern fits, to `res-bundles.mjs`.
- Never delete files from the release `res` by hand: an app that was not
  updated yet still asks for its own. GitHub allows 1000 files in a release;
  the upload warns from 900.

## Pages and scripts

Phex 2026-12-22: "should the starting page itself become a bundle downloader for
rhe scripts and pages?", then "good. follow up plan" and "just continue". An
update that changed only pages and scripts is one download of 1 to 2 MB with no
install; a change to the Android part still needs the new APK. Same bubble, same
tap: the app takes the set when it fits, else the APK.

**What a build makes** (`android/tools/web-set.mjs`). Beside the APK in the same release:

| File | What it is |
| --- | --- |
| `web-<app>.json` | the list: build, `native`, the bundle's hash, every file with its hash and size |
| `web-<app>.json.sig` | the list's signature |
| `web-<app>.bin` | the files one after another, gzipped |

- `native` is a hash of the app's Java, manifest and build files. A set fits
  only an APK with the same one.
- Files over 1 MB are not in the bundle (`stay`). The APK must have the same
  bytes, else it is the APK's turn.
- The set has its own `res-list.json`, so a changed model still comes from `res`.

**The three rules** (`WebSet.java`):

1. **All or nothing.** The set is unpacked beside the one in use and every file
   checked. Only then `state.json` names it, and all open pages load again. A
   file the set does not list is "not found", even when the APK has one, so old
   and new never mix.
2. **A way back.** The APK keeps its own pages. The start page's last line is
   `window.__started = true`. If a new set has not said so after 40 seconds on
   screen, or in three starts, it is dropped, the app says so and is back on its
   own pages. That build is not offered again; the next one is. Once a set has
   started it is trusted. *Times and counts chosen while building.*
3. **Signed.** The list's signature is checked with the public key in
   `WebSet.java` before the list is read. An older build is never taken.

An APK that is as new as the set, or has another Android part, wins over it.

**A preview APK** takes the updates of its own branch's preview release first, as
long as that has something newer than the phone; else the regular ones. So a
second push to a branch can be tried on the phone as a set, also when main has
built since (on 2026-12-22 main's whole app replaced a preview that way).

**Trying it on a phone**: run the Android APK workflow by hand on the branch with
`try_update`. Its APK is numbered 20 builds ahead of main's, so it installs
whatever main builds meanwhile, and the same release already holds its set, one
build newer. So one install and one tap show the whole way. The phone takes
regular builds again once main has passed that number.

## The key

This project needs its own: the main project's can't be read back. Until it is set, updates come as whole APKs and no pack list goes out ([gaps.md](gaps.md)).

`WEB_SIGN_KEY` (GitHub › Settings › Secrets and variables › Actions) is an EC
P-256 private key in PEM form. `android/tools/sign-sets.mjs` signs the sets and
the packs' catalog (`packs.json.sig`) with it; `KEY` in `WebSet.java` is its
public half. The private key is nowhere else: not in the repo, not in a chat.

- **No secret**: the build warns, publishes no sets and leaves the packs'
  release alone. The apps then update by APK.
- **A new key**: [ui/sign-key.html](../ui/sign-key.html) makes one on the phone: the secret half goes
  from the clipboard into GitHub, the public half into `KEY`. By hand: `openssl ecparam -name prime256v1 -genkey -noout | openssl pkcs8
  -topk8 -nocrypt` makes one, `openssl pkey -pubout -outform DER | base64 -w0`
  prints the public half for `KEY`. Apps with the old key refuse the new sets and
  take the next APK, which brings the new key.

The APKs themselves are signed with the public debug key, as before: the
signature here guards what is downloaded as code without Android's installer.

## Tests

- `ResFilesTest` (JVM): one download, only changed files after an update, wrong
  bytes refused, offline and back, byte ranges, cleaning up.
- `tests/check-lists.mjs`: the split.
- `WebSetTest` (JVM): signature, fit, broken and cut-off sets, the way back.
- `tests/check-lists.mjs` also: the set's build step, signing, and that the start
  pages end with `window.__started`. `tests/test-web-set.html`: that they get there.
