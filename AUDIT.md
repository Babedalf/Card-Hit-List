# Hit List Binder audit (2026-12-13)

Five parallel reviews (bugs, design and accessibility, performance, security and privacy, app store and money) plus a live test of https://babedalf.github.io/Card-Hit-List/ on a phone-sized screen. Line numbers are in `src/app.template.html` unless another file is named.

**Bottom line:** the app works and looks like a real product. Search, prices and the binder all worked live. Before it can go on the stores and make money, three kinds of work are needed: fix two problems that could lose or steal data, make it feel native instead of like a website, and sort out the Pokémon name and data-licensing risk.

## Fix first (blocks a store release)

| # | Area | Problem | Fix |
|---|------|---------|-----|
| 1 | Data loss | At startup the app waits only 1.5 s for the saved database. On a slow iPhone cold start it loads the older quick copy and then **writes that over the newer database copy**. If the quick copy is missing, an empty list overwrites everything (lines 2070–2072, `src/startup.js` 3–8). | Never write to the database until its read has finished. Merge by `changedAt` when it arrives. |
| 2 | Data loss | Card photos are stored inside the main save, so about 150 photos fill iOS's ~5 MB quick store, silently. The undo-restore copy also stays there forever (lines 1481, 1993, 2046). This is what sets up #1. | Move photos and the undo copy into IndexedDB. Warn once when storage is full. |
| 3 | Security | A tampered backup file or share link can run code in the app: `got` and `qty` are not escaped (lines 794, 923), and `cleanBackup` (line 515) doesn't check field types. That code could read the saved Anthropic key. | Normalize every imported card to typed fields (string, boolean, number, image URL on an allowlist). Escape both spots. |
| 4 | Bug (confirmed live) | The euro→dollar rate comes from `api.frankfurter.app`, which now blocks the request (CORS), so euro prices use a stale or missing rate (line 578). | Change to `https://api.frankfurter.dev/v1/latest?from=EUR&to=USD` (tested, works). |
| 5 | App Store | Apple rejects apps that are just a website in a wrapper (guideline 4.2). | Bundle the app with Capacitor. Add native camera, haptics, the share sheet, and Android back-button handling. Add one thing a website can't do, such as price-drop notifications or a home-screen widget. |
| 6 | Legal | Using "Pokémon" in the name or icon, or card art in the icon, invites a takedown (Apple 5.2.1, Google IP policy). | Keep the name "Hit List Binder". Add a "not affiliated with Nintendo / The Pokémon Company" line to the listing and an About screen. Lead the store screenshots with your own UI. |
| 7 | Data licensing | pokemontcg.io is shut to new users, and its images stop working **March 1, 2027**. TCGdex doesn't say whether commercial use is allowed. | Stop using images.pokemontcg.io. Email terms@tcgdex.net for written OK, and credit TCGdex in the app. |
| 8 | Accessibility | Sheets don't move focus or announce themselves, and buttons are nested inside buttons. Screen-reader users can't use the core flow (lines 854–872, 1609, 790). | Focus the sheet title on open, make the page behind it `inert`, restore focus on close. Make each card a plain container holding real buttons. |

## Bugs (functional)

- **Old search results can replace newer ones** on weak signal (lines 1545–1570). Fix: track a search sequence number and ignore results from older searches.
- **Claude scan has no timeout** (line 1461) and spins forever at a show with bad signal. Fix: use `tfetch(..., 20000)`.
- **Closing the "building binder" sheet doesn't stop the build.** The binder gets created anyway and the app jumps views (lines 1054–1170). Fix: in `closeSheet`, `if (building) building.stop = true`.
- **One failed request throws away a whole binder build** and says "No signal" while you're online (lines 1130–1142). Fix: keep partial results.
- **The backup reminder turns off before the backup really exists** (lines 528, 2051). Fix: set `backupAt` only after the copy or share succeeds. Test downloads on an installed iPhone.
- **Service worker:** a server error beats a good saved copy (`sw.js` 56–58). The cache trim counter resets when the worker restarts, and trimming can delete pictures saved for offline (`sw.js` 13–14).
- **"Save for offline" can use up all of the site's storage** through opaque image copies, which Chrome counts at about 7 MB each (line 615).
- **Smaller bugs:**
  - Prev/next from show mode goes to the wrong cards (`shown` not set in `renderShow`).
  - Price totals disagree (`Math.ceil` vs `money()`).
  - Price-change arrows fire when only the exchange rate changed.
  - `marketPrice ?? midPrice` should be `||`.
  - Undo after a search-remove wipes other recent changes.
  - The scanner's set-code table stops at PFL.
  - Saved data has no version number for future migrations.
