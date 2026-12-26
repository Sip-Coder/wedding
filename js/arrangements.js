// Metres in the venue models' X/Z plane. The windows are at negative Z.
// Keep the drawn landmarks and the drag exclusions in the same coordinates.
function zone(id, label, x, z, width, depth) {
  return { id, label, x, z, width, depth };
}

const floor = (width, depth = width, z = 0) => zone('dance', 'Dance floor', 0, z, width, depth);
const couple = (z, width = 1.9, depth = 1.4) => zone('sweetheart', 'Sweetheart', 0, z, width, depth);
const cake = (x, z, size = 1.24) => zone('cake', 'Cake', x, z, size, size);

export const rooms = {
  garden: {
    halfWidth: 10.55, halfDepth: 10.2,
    obstacles: [
      floor(7.1), couple(-8.48, 2.36, 1.56),
      zone('suite', 'Bridal suite', -8.725, 8.525, 3.65, 3.35),
      zone('bar', 'Bar', -10.3, -3.9, .5, 5.1),
      zone('dj', 'DJ', 2.71, 4.85, 2.5, .72), cake(-2.71, 4.85, 1.42),
    ],
  },
  terrace: {
    halfWidth: 9.25, halfDepth: 7.95,
    obstacles: [
      floor(5.25), couple(-6.23, 2.36, 1.56),
      zone('suite', 'Bridal suite', -7.535, 6.42, 3.43, 3.06),
      zone('bar', 'Bar', 6.82, 7.38, 3.8, 1.14),
      zone('dj', 'DJ', 2.84, 5.83, 2.5, .72), cake(-2.84, 5.83, 1.42),
    ],
  },
  sunset: {
    halfWidth: 6.2, halfDepth: 6.5,
    obstacles: [
      floor(4.08, 4.66, .53), couple(-5.05), cake(4.74, -5.52),
      zone('post-left', '', -2.65, -6.2, .44, .68),
      zone('post-right', '', 2.65, -6.2, .44, .68),
    ],
  },
  cellar: {
    halfWidth: 8.7, halfDepth: 8.5,
    obstacles: [
      floor(4.5, 4.5, -.34), couple(-6.65), cake(4.68, -7.47),
      zone('bar', 'Bar', -4.98, -7.555, 6.76, 1.89),
    ],
  },
  'side-yard': {
    halfWidth: 9.3, halfDepth: 11,
    obstacles: [
      floor(4.7, 6), couple(-8.26), cake(3.47, -9.06),
      zone('bar', 'Bar', -8.365, -6.85, 1.87, 6.76),
      zone('fireplace', 'Fireplace', 0, -10.35, 3.66, 1.3),
    ],
  },
};

// Number opposite pairs together, as in the original room models. A zero X
// denotes the single table on the centre line in the eleven-table Side Yard.
const wings = {
  garden: {
    classic: [
      [7, -8], [5.48, -4.95], [5.48, -1.65], [5.48, 1.65], [5.48, 4.95],
      [8.52, -4.95], [8.52, -1.65], [8.52, 1.65], [8.52, 4.95],
    ],
    perimeter: [
      [2.95, -8.25], [5.8, -8.1], [8, -6.15], [8.04, -3.22], [8.4, -.26],
      [8.45, 2.56], [7.7, 5.36], [4.85, 7.4], [1.58, 7.95],
    ],
    clusters: [
      [2.9, -5.75], [4.68, -8.18], [7.58, -7.01], [7.98, -4.05], [5.06, -3.59],
      [5.55, 1.7], [8.6, 1.3], [8.46, 4.4], [5.54, 4.85],
    ],
    banquet: [
      [2.75, -8.17], [5.4, -6.57], [8.05, -4.97],
      [5.4, -3.18], [8.05, -1.58], [5.4, .21], [8.05, 1.81], [5.4, 3.6], [8.05, 5.2],
    ],
  },
  terrace: {
    classic: [[4.13, -3.35], [4.13, 0], [4.13, 3.35], [7.35, -3.35], [7.35, 0], [7.35, 3.35]],
    perimeter: [[2.95, -6], [6.03, -5.71], [7.55, -3.08], [7.61, 0], [7.35, 3.12], [4.34, 3.68]],
    clusters: [[3.27, -5.22], [6.28, -5.49], [5.04, -2.85], [4.07, 1.27], [7.06, .34], [6.54, 3.38]],
    banquet: [[4.16, -5.66], [7.08, -3.86], [4.16, -2.1], [7.08, -.3], [4.16, 1.46], [7.08, 3.26]],
  },
  sunset: {
    classic: [[3.54, -3.2], [3.54, .38], [3.54, 3.96]],
    perimeter: [[4.29, -3.3], [4.5, .9], [2.45, 4.65]],
    clusters: [[4.25, -3.36], [3.56, -.55], [3.59, 4.25]],
    banquet: [[2.72, -3.5], [3.62, .16], [4.52, 3.82]],
  },
  cellar: {
    classic: [[4.82, -4.07], [5.95, -.5], [5.95, 2.9], [5.95, 6.3], [2.65, 6.3]],
    perimeter: [[3.63, -4.8], [6.82, -1.85], [6.82, 1.35], [6.82, 4.5], [3.44, 6.45]],
    clusters: [[4.92, -4.34], [6.56, -1.52], [3.7, -1.25], [6.23, 4.9], [3.2, 4.65]],
    banquet: [[4.7, -4.95], [3.78, -2.12], [6.59, -.42], [3.78, 1.94], [6.59, 3.64]],
  },
  'side-yard': {
    classic: [[4.02, -4.11], [4.02, 0], [4.02, 4.11], [7.31, -1.67], [7.31, 2.41], [0, 6.71]],
    perimeter: [[5.72, -6.95], [6, -3.11], [7.48, .92], [7.18, 5.27], [4.12, 8.51], [0, 9.2]],
    clusters: [[4.08, -5.13], [4.32, -2.12], [7.01, -1.38], [6.48, 4.68], [3.64, 5.61], [0, 6.32]],
    banquet: [[3.9, -4.41], [7.02, -2], [3.9, .29], [7.02, 2.7], [3.9, 7.4], [0, 4.99]],
  },
};

