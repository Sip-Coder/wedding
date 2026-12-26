# Sip-Coder/wedding — Track 2: Detailed 3D Models for The Garden Room (+ Pavilion) & The Terrace Room (+ Gazebo)

Repository: `Sip-Coder/wedding` (GitHub Pages at `https://sip-coder.github.io/wedding/`).
Open ONE PR targeting `main` that creates ONLY `js/venues/venues-pack-a.js` (plus optional helper `js/venues/shared-furniture-a.js` if needed — do NOT edit `index.html`, `styles.css`, or `js/venues/registry.js` so Track 1, Track 2, and Track 3 merge with zero conflicts!).

## Real Sunset Gardens Photo Analysis (attached contact sheets)
Model both venues faithfully in Three.js using procedural geometry + warm evening/garden lighting and crisp white & purple accents (white floor-length linens, purple/lavender floral accents, warm twinkle lights):

1. **`buildGardenRoom(THREE, opts)` — The Garden Room + Outdoor Garden Pavilion (125–280 seated; default layout ~140–160 seats so every chair is clearly clickable and crisp):**
   - **Indoor Hall:** Grand rectangular banquet hall with **vaulted white ceiling**, **sweeping white ceiling fabric swags/draping** radiating from **two ornate crystal chandeliers** along the center ridge, warm ivory walls, **dark-brown carpeted seating wings**, and a **large central square white dance floor**.
   - **Focal Rear Wall:** Signature **arched Palladian multi-pane garden windows** overlooking twinkle-lit trees, with the **Sweetheart Table** (2 seats) centered in front of the arched windows facing the dance floor.
   - **Seating Layout:** **16–18 round 60" banquet tables (8 chairs per round)** arranged symmetrically in left and right wings flanking the central dance floor, using **champagne chiavari chairs**, white linens, floating candle + subtle lavender/purple floral centerpieces.
   - **Room Landmarks:** Dark-wood bar in the side/rear corner, DJ booth beside the dance floor, cake table, and the **private Bridal Dressing Suite** tucked into the left corner (labeled zone).
   - **Adjoining Outdoor Garden Pavilion:** Visible & explorable right outside the arched windows/patio — terracotta-roofed Spanish stucco pavilion, golden twinkle-lit trees, wide stone aisle flanked by white garden ceremony chairs.

2. **`buildTerraceRoom(THREE, opts)` — The Terrace Room + Outdoor Terrace Gazebo (up to 110 seated; default layout ~90–98 seats):**
   - **Indoor Hall:** Bright, airy rectangular hall with **white coffered/paneled ceiling**, **multiple warm globe/drum chandeliers**, and **light wood/tile flooring throughout** with an open central dance floor.
   - **Focal Wall:** Wide **arched multi-pane picture window wall** overlooking the garden courtyard, with the **Sweetheart Table** (2 seats) centered in front of the windows. Double white French patio doors on the side wall and **Bridal Dressing Suite** in the left corner.
   - **Seating Layout:** **11–12 round 60" tables (8 chairs each)** arranged in two balanced wings around the center dance floor, with **champagne chiavari chairs**, white linens, and floating candle + purple accents.
   - **Adjoining Outdoor Terrace Gazebo:** White octagonal wooden gazebo with shingled peaked roof, white railings, twinkle-lit trees, and white ceremony chair rows along the stone aisle.

## Required Export Contract (`js/venues/venues-pack-a.js`)
Export `buildGardenRoom(THREE, opts)` and `buildTerraceRoom(THREE, opts)`.
Each MUST return:
```js
{
  id: 'garden' | 'terrace',
  name: string,
  subtitle: string,
  capacityLabel: string,
  minWeekend: number,
  group: THREE.Group,
  cameraPreset: { pos: [x,y,z], target: [x,y,z] },
  zones: [{ id, label, pos: [x,y,z] }],
  tables: [{
    id: string, label: string, shape: 'round' | 'rect',
    x: number, z: number, radius?: number, width?: number, depth?: number, rotation?: number,
    chairs: [{ id: string, seatNumber: number, x: number, z: number, mesh: THREE.Object3D }]
  }]
}
```
CRITICAL: Every chair `mesh` (and all its child meshes) MUST set `userData.chairId = chair.id` and `userData.tableId = table.id`, and include a named highlightable seat/cushion or chair material so Track 1's raycaster can click any chair, tint it royal purple when assigned a guest name, and hover-highlight it cleanly. Keep geometry lightweight & fast (instanced or shared geometries/materials, < 150KB JS, 60fps on phone & desktop). Verify syntax/ES module import cleanly and open a PR targeting `main`.
