# Sip-Coder/wedding — Track 3: Detailed 3D Models for The Sunset Room (+ Chapel), The Cellar & The Side Yard

Repository: `Sip-Coder/wedding` (GitHub Pages at `https://sip-coder.github.io/wedding/`).
Open ONE PR targeting `main` that creates ONLY `js/venues/venues-pack-b.js` (plus optional helper `js/venues/shared-furniture-b.js` if needed — do NOT edit `index.html`, `styles.css`, or `js/venues/registry.js` so Track 1, Track 2, and Track 3 merge with zero conflicts!).

## Real Sunset Gardens Photo Analysis (attached contact sheets)
Model all three venues faithfully in Three.js using procedural geometry, accurate architectural materials, warm lighting, and crisp white & purple wedding accents:

1. **`buildSunsetRoom(THREE, opts)` — The Sunset Room + Indoor Wedding Chapel (up to 60 seated; default layout ~50 seats):**
   - **Indoor Banquet Hall:** Intimate cream-and-ivory room with **stepped tray ceiling**, **two ornate bronze/crystal chandeliers**, **dark carpet**, a **draped curtain backdrop wall glowing with vertical warm fairy lights** (Sweetheart Table of 2 centered right in front!), and a bright bay of **garden-view windows** on the side wall.
   - **Seating Layout:** **6 round 60" tables (8 chairs each = 48 + 2 sweetheart = 50 seats)** arranged around an open central floor, using **classic warm-wood cross-back chairs**, crisp white linens, and floating candle + purple accents.
   - **Adjoining Indoor Wedding Chapel:** Light-filled chapel right beside the Sunset Room featuring **vaulted ceiling with dark-wood exposed roof trusses**, **arched wall niches with sconces** along both sides, **tile center aisle**, **tall arched altar windows** overlooking greenery, and white ceremony chair rows flanking the aisle.

2. **`buildCellarRoom(THREE, opts)` — The Cellar (50–100 seated; default layout ~76 seats):**
   - **Indoor Hall:** Warm **rustic-modern industrial banquet hall** with **textured exposed stone/brick walls**, **dark exposed timber/ducted ceiling crisscrossed with warm Edison bistro string lights**, **light polished floor**, **tall glass patio doors** opening to a string-lit **side patio courtyard**, and a **long dark-wood built-in bar** along the back wall.
   - **Seating Layout:** Authentic Sunset Gardens Cellar **mixed layout** — **2 long rustic wood rectangular farm/banquet tables** (12 seats each = 24 seats, plus a Sweetheart Table of 2) paired with **6 round 60" tables** (8 seats each = 48 seats) around an open dance floor, using **dark walnut cross-back chairs**.

3. **`buildSideYardRoom(THREE, opts)` — The Side Yard (75–100 guests; 8,000+ sq ft private hall 1 mile away; default layout ~90 seats):**
   - **Indoor Hall:** Expansive lodge-ballroom hall with **soaring vaulted ceiling + dramatic dark-wood X-braced timber trusses**, **ring wagon-wheel/drum chandeliers** + hanging fairy-light canopy, **warm hardwood floors throughout**, a **stone fireplace focal wall** with white draping behind the Sweetheart/cake zone, a **full dark-wood tavern bar** on the side, and an **outdoor palm-lined covered patio**.
   - **Seating Layout:** **11 round 60" tables (8 chairs each = 88 + 2 sweetheart = 90 seats)** flanking a wide central hardwood dance floor, with **champagne chiavari chairs**, white linens, and purple/lavender floral accents.

## Required Export Contract (`js/venues/venues-pack-b.js`)
Export `buildSunsetRoom(THREE, opts)`, `buildCellarRoom(THREE, opts)`, and `buildSideYardRoom(THREE, opts)`.
Each MUST return:
```js
{
  id: 'sunset' | 'cellar' | 'side-yard',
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
CRITICAL: Every chair `mesh` (and all its child meshes) MUST set `userData.chairId = chair.id` and `userData.tableId = table.id`, and include a highlightable seat/chair material so Track 1's raycaster can click any chair, tint it royal purple when assigned a guest name, and hover-highlight it cleanly. Keep geometry lightweight & fast (shared geometries/materials, < 150KB JS, 60fps on phone & desktop). Verify syntax/ES module import cleanly and open a PR targeting `main`.
