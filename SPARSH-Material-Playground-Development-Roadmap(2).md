# SPARSH Material Playground

## Development Roadmap & Technical Specification

**Project type:** Lightweight 2D falling-sand / material sandbox\
**Target:** Browser-based experience inside the SPARSH OS portfolio\
**Status:** Prototype v3 --- feature expansion and stabilization phase\
**Primary implementation:** HTML Canvas + JavaScript/TypeScript\
**Backend:** Not required for the core experience

------------------------------------------------------------------------

## 1. Product vision

Build a playful, responsive, browser-native material playground where
visitors can place materials and watch them interact.

The experience should feel immediate: choose a material, paint it onto
the world, and experiment. Users should be able to create piles, pools,
fires, reactions, and small mechanical systems without needing an
account, server, or installation.

This is a **2D falling-sand simulation**, not a 3D or voxel game and not
a full God simulator. Keep the scope focused on material behaviour and
experimentation.

### Core principles

-   **Instant interaction:** drawing and simulation should respond
    immediately.
-   **Lightweight:** avoid unnecessary frameworks, large dependencies,
    and expensive per-frame work.
-   **Readable pixel world:** use a grid-based simulation rendered
    through Canvas.
-   **Composable systems:** materials and behaviours should be
    data-driven where practical.
-   **Graceful integration:** the game must not slow down the rest of
    the portfolio when it is closed.
-   **Honest simulation:** behaviours can be simplified, but should be
    internally consistent and understandable.

------------------------------------------------------------------------

## 2. Current prototype

The current prototype is `sparsh-material-playground.html` (v3).

### Implemented prototype features

-   Grid-based Canvas simulation.
-   Multiple material categories and a broad initial material/tool
    selection.
-   Basic falling, liquid movement, fire/smoke, and simplified material
    reactions.
-   Brush-size control and simulation speed control.
-   Pause and step controls.
-   Clear/reset, demo scene, and rain controls.
-   PNG export and fullscreen mode.
-   Undo/redo snapshots.
-   JSON world save/load.
-   Circle, square, and line brush modes.
-   Temperature overlay.
-   Cell inspector.
-   Session-only custom material creation.
-   Keyboard shortcuts for undo and redo.

### Current limitations

This is a prototype, not a finished simulation engine.

-   Several material behaviours are simplified or incomplete.
-   Tool placement and tool update semantics need review.
-   Undo history does not yet cover every world-changing action.
-   Custom material definitions are not persisted in world save files.
-   Save/load validation needs stronger defensive checks.
-   Temperature propagation and visualisation are approximate.
-   Per-frame update work needs profiling and optimisation.
-   JavaScript syntax has been checked, but full browser interaction and
    performance testing are still required.

**Do not assume a feature works correctly just because its control is
visible.** Test each feature in the browser and record known
limitations.

------------------------------------------------------------------------

## 3. Scope and non-goals

### In scope

-   2D pixel/grid simulation.
-   Solid, liquid, gas, organic, reactive, and special-tool behaviours.
-   Material reactions and basic physical properties.
-   Drawing, erasing, selection, world management, and inspection tools.
-   Optional overlays and lightweight simulation statistics.
-   Local save/load and image export.
-   Responsive portfolio integration.

### Out of scope for this project

-   3D rendering or voxel terrain.
-   Multiplayer or online shared worlds.
-   Server-side simulation.
-   A full civilisation or WorldBox-style god simulator.
-   Scientifically accurate fluid dynamics, chemistry, or biology.
-   User accounts, cloud saves, or social features unless separately
    approved.

A future artificial-life/ecosystem simulator should remain a separate
project rather than being folded into this playground.

------------------------------------------------------------------------

## 4. Material catalogue

The catalogue below is the intended breadth of the playground. It is a
design inventory, not a claim that every listed material already has
complete behaviour.

### 4.1 Solids and terrain

