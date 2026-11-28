# DEAD BROKE · Mission 008 — The 2004 Treatment

**Everybody starts somewhere.** A small, browser-playable movement and space prototype set on Bell Street in fictional West Mercy, circa 2004.

## Play

Serve this folder as static files, then open `http://localhost:4173`:

```sh
npm run serve
```

Move with **WASD** or the **arrow keys**. Walk to the apartment's amber door and press **E** (or the touch action button). Inside, approach the radio and press **E** to hear its flavor-text interaction. Use the opening at the bottom wall to go back out. Mercy Mart, Garage 04 and the payphone have inspection interactions; the garage is a future property, not yet purchasable.

## Checks

```sh
npm test
```

The smoke tests cover map bounds, solid building collision, wall sliding, apartment access, and the radio interaction radius. The live readout shows rolling FPS and frame time.

## Rendering and reuse

Mission 000 uses original, code-drawn layered isometric shapes on Canvas 2D. It is an experimental sprite-stack equivalent, not a production sprite-stack renderer. The camera follows smoothly; movement and collision operate in a small deterministic world grid. No images, paid services, server, or runtime dependencies are required.

`loktar00/sprite-stack-engine` was inspected before the rendering choice. Its MIT-licensed source is plain WebGL2 with no package dependencies, exposed through `Engine.create(canvas, opts)` and `Art` stack/atlas helpers. However, the core is a 140+ KB monolithic renderer plus an atlas and height-map authoring pipeline; the reference application also builds a large military village scene. Integrating it would add substantial surface area before this mission can validate movement and spatial layout. No code or artwork was copied. Its MIT license requires preserving its copyright notice if it is reused in a later mission. See [upstream](https://github.com/loktar00/sprite-stack-engine).

`ReidMaxim/BRICK-YARD` was checked for reusable components; Mission 000 consulted the default branch and reported no entries. The expanded catalog is on [mission-009-release-consolidation](https://github.com/ReidMaxim/BRICK-YARD/tree/mission-009-release-consolidation). Mission 001 retains the original renderer; no third-party runtime code is integrated.

## Controls and scope

Touch movement controls are shown on narrow or touch-first screens. The renderer caps device pixel ratio at 1.5 to keep the frame cost modest. Mission 001 keeps the same map footprint, enriches the facades and interior, adds landmark interactions, and improves the walking silhouette and mobile HUD. Foreground depth ordering and actual economy/garage access are future work. Browser checks run in CI; screenshots are attached when successful. It does not implement economy, crafting, inventory, NPCs, or business systems.

## Pocket Change
Start with $20. Buy fictional mix discs at Mercy Mart ($5 each, up to three per interaction), sell to Jay outside Spin Cycle ($8 each), and reach $50. Inventory cap six. Transactions save locally; if storage is unavailable, play continues for the session. Position resets on reload. No actual property purchase or production yet. Payphone interaction point corrected.

## Supply and Demand
Select mix discs, band patches or street zines in the HUD. Mercy Mart sells all three; Jay, Nia and Mo offer different prices and each buys up to three items per day. Rest beside the apartment mattress to refresh demand, keeping unsold stock. Version-two saves migrate valid Pocket Change progress. All merchandise is fictional ordinary goods; no production or property purchases yet.

## Moving Up
Buy a $35 duffel at Mercy Mart (12 slots), a $45 bed beside your mattress, or a $100 garage lease at Garage 04 using the contextual upgrade button. Enter the leased garage with E. Purchases persist; the garage is a workspace shell, not yet a production or storage system. No map expansion or new runtime dependencies.

## Familiar Faces
The clock starts at 08:00 and advances two game minutes per real second until 22:00. Jay, Nia and Mo walk between morning and midday hangouts and return in the evening. Mercy Mart operates 08:00–20:00; outside darkens after 18:00. Rest at the apartment to start a new day and refresh customer demand even with stock remaining. Cash, inventory, upgrades and day count persist; time of day resets on reload. NPC routes are scripted, not general pathfinding.

## The Crew
Lease Garage 04 and enter it to access a 24-item shelf. Store or retrieve selected merchandise using the garage panel. Make one original zine for $3 in abstract material costs. Hire Len for $30; an active worker makes up to three zines when resting, costing $6 wages plus $3 per item, only if funds and space allow. Pause or resume at the garage. No offline production. Existing saves migrate automatically.

## The Flip Phone
Press P or PHONE to open a retro contact and messages interface. Contacts show current neighborhood, preferences, prices and remaining demand. Messages summarize shop hours, objectives and workshop status. The clock pauses while the phone is open. No remote purchases or sales.

## The 2004 Treatment
First lightweight art pass: worn street surfaces, original storefront signs, apartment clutter, vignette and distressed-inspired HUD. Still a primitive Canvas 2D renderer, not a final sprite-stack art pipeline. No audio assets yet. Visual review on physical devices remains required.
