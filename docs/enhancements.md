# Broader Image

A long-term vision for evolving **Simple Sandbox** from a 2D falling-sand toy into a **multi-mode, tunable-physics universe sandbox** where all fundamental forces can be switched, mixed, and experimented with.

---

## Core Concept: Multi-Mode Physics Engine

Instead of locking the simulation to Earth rules, add a top-level **Mode** selector alongside a **World Physics** panel where individual forces can be toggled or tuned directly:

| Mode | Environment & Forces | Emergent Behaviour |
| :--- | :--- | :--- |
| **Earth** *(current)* | Downward gravity, normal air drag, `20°C` ambient cooling | Falling sand, fluids, thermal reactions, circuits, and critters |
| **Space / Astrophysics** | Vacuum (zero drag, zero ambient cooling), N-body self-gravity, impact heating | Dust clouds accrete into swirling clusters, molten planets, stars (fusion), and black holes |
| **EM / Plasma** | Electrostatic charge (`+ / -`), magnetic fields, Lorentz force | Charged `Plasma` and ionized gases attract, repel, curve around magnets, and arc across gaps |
| **Fluid / Pressure** | Coarse air-pressure & velocity field | Real shockwaves, convection currents, wind tunnels, and U-tube fluid equalization |

---

## Hybrid 3-Layer Architecture

To support these modes at 60 FPS in pure JavaScript without `O(N²)` lag, split the engine into three cooperating layers:

1. **Pixel Grid (Cellular Automaton):**
   - Keeps `grid`, `life`, `state`, `heat`, and `vx/vy` typed arrays for terrain, powders, fluids, gases, and reactions.
2. **Coarse Force & Field Grid (`16×16` macro-cells → `21×13`):**
   - Aggregates **mass**, **electric charge**, and **air pressure** per chunk (~273 macro-cells total).
   - Computes inverse-square gravitational pull, electrostatic fields, and pressure gradients in under ~0.2 ms per frame.
3. **Entity / Object Layer (`Array<Entity>`):**
   - **Critters (`Ant`, `Fish`, `Worm`, `Firefly`):** Continuous agents with energy, hunger, aging, reproduction, and hazard avoidance.
   - **Multi-Cell Machines (`Piston`, `Door`, `Conveyor`, `Logic Gates`):** Rigid objects with true orientation, wiring ports, and continuous mechanical motion.

---

## Space Mode Deep Dive (Accretion & Stellar Lifecycle)

1. **Vacuum Physics:** Disable air drag/flutter and disable ambient `20°C` cooling—heat only transfers by direct contact, impact, or radiation.
2. **Self-Gravity Accretion:** Dispersed `Dust` / `Sand` / `Iron` / `Hydrogen` pulls together via the coarse mass grid, forming spinning clumps and orbiting bodies.
3. **Impact Heating & Core Melting:** High-velocity collisions convert kinetic energy into `heat`, melting accreted rocky cores into glowing `Lava`.
4. **Fusion & Collapse:** Dense, super-heated `Hydrogen` cores ignite into sustained star-like fusion reactions, eventually exhausting fuel into supernovae or `Black Hole`s.

---

## Tunable World Physics Sliders

- **Gravity Mode & Strength:** `Down`, `Zero-G`, `Inverted`, `Central`, or `Self-Gravity (Accretion)`.
- **Atmosphere:** `Normal Air` vs. `Vacuum` (drag & ambient cooling toggle).
- **EM Forces:** Electrostatic attraction/repulsion strength and magnetic field coupling.
- **Thermal & Reaction Multipliers:** Scale heat conduction, impact heating, and reaction rates.

---

## Pressure, Waves & Thermodynamics

- **Coarse Pressure & Velocity Grid (`21×13`):** Fast 4-neighbor pressure-gradient pass (`vel -= ∇p`, `p -= ∇·vel`) driving shockwaves, wall bounces, `Fan` airflow around obstacles, and `Black Hole` / `Void` vacuum suction.
- **Pressure-Dependent Phase Diagrams:** In a **Vacuum** (`low pressure`), `Water` boils into `Steam` at room temperature (`20°C`); under **high pressure**, `Water` stays liquid well above `100°C`.
- **Adiabatic Heating & Brittle Shattering:** Compressing gas raises `heat`; extreme blast waves crack `Glass` into `Sand` and `Brick` into `Gravel`.
- **`View: Pressure` & Barometer Sensors:** Visualize high-pressure vs. vacuum pockets and trigger circuits on pressure spikes.

