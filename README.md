# WORLD SANDBOX

A browser-based 2D physics sandbox for experimenting with deformable matter, water, soil, ships, buildings, aircraft, people and environmental simulations.

## Current prototype (1.1.1)

Technical notes: [mass-spring and multiphysics engine](docs/MASS_SPRING_ENGINE.md) · [maritime simulation](docs/OCEAN_SIMULATION.md).

### Multiphysics core
- Planck.js rigid-body physics for conventional objects.
- A mass-spring-damper solver that forms the actual structure of ships and buildings; conventional objects such as aircraft and crates still use Planck.js.
- Solid bodies are grids of point masses connected by structural, shear and bending springs. Building nodes model a concrete shell; selected steel springs form hidden vertical columns, floor beams and footing ties.
- Springs use Hooke-style extension forces and velocity dampers, plus iterative position correction for stability. Building members also accumulate irreversible damage and residual deformation after yielding; stiffness decreases progressively before a member can fail in tension or compression. These are dimensionless, game-calibrated limits, not construction-code values.
- Spring connections can break under excessive strain; individual nodes can be dragged or pinned.
- Material parameters include density, stiffness, strength, damping, water permeability, thermal conductivity, heat capacity, thermal expansion, ignition/melting thresholds, and air/water drag.
- Thermal system: heat input, heat conduction through connected nodes, expansion, combustion/char for combustible materials, and spring weakening at high temperatures.
- Atmosphere: a world-wide air field with sea-level reference density (1.225 kg/m³), wind shear/gusts, aerodynamic drag on moving objects and approximate wing lift on aircraft.
- Gravity: shared terrestrial acceleration of 9.81 m/s² by default, applied to rigid bodies, connected solids and loose particles; a multiplier control adjusts it. Mass-spring bodies use semi-implicit force integration, and air resistance is speed/area/mass dependent rather than a fixed per-frame velocity reduction.
- Water coupling: buoyancy from displaced volume, water drag, wetness/permeability and added moisture mass.

### Land and sea particles
- Free granular particles for sand and soil, which fall, collide and settle.
- Free water particles with local neighbor separation, viscosity and hydrostatic support approximations.
- A connected cohesive soil patch in the city scene.
- Ships and buildings are composed of connected mass nodes and springs; their visible hull/facade is a separate skin that follows the deforming structure.
- Buildings have a denser concrete structural grid, two buried foundation rows and a four-axis internal steel frame. Footing rows receive distributed ground support and friction; there are no permanent fixed points holding the whole structure above the terrain. Steel columns, floor beams and footing ties remain hidden until structure debug is enabled.
- Earthquake loads act throughout a building's mass as inertial forces, with a height-dependent response approximation. The solver includes geometric deformation, member stiffness loss, residual set, cyclic fatigue and gravity-driven settling after damage. Building foundations now contact the ground without an artificial upward offset; tall-building meshes retain their complete storey count and use additional constraint-solver passes to control numerical sag.
- Concrete facades have procedural window frames/reflections, floor bands, entrances, vertical facade piers, occasional balconies and roof parapets/fixtures.
- A Chromebook-oriented budget of up to 700 free particles and 640 connected solid nodes.

### Earthquake depth and ground motion
- The earthquake control includes a focal-depth slider from 0 to 700 km, grouped as shallow (0–70 km), intermediate (70–300 km) and deep (300–700 km).
- The epicenter is placed below the center of the current view; the cross-section marks the epicenter and hypocenter while the event runs.
- Surface motion is attenuated by focal depth and horizontal distance in a game-calibrated model. A travel-delay term makes the shaking arrive later farther from the source.
- Foundations follow the local ground motion at their horizontal position; flexible building nodes and loose particles receive local seismic acceleration. This is an educational/game approximation, not a site-specific hazard model.

### Maritime simulation
- Adjustable procedural waves, wave speed and sea level.
- Ship buoyancy, water drag, wind loading, wakes, foam, spray and bubbles.
- Calm, windy and storm weather presets, rain and lightning flashes.
- Simplified floodable compartments, leaks, pumping and hull sealing.
- Vortex and tsunami events: a long traveling crest/trough raises the water surface and drives a current through the flexible hull and ship samples.
- Seabed rocks/vegetation and silt puffs.
- Steel and wood hull structures; aluminium/composite presets currently use the simplified steel structural parameters.

