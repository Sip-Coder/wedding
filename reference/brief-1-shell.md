# Sip-Coder/wedding — Track 1: Flagship Site Shell, Interactive Chair-Naming Studio & Sunset Gardens Planner

Repository: `Sip-Coder/wedding` (GitHub Pages serves from `main` root `/` at `https://sip-coder.github.io/wedding/`).
Open ONE PR targeting `main` (do not touch `js/venues/venues-pack-a.js` or `js/venues/venues-pack-b.js`, which are built in parallel by Track 2 and Track 3).

## Context & Branding
- **Groom:** Alan Soran | **Bride:** Pending (make couple names editable in-app and persisted in `localStorage`, defaulting to `Alan Soran & Partner`, with date defaulting to `October 2027`).
- **Venue:** Sunset Gardens, 3931 E Sunset Rd, Las Vegas, NV 89120 | (702) 456-9986 | 4 landscaped acres with twinkle lights.
- **Visual Direction:** Clean, luminous **White & Purple** palette — crisp alabaster/pure white surfaces (`#FFFFFF`, `#FAF8FD`, `#F3EEFA`), royal amethyst & lavender-plum accents (`#6D28D9`, `#8B5CF6`, `#4C1D95`), soft lilac borders (`#E5DCF7`), and refined charcoal-plum ink (`#1F1633`). Editorial, calm, uncluttered, mobile-friendly, zero cheesy clipart.

## Shared 3D Venue Module Contract (CRITICAL — must match Tracks 2 & 3)
Create `js/venues/registry.js` that loads venue builders from:
- `./venues-pack-a.js` (optional dynamic import with graceful fallback placeholder if not yet merged): exports `buildGardenRoom(THREE, opts)` and `buildTerraceRoom(THREE, opts)`
- `./venues-pack-b.js` (optional dynamic import with graceful fallback placeholder if not yet merged): exports `buildSunsetRoom(THREE, opts)`, `buildCellarRoom(THREE, opts)`, and `buildSideYardRoom(THREE, opts)`

Each `buildXxxRoom(THREE, opts)` returns:
```js
{
  id: 'garden' | 'terrace' | 'sunset' | 'cellar' | 'side-yard',
  name: string,
  subtitle: string,
  capacityLabel: string,
  minWeekend: number,
  group: THREE.Group,          // complete 3D architecture, lighting accents, tables, and chairs
  cameraPreset: { pos: [x,y,z], target: [x,y,z] },
  zones: [{ id, label, pos: [x,y,z] }],
  tables: [{
    id: string,                // e.g. 'garden-sweetheart', 'garden-t1'
    label: string,             // e.g. 'Sweetheart Table', 'Table 1'
    shape: 'round' | 'rect',
    x: number, z: number,      // world coordinates (also used for synced 2D top-down map)
    radius?: number, width?: number, depth?: number, rotation?: number,
    chairs: [{
      id: string,              // stable unique ID e.g. 'garden-t1-c1'
      seatNumber: number,
      x: number, z: number,
      mesh: THREE.Object3D     // clickable 3D chair group with userData.chairId = id
    }]
  }]
}
```
Include a clean fallback procedural layout inside `registry.js` for any room whose pack file hasn't merged yet, so this PR works 100% end-to-end on its own AND automatically upgrades to the ultra-detailed Track 2 & Track 3 3D rooms the moment they merge!

