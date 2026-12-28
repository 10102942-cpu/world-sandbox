# WORLD SANDBOX

A browser-based 2D physics sandbox for experimenting with destructible buildings, ships, aircraft, people and environmental simulations.

## Current prototype (0.2.0)

- 2D side-view rendering with HTML Canvas.
- Planck.js physics engine (Box2D-style rigid bodies, collision handling and forces).
- City and ocean test scenes.
- Modular buildings made from separate physical pieces.
- Impact-based structural damage: sufficiently strong aircraft collisions can release nearby building pieces with physical impulses and rotation.
- Basic building repair: restore building pieces to their original positions.
- Select, drag and release dynamic objects to interact with the sandbox.
- Test aircraft, ships, crates and simple walking NPCs.
- Multi-point experimental ship buoyancy with basic roll response.
- Refined Canvas scenery: layered sky, distant city silhouettes, building facades and windows, road markings, and animated water shading.
- Pause, reset and simulation speed controls.

## Run

The project uses browser scripts and a CDN dependency. Open it through GitHub Pages or another web server. Opening `index.html` directly as a local file may block external scripts or modules.

## Controls

- Drag a dynamic object and release it to move and impart motion.
- Drag empty space to pan the camera.
- Mouse wheel: zoom.
- Click an object: select and inspect.
- Toolbar: switch between city/ocean, add objects, repair buildings, pause and reset.

## Technology

- Planck.js 1.5.1 for 2D physics.
- HTML Canvas for rendering.
- JavaScript, HTML and CSS.

## Roadmap

1. Improve structural connections, breakage and debris behavior.
2. Add ship compartments, flooding and more accurate buoyancy.
3. Add material properties, cutting, heat and fire simulation.
4. Expand NPC navigation, routines, evacuation and interactions.
5. Add waves, rain, wind and other environmental events.
6. Build a full editor for ships, buildings and custom objects.
7. Add save/load support for worlds and creations.

This is an early prototype. Structural damage, buoyancy and NPC behavior are foundational experiments; advanced destruction, fluid simulation, detailed NPC routines and the full editor are not implemented yet.