- **No tests exist.** The data-loss and import paths should get a small test before store builds.

## Security and privacy

- **The Anthropic key sits in plain localStorage** on `babedalf.github.io`, which every GitHub Pages repo you publish shares. For the store version, replace bring-your-own-key with your own small proxy, paid for by Pro.
- **The Tesseract scanner loads from jsDelivr without an integrity check** and is cached forever. Self-host the files in the repo.
- **Share links accept any image URL.** That allows tracking pixels and a CSS break-out in `fan()` (line 1772). Allow only the TCGdex image hosts.
- **There is no Content-Security-Policy.** A `<meta>` CSP is possible (inline `onerror` handlers need replacing first). It would have blocked #3.
- **Imports and share links have no size limit**, so a huge file or link can freeze the app.
- **Your feedback email address is hardcoded in the public code** (line 1731). That's fine if it's meant to be public; otherwise use a project alias.
- **Google Fonts sends every visitor's IP address to Google.** Self-host the two fonts (this also helps offline use).
- **Done well:** no secrets in the git history, `esc()` used almost everywhere, backups strip the API key, photos are re-encoded (removing location data), and the camera only starts when the user taps.

**The privacy policy must say:**
- There are no accounts, ads or analytics, and lists stay on the device.
- Photos go to Anthropic only if the user turns on AI scan.
- These services receive the user's IP address: TCGdex, image hosts, Frankfurter, jsDelivr and Google Fonts.
- Feedback email includes device info.
- Deleting the app deletes the data.
- The app is not aimed at children under 13.

## Design, accessibility and native feel

- **Contrast:**
  - Primary button text is 3.5:1 (needs 4.5:1). Darken the gradient start to about `#7f4dff`.
  - In the light theme, the cyan and green text fail contrast.
  - The check-off circle and input borders are too faint (needs 3:1).
- **Selected states are shown by color only.** Add `aria-current` on tabs, `aria-pressed` on chips and segments, and `role="switch"` on toggles.
- **Missing labels and announcements:** search results and offline status aren't announced (add `role="status"`), search boxes rely on placeholder text alone, there's no h1, and the big card image has an empty alt.
- **Reordering lists is drag-only.** Add Move up and Move down to the list menu (WCAG 2.5.7).
- **Things that make it feel like a website:**
  - Pull-to-refresh reloads the app and the page rubber-bands.
  - Long-pressing text selects it.
  - Buttons have no pressed state.
  - iPhone gets no haptics.
  - Sheets close instantly when tapped (only the swipe animates).
  - The tab bar rides up over the keyboard on Android.
  - Switching tabs loses your scroll position.
- **A 3×3 binder page doesn't fit on one screen** at 390×844 because the header, bar and chips take about 200 px. Collapse the chip row, or hide the bar on scroll.
- **The close X overlaps sheet titles.** Add `padding-right: 52px` to `.sh h3`.
- **All text sizes are in px**, so iPhone text-size settings are ignored. Move to `rem` with a 13 px minimum.
- **Done well:** a strong, consistent visual identity, 44–52 px tap targets, reduced-motion support, safe areas, the back gesture closes sheets, good empty states and onboarding, and plain-English copy.

## Performance and smoothness

These are likely problems found by reading the code. None were measured on a phone; confirm with Lighthouse and a trace on a mid-range Android.

1. **Three stacked 16 px backdrop blurs re-run on every scroll frame** (lines 62, 102, 383). Keep one blur on the tab bar and use solid backgrounds elsewhere.
2. **Dragging a sheet repaints a full-screen blur on every touch** (line 892). Fade an unblurred scrim layer with `opacity` instead.
3. **Opening the app on weak signal can show a blank screen for up to 2.5 s** (`sw.js` 7). Serve the cached app instantly and update in the background.
4. **The first screen waits up to 1.5 s on the database** (line 2070). Draw from the quick store first. This is the same code as bug #1, so fix them together.
5. **Every check-off serializes the whole save, photos included, twice** (lines 505, 813). Move photos out, batch writes, and remove the duplicate `save()`.
6. **Switching tabs or closing a card rebuilds the whole view** (lines 864, 1916). Re-render only what changed; `quickToggle` already shows how.
7. **Search draws 1,000+ results at once** and again on every visit to the tab. Reuse the 80-at-a-time loader the list view already uses.
8. **Smaller wins:**
  - Throttle the foil-shine handler.
  - Preload the next page's images and the next card's large image.
  - Release far-away binder pages to save memory.
  - Drop the blend mode on every pocket.
  - Debounce find-as-you-type.
  - Self-host fonts.

