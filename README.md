# WORLD SANDBOX

A browser-based 2D physics sandbox for experimenting with deformable matter, water, soil, ships, buildings, aircraft, people and environmental simulations.

## Current prototype (0.4.0)

Technical notes: [mass-spring and multiphysics engine](docs/MASS_SPRING_ENGINE.md) · [maritime simulation](docs/OCEAN_SIMULATION.md).

### Multiphysics core
- Planck.js rigid-body physics for conventional objects.
- A separate mass-spring-damper solver for deformable solids.
- Solid bodies are grids of point masses connected by structural, shear and bending springs.
- Springs use Hooke-style extension forces and velocity dampers, plus iterative position correction for stability.
- Spring connections can break under excessive strain; individual nodes can be dragged or pinned.
- Material parameters include density, stiffness, strength, damping, water permeability, thermal conductivity, heat capacity, thermal expansion, ignition/melting thresholds, and air/water drag.
- Thermal system: heat input, heat conduction through connected nodes, expansion, combustion/char for combustible materials, and spring weakening at high temperatures.
- Air system: airflow drag and a small approximate lift force on exposed nodes.
- Water coupling: buoyancy from displaced volume, water drag, wetness/permeability and added moisture mass.

### Land and sea particles
- Free granular particles for sand and soil, which fall, collide and settle.
- Free water particles with local neighbor separation, viscosity and hydrostatic support approximations.
- A connected cohesive soil patch in the city scene.
- A deformable wooden hull in the sea scene, built from connected masses and springs.
- A Chromebook-oriented budget of up to 700 free particles and 640 connected solid nodes.

### Maritime simulation
- Adjustable procedural waves, wave speed and sea level.
- Ship buoyancy, water drag, wind loading, wakes, foam, spray and bubbles.
- Calm, windy and storm weather presets, rain and lightning flashes.
- Simplified floodable compartments, leaks, pumping and hull sealing.
- Vortex tool, seabed rocks/vegetation and silt puffs.
- Steel, wood, aluminium and composite presets for newly created rigid ships.

### Tools
- **Malla de resortes:** adds a connected soil mass in Ciudad or a flexible hull in Mar.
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

WORLD SANDBOX currently uses simplified grid meshes, not pixel-to-particle ship importing. Spring-mesh collisions against rigid objects use approximate bounds. The water particles use local position projection, not a full Navier–Stokes/SPH solver; the ocean surface is procedural rather than a full shallow-water-equation simulation. Air lift is an approximation. Melting weakens connections but does not yet create a flowing molten phase. The electrical/rope layers, full material library, advanced ShipBuilder, water transfer between every compartment, and advanced NPC routines are not implemented yet.

## Next milestones

1. Convert ships and buildings into editable particle/spring meshes.
2. Improve fluid pressure, wave/body coupling and water transfer between compartments.
3. Add stronger topological fracture, slicing and disconnected-fragment handling.
4. Add more detailed soil cohesion, settling and erosion.
5. Expand heat, fire, melting, corrosion and electrical systems.
6. Build save/load and an editor for mesh layers and materials.