## Core Features to Build
1. **3D Venue Explorer + Synced 2D Floor Plan (`index.html`, `styles.css`, `js/app.js`, `js/seating.js`):**
   - Top-level tabs: **3D Venues & Seating**, **Checklist & Timeline**, **Packages & Budget**, **Menu & Bar Rules**.
   - **5-Venue Selector Bar:** The Garden Room (125–280), The Terrace Room (up to 110), The Sunset Room + Chapel (up to 60), The Cellar (50–100), The Side Yard (75–100, 8,000+ sq ft 1 mi away). Selecting a venue switches the live Three.js 3D scene (with OrbitControls, smooth camera presets: Overview, Sweetheart/Altar, Dance Floor, Top-Down) AND syncs the interactive 2D overhead seating map.
   - **Click-Any-Chair Naming & Persistence (`localStorage`):**
     - Clicking ANY individual chair in the 3D scene (via Three.js Raycaster) OR in the 2D seating view opens a clean seat editor popover/drawer where the user can enter: **Guest Name**, **Group/Side** (Groom's Family, Bride's Family, Wedding Party, Friends, Plus-One), **Meal/Dietary Note** (Beef, Chicken, Seafood, Vegan/GF, Kids ≤4 Free), and **Notes**.
     - Named chairs visually light up in rich purple (`#7C3AED`) with floating name badges (toggleable) and hover tooltips; empty chairs stay crisp white/champagne.
     - Everything auto-saves immediately to `localStorage` (keyed by venue + chair ID) with **Guest Search** (highlights & zooms camera to that guest's chair!), **Seated / Open count**, **Unassigned Guest Pool**, **Export JSON / CSV**, **Import JSON**, and **Print Seating Chart**.
     - Allow marking one venue as **"Our Chosen Venue"** so the planner/budget/checklists tailor to it.

2. **Sunset Gardens Planning Checklist & October 2027 Timeline:**
   - Interactive checkable, add-your-own-item checklist persisted in `localStorage`, pre-populated with real Sunset Gardens milestones for **October 2027**:
     - Lock date & room ($2,000–$3,000 non-refundable deposit)
     - Required consultations: Day-of Coordinator, DJ/Emcee, Custom Wedding Cake bakery
     - Personal florals & custom decor (not included in package; outside vendors allowed or Petals Flowers & Events; floating candle centerpieces included)
     - Menu & bar planning (5- or 7-item buffet or plated sit-down request; BYO alcohol with $0 corkage; bring signature-drink supplies/garnishes/NA mixers to rehearsal; note: no shots, drinks on the rocks)
     - Final guest count (kids 4 and under free) & **final balance due 30 days prior (September 2027)**
     - Attire (Bowties Tux free groom tux w/ 4 rentals + $200 Bowties Boutique dress credit on Say I Do+)
   - Filter by phase (12+ Months, 6–9 Months, 3–6 Months, 30 Days Out, Rehearsal, Wedding Day), progress bar, and custom tasks.

3. **2026 All-Inclusive Package & Budget Estimator:**
   - Real 2026 Sunset Gardens packages (active Jan 1, 2026):
     - From This Day Forward (≤30, $4,995), Say I Do (≤50, $7,995), To Have & To Hold (≤75, $9,995), Happily Ever After (≤100 $12,495 Sun–Thu / ≤125 $13,995 / ≤175 $17,995), All You Need Is Love (≤75, $12,995 Fri–Sat, $125 extra guest), Elegant Evening (≤100 $17,995 to ≤200 $29,995).
   - Live calculator including extra guests ($100 or $125), Saturday premium ($500), Prime Date/Holiday premium ($500), 7% service fee, optional 3% CC fee after deposit, and custom vendor lines (florals, attire, favors).

4. **Real 2026 Reception Menu & Bar Quick-Reference:**
   - Interactive menu picker using Sunset Gardens' actual March 2026 Reception Menu items (Beef/Pork: Prime Rib carving +$4, Braised Short Ribs +$4, Chimichurri Skirt Steak, Tri-Tip, Pork Loin Roulade; Poultry: Chicken Piccata, Marsala, Sicilian, Tuscan, Herb Roasted; Seafood: Maple Bourbon Salmon +$2, Citrus Grilled Shrimp, Shrimp Scampi, Lobster Cream Shrimp; Veg/Vegan: Portabella Ratatouille, Vegetable Harvest Pyramids, Pasta Primavera) saved to `localStorage`.

Verify zero console errors in headless browser on desktop (1280×800) and mobile (390×844), test clicking & naming chairs and confirming `localStorage` persistence across reload, and open a clean PR targeting `main`.

## Additional Wedding Context (80–100 Guests)
- **Target Guest Count:** Default the planner, guest-count slider, and 2026 package estimator to **90 guests (80–100 target range)**.
- **Venue Fit Badges for 80–100 Guests:**
  - Highlight **The Terrace Room** (up to 110, 75 weekend min), **The Cellar** (50–100), and **The Side Yard** (75–100, 8,000+ sq ft) as **"Best Fit (80–100)"**.
  - Badge **The Garden Room** as **"125+ Weekend Min (100 OK Sun–Thu)"**.
  - Badge **The Sunset Room + Chapel** as **"Intimate (Up to 60 — Under 80–100 Target)"** while still keeping it fully explorable in 3D.
- **Guest Groups in Chair-Naming Studio:** Most guests are his parents' friends and her parents' friends! Make the default seating group pills/filters: **Groom's Parents' Friends**, **Bride's Parents' Friends**, **Groom's Family**, **Bride's Family**, **Wedding Party**, and **Couple's Friends** (each with a subtle color tag in the 2D view & guest list).