---

## Surface, Matter & Structural Physics

- **Surface Tension (Zero-G Droplets):** Cohesive neighbor attraction pulls `Water` and `Mercury` into floating spherical droplets in `Zero-G` / `Space Mode`.
- **Floating / Falling Solid Islands:** Unanchored `Wood` or `Metal` clusters behave as cohesive bodies (e.g., `Wood` rafts floating on `Water` instead of hovering in mid-air).
- **Water & Wind Erosion:** High-velocity `Water` and `Fan` airflow gradually wear away `Dirt`, `Sand`, and `Stone` edges into natural riverbeds and canyons.
- **Seismic / Vibration Waves:** Heavy impacts and explosions propagate fast vibrational pulses through `Stone` and `Metal`, shaking loose overhanging `Sand` and triggering `Sensor`s.

---

## Optics, Radiation, Nuclear & Electrochemistry

- **Blackbody Glow & Radiative Cooling:** Heated solids (`Iron`, `Stone`, `Glass`, `Metal`) glow dark-red → orange → white-hot by temperature and cool via thermal radiation in a **Vacuum**.
- **Optics (`Mirror` + `Glass` Refraction):** `Laser` beams reflect off `Mirror`/`Steel`, refract through `Glass`/`Water`, and concentrate heat at beam intersections.
- **Neutron Chain Reactions:** `Radioactive` fuel emits fast/thermal `Neutron` particles moderated by `Water`, absorbed by control rods, and triggering fission heat spikes on hitting other fuel cells.
- **Electrolysis (`Water` + `Electricity`):** Current through `Water` splits it into rising `Hydrogen` and `Oxygen` fuel bubbles.
- **Electromagnetic Induction:** Pulsing `Electricity` in a `Copper` coil induces current across an air gap into a nearby secondary `Copper` coil.

---

## Exotic Matter, Quantum & Relativistic Physics

- **Gravitational Lensing & Time Dilation:** Bend `Laser` beams and warp visuals near `Black Hole`s / massive stars, and slow local simulation tick rates near event horizons.
- **Antimatter & Pair Annihilation:** `Antimatter` mirrors normal matter until touching any normal particle, annihilating both into `Plasma`, gamma `Laser` bursts, and massive shockwaves.
- **Superconductors & Quantum Levitation:** Cooling `Copper`/`Metal` below `-150°C` enables zero-resistance eternal current loops and magnetic levitation above `Magnet`s.
- **Non-Newtonian Fluids (Oobleck):** Flows like `Water` at low speed, but behaves as a rigid solid under high-velocity impact (`vx/vy` or blast waves).
- **Roche Limit & Planetary Rings (`Space Mode`):** Tidal shear rips orbiting planets/moons apart into spinning debris rings when they cross too close to a star or `Black Hole`.

---

## Evolution, Weather & Meta-Tools

- **Evolvable Critter DNA:** Tiny mutable genomes (`speed`, `heatTolerance`, `diet`, `glow`, `aggression`) allowing populations to adapt to lava, deep water, or radiation.
- **Crystal Nucleation & Geodes:** Saturated `Salt`/mineral pools grow faceted crystalline structures along cool walls and temperature gradients.
- **Dynamic Weather & Lightning:** Rising `Steam` forms drifting `Cloud`s that build static charge and discharge **Lightning** down to tall `Metal`/`Copper` rods.
- **Programmable Microchip (`CPU`) Block:** Bind compact conditional rules (`if sensorA && temp > 100 then pulse out`) to build smart reactors, displays, or calculators.
- **Timeline Scrubber & Split-Screen Physics:** Ring-buffer scrubber to rewind/play back explosions frame-by-frame, plus split-screen comparison of two physics rulesets side by side.


