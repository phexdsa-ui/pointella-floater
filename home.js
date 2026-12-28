// What the start page (index.html) shows above the tests. Data only.
//
// FEATURED: the cards, each in a section, in the order they show:
//   'face'   the face itself: the floating app, the singer (the pages with a card in tests.js follow them)
//   'games'  what you play
//   kind 'page' opens a page inside the start page, fullscreen (file; card: its picture; go: its button, default 'Open').
//   kind 'apk' is a download (releases, asset, note; repo: where its releases are, default REPO). tag: the small word over the title. big: the whole row.
// NEWS: recent changes, newest first. Add new entries at the TOP. The first NEWS_SHOWN are cards with a picture,
//   the rest a list behind "Older news".
//   date: 'YYYY-MM-DD', text: one line, title: a few words (for a card), pic: its picture (default: its page's card),
//   page: optional page it is about, pr: optional pull request number.

export const REPO = 'https://github.com/phexdsa-ui/pointella-floater';

export const FEATURED = [
  {
    section: 'face', kind: 'apk',
    title: 'Floating face for Android',
    about: 'The dot face floats over your other apps. Tap, flick and hold it for the menu.',
    // GitHub release with the build from main (tag "app"; branch builds are
    // "preview-<branch>"). The card links the first that exists.
    // Built in the main project until the app has moved here (docs/gaps.md).
    repo: 'https://github.com/phexdsa-ui/pointella',
    releases: ['app'],
    asset: 'pointella.apk',
    card: 'thumbs/facetrack.jpg',
    note: 'Android 8 or newer. Allow installing from your browser when the phone asks.',
  },
  {
    section: 'face', kind: 'page',
    tag: 'Singer',
    title: 'Sing along',
    about: 'Your face drives the head, the song drives the mouth. Throw it around too.',
    file: 'tests/test-sing.html',
    card: 'thumbs/sing.jpg',
  },
  {
    section: 'games', kind: 'page', big: true,
    tag: 'Mini games',
    title: 'Mini games',
    about: 'Catch, Memory, Sculpt, Copy me, Sing-off, Pool and Herd Guard, each with its own page and leaderboard.',
    file: 'games/index.html',
    card: 'thumbs/games.jpg',
    go: 'Play',
  },
];

export const NEWS_SHOWN = 3;

export const NEWS = [
  { date: '2026-12-28', title: 'A home of its own', pic: 'thumbs/facetrack.jpg', text: 'The floating face, the singer and the face itself have their own project now. The bigger games stay where they were.' },
  { date: '2026-12-17', title: 'Two more faces', pic: 'thumbs/presets.jpg', text: 'Rugged and Fierce: a striking man and woman face, with a look held on top.', page: 'tests/test-faces.html' },
  { date: '2026-12-09', title: 'Game mode', pic: 'thumbs/games.jpg', text: 'Game mode: the floater\'s menu focuses on one game, with its own accounts, Discord channel and texts to say in the game\'s chat.' },
  { date: '2026-12-09', text: 'Discord in the floater: mute or leave voice, see and answer new messages, and post a call to arms to your server without leaving the game.' },
  { date: '2026-12-09', text: 'Mini games in the browser: a games hub with every game on its own page, and its best score.', page: 'games/index.html' },
  { date: '2026-12-08', text: 'More faces: pick Neutral, Male, Female, Elder or your own face in the floater\'s You ring and the singer\'s You sheet.', page: 'tests/test-faces.html' },
  { date: '2026-12-08', text: 'Listen along: the floating face sings with what other apps play, like Spotify. Pick a light filter, an AI filter or both to take the voice out of the song.' },
  { date: '2026-12-08', text: 'Floating face app for Android: the face over your other apps, with a ring menu, your own face and singing.' },
  { date: '2026-12-08', text: 'Throw the face: longer, easier throws, and an upset face follows your finger.', page: 'tests/test-impact.html' },
  { date: '2026-12-08', text: 'Throw the face: parts wobble, dent and spark, and the face shows how it feels.', page: 'tests/test-impact.html' },
  { date: '2026-12-07', text: 'Sing along: a dark view with your own picture or video behind the face.', page: 'tests/test-sing.html' },
  { date: '2026-12-07', text: 'Sing along: the new icon menu with hot switches, sheets and sliders.', page: 'tests/test-sing.html' },
  { date: '2026-12-07', text: 'Person face: the dots take a person\'s colours and shape from one camera picture.', page: 'tests/test-person.html' },
  { date: '2026-12-07', text: 'A fullscreen button and a background picture or video on every live page.' },
  { date: '2026-12-07', text: 'Sample song with a pre-split voice track, so the mouth follows the singer, not the band.', page: 'tests/test-lipsync.html' },
  { date: '2026-12-07', text: 'Camera view: small, mask over your real face, or face only.', page: 'tests/test-sing.html' },
  { date: '2026-12-07', text: 'Lip sync to music, and the webcam driving the face with MediaPipe.', page: 'tests/test-facetrack.html' },
];
