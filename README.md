# DEAD BROKE — Street Ready / pre-alpha candidate

**Everybody starts somewhere.** An original browser tycoon prototype set on Bell Street, fictional West Mercy, circa 2004.

## Play locally
Run `npm run serve` (Python 3 required), then open http://localhost:4173. No paid API, account, backend or runtime dependencies.

- WASD / arrows on desktop; screen-relative analog joystick by default on touch. Switch to the centered world-axis D-pad with the control toggle. E / ACT: interact. P / PHONE: contacts and messages; Esc closes phone.
- Start with $20. Select merchandise in the HUD; Mercy Mart sells up to three per interaction between 08:00 and 20:00.
- Jay prefers mix discs ($5 cost / $8 sale); Nia prefers band patches ($4 / $7); Mo prefers street zines ($3 / $6). Each customer buys up to three items daily.
- Rest beside your apartment mattress to refresh demand; unsold stock carries forward. Phone contacts show neighborhood and demand. The clock stops at 22:00.
- Buy a $35 duffel (6 to 12 slots), $45 bed, or $100 Garage 04 lease at the respective locations using the contextual upgrade button.
- Enter the leased garage with E. Store up to 24 items, retrieve selected stock, or make original zines through abstract crafting ($3 each).
- Hire Len for $30; productive shifts on rest cost $6 plus $3 per zine, up to three per shift, limited by cash and shelf space. Pause/resume at the garage.
- Progress saves locally; time and position reset on reload. No offline earnings.

## Validation
`npm test` runs deterministic unit and world checks. CI installs Playwright as a development-only dependency, runs Chromium desktop/mobile-sized browser checks and uploads screenshots. The garage UI scenario starts with a seeded valid save; it is not evidence of a full manual playthrough.

## Street art pass
Bell Street now uses an original, deterministic Canvas 2D art pass: patched asphalt, segmented sidewalks, painted storefront signs and awnings, brick and fire-escape details, street furniture, period clutter, expressive character silhouettes, ground shadows and a warm screen vignette. Actors and major interior objects are depth-sorted. The renderer stays inside the existing game loop and keeps the Pocket Edition joystick, alternate D-pad and compact HUD.

## Renderer and component review
The MIT-licensed [sprite-stack-engine](https://github.com/loktar00/sprite-stack-engine) was reviewed at source/interface level. It is a WebGL2 stack/atlas renderer with a substantial engine and asset pipeline; it does not fit this small Canvas-based project without a broad renderer rewrite. It was not integrated, and no upstream code or demo art was copied. The [BRICK-YARD catalog branch](https://github.com/ReidMaxim/BRICK-YARD/tree/mission-009-release-consolidation) was checked for reusable web-game rendering pieces; the listed candidates did not provide a clearly licensed, drop-in renderer for this application. No third-party component was added. Existing rendering research and license notes remain in this README.

## Validation and known limitations
`npm test` runs deterministic unit and world checks. CI installs Playwright as a development-only dependency, runs Chromium desktop/mobile-sized browser checks, prints the measured canvas FPS and frame time for each viewport, and uploads screenshots. The garage scenario seeds a valid save; it is not evidence of a full manual playthrough. NPC routes are scripted. One small neighborhood; no online multiplayer. All merchandise is fictional ordinary goods.

## Release status
Pre-alpha candidate only; owner playtest and explicit deployment approval required. No public deployment is implied by this branch.

## Pocket Edition
Compact mobile HUD, safe-area-aware controls, enlarged action button and tighter camera framing. Joystick supports continuous directions with a dead zone; input resets on release, cancel, focus loss and phone opening. Browser checks cover touch movement and the alternate D-pad; real-device usability still needs owner review.

