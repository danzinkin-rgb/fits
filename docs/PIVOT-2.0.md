# Version 2.0: Fits becomes Pivot

The website switches on the day this is pushed. The apps need a new build and new store listings. The bundle and
package ID stay `uk.co.zinkin.fits`, so this is an update to the existing apps, not a new app.

Already done in the repo:

- App display name "Pivot" (`capacitor.config.json`, Android `strings.xml`, iOS `Info.plist`).
- New icon and splash screens for both apps, drawn from `icons/make-icons.js`.
- Version 2.0: Android `versionCode 2`, iOS `MARKETING_VERSION 2.0`, build 2. Version 2.1 (ad changes): Android `versionCode 3`, iOS 2.1 build 3. Version 2.2 (share message leads with the puzzle): Android `versionCode 4`, iOS 2.2 build 4.

Players of the old game lose their Fits streak and stats; Pivot starts fresh.

## 1. Check the name

Store names are unique. "Pivot" on its own is almost certainly taken on both stores, and a one-word name would be
buried again. Use a name with a descriptive tail, which also helps search:

- **Pivot: Daily Word Chain** (23 characters; both stores allow 30)

Search both stores for it before submitting. Fall back to "Pivot – Word Chain Puzzle".

## 2. iPhone (live as Fits 1.0)

On the Mac:

```
git pull
npm install
npm run ios:release      # copies the game into ios/ with live ads ON
npx cap open ios
```

In Xcode: Product > Archive, then Distribute App > App Store Connect. The build shows as 2.0 (2).

In App Store Connect, add version 2.0:

- **Name:** Pivot: Daily Word Chain
- **Subtitle (30):** Find the missing links
- **Keywords (100):** word chain,word association,daily puzzle,word game,links,brain teaser,vocabulary,riddle,trivia
  (do not use other games' names such as Wordle or Connections: Apple rejects them)
- **Promotional text:** A new chain every day. How few misses can you do it in?
- **Description:** see the draft below.
- **What's New:** Fits is now Pivot, a daily word chain. Each word links to the next by a common phrase or a
  second meaning. Find the missing links in Easy or Hard.
- **Screenshots:** `IOS=63 node store/shots.js` (6.3-inch iPhone, 1206 x 2622, the size the listing uses; `IOS=1` gives 6.9-inch) and `IPAD=1 node store/shots.js` (13-inch iPad, 2064 x 2752); files in `store/out/`.
- **App Privacy:** unchanged. The same data types are collected (analytics, advertising data, and the optional
  feedback message).
- **Review notes:** replace "crack the secret rule" with a short description of Pivot.

## 3. Android (closed testing)

```
npm run android:release
npx cap open android
```

Build > Generate Signed App Bundle, then upload the `.aab` (version code 2) to the closed testing track.

Store listing:

- **App name (30):** Pivot: Daily Word Chain
- **Short description (80):** A daily word chain puzzle. Find the missing links between four words.
- **Full description:** the draft below.
- **App icon:** `icons/icon-512.png`
- **Feature graphic (1024 x 500):** `store/out/play-feature-graphic-1024x500.png`, made by `node store/shots.js`.
- **Screenshots:** `node store/shots.js` (1080 x 1920), files `store/out/play-*.png`.
- **Data safety:** unchanged.

Production access: Google requires at least 12 testers opted in to the closed test for 14 days in a row before a
new personal developer account can publish. The test currently has fewer than 12.

## 4. Website

- **AdSense banner:** create a display ad unit (320 x 50 or responsive) in AdSense and put its ID in
  `adsenseBannerSlot` in `config.js`. Until then the banner bar stays hidden on the website.
- **AdSense approval:** content pages help approval. The old guide pages described the rule game and were removed;
  a short Pivot guide page (how to play, kinds of link, examples) would replace them.
- **PostHog:** events now carry `game: "pivot"` and `app_version: "2.0"`. Event names: `app_open`, `puzzle_open`,
  `guess`, `hint`, `mode_switch`, `puzzle_end`, `share`, `store_rating_opened`, `feedback_opened`, `feedback`, `ad_shown` (format `result`). Version 2.0 also sent `rating_shown`, `rating`, `rating_dismissed`.
  Dashboards built on the old game's events need new insights.

## Draft description

> Pivot is a daily word puzzle. Four words make a chain, and each word links to the next: a common phrase, or the
> same word with a second meaning.
>
> Water › Plant › Factory › Products. You water a plant, a plant is also a factory, and factories make products.
>
> Easy shows both ends of the chain: find the two words in between. Hard shows only the first word and the letter
> count of the rest. Stuck? Tap Hint on the word you are on.
>
> A new chain every day, the same for everyone. Share your result, keep your streak going, and catch up on past
> puzzles you missed.
>
> No account needed.