-   Sand
-   Dirt
-   Gravel
-   Stone
-   Clay
-   Brick
-   Concrete
-   Glass
-   Wood
-   Metal
-   Copper
-   Iron
-   Steel
-   Rubber
-   Plastic
-   Snow
-   Ash
-   Salt

### 4.2 Liquids

-   Water
-   Oil
-   Lava
-   Acid
-   Mercury
-   Alcohol

### 4.3 Gases

-   Smoke
-   Steam
-   Oxygen
-   Hydrogen
-   Carbon dioxide
-   Toxic gas
-   Fog

### 4.4 Organic materials

-   Plant
-   Seed
-   Leaf
-   Mushroom
-   Algae

### 4.5 Reactive and energy materials

-   Fire
-   Electricity
-   Plasma
-   Gunpowder
-   Explosive
-   Radioactive material

### 4.6 Special tools and world elements

-   Wall
-   Heater
-   Cooler
-   Fan
-   Generator
-   Battery
-   Laser
-   Magnet
-   Sponge
-   Pump
-   Black hole
-   Void
-   Portal

### Catalogue requirements

Each material should define, where relevant:

-   Stable material ID.
-   Display name and category.
-   Colour or rendering style.
-   Material class: solid, powder, liquid, gas, energy, organic, or
    tool.
-   Density or movement priority.
-   Temperature and flammability properties.
-   Conductivity and other interaction flags.
-   Update behaviour or behaviour handler.
-   Reactions with other materials.
-   Whether it can be selected, painted, erased, or inspected.

Avoid scattering material-specific conditions throughout the simulation
loop. Prefer a central registry and reusable behaviour functions.

------------------------------------------------------------------------

## 5. Simulation behaviour

The simulation should evolve in discrete grid steps. Each cell stores a
material ID and only the additional state required by that material.

### 5.1 Movement and physical properties

Implement and refine:

-   Gravity and falling.
-   Density-based displacement.
-   Buoyancy and floating.
-   Liquid spreading and viscosity.
-   Basic fluid pressure.
-   Particle collisions and displacement.
-   Surface tension approximation.
-   Material settling and sedimentation.
-   Erosion and material removal.
-   Gas rise and diffusion.
-   Temperature transfer.

The goal is coherent sandbox behaviour, not a
computational-fluid-dynamics solver.

### 5.2 Thermal behaviour

-   Heating and cooling.
-   Ignition and burning.
-   Melting and solidification.
-   Freezing and thawing.
-   Evaporation and condensation.
-   Heat transfer between neighbouring cells.
-   Temperature-dependent material state changes.

Use explicit thresholds and document them in the material definitions.

### 5.3 Chemical and material reactions

-   Acid corrosion.
-   Dissolving and absorption.
-   Mixing and separation.
-   Combustion.
-   Explosion propagation.
-   Sedimentation.
-   Conductivity and insulation.
-   Reaction products and by-products.

Reactions should be deterministic where possible and should avoid
repeatedly triggering in ways that cause runaway CPU usage.

### 5.4 Organic behaviour

-   Seed germination.
-   Plant growth.
-   Plant decay.
-   Fungal growth.
-   Algae growth.
-   Decomposition.
-   Nutrient consumption and basic nutrient transfer.
-   Simple bacteria-like spread, if performance allows.

Keep these mechanics intentionally abstract. They are sandbox
behaviours, not validated biological models.

### 5.5 Electrical and magnetic behaviour

-   Conductive and insulating materials.
-   Basic electricity propagation.
-   Battery and generator sources.
-   Switchable power paths.
-   Magnetic attraction or repulsion for suitable materials.
-   Simple electrical interaction with devices.

### 5.6 Special-field behaviour

-   Black hole attraction and absorption.
-   Void deletion.
-   Portal transfer.
-   Laser interaction.
-   Fan-driven movement.
-   Pump-based transfer.
-   Sponge absorption and release.

Special tools should have clear placement, activation, and removal
semantics. They should not accidentally behave like ordinary falling
materials.

------------------------------------------------------------------------

## 6. Mechanical components

Add components incrementally, starting with simple stateful devices:

-   Conveyor belts.
-   Springs.
-   Pistons.
-   Gears.
-   Doors.
-   Switches.
-   Timers.
-   Sensors.
-   Pressure plates.
-   Explosive mines.
-   Teleportation gates.

Each component needs a documented state model, activation rule, and
update cost. Avoid implementing complex machinery until the core
simulation and tool lifecycle are stable.

------------------------------------------------------------------------

## 7. User interface and interaction

### 7.1 Material selection

-   Organise materials by category.
-   Make the selected material visually obvious.
-   Provide a search/filter field once the catalogue becomes large.
-   Show a short description or behaviour hint on hover/selection.
-   Distinguish paintable materials from tools and devices.

### 7.2 Brush and drawing tools

-   Adjustable brush size.
-   Circle and square brushes.
-   Line drawing.
-   Rectangle drawing.
-   Eraser.
-   Selection and copy/paste.
-   Pan and zoom.
-   Optional grid display.

### 7.3 World controls

-   Pause/resume.
-   Single-step simulation.
-   Simulation speed.
-   Clear/reset.
-   Demo scene.
-   Random world generation.
-   Undo/redo.
-   Save/load.
-   PNG export.
-   Fullscreen.

### 7.4 Inspection and overlays

-   Inspect a cell's material, coordinates, and temperature.
-   Temperature overlay.
-   Density overlay.
-   Electrical-field overlay.
-   Velocity or movement-vector overlay.
-   Layer visibility controls.
-   Basic particle/material counts.
-   Reaction history or event log.

Prioritise overlays that can be calculated cheaply. Advanced
visualisation should be optional and disabled by default.

------------------------------------------------------------------------

## 8. Data model and architecture

A practical architecture should separate simulation state, material
definitions, behaviours, rendering, and UI.

### Suggested modules

``` text
material-playground/
├── index.html
├── src/
│   ├── main.ts
│   ├── core/
│   │   ├── World.ts
│   │   ├── Grid.ts
│   │   ├── Simulation.ts
│   │   ├── Cell.ts
│   │   └── Random.ts
│   ├── materials/
│   │   ├── registry.ts
│   │   ├── definitions.ts
│   │   └── reactions.ts
│   ├── behaviours/
│   │   ├── powder.ts
│   │   ├── liquid.ts
│   │   ├── gas.ts
│   │   ├── thermal.ts
│   │   ├── organic.ts
│   │   ├── electrical.ts
│   │   └── tools.ts
│   ├── rendering/
│   │   ├── Renderer.ts
│   │   └── overlays.ts
│   ├── input/
│   │   ├── PointerController.ts
│   │   └── KeyboardController.ts
│   ├── persistence/
│   │   ├── saveWorld.ts
│   │   └── loadWorld.ts
│   └── ui/
│       ├── Toolbar.ts
│       ├── MaterialPalette.ts
│       └── Inspector.ts
├── styles/
│   └── playground.css
└── README.md
```

This is a target structure, not a requirement to split files
immediately. If the standalone prototype remains easier to iterate on,
refactor in small, testable stages.

### Grid state

A cell may need:

-   `materialId`
-   `temperature`
-   `life` or age
-   `state` or material-specific flags
-   Optional velocity or other fields for selected behaviours

Do not allocate every possible property as a heavyweight object per cell
if typed arrays can represent the same data more efficiently.

### Update order

A simulation tick should follow a deliberate order, for example:

1.  Apply queued user edits.
2.  Update temperature and fields.
3.  Update devices and special tools.
4.  Update material movement and reactions.
5.  Resolve state transitions.
6.  Render the resulting world.

The exact order should be tested because it affects reaction and
movement outcomes.

------------------------------------------------------------------------

## 9. Performance requirements

The simulation must remain responsive on ordinary laptops and integrated
graphics.

### Engineering priorities

-   Use typed arrays for grid data where practical.
-   Avoid allocating new objects inside hot per-cell loops.
-   Avoid repeated full-grid scans when a local update is sufficient.
-   Use a fixed or controlled simulation tick rather than tying
    simulation speed directly to display refresh rate.
