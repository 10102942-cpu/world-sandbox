# WORLD SANDBOX

A browser-based 2D physics sandbox for experimenting with destructible buildings, ships, aircraft, people and environmental simulations.

## Current prototype (0.3.0)

### Core simulation
- Planck.js rigid-body physics with gravity, collisions, friction and impulses.
- HTML Canvas rendering with city and ocean scenes.
- Select, drag and release dynamic objects; pan and zoom the camera.
- Pause, reset and simulation-speed controls.

### Maritime simulation
- A dedicated ocean model layered over Planck.js.
- Multi-point ship buoyancy, water drag, mild current forces and wind loading.
- Procedural waves with adjustable height and speed, manual wave-maker and wake foam produced by moving ships.
- Click-to-place marine vortices that add a temporary swirling force field to nearby ships.
- Spray particles near moving hulls, bubbles from leaks and sediment puffs when wrecks disturb the seabed.
- Adjustable sea level/tide.
- Calm, windy and storm weather presets; custom wind strength/direction and rain.
- Storm lightning flashes and animated rain.
- Four simplified floodable compartments per test ship. Opening a leak lets water enter faster at greater depth; accumulated water adds downward force and bubbles.
- Pumping removes water, while hull repair seals leaks without magically removing the water already aboard.
- Steel, wood, aluminium and composite presets change the density/friction of newly created ships.
- Ocean floor, underwater vegetation/rocks, seabed silt effects and simple NPCs aboard the test vessel.
- Decorative underwater aging: rust/algae shading builds up on ships while submerged (visual only; it does not yet weaken the hull).
- Maritime tools: select/move, open a water ingress, pump compartments, seal the hull and generate a wave.

### City and destruction prototype
- Modular building pieces and basic impact-based structural damage.
- Test aircraft, ships, crates and simple walking NPCs.
- Basic building restoration.

## Run

The project uses browser scripts and a CDN dependency. Open it through GitHub Pages or another web server. Opening `index.html` directly as a local file may block external scripts.

## Controls

- Drag a dynamic object and release it to move and impart motion.
- Drag empty space to pan the camera.
- Mouse wheel: zoom.
- Click an object: select and inspect.
- Switch to **Mar** to reveal the maritime tools and sea-condition controls.
- Choose a sea tool, then click a ship or the water.
- Use the weather, wave, tide, wind and rain controls to change the ocean.
- Choose a hull material before adding a new ship.

## Technology

- Planck.js 1.5.1 for 2D rigid-body physics.
- Custom JavaScript ocean approximation for waves, buoyancy, water ingress, wind and weather.
- HTML Canvas, JavaScript, HTML and CSS.

## Important simulation limits

This is not a copy of Floating Sandbox's engine. Floating Sandbox uses a mass-spring-damper particle network, fluid and thermodynamic simulation, and a more extensive material model. WORLD SANDBOX currently uses rigid Planck.js bodies. Its ship compartments hold a simplified water-fill value; waves, buoyancy, drag and water pressure are approximations, not a full fluid solver. Hulls do not yet flex as a true particle mesh.

The full ShipBuilder workflow, detailed electrical and rope layers, material database, advanced structural tearing, realistic water-particle flow, corrosion/rot accumulation, seabed silt simulation and advanced NPC routines are not implemented yet.

## Maritime roadmap

1. Replace simplified compartments with connected, individually floodable hull sections.
2. Add breakable structural links and flexible hull deformation.
3. Improve water displacement, wave interaction and ship-to-seabed impacts.
4. Add a proper ship editor with structural, rope, electrical and texture layers.
5. Expand underwater life, ship systems and NPC reactions.
6. Add save/load for ships and custom ocean scenes.
