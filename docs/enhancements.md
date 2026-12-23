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