export function preset(venueId, key) {
  const plan = [];
  for (const [x, z] of wings[venueId][key]) {
    const farm = venueId === 'cellar' && !plan.length;
    for (const sign of x ? [-1, 1] : [1]) {
      plan.push({
        number: plan.length + 1, x: sign * x, z,
        shape: farm ? 'rect' : 'round', seats: farm ? 12 : 8,
      });
    }
  }
  return plan;
}

// Include chair backs at all seat counts, so resizing never forces a move.
// A circle is a zero-size box with rounded corners. Adding the moving
// envelope to each exclusion reduces collision checks to a single point.
const round = { w: 0, d: 0, r: 1.35 };
const farm = { w: 2.14, d: 1.1, r: 0 };
const envelope = table => table.shape === 'rect' ? farm : round;
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function nearest(venueId, tables, moving, x, z, extra = 0) {
  const { halfWidth, halfDepth, obstacles } = rooms[venueId];
  const { w, d, r } = envelope(moving);
  const right = halfWidth - w - r - .25 - extra;
  // The Side Yard has gathered drapes projecting in front of its rear doors.
  const back = -halfDepth + d + r + (venueId === 'side-yard' ? .75 : .25) + extra;
  const front = halfDepth - d - r - .35 - extra;
  const blocks = obstacles.map(o => ({
    x: o.x, z: o.z, w: o.width / 2 + w, d: o.depth / 2 + d, r: r + extra,
  }));
  for (const table of tables) {
    if (table.number === moving.number) continue;
    const other = envelope(table);
    blocks.push({ x: table.x, z: table.z, w: other.w + w, d: other.d + d, r: other.r + r + extra });
  }

  // Search horizontal slices outward from the pointer. On each slice merge
  // blocked spans and consider the nearest point in each gap. This also
  // finds openings behind obstacles without getting stuck in a corner.
  x = clamp(x, -right, right);
  z = clamp(z, back, front);
  // Hold at the last safe position inside a blocked region. A short snap
  // distance avoids jumping across the dance floor to an unrelated gap.
  let best = null, distance = moving.number == null ? Infinity : .5;
  function scan(row) {
    if (row < back || row > front) return;
    const spans = [];
    for (const b of blocks) {
      const dz = Math.abs(row - b.z) - b.d;
      if (dz >= b.r) continue;
      const extent = b.w + (dz <= 0 ? b.r : Math.sqrt(b.r * b.r - dz * dz));
      spans.push([b.x - extent, b.x + extent]);
    }
    spans.sort((a, b) => a[0] - b[0]);
    spans.push([right, right]);
    let left = -right;
    for (const [start, end] of spans) {
      if (start >= left) {
        const candidate = clamp(x, left, Math.min(start, right));
        const delta = Math.hypot(candidate - x, row - z);
        if (delta < distance) {
          best = { x: candidate, z: row };
          distance = delta;
        }
      }
      left = Math.max(left, end);
      if (left > right) break;
    }
  }
  scan(z);
  // Legal positions return unchanged after just the first slice.
  for (let step = .01; step < distance && (z - step >= back || z + step <= front); step += .01) {
    scan(z - step);
    scan(z + step);
  }
  return best;
}

export function constrain(venueId, tables, table, x, z) {
  return nearest(venueId, tables, table, x, z) || { x: table.x, z: table.z };
}

export function freeSpot(venueId, tables) {
  // Start at the entrance end to keep sightlines to the couple open.
  // Reduce the extra aisle clearance only in tight rooms.
  const z = rooms[venueId].halfDepth * 2 / 3;
  for (const gap of [.7, .35, .12, 0]) {
    const spot = nearest(venueId, tables, {}, 0, z, gap);
    if (spot) return spot;
  }
  return null;
}
