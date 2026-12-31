# playfits.app

The website: a home page (`index.html`, `home.css`, `home.js`, `img/`) that lists the games, with the store links in `games.js`. Pivot is at `/Pivot/`
(its page is `Pivot/index.html`; its other files are here in the root). Token Rush is at `/TokenRush/`: finished files only, built elsewhere, so never edit them here.
Old addresses of Pivot (shared links, home-screen icons) are sent on from the home page.

# Pivot

A daily word puzzle. Four words in a chain, each linked to the next by a common phrase or a second meaning:
Water › Plant › Factory › Products. Easy shows both ends; Hard shows only the start, with letter slots.

Play: https://playfits.app/Pivot/

The repo and app ID keep the old name (Fits). The earlier rule game, and the word-game prototypes, are kept at the git
tag `fits-rules-final`.

## Files

| File | What it holds |
|---|---|
| `Pivot/index.html`, `style.css`, `app.js` | The game. No build step and no dependencies. |
| `puzzles.js` | The chains, written by hand. Puzzle 1 is 11 Dec 2026; the list repeats after the last chain. |
| `config.js` | Launch settings: play data (PostHog), web ads (AdSense) and app ads (AdMob). |
| `privacy.html`, `guide.html` | Privacy page, and the how-to-play guide (website only; also helps AdSense approval). |
| `answers/` | One page per past chain (clues, answer, how each link works), made by `node tools/answers.js`. A chain gets a page two days after its date, and loses it 60 days before the game plays that chain again (the 100 chains repeat). `node tools/answers-test.js` checks this for every hour and time zone up to 2028. `.github/workflows/answers.yml` runs the test, then the pages, daily at 00:30 UTC and commits the result. Website only. |
| `sw.js`, `manifest.webmanifest`, `icon.svg` | Offline support and install-to-home-screen. |
| `icons/make-icons.js` | Draws every icon from one design. `make-app-icons.js` and `make-ios-icons.js` do the app icons and splash screens. |
| `build-www.js` | Copies the game into `www/` for the Android and iPhone apps (`npm run android:sync`, `npm run ios:sync`). |

## Testing a puzzle

`?preview=N` opens puzzle N+1 (0-based) on any day. Preview games are saved apart from real play and never count in
the stats.

## Ads

- **Website:** once `adsenseBannerSlot` in `config.js` holds a display ad unit ID, a 320 x 50 banner shows in the bar
  at the foot of the screen. Until then the bar stays hidden.
- **Apps:** an AdMob banner at the foot of the screen through play (hidden only while a dialog is up), a larger
  300 x 250 ad under the result of a finished puzzle, and an optional ad before a past puzzle. `admobTest: true` shows
  Google's sample ads; `npm run android:release` / `ios:release` switch live ads on in the app's copy only.

See `docs/PIVOT-2.0.md` for the store updates that go with the switch from Fits to Pivot.