### Land maps and landmarks
- Selectable scene themes: city, hills, valley, desert and a Twin Towers-inspired skyline landmark.
- Procedural city generation creates randomized buildings using the existing concrete/steel soft-body structure.
- The twin-tower map landmark now consists of two fictional, destructible soft-body skyscrapers using the same concrete shell and internal steel-frame simulation as other buildings. Damage comes from the general structural physics, tools and environmental events; it does not recreate a real-world attack.
- Terrain profiles are visual scenery over a level collision plane; physical height-map terrain is not implemented yet.

### Tools
- **Eventos naturales:** starts a ground-shaking earthquake in Ciudad or a propagating maremoto in Mar; an intensity control changes event strength.
- **Gravedad:** terrestrial 9.81 m/s² is the default; adjust the multiplier to experiment.
- **Aire y aerodinámica:** global wind speed/direction, optional flow-line visualization, air drag and approximate aircraft lift.
- **Estructura interna:** shows or hides the otherwise invisible nodes and springs for debugging.
- Ships and buildings use their mass-spring mesh as their physical composition, with separate rendered hull/facade skins.
- Drag nodes in a spring mesh to deform it.
- **Romper conexiones:** breaks springs around the selected point.
- **Aplicar calor:** heats connected nodes; temperature depends on the material's heat capacity.
- **Fijar / soltar nodo:** pins a particle or releases it.
- Emit loose sand, soil and water particles by dragging in the scene.
- Select, move, inspect and remove rigid objects; pause, reset and change simulation speed.

## Run

The project uses browser scripts and CDN dependencies. Open it through GitHub Pages or another web server. Opening `index.html` directly as a local file may block external scripts.

## Controls

- Drag a dynamic object and release it to impart motion.
- Drag an exposed node of a spring mesh to deform the mesh.
- Drag empty space to pan; mouse wheel to zoom.
- Use the particle tools to emit sand, soil or water.
- Switch to **Mar** for the sea-condition and flooding tools.
- Use the spring-network tools to cut connections, apply heat or pin/unpin a node.

## Technology

- Planck.js 1.5.1 for rigid bodies.
- Custom JavaScript mass-spring-damper network for deformable solid matter.
- Custom position-based particle approximation for granular and liquid particles.
- Canvas 2D rendering.

## Important simulation limits

This is an independent, game-oriented approximation inspired by the broad multiphysics approach of Floating Sandbox; it does not reuse its source code and is not a complete reproduction. The original project has a much more extensively optimized particle network and additional systems.

Buildings now use a composite concrete-and-steel grid with selected anchor nodes and internal steel frame links; ships use their own material-specific hull grid. Both still use coarse regular meshes, not pixel-to-particle PNG importing. Spring-mesh collisions against rigid objects use approximate bounds; fracture currently opens holes and loosens the connected mesh, but disconnected pieces are not yet managed as fully independent bodies. The water particles use local position projection, not a full Navier–Stokes/SPH solver; the ocean surface and maremoto propagation are game-oriented wave models, not a full shallow-water-equation or coastal-inundation solver. Atmospheric forces use physical air-density and dynamic-pressure relationships, but are scaled to the prototype's game masses and are not CFD or a flight-certified aerodynamic model. Earthquake ground motion is a controllable simplified oscillation, not a geophysical prediction. Melting weakens connections but does not yet create a flowing molten phase. The electrical/rope layers, full material library, advanced ShipBuilder, water transfer between every compartment, and advanced NPC routines are not implemented yet.

## Next milestones

1. Replace coarse structure grids with editable pixel/material maps and independent texture layers.
2. Improve tsunami run-up, coastal flooding, fluid pressure, wave/body coupling and water transfer between compartments.
3. Add stronger topological fracture, slicing and independent fragment handling.
4. Add more detailed soil cohesion, settling and erosion.
5. Expand heat, fire, melting, corrosion and electrical systems.
6. Build save/load and an editor for structural, electrical, rope and texture layers.