-   Consider alternating scan direction or update order to reduce
    directional bias.
-   Avoid updating inactive regions when a safe sleeping-cell strategy
    is available.
-   Keep rendering and simulation update logic separate.
-   Profile before introducing workers or complex optimisations.

### Performance test cases

Test at minimum:

-   Empty world.
-   Dense sand field.
-   Large water pool.
-   Large fire/smoke scene.
-   Many active tools.
-   Mixed-material demo scene.
-   Maximum practical brush size.
-   Repeated undo/redo and save/load.

Record approximate frame rate, simulation tick rate, and any visible
stutter.

------------------------------------------------------------------------

## 10. Persistence and custom materials

### World save format

Use a versioned JSON format.

Suggested structure:

``` json
{
  "format": "sparsh-material-playground",
  "version": 1,
  "width": 330,
  "height": 200,
  "cells": [],
  "temperature": [],
  "life": [],
  "customMaterials": []
}
```

The exact encoding can be optimised later. If arrays are large, consider
a compact representation or a binary format while keeping export/import
reliable.

### Requirements

-   Validate dimensions before loading.
-   Validate every material ID.
-   Handle unknown material IDs safely.
-   Reject malformed or oversized files gracefully.
-   Preserve custom material definitions.
-   Include a format version and migration path.
-   Do not overwrite the current world until validation succeeds.

### Custom materials

A custom material should support:

-   Name.
-   Colour.
-   Category/class.
-   Basic physical properties.
-   Optional behaviour preset.
-   Session persistence initially, then inclusion in world saves.

Do not imply that custom materials can define arbitrary code unless a
safe behaviour-authoring system is actually implemented.

------------------------------------------------------------------------

## 11. Testing and quality assurance

### Functional tests

-   Paint each material.
-   Confirm that solids remain stable.
-   Confirm that powders fall and settle.
-   Confirm that liquids spread and displace compatible materials.
-   Confirm that gases move as intended.
-   Test every reaction pair.
-   Test tool activation and removal.
-   Test undo/redo after each world-changing action.
-   Test save/load round trips.
-   Test custom material persistence.
-   Test keyboard and pointer controls.
-   Test fullscreen and PNG export.

### Browser tests

Test current versions of:

-   Chrome or Chromium.
-   Firefox.
-   Edge.

Also test:

-   Different viewport sizes.
-   High-DPI displays.
-   Touch input where supported.
-   Tab visibility changes.
-   Closing and reopening the playground.

### Acceptance criteria

A feature is complete only when:

1.  Its UI is understandable.
2.  Its behaviour is reproducible.
3.  It does not corrupt the world state.
4.  It performs acceptably in a representative scene.
5.  It works after save/load where applicable.
6.  Its limitations are documented.

------------------------------------------------------------------------

## 12. Portfolio integration

The playground should be loaded only when a visitor opens it.

### Integration requirements

-   Lazy-load the game module or iframe.
-   Do not start the simulation while the game is closed.
-   Pause simulation when the tab is hidden or the playground is
    inactive.
-   Stop animation loops and release listeners when unmounted.
-   Keep styles scoped so they do not affect the portfolio shell.
-   Preserve the portfolio's navigation and visual identity.
-   Provide a clear close/back action.
-   Ensure the game works without a backend.

If using an iframe, apply an appropriate sandbox policy and communicate
with the parent page only through a narrowly defined message interface.

------------------------------------------------------------------------

## 13. Development phases

### Phase 1 --- Stabilise the current prototype

-   Run the v3 prototype in a real browser.
-   Fix runtime errors and interaction bugs.
-   Verify canvas sizing and pointer coordinate mapping.
-   Audit all material IDs and tool IDs.
-   Fix undo coverage for clear, demo, rain, and other world-changing
    actions.
-   Validate save/load and custom material behaviour.
-   Establish a repeatable demo scene.

