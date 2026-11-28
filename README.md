# DEAD BROKE · Mission 000

**Everybody starts somewhere.** A small, browser-playable movement and space prototype set on Bell Street in fictional West Mercy, circa 2004.

## Play

Serve this folder as static files, then open `http://localhost:4173`:

```sh
npm run serve
```

Move with **WASD** or the **arrow keys**. Walk to the apartment's amber door and press **E** (or the touch action button). Inside, approach the radio and press **E** to hear its flavor-text interaction. Use the opening at the bottom wall to go back out.

## Checks

```sh
npm test
```

The smoke tests cover map bounds, solid building collision, wall sliding, apartment access, and the radio interaction radius. The live readout shows rolling FPS and frame time.

## Rendering and reuse

Mission 000 uses original, code-drawn layered isometric shapes on Canvas 2D. It is an experimental sprite-stack equivalent, not a production sprite-stack renderer. The camera follows smoothly; movement and collision operate in a small deterministic world grid. No images, paid services, server, or runtime dependencies are required.

`loktar00/sprite-stack-engine` was inspected before the rendering choice. Its MIT-licensed source is plain WebGL2 with no package dependencies, exposed through `Engine.create(canvas, opts)` and `Art` stack/atlas helpers. However, the core is a 140+ KB monolithic renderer plus an atlas and height-map authoring pipeline; the reference application also builds a large military village scene. Integrating it would add substantial surface area before this mission can validate movement and spatial layout. No code or artwork was copied. Its MIT license requires preserving its copyright notice if it is reused in a later mission. See [upstream](https://github.com/loktar00/sprite-stack-engine).

`ReidMaxim/BRICK-YARD` was checked for reusable components; at review time it had no component entries beyond its repository metadata and license, so none were available to reuse.

## Controls and scope

Touch movement controls are shown on narrow or touch-first screens. The renderer caps device pixel ratio at 1.5 to keep the frame cost modest. This mission intentionally stops at movement, collision, one block, the starter apartment, and one placeholder interaction. It does not implement economy, crafting, inventory, NPCs, or business systems.
