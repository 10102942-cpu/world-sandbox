# Mass-spring and multiphysics engine

## Reference architecture

Floating Sandbox's public technical description identifies its solid-body model as a mass-spring-damper network. Points carry mass; spring-damper pairs connect neighboring points. Spring forces depend on extension (Hooke's law), while dampers oppose relative endpoint motion. Gravity, buoyancy and user-applied forces act on the points. Material properties determine node and spring behavior.

The project's public README also describes water entering bodies under gravity and pressure gradients, adding mass to wet points. Its ocean uses modified shallow-water equations coupled to floating bodies. The public technical overview describes pixel-based body construction, with springs connecting neighboring pixels.

WORLD SANDBOX uses an independent, smaller browser implementation of these ideas; it does not port or reuse Floating Sandbox source code.

## Connected solid particles

`src/soft-matter.js` implements the `SoftMatterWorld` solver.

Each solid node stores:
- Position, velocity, mass and displaced volume.
- Temperature, moisture/wetness and char state.
- Material identity and pin/fixed state.

Each connection stores:
- Rest length and current strain.
- Stiffness and damping.
- Strength/break threshold.
- Structural, shear or bending classification.

The grid builder connects horizontal and vertical neighbors, diagonal shear neighbors, and longer-range bending neighbors. This makes a patch resist translation, shear and bending instead of behaving as a set of independent dots.

### Reinforced-concrete building composition

Building nodes use concrete density and material behavior. Two buried foundation rows sit below the visible ground plane. Foundation nodes are not fixed to the world: they receive distributed, compression-only contact against stepped soil support levels, with strong horizontal friction while touching the ground. A four-axis internal steel frame connects vertical columns through the floors; horizontal steel ties run along floor levels and through the footings. Other shell connections remain concrete. Steel members are part of the physical spring graph but are not drawn in normal play; the debug view renders them in copper. The visible skin is still the concrete facade, not the reinforcement.

Spring forces use a Hooke-style extension term plus a damper term based on relative velocity. A small number of iterative positional corrections is also applied each step to improve stability in a browser-friendly solver. When strain exceeds the connection's material-dependent threshold, that spring is marked broken. The normal renderer omits the internal network entirely. It draws only each object's visible skin; cells lose their visible surface when the structural links around them break. The **Mostrar nodos y resortes** control reveals the hidden graph for inspection. Structural cutting, heating and pinning automatically expose this debug view.

The default City scene contains buildings whose physical composition is a mass-spring grid, plus a cohesive soil patch. The Sea scene contains ships whose hull and superstructure are also mass-spring grids. A light kinematic proxy is retained only for selection, inspector placement and contact notifications; it is not the ship/building's structural body. The visible facade and hull are drawn as independent skins that follow the grid nodes.

## Gravity, ground motion and atmospheric coupling

The default gravity constant is 9.81 m/s² and is shared with Planck rigid bodies and loose particles. A UI multiplier can adjust the value while preserving the same acceleration across simulation layers. Mass-spring nodes use semi-implicit integration of F = m·g; the previous uniform per-frame velocity loss has been removed. Boundary nodes experience speed-, area- and air-density-dependent aerodynamic drag, rather than arbitrary gravity damping. Loose particles use quadratic air resistance outside the ocean liquid solver.

The atmosphere uses a sea-level reference density of 1.225 kg/m³, a spatially varying wind field, mild gusts and height shear. Boundary nodes receive drag from dynamic pressure and exposed area. Moving rigid objects receive aerodynamic resistance; aircraft also receive a simplified angle-of-attack lift estimate. The force model is scaled to the prototype's small game-mass values and is not a full CFD simulation.

Buildings have denser concrete node grids, two buried foundation rows and four steel frame axes. The footing is supported across the buried rows rather than by permanently fixed anchor nodes. Earthquake acceleration acts on the building's nodes as inertial load, with lateral and vertical response amplified toward higher floors. Contact friction resists sliding at the footing; connections can fracture under strain, and broken links remain broken after the shaking ends. Once damaged or lifted, the structure continues under gravity and can collapse or settle against the terrain. Rigid objects also receive inertial forces from ground acceleration. This is an interactive game model, not a seismic engineering or hazard-prediction tool.

## Fluid coupling

`src/particles.js` holds free particles:
- **Water:** local separation, pressure support and viscosity approximations.
- **Sand and soil:** granular particles affected by gravity, contact and friction.

The particle system is separate from the mass-spring graph: fluids and loose grains are not connected to each other by solid springs. The solid nodes can nevertheless interact with the fluid environment through buoyancy, water drag, wetness, permeability and added moisture mass. Fluid particles also collide against approximate bounds of spring-mesh bodies.

This is a lightweight position-based particle approximation. It is not a complete Navier–Stokes or SPH solver.

## Thermodynamics

Material data includes thermal conductivity, heat capacity, expansion coefficient, ignition and melting thresholds.

The **Aplicar calor** tool raises nearby node temperatures. Heat diffuses along intact spring connections; heat capacity changes the temperature response. Thermal expansion alters spring rest lengths. Combustible wood can ignite, char and lose some mass; high temperatures weaken connections. Melting thresholds weaken a connection network, but flowing molten material is not yet simulated.

## Aerodynamics

Exposed nodes receive drag from relative airflow. A small lift component acts on exposed upper nodes. The wind vector is supplied by the active environment; in the Sea scene it follows the wind strength and direction controls.

This is a simplified aerodynamic model, not a full computational fluid dynamics or aircraft-flight model.

## Interaction tools

- Drag a node to deform its connected body.
- **Romper conexiones** breaks nearby springs.
- **Aplicar calor** changes the thermal state of nearby nodes.
- **Fijar / soltar nodo** pins or releases a selected node.
- Free water, sand and soil emitters create granular/liquid particles independently of the solid network.

## Runtime limits and known approximations

The current budgets are 640 connected solid nodes and 700 free particles. These limits keep the prototype more practical on modest Chromebooks.

Rigid-object contacts for spring nodes and water particles use approximate bounds, not full polygon/mesh collision. Building facades are procedural concrete 2D skins, not imported photorealistic textures. Reinforcement is simplified as selected steel spring members, stepped footing contact and contact friction; it is a game-physics abstraction, not a construction blueprint. The atmosphere is a simplified wind/drag/lift model and the earthquake uses controllable oscillating ground displacement rather than geophysical wave propagation. The ocean surface is still procedural; it is not yet the shallow-water-equation solver described by Floating Sandbox. Ship and building structures are coarse regular grids with separate skins, not pixel maps assembled from imported images. Local spring failure opens gaps and allows deformation, but disconnected fragments are not yet rebuilt as independent bodies. Ship material/displacement behavior is simplified for a browser-scale prototype.

## Next steps

1. Create hull and building networks from editable material maps.
2. Improve boundary detection and collision response for torn meshes.
3. Replace approximate ocean waves with a shallow-water grid coupled to objects.
4. Improve fluid pressure and mass transfer into individual compartments.
5. Add heat-driven phase changes, corrosion, material erosion and electrical/rope layers.

## References

- Floating Sandbox public project overview and implementation notes: https://github.com/GabrieleGiuseppini/Floating-Sandbox
- Public technical overview of mass-spring-damper bodies and flood mass: https://github-wiki-see.page/m/GabrieleGiuseppini/Floating-Sandbox/wiki/Technical-Overview
- Public release notes, including aerodynamic materials and ocean effects: https://github.com/GabrieleGiuseppini/Floating-Sandbox/releases