## App stores and making money

**Costs:**
- Apple Developer: $99 a year.
- Google Play: $25 once.
- No Mac needed: Codemagic's free tier builds iOS apps.

**Google Play requirement:** new personal accounts must run a closed test with **12 testers for 14 straight days** before launch. Start recruiting from card-show and Discord friends now.

**Payments:** feature unlocks must go through Apple and Google in-app purchase. Both take 15% for small developers. RevenueCat is free under $2.5k a month and handles both stores.

**What people would pay for:**
1. Cloud sync and backup across devices.
2. AI scanning with no API key needed.
3. Price-drop alerts for cards on your hit list.

Keep lists, binders, check-off and the price guide free; they're the hook.

**Price points:**
- Collectr Pro is $7.99 a month or $59.99 a year.
- Something realistic here: $2.99 a month or $19.99 a year, or a $9.99–14.99 one-time unlock.

**Affiliate links:** the eBay and TCGplayer buttons already exist. Make them affiliate links through eBay Partner Network and TCGplayer via Impact (about 3.5%) for revenue from day one. Disclose them.

**Ads:** skip them. The audience skews young, which brings Google Families rules, and ads would clutter a tool used at the show table.

### Suggested order

1. **This week, $0:** fix #1–4 above. Add the disclaimer, the TCGdex credit, a privacy policy page and a feedback alias. Email TCGdex. Drop pokemontcg.io images.
2. **Weeks 1–2:** performance items 1–6 and the accessibility basics (focus, contrast, labels).
3. **Weeks 2–3:** Capacitor wrapper with the bundled app, native camera, haptics, share sheet, back button, self-hosted Tesseract and fonts. Switch on the affiliate links.
4. **Weeks 2–5, $25:** Google Play closed test with 12 testers for 14 days, then production.
5. **Weeks 3–5, $99/yr:** Apple account, Codemagic build, TestFlight, then submit.
6. **After launch:** Pro unlock through RevenueCat (scanning and price alerts), then cloud sync with in-app account deletion.

*Not checked:* real VoiceOver or TalkBack, real iPhone or Android devices, Lighthouse numbers, and the camera scanner flow. None of this is legal advice.

## Status (updated 2026-12-13)

**Fixed and tested in a desktop browser (not yet on a real phone):**
- Fix-first #1–4, #6 (disclaimer, About screen, TCGdex credit) and #8 (sheet focus, real buttons instead of nested ones).
- Every bug in the Bugs list, except the scanner's set-code table and new-set dates (they need a data refresh).
- Security: Content-Security-Policy (built with script hashes by `src/build.py`), no inline event handlers, size limits on backups and share links, image hosts allowlisted, API keys never imported from backups.
- Accessibility: contrast, selected states, labels, live regions, h1 and alt text, Move up/down, back button, tab scroll memory, the tab bar hides while typing, landscape safe areas, sheets animate closed, no page bounce or text-selection callouts.
- Performance: one blur instead of four, cached app opens instantly, saves batched, search drawn 60 at a time, binder pages released when far away, current-page pictures load eagerly, smooth foil shine, find boxes wait for a pause, only the visible view is drawn, data parsed as JSON.
- Privacy policy page: `privacy.html`.

**Still open:**
- Needs a download first (I won't fetch these without your OK): self-host the Tesseract scanner and the two Google Fonts.
- Needs you: email terms@tcgdex.net about commercial use, Apple and Google developer accounts, recruiting 12 testers, affiliate sign-ups, deciding whether the feedback email stays public.
- Bigger projects: Capacitor app wrapper with native camera, haptics and share sheet (needed for iOS); moving photos out of the main save into their own storage; replacing images.pokemontcg.io before March 2027; a binder page that fits one screen; text sizes in rem for iPhone text-size settings; automated tests.
