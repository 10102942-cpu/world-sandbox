# Maritime systems in WORLD SANDBOX

This note documents the current 2D ocean prototype and the design references used to shape it.

## Reference model: Floating Sandbox

Floating Sandbox describes itself as a 2D particle simulator. Its published overview identifies a mass-spring network, thermodynamics, fluid dynamics and basic electrotechnics. Its README also calls out buoyancy, drag, hydrostatic and atmospheric pressure, wind, wave controls, storms, rain, lightning and NPCs.

The technical overview explains that water entering a body follows gravity and pressure gradients and adds mass to wet points. Its ship-building guide describes separate structural, electrical, rope and texture layers; structural pixels map to individual physical points and material properties.

## WORLD SANDBOX implementation

The Sea scene now contains free water particles and ships whose hulls/superstructures are built from point masses connected by springs. Their visible skins are rendered separately and the internal graph stays hidden unless debug mode is enabled. The land scene contains loose sand grains and a separate connected soil patch. The solid nodes exchange forces with the water and air; they are not the same particles as the liquid.

| Maritime behavior | Current implementation |
| --- | --- |
| Ocean surface | Canvas surface driven by a procedural multi-sine wave function. |
| Wave controls | Adjustable height and speed, sea-level control, manual wave-maker and tsunami event controls. |
| Ship wakes | Moving ships create short-lived traveling wave pulses, foam accents and spray particles. |
| Maremoto | A broad traveling crest and preceding trough advance through the sea, raise the surface and drive horizontal current into floating spring-mesh hulls. Intensity changes amplitude. |
| Manual wave-maker | Clicking the water creates a temporary propagating wave disturbance. |
| Marine vortex | A placed vortex applies a temporary swirling force field to nearby ships. |
| Buoyancy | Ship nodes use per-node displaced volume, water drag and moisture; effective hull displacement is tuned separately from structural mass. |
| Drag and current | Submerged samples apply velocity-dependent drag and a small varying current force. |
| Wind | The global atmosphere uses air density, spatial wind/gust field and direction. Air drag affects exposed hull nodes and rigid objects; airplane lift is approximated from relative airflow and angle of attack. |
| Flooding | Four simplified compartments per ship; a leak fills the nearest compartment. |
| Hydrostatic pressure | Leak inflow increases with the compartment's depth below the animated surface. |
| Flood weight | Compartment water adds a downward force at its position; bubbles mark ingress. |
| Pump | Removes a portion of stored water from the ship's compartments per use. |
| Hull repair | Closes all simulated leaks but leaves existing flood water aboard. |
| Weather | Calm, windy and storm presets; manual rain, wind and wave adjustments. Storm mode adds rain and periodic lightning flashes. |
| Materials | Wood and steel use corresponding spring-network properties. Aluminium/composite currently map to simplified steel structural parameters; this is not a full alloy/material library. |
| Seabed | A collision floor with simple rock and vegetation rendering; disturbed wrecks create short-lived silt puffs. Free sand/soil grains and a connected cohesive soil mesh are also available in Ciudad. |
| Underwater aging | Submerged time adds decorative rust/algae shading to the hull (visual only). |
| NPC | A basic walking person can be placed on the ship deck. |

## Using the maritime tools

1. Switch to **Mar**.
2. Add a ship or select one of the test ships.
3. Choose **Abrir vía de agua** and click the ship to open a leak in the nearest compartment.
4. Let the simulation run. The leak fills only while that compartment is below the water surface; deeper compartments fill faster.
5. Choose **Bombear compartimentos** and click the ship to remove some stored water.
6. Choose **Sellar casco** and click the ship to close leaks. Water already inside remains until pumped out.
7. Choose **Generar ola** and click the water to create a moving disturbance.
8. Change the tide, wave height/speed, wind, wind direction, rain and weather from the controls.
9. Choose **Vórtice marino** and click the water to create a temporary swirling current around nearby ships.

The material selector applies to ships created after the material is selected. Existing ships keep their original preset.

## Accuracy and remaining work

The newer `docs/MASS_SPRING_ENGINE.md` document describes the solid particle network, Hooke-style spring forces, dampers, thermal behavior, material properties, water coupling and approximate aerodynamics in more detail.

This is a game-oriented approximation, not a full reproduction of Floating Sandbox. Ships/buildings now use deformable mass-spring grids, while Planck.js remains responsible for conventional rigid objects and lightweight kinematic selection/contact proxies. The visible skin is separate from the structural network; local spring breaks open gaps, but fully independent fragment topology is not implemented yet. Compartment water is still a scalar fill amount with simplified mass coupling, not a freely moving internal fluid. Wave motion is procedural rather than a full hydrodynamic solver, and weather effects are simplified. Rust/algae shading is decorative and does not yet reduce hull strength.

Next engineering milestones:
- Split hulls into connected structural pieces with independent watertight compartments.
- Simulate water flow between compartments and water mass with a more stable mass/center-of-mass model.
- Improve wave displacement and water interaction at the hull surface.
- Add seabed silt and better wreck settling.
- Build editor layers for structure, ropes, electrical components and textures.
- Add material-specific damage, corrosion/rot and more complete crew behavior.

## Primary references

- Floating Sandbox project overview and feature summary: https://github.com/GabrieleGiuseppini/Floating-Sandbox
- Technical overview of the mass-spring network and flood-mass behavior: https://github-wiki-see.page/m/GabrieleGiuseppini/Floating-Sandbox/wiki/Technical-Overview
- Official ship-building guide and its four layer types: https://github.com/GabrieleGiuseppini/Floating-Sandbox/blob/master/Guides/How%20to%20Build%20a%20Ship.md
- Release notes describing interactive waves, improved water displacement, tornadoes, splashes, foam and ocean-floor updates: https://github.com/GabrieleGiuseppini/Floating-Sandbox/releases
