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

## Known limitations
Original Canvas 2D primitives, not a final sprite-stack renderer. Foreground depth ordering, animation, visual polish, audio, real-device touch and performance require review. NPC routes are scripted. One small neighborhood; no online multiplayer. All merchandise is fictional ordinary goods.

## Renderer research
The MIT-licensed [sprite-stack-engine](https://github.com/loktar00/sprite-stack-engine) was inspected but not integrated. If reused, preserve its license and copyright notices. No third-party art or code copied. The expanded [BRICK-YARD catalog](https://github.com/ReidMaxim/BRICK-YARD/tree/mission-009-release-consolidation) is available for future component selection.

## Release status
Pre-alpha candidate only; owner playtest and explicit deployment approval required. No public deployment is implied by this branch.

## Pocket Edition
Compact mobile HUD, safe-area-aware controls, enlarged action button and tighter camera framing. Joystick supports continuous directions with a dead zone; input resets on release, cancel, focus loss and phone opening. Real iPhone usability and performance still need owner review.