**Exit condition:** the existing controls work reliably and the
prototype can be used for extended experiments without corrupting state.

### Phase 2 --- Refactor the simulation core

-   Separate material definitions from update logic.
-   Define a consistent cell-state model.
-   Separate device/tool logic from material movement.
-   Establish a documented simulation tick order.
-   Add unit-level tests for movement and reactions.

**Exit condition:** new materials and behaviours can be added without
modifying unrelated parts of the engine.

### Phase 3 --- Improve physical interactions

Prioritise:

1.  Density and displacement.
2.  Liquid spreading and viscosity.
3.  Gas movement and diffusion.
4.  Heat transfer and phase changes.
5.  Dissolving, corrosion, and mixing.
6.  Conductivity and electrical propagation.
7.  Erosion and pressure approximations.

**Exit condition:** the common materials interact consistently in
repeatable test scenes.

### Phase 4 --- Organic and advanced systems

-   Germination and plant growth.
-   Decay and decomposition.
-   Fungal/algae spread.
-   Nutrient interactions.
-   Magnetic behaviour.
-   Special-field behaviour.

**Exit condition:** these systems are stable enough for users to
experiment with, without claiming scientific accuracy.

### Phase 5 --- Devices and machinery

-   Switches and doors.
-   Timers and sensors.
-   Pressure plates.
-   Conveyors and pistons.
-   Generators and batteries.
-   Portals and teleportation gates.

**Exit condition:** components have clear activation rules and do not
cause uncontrolled performance degradation.

### Phase 6 --- UX and visualisation

-   Material search and descriptions.
-   Selection/copy/paste.
-   Zoom and pan.
-   Additional overlays.
-   Particle statistics.
-   Reaction history.
-   Better responsive layout and touch support.

**Exit condition:** users can navigate the growing feature set without
the interface becoming cluttered.

### Phase 7 --- Portfolio release

-   Lazy-load integration.
-   Visibility-aware pause/resume.
-   Browser compatibility testing.
-   Performance testing.
-   Accessibility and keyboard review.
-   Final documentation and known-issues list.

**Exit condition:** the playground can be opened, used, closed, and
reopened without affecting the portfolio.

------------------------------------------------------------------------

## 14. Prioritisation

Use this order when deciding what to build next:

  -----------------------------------------------------------------------
  Priority                Workstream              Reason
  ----------------------- ----------------------- -----------------------
  P0                      Runtime stability and   Everything else depends
                          core correctness        on it

  P0                      Material registry and   Prevents fragile,
                          tool semantics          scattered logic

  P1                      Powder/liquid/gas       Core falling-sand
                          behaviour               experience

  P1                      Heat, fire, and phase   High-value sandbox
                          changes                 interactions

  P1                      Undo/save/load          Protects user
                          reliability             experiments

  P2                      Organic and electrical  Adds depth after core
                          systems                 stability

  P2                      Overlays and inspection Makes simulation
                                                  behaviour
                                                  understandable

  P3                      Mechanical components   More complex
                                                  interactions

  P3                      Advanced visualisation  Useful after the engine
                          and polish              is stable
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 15. Definition of done

The project is ready for a public portfolio release when:

-   The core simulation is stable in supported browsers.
-   Material categories and interactions are discoverable.
-   Common material behaviours are consistent.
-   Undo/redo and save/load are reliable.
-   Custom materials survive save/load.
-   The interface works at desktop and smaller viewport sizes.
-   The simulation pauses when inactive.
-   Performance remains acceptable in stress scenes.
-   No critical console errors remain.
-   The README documents controls, limitations, and save format.

------------------------------------------------------------------------

## 16. Guiding development rule

**Build a reliable simulation first, then expand the material
catalogue.**

A large palette of materials with shallow or broken behaviour is less
valuable than a smaller set of materials that interact convincingly.
Prioritise coherent rules, reproducible tests, and performance over
feature count.

The intended result is a compact, satisfying material playground: open
it, draw something, watch the world react, and experiment.
