// Sunset Gardens • distances in metres, +Y up, garden beyond the −Z wall.
// The halls are scaled from the photographs using a 60-inch round as the reference.
// guestCount includes the couple. An optional tablePlan overrides the reception
// rounds only, so rearranging dinner never changes the ceremony rows.
const PI = Math.PI, TAU = PI * 2;
const roundRadius = 0.762;
const ivory = 0xfffcf5, linen = 0xfffdfc, gold = 0xe6be78, brass = 0xb68348;
const walnut = 0x56362d, glass = 0xc9dcda, light = 0xffedba;
const sides = [-1, 1];
const polar = (angle, radius) => [Math.sin(angle) * radius, Math.cos(angle) * radius];

const garden = {
  id: 'garden', name: 'The Garden Room', subtitle: 'Outdoor Garden Pavilion',
  capacityLabel: '125–280 seated', minWeekend: 125, seats: 146,
  halfWidth: 10.55, halfDepth: 10.2, eave: 3.65, ridge: 5.5, dance: 7.1,
};
const terrace = {
  id: 'terrace', name: 'The Terrace Room', subtitle: 'Outdoor Terrace Gazebo',
  capacityLabel: 'Up to 110 seated', minWeekend: 75, seats: 98,
  halfWidth: 9.25, halfDepth: 7.95, eave: 3.45, ridge: 4.16, dance: 5.25,
};

export function buildGardenRoom(THREE, opts = {}) {
  return build(THREE, garden, opts);
}

export function buildTerraceRoom(THREE, opts = {}) {
  return build(THREE, terrace, opts);
}

if (typeof window !== 'undefined') {
  Object.assign(window.WEDDING_VENUES ||= {}, {
    garden: buildGardenRoom, terrace: buildTerraceRoom,
  });
}

function build(T, room, opts) {
  const { id, name, subtitle, capacityLabel, minWeekend, halfDepth: d, halfWidth: w } = room;
  const big = room === garden;
  const requested = Number(opts?.guestCount);
  const seats = requested > 0
    ? Math.max(80, Math.min(Math.round(requested), big ? 146 : 106))
    : room.seats;
  const group = new T.Group();
  group.name = name;
  const zones = [];
  const zone = (id, label, x, y, z) => zones.push({ id, label, pos: [x, y, z] });
  const kit = workshop(T, group);
  const hall = { ...room, big, w, d, zone, seats };
  const tables = receptionPlan(hall, opts?.tablePlan);
  floors(kit, hall);
  windowWall(kit, hall);
  sideWalls(kit, hall);
  entrance(kit, hall);
  ceiling(kit, hall);
  landmarks(kit, hall);
  furnish(kit, hall, tables);
  const ceremonyRows = courtyard(kit, hall);
  group.updateMatrixWorld(true);
  return {
    id, name, subtitle, capacityLabel, minWeekend, group, zones, tables,
    // Separate rows keep ceremony seating out of the reception guest total.
    ceremonyRows,
    cameraPreset: overview(hall, opts),
  };
}

function overview({ w, d, big }, opts) {
  // Fit both wings on narrow screens. The host can provide the actual canvas
  // aspect and vertical field of view if they differ from the viewport.
  const viewport = typeof window === 'undefined' ? 1.6 : window.innerWidth / window.innerHeight;
  const aspect = opts?.aspect || viewport || 1.6;
  // A steep enough pitch to clear even the tall arrangements in the far wing.
  const angle = 1.11;
  const tangent = Math.tan((opts?.fov || 45) * PI / 360);
  const z = aspect < 1 ? -d * 0.72 : -0.35;
  const distance = Math.max(big ? 29.6 : 24.3, (d - z) * Math.cos(angle) + w * 1.04 / (aspect * tangent));
  return { pos: [0, distance * Math.sin(angle), z + distance * Math.cos(angle)], target: [0, 0, z] };
}

function receptionPlan({ id, big, seats, d }, plan) {
  const tables = [{
    id: id + '-sweetheart', label: 'Sweetheart Table', shape: 'rect',
    width: 2.24, depth: 0.86, x: 0, z: -d + 1.98, rotation: 0, chairs: [],
  }];
  const guests = seats - 2, count = Math.ceil(guests / 8);
  function add(x, z, number = tables.length, places) {
    tables.push({
      id: id + '-t' + number, label: 'Table ' + number, shape: 'round',
      radius: roundRadius, number, x, z, chairs: [],
      // Without an explicit plan, distribute spare places evenly as before.
      seats: places ?? Math.floor(guests / count) + Number(number <= guests % count),
    });
  }
  if (Array.isArray(plan)) {
    for (const table of plan) add(table.x, table.z, table.number, table.seats);
    return tables;
  }
  const wing = Math.floor(count / 2);
  // Number mirrored pairs together. Stagger the outer rank when it has one
  // fewer round. The odd round closes the entrance end, clear of the square.
  const spacing = big ? Math.min(4.45, 12.6 / (Math.ceil(wing / 2) - 1)) : 3.35;
  for (let rank = 0; rank < 2; rank++) {
    const rows = rank ? Math.floor(wing / 2) : Math.ceil(wing / 2);
    // Leave the back left corner clear for the suite even at four outer rows.
    const pitch = big && rank ? Math.min(3.46, spacing) : spacing;
    const x = (big ? 5.16 : 4.13) + rank * 3.22;
    for (let i = 0; i < rows; i++) {
      for (const sign of sides) add(x * sign, (i - (rows - 1) / 2) * pitch);
    }
  }
  if (count % 2) add(0, big ? 6.6 : 5.3);
  return tables;
}

// Build indexed batches in local space. Repeated tables and chairs reuse the
// completed buffers. Only selectable objects need individual materials.
function workshop(T, root) {
  let seed = 7219;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const cube = new T.BoxGeometry();
  const circle = new T.CircleGeometry(1, 20).rotateX(-PI / 2);
  const orb = new T.IcosahedronGeometry(1, 0);
  const smooth = new T.SphereGeometry(1, 10, 7);
  const rods = new Map(), colors = new Map();
  const up = new T.Vector3(0, 1, 0);
  const p = new T.Vector3(), q = new T.Quaternion(), n = new T.Vector3();
  const matrix = new T.Matrix4(), normal = new T.Matrix3();
  const paint = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const crystal = new T.MeshPhongMaterial({
    color: 0xfffbf3, transparent: true, opacity: 0.24, shininess: 90, depthWrite: false,
  });
  const fill = new T.HemisphereLight(0xfffaf5, 0xffeddc, 2.16);
  const sun = new T.DirectionalLight(0xffebcd, 1.45);
  sun.position.set(-6, 9, -4);
  root.add(fill, sun);

  // Soft glints and contact shadows use the same radial falloff. DataTexture
  // keeps construction independent of a browser, canvas or network assets.
  const data = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) {
    const r = Math.hypot(i % 64 - 31.5, Math.floor(i / 64) - 31.5) / 32;
    data.set([255, 255, 255, 255 * Math.max(0, 1 - r * r) ** 3], i * 4);
  }
  const falloff = new T.DataTexture(data, 64, 64);
  falloff.magFilter = T.LinearFilter;
  falloff.needsUpdate = true;
  const shadow = new T.MeshBasicMaterial({
    color: 0x2a1324, map: falloff, transparent: true, opacity: 0.46, depthWrite: false,
  });
  const quad = new T.PlaneGeometry().rotateX(-PI / 2);
  const dummy = new T.Object3D();
  function instances(name, geometry, material, transforms, parent = root) {
    const mesh = new T.InstancedMesh(geometry, material, transforms.length);
    transforms.forEach(([x, y, z, angle = 0, sx = 1, sy = 1, sz = 1], i) => {
      dummy.rotation.y = angle;
      dummy.position.set(x, y, z);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.name = name;
    mesh.raycast = ignore;
    parent.add(mesh);
    return mesh;
  }
  function shadows(transforms, parent) {
    instances('Contact shadows', quad, shadow, transforms, parent);
  }

  // Use the renderer's camera-dependent LOD pass to open the near walls and
  // ceiling for orbit and plan views. No animation loop or camera hooks needed.
  function cutaway(name, show) {
    const lod = new T.LOD(), content = new T.Group(), eye = new T.Vector3();
    lod.name = name;
    lod.addLevel(content, 0);
    lod.update = camera => {
      eye.setFromMatrixPosition(camera.matrixWorld);
      lod.worldToLocal(eye);
      content.visible = show(eye);
    };
    lod.raycast = ignore;
    root.add(lod);
    return content;
  }

  function batch() {
    const positions = [], indices = [], shades = [], lights = [];
    // Bake soft directional and bounced light into static detail, including
    // the cloth folds and woodwork. A negative color denotes a luminous face.
    function put(geometry, color, at, scale, rotation = 0) {
      const { position, normal: normals } = geometry.attributes;
      const start = positions.length / 3;
      if (!colors.has(color)) colors.set(color, new T.Color(Math.abs(color)));
      const c = colors.get(color);
      if (rotation.isQuaternion) q.copy(rotation);
      else if (Array.isArray(rotation)) q.setFromEuler(new T.Euler(...rotation));
      else q.setFromAxisAngle(up, rotation);
      matrix.compose(p.fromArray(at), q, n.fromArray(scale));
      normal.getNormalMatrix(matrix);
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i).applyMatrix4(matrix);
        n.fromBufferAttribute(normals, i).applyNormalMatrix(normal);
        positions.push(p.x, p.y, p.z);
        const key = 0.76 * n.y - 0.53 * n.x + 0.37 * n.z;
        const value = color < 0 ? 1 : 0.64 + 0.12 * n.y + 0.33 * Math.max(0, key)
          + 0.14 * Math.max(0, n.x * 0.8 - n.z * 0.6);
        shades.push(c.r * value, c.g * value, c.b * value);
      }
      const index = geometry.index;
      const length = index ? index.count : position.count;
      for (let i = 0; i < length; i++) indices.push(start + (index ? index.array[i] : i));
    }
    function box(c, x, y, z, width, height, depth, rotation) {
      put(cube, c, [x, y, z], [width, height, depth], rotation);
    }
    function ball(c, x, y, z, rx, ry = rx, rz = rx, round = false, rotation) {
      put(round ? smooth : orb, c, [x, y, z], [rx, ry, rz], rotation);
    }
    function rod(segments) {
      // The ends of thin spindles and intersecting beams are inside the joinery.
      if (!rods.has(segments)) rods.set(segments, new T.CylinderGeometry(1, 1, 1, segments, 1, segments <= 7));
      return rods.get(segments);
    }
    function cylinder(c, x, y, z, radius, height, segments = 16) {
      put(rod(segments), c, [x, y, z], [radius, height, radius]);
    }
    function disc(c, x, y, z, radius) {
      put(circle, c, [x, y, z], [radius, radius, radius]);
    }
    function beam(c, a, b, radius, segments = 6) {
      const v = new T.Vector3().fromArray(b).sub(p.fromArray(a));
      const length = v.length();
      put(rod(segments), c, p.addScaledVector(v, 0.5).toArray(),
        [radius, length, radius], q.setFromUnitVectors(up, v.normalize()));
    }
    function glow(x, y, z) {
      lights.push(x, y, z);
    }
    // Parametric cloth, roof panels and curved reveals.
    function surface(color, columns, rows, point, lighting) {
      const g = new T.PlaneGeometry(1, 1, columns, rows);
      const attr = g.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        attr.setXYZ(i, ...point(i % (columns + 1) / columns, Math.floor(i / (columns + 1)) / rows));
      }
      g.computeVertexNormals();
      const first = shades.length;
      put(g, color, [0, 0, 0], [1, 1, 1]);
      if (lighting) {
        for (let i = 0; i < attr.count; i++) {
          const tint = lighting(i % (columns + 1) / columns, Math.floor(i / (columns + 1)) / rows);
          for (let channel = 0; channel < 3; channel++) shades[first + i * 3 + channel] *= tint[channel];
        }
      }
    }
    function geometry(normals = false) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
      g.setIndex(indices);
      if (normals) g.computeVertexNormals();
      return g;
    }
    function finish(name, parent = root, material = paint, size = 0.6) {
      const mesh = new T.Mesh(geometry(material === crystal), material);
      mesh.name = name;
      mesh.raycast = ignore;
      parent.add(mesh);
      if (lights.length) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(lights, 3));
        const glints = new T.Points(g, new T.PointsMaterial({
          map: falloff, color: 0xffb24f, size, opacity: 0.38,
          blending: T.AdditiveBlending, transparent: true, depthWrite: false,
        }));
        glints.raycast = ignore;
        parent.add(glints);
        const bulbs = new T.Points(g, new T.PointsMaterial({
          map: falloff, color: 0xffebad, size: 0.145, alphaTest: 0.35,
        }));
        bulbs.raycast = ignore;
        parent.add(bulbs);
      }
      return mesh;
    }
    return { put, box, ball, cylinder, disc, beam, glow, surface, geometry, finish };
  }
  return { T, root, random, batch, paint, crystal, instances, shadows, cutaway };
}

function ignore() {}

function floors({ T, root, batch, random }, { big, w, d, dance, zone }) {
  const b = batch();
  b.box(0x53403c, 0, -0.095, 0, 2 * w, 0.18, 2 * d);
  // Mipmapped seams avoid subpixel flicker. The light pools and edge shading
  // stay in place even when the ceiling is cut away for the seating plan.
  const size = 512, pixels = new Uint8ClampedArray(size * size * 4);
  const tiles = Array.from({ length: 29 * 25 }, () => random() * 7);
  for (let j = 0; j < size; j++) {
    const v = (j + 0.5) / size, z = (1 - 2 * v) * d;
    for (let i = 0; i < size; i++) {
      const u = (i + 0.5) / size, x = (2 * u - 1) * w;
      const edge = Math.min(w - Math.abs(x), d - Math.abs(z));
      const danceTile = big && Math.max(Math.abs(x), Math.abs(z)) < dance / 2;
      const carpet = big && !danceTile;
      const tx = big ? (x / dance + 0.5) * 8 : u * 29;
      const tz = big ? (z / dance + 0.5) * 8 : v * 25;
      const joint = Math.min(Math.abs(tx - Math.round(tx)), Math.abs(tz - Math.round(tz)));
      const grain = (random() - 0.5) * (carpet ? 14 : 4);
      const shade = -27 * Math.exp(-3 * edge) + grain - (carpet || joint > 0.025 ? 0 : 11);
      const glow = Math.exp(-0.18 * (x * x + (Math.abs(z) - 3.3) ** 2));
      const wash = Math.exp(-0.17 * (z + d) ** 2) * (0.5 + 0.5 * Math.cos(x * 1.9));
      const ambient = shade + wash * 15 + (big ? 0 : tiles[Math.floor(tz) * 29 + Math.floor(tx)]);
      const at = (j * size + i) * 4;
      pixels[at] = (carpet ? 77 : big ? 234 : 218) + ambient + 31 * glow;
      pixels[at + 1] = (carpet ? 56 : big ? 232 : 201) + ambient + 26 * glow;
      pixels[at + 2] = (carpet ? 49 : big ? 231 : 186) + ambient + 19 * glow;
      pixels[at + 3] = 255;
    }
  }
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), size, size);
  map.colorSpace = T.SRGBColorSpace;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  const surface = new T.Mesh(new T.PlaneGeometry(2 * w, 2 * d), new T.MeshBasicMaterial({ map }));
  surface.rotation.x = -PI / 2;
  surface.name = big ? 'Carpet and white dance square' : 'Honed limestone tiles';
  surface.raycast = ignore;
  root.add(surface);
  if (big) {
    for (const sign of sides) {
      b.box(brass, sign * dance / 2, 0, 0, 0.034, 0.01, dance);
      b.box(brass, 0, 0, sign * dance / 2, dance, 0.01, 0.034);
    }
  }
  b.finish(big ? 'Espresso carpet • white parquet' : 'Honed limestone tiles');
  zone('dance', 'Dance Floor', 0, 0.08, 0);
}

// Local wall coordinates run left to right with +Z facing into the room.
function trim(b, x, z, width, height, rail = true) {
  b.box(ivory, x, 0.085, z, width, 0.17, 0.085);
  if (rail) b.box(ivory, x, 0.91, z, width, 0.068, 0.082);
  b.box(ivory, x, height - 0.085, z, width, 0.17, 0.22);
  b.box(0xf3e4d5, x, height - 0.19, z, width, 0.044, 0.145);
}

function frenchDoors(b, x, z, height, sidesOnly = false) {
  const h = 2.52;
  b.box(ivory, x, (height + h) / 2, z, 2.9, height - h, 0.16);
  for (const sign of sides) {
    const mid = x + sign * 0.48;
    if (sidesOnly) {
      b.box(ivory, mid, h / 2, z, 0.949, h, 0.1);
      for (const y of [0.52, 1.73]) {
        b.box(0xefeade, mid, y, z + 0.053, 0.74, y < 1 ? 0.76 : 1.34, 0.025);
      }
    } else {
      b.box(ivory, mid, 0.15, z, 0.96, 0.3, 0.12);
      b.box(ivory, mid, h - 0.07, z, 0.96, 0.14, 0.12);
      b.box(ivory, mid, h / 2, z, 0.035, h, 0.07);
      for (let i = 1; i < 5; i++) b.box(ivory, mid, 0.3 + i * 0.42, z, 0.96, 0.035, 0.07);
    }
    for (const offset of [0.047, 0.96, 1.41]) {
      b.box(ivory, x + sign * offset, h / 2, z, 0.09, h, 0.17);
    }
    b.box(brass, x + sign * 0.08, 1.03, z + 0.11, 0.035, 0.24, 0.054);
    for (let row = 0; row < 7; row++) {
      b.box(ivory, x + sign * 1.18, row * 0.35 + 0.12, z, 0.44, 0.038, 0.07);
    }
  }
}

function windowWall({ batch, cutaway, crystal }, { big, w, d, ridge, eave }) {
  const frame = cutaway('Garden-facing wall', eye => eye.z > -d || eye.y < eave);
  const b = batch(), panes = batch();
  const wall = big ? 0xf6e6ce : 0xe6d3bd;
  const half = big ? 3.36 : 3.67;
  const sill = big ? 0.25 : 0.56, transom = big ? 2.85 : 2.52;
  const z = -d - (big ? 0 : 0.94);
  // Garden's tall central gable has a pair of glazed doors and side lights.
  // Terrace projects into the courtyard with a much shallower segmental arch.
  const top = x => ridge - 0.32 - (big ? 1.19 : 0.77) * (x / half) ** 2;
  const roof = x => big ? ridge - (ridge - eave) * Math.abs(x) / w
    : ridge - (ridge - eave) * Math.abs(x) / half;
  for (const s of sides) {
    b.surface(wall, 12, 1, (u, v) => {
      const x = s * half * u;
      const lower = top(x);
      return [x, lower + v * (roof(x) - lower), z];
    });
    if (big) {
      b.surface(wall, 1, 1, (u, v) => [s * (half + u * (w - half)), eave + v * (roof(half) - eave) * (1 - u), z - 0.02]);
    } else {
      b.box(wall, s * half, 0.29, -d - 0.47, 0.16, 0.58, 0.94);
      b.box(wall, s * half, 3.02, -d - 0.47, 0.16, 0.9, 0.94);
      panes.box(glass, s * half, 1.56, -d - 0.47, 0.02, 2.04, 0.94);
      b.box(ivory, s * half, 1.7, -d, 0.22, 3.4, 0.22);
    }
    const center = s * (w + half) / 2, width = w - half;
    const low = 0.58, high = eave - 0.76;
    b.box(wall, center, low / 2, -d, width, low, 0.18);
    b.box(wall, center, high + 0.38, -d, width, 0.76, 0.18);
    const gap = big ? 0.71 : 0.52;
    const lampX = s * (half + gap / 2);
    b.box(brass, lampX, 1.93, -d + 0.11, 0.115, 0.47, 0.09);
    b.cylinder(-light, lampX, 2.05, -d + 0.19, 0.082, 0.32, 10);
    b.glow(lampX, 2.05, -d + 0.29);
    for (const edge of [-1, 1]) {
      b.box(wall, center + edge * (width - gap) / 2, (high + low) / 2, -d, gap, high - low, 0.18);
    }
    for (let j = 0; j <= 4; j++) {
      b.box(ivory, center + (j / 4 - 0.5) * (width - gap * 2), (high + low) / 2,
        -d, j === 2 ? 0.22 : 0.114, high - low, 0.19);
    }
    panes.box(glass, center, (high + low) / 2, -d, width - gap * 2, high - low, 0.02);
    trim(b, center, -d + 0.095, width, eave, false);
    for (const y of [low, high]) b.box(ivory, center, y, -d, width - gap * 2, 0.115, 0.26);
  }

  b.box(ivory, 0, sill / 2, z, half * 2, sill, 0.18);
  b.box(ivory, 0, sill, z, half * 2, 0.092, 0.29);
  b.box(ivory, 0, transom, z, half * 2, big ? 0.29 : 0.20, 0.22);
  const posts = big ? [-1, -0.54, -0.31, 0, 0.31, 0.54, 1] : [-1, -0.5, 0, 0.5, 1];
  for (const ratio of posts) {
    const x = ratio * half;
    const h = Math.abs(ratio) === 0.31 ? transom : top(x);
    b.box(ivory, x, h / 2, z, Math.abs(ratio) === 1 ? 0.24 : 0.145, h, 0.21);
  }
  if (big) {
    for (const sign of sides) b.box(brass, sign * 0.14, 1.1, z + 0.13, 0.036, 0.4, 0.05);
  }
  b.surface(ivory, 36, 1, (u, v) => {
    const x = half * (u * 2 - 1);
    return [x, top(x) - v * 0.14, z + 0.09];
  });
  panes.surface(glass, 32, 1, (u, v) => {
    const x = half * (1 - u * 2);
    return [x, sill + (top(x) - sill) * v, z];
  });
  b.finish(big ? 'Palladian doors and sidelights' : 'Four-light arched picture bay', frame, undefined, 1.24);
  panes.finish('Garden glazing', frame, crystal);
}

function sideWalls(kit, hall) {
  const { batch, cutaway, crystal } = kit;
  const { big, d, w, eave: h, zone } = hall;
  for (const sign of sides) {
    const side = cutaway('Side elevation', eye => eye.x * sign < w);
    const b = batch(), panes = batch();
    const wall = big ? 0xfbeedb : 0xecd5be;
    // Local +X points toward the entrance on the right-hand wall.
    side.position.x = sign * w;
    side.rotation.y = -sign * PI / 2;
    const bar = big && sign === -1;
    if (bar) {
      // A row of three deep service openings with rounded plaster shoulders.
      const center = 3.9;
      b.box(wall, (center - 5.4 - d) / 2, h / 2, 0, center - 5.4 + d, h, 0.2);
      b.box(wall, (center + 5.4 + d) / 2, h / 2, 0, d - center - 5.4, h, 0.2);
      b.box(0xb49b83, center, h / 2, -1.45, 10.8, h, 0.16);
      b.box(walnut, center, 0, -0.7, 10.8, 0.08, 1.55);
      for (const s of sides) b.box(wall, center + s * 5.4, h / 2, -0.71, 0.22, h, 1.48);
      for (const x of [center - 4.08, center, center + 4.08]) {
        const half = x === center ? 2.76 : 1.32;
        for (const s of sides) {
          b.box(wall, x + s * (half - 0.13), h / 2, 0, 0.26, h, 0.23);
          b.surface(wall, 12, 1, (u, v) => {
            const y = 2.23 + 0.49 * Math.sqrt(1 - u * u);
            return [x + s * (half - 0.26) * u, y + v * (h - y), 0.115];
          });
        }
        b.box(walnut, x, 1.9, -1.334, 1.03, 1.35, 0.07);
        b.box(0xb2b2aa, x, 1.9, -1.28, 0.92, 1.23, 0.04);
        b.box(walnut, x, 1.88, -1.25, 0.04, 1.27, 0.05);
        b.box(walnut, x, 2.13, -1.25, 0.97, 0.04, 0.05);
      }
      barCounter(b, center, -0.12, 4.95);
      zone('bar', 'Bar', -w + 0.2, 1.4, -center);
      trim(b, -5.83, 0.1, 8.4, h, false);
    } else {
      const door = big ? -6.75 : 0;
      frenchDoors(b, door, 0, h);
      panes.box(glass, door, 1.29, 0, 2.83, 2.43, 0.02);
      for (const s of sides) {
        const from = door + 1.45 * s, width = d - from * s;
        const bays = Math.ceil(width / 4.3);
        const step = width / bays;
        for (let i = 0; i < bays; i++) {
          const x = from + s * (i + 0.5) * step;
          const opening = big ? step * 0.68 : step * 0.65;
          const start = 0.68, end = h - 0.7;
          for (const edge of sides) {
            b.box(wall, x + edge * (step + opening) / 4, h / 2, 0, (step - opening) / 2, h, 0.18);
            b.box(ivory, x + edge * opening / 2, (end + start) / 2, 0, 0.092, end - start, 0.23);
          }
          b.box(wall, x, start / 2, 0, opening, start, 0.18);
          b.box(wall, x, (h + end) / 2, 0, opening, h - end, 0.18);
          for (const y of [start, end]) b.box(ivory, x, y, 0, opening, 0.107, 0.24);
          b.box(ivory, x, (end + start) / 2, 0, 0.1, end - start, 0.19);
          if (big) {
            panes.box(glass, x, (end + start) / 2, 0, opening, end - start, 0.025);
          } else {
            // Fluted sheers over the round-headed side lights.
            b.box(-0xfff6e5, x, (end + start) / 2, -0.07, opening, end - start, 0.035);
            for (const edge of sides) {
              b.surface(wall, 12, 1, (u, v) => [x + edge * opening / 2 * u,
                end - 0.52 * (1 - Math.sqrt(1 - u * u)) * v, 0.106]);
              b.surface(ivory, 22, 4, (u, v) => [x + edge * opening * (0.54 - u * (0.31 - 0.12 * v)),
                0.24 + v * (h - 0.49), 0.21 + 0.059 * Math.sin(u * TAU * 5)]);
            }
          }
          trim(b, x, 0.102, step, h, !big);
        }
      }
    }
    b.finish(bar ? 'Vaulted bar arcade' : 'Patio doors and garden lights', side);
    if (!bar) panes.finish('Patio glass', side, crystal);
  }
}

function barCounter(b, x, z, width) {
  b.box(0x3c2725, x, 0.53, z, width, 1.06, 0.56);
  for (let i = 0; i < 5; i++) {
    b.box(walnut, x + (i - 2) * width / 5, 0.54, z + 0.285, width / 5 - 0.07, 0.81, 0.037);
  }
  b.box(0x251a1a, x, 1.08, z, width + 0.13, 0.086, 0.75);
  b.box(gold, x, 1.033, z + 0.354, width + 0.14, 0.022, 0.03);
  for (let i = 0; i < 12; i++) {
    const bx = x + (i - 5.5) * 0.15;
    b.cylinder(i % 3 ? 0x3b584a : 0x905030, bx, 1.22, z, 0.046, 0.2, 8);
    b.cylinder(ivory, bx, 1.2, z, 0.047, 0.08, 8);
    b.cylinder(brass, bx, 1.37, z, 0.021, 0.1, 6);
  }
}

function entrance({ batch, cutaway }, { big, w, d, ridge, eave: h, zone }) {
  const wall = big ? 0xf6e9d6 : 0xebd8c6;
  const face = cutaway('Entrance wall', eye => eye.z < d);
  face.position.z = d;
  face.rotation.y = PI;
  const b = batch();
  if (big) {
    b.box(wall, 0, h / 2, 0, w * 2, h, 0.17);
    b.surface(wall, 2, 1, (u, v) => [w * (2 * u - 1), h + (ridge - h) * (1 - Math.abs(2 * u - 1)) * v, 0]);
    b.surface(0xfff4da, 200, 8, (u, v) => [
      (u - 0.5) * 11.2, (ridge - 0.15 - 0.97 * Math.abs(u * 2 - 1)) * v,
      0.25 + 0.085 * Math.sin(44 * TAU * u + 0.32 * Math.sin(v * PI)),
    ]);
    for (let i = 0; i < 16; i++) {
      const x = (i - 7.5) * 0.69;
      for (let j = 0; j < 20; j++) {
        const y = 0.17 + j * 0.21;
        b.glow(x, y, 0.36);
      }
    }
    for (const sign of sides) {
      b.box(ivory, sign * 6.38, 1.24, 0.12, 1.18, 2.48, 0.11);
      b.box(brass, sign * 6.77, 1, 0.21, 0.16, 0.038, 0.052);
    }
  } else {
    frenchDoors(b, 0, 0, h, true);
    b.surface(wall, 2, 1, (u, v) => [3.67 * (2 * u - 1), h + (ridge - h) * (1 - Math.abs(2 * u - 1)) * v, 0]);
    b.box(-0xffefd9, 0, 1.26, -0.13, 2.88, 2.52, 0.035);
    for (const s of sides) {
      const x = s * (w + 1.45) / 2;
      b.box(wall, x, h / 2, 0, w - 1.45, h, 0.18);
      trim(b, x, 0.1, w - 1.45, h);
    }
    const bar = batch();
    barCounter(bar, -w + 2.43, 0.76, 3.66);
    const counter = bar.finish('Terrace bar');
    counter.position.z = d;
    counter.rotation.y = PI;
    zone('bar', 'Bar', w - 2.43, 1.42, d - 0.76);
  }
  b.finish('Entrance • backdrop', face, undefined, 0.29);

  const suite = batch(), partition = batch();
  const width = big ? 3.55 : 3.33, depth = big ? 3.25 : 2.96;
  const x = -w + width / 2, z = d - depth / 2;
  suite.box(0x604f48, x, 0.012, z, width, 0.024, depth);
  // Vanity, framed mirror, bulbs, upholstered bench and private doorway.
  suite.box(ivory, x, 0.45, d - 0.41, width - 0.5, 0.88, 0.61);
  suite.box(0xe4ceb5, x, 0.92, d - 0.41, width - 0.46, 0.075, 0.68);
  const mirror = batch();
  mirror.box(walnut, x, 1.68, d - 0.17, 2.2, 1.41, 0.08);
  mirror.box(0xacbfc2, x, 1.68, d - 0.22, 2, 1.22, 0.035);
  for (const s of sides) {
    for (let i = 0; i < 5; i++) mirror.ball(-light, x + 1.06 * s, 1.18 + 0.24 * i, d - 0.26, 0.055);
    suite.cylinder(brass, x + s * 0.62, 0.26, d - 1.06, 0.085, 0.52);
    suite.cylinder(0xc1adbd, x + s * 0.62, 0.52, d - 1.06, 0.26, 0.13);
  }
  suite.box(0xd2c1c0, -w + 0.54, 0.25, z - 0.56, 0.92, 0.45, 1.38);
  suite.box(0xb6a7a9, -w + 0.26, 0.65, z - 0.56, 0.28, 0.68, 1.38);
  const end = -w + width;
  suite.box(ivory, x, 0.11, d - depth, width, 0.22, 0.15);
  suite.box(ivory, end, 0.11, d - depth / 2 + 0.72, 0.15, 0.22, depth - 1.44);
  suite.finish('Bridal suite • vanity and settee');
  mirror.finish('Vanity mirror', cutaway('Mirror', eye => eye.z < d));
  partition.box(wall, x, h / 2, d - depth, width, h, 0.15);
  partition.box(wall, end, h / 2, d - depth / 2 + 0.72, 0.15, h, depth - 1.44);
  partition.box(ivory, end, 1.18, d - depth + 0.24, 0.18, 2.36, 0.18);
  partition.box(ivory, end, (h + 2.36) / 2, d - depth + 0.72, 0.16, h - 2.36, 1.45);
  trim(partition, x, d - depth - 0.08, width, h);
  partition.finish('Suite screen', cutaway('Private suite', eye => eye.y < h));
  zone('suite', 'Bridal Dressing Suite', x, 1.38, z);
}

function ceiling(kit, { big, w, d, ridge, eave: h }) {
  const { T, batch, cutaway } = kit;
  const canopy = cutaway('Ceiling', eye => eye.y < h && eye.z < d + 0.1 && Math.abs(eye.x) < w + 0.1);
  const b = batch();
  if (big) {
    for (const s of sides) {
      b.surface(-0xe7dfd8, 1, 1, (u, v) => [w * s * u, ridge - (ridge - h) * u, d * (2 * v - 1)]);
      b.box(ivory, s * (w - 0.34), h - 0.14, 0, 0.72, 0.25, d * 2);
      // Scalloped lengths of gathered voile, with narrow folds across each width.
      for (let i = -4; i <= 4; i++) {
        const center = i * 2.17;
        b.surface(i % 2 ? -0xfffaf0 : -0xfffefe, 16, 30, (u, v) => {
          const sag = Math.sin(PI * u), pleat = Math.cos(TAU * 7 * v + 0.48 * sag);
          const drop = (0.82 + 0.23 * Math.sin(i * 2)) * sag + 0.13 * Math.sin(PI * v);
          return [s * (0.055 + (w - 0.48) * u),
            ridge - 0.14 - (ridge - h) * u - drop + 0.045 * pleat,
            center + (v - 0.5) * (1.22 + sag * 0.84) + s * sag * 0.31];
        }, (u, v) => {
          const sheen = 0.76 + 0.16 * Math.sin(v * PI) + 0.06 * Math.sin(v * 14 * PI)
            - (i % 2 ? 0.11 : 0) * Math.sin(u * PI);
          const halo = Math.exp(-u * u * 14 - (Math.abs(i) - 2) ** 2);
          return [sheen + halo * 0.36, sheen + halo * 0.14, sheen - halo * 0.1];
        });
      }
      for (let i = -6; i <= 6; i++) {
        b.cylinder(-light, s * (w - 0.45), h - 0.27, i * 1.52, 0.076, 0.02, 10);
        b.glow(s * (w - 0.45), h - 0.305, i * 1.52);
      }
    }
    for (const sign of sides) chandelier(kit, canopy, 0, ridge, sign * 4.18, true);
  } else {
    // The flat paneled wings step up to a shallow vault over the picture bay.
    for (const s of sides) {
      b.surface(-ivory, 10, 36, (u, v) => [s * 3.67 * u, ridge - (ridge - h) * u, -d - 0.94 + (d * 2 + 0.94) * v],
        (u, v) => {
          const y = (2 * d + 0.94) * v - d - 0.94;
          const halo = Math.exp(-5 * u * u - 0.85 * (y - 4.85 * Math.round(y / 4.85)) ** 2);
          return [0.82 + 0.45 * halo, 0.82 + 0.22 * halo, 0.83 - 0.055 * halo];
        });
      b.box(ivory, s * (w + 3.67) / 2, h + 0.055, 0, w - 3.67, 0.11, 2 * d);
      b.box(ivory, s * 3.68, h - 0.06, 0, 0.24, 0.18, 2 * d);
      for (let i = -1; i <= 1; i++) {
        const z = i * d * 2 / 3;
        b.box(0xfff9ed, s * 6.45, h - 0.062, z - d / 3 + 0.09, 5.47, 0.135, 0.18);
        chandelier(kit, canopy, s * 6.34, h, z, false);
      }
    }
    for (const z of [-4.85, 0, 4.85]) chandelier(kit, canopy, 0, ridge - 0.09, z, false);
  }
  b.finish(big ? 'Draped white vault' : 'Stepped plaster coffers', canopy);
  for (const sign of sides) {
    const lamp = new T.PointLight(0xffcc83, big ? 17 : 12, 8, 2);
    lamp.position.set(0, ridge - 1.12, sign * 4.18);
    canopy.add(lamp);
  }
}

function chandelier({ batch, T }, parent, x, y, z, cage) {
  const b = batch();
  const radius = cage ? 0.61 : 0.36;
  const cy = y - (cage ? 1.04 : 0.52);
  b.cylinder(ivory, x, y - 0.041, z, 0.37, 0.088, 32);
  b.cylinder(gold, x, y - 0.092, z, 0.19, 0.051, 24);
  b.cylinder(brass, x, (y + cy) / 2, z, 0.023, y - cy);
  if (cage) {
    for (let i = 0; i < 4; i++) {
      b.put(new T.TorusGeometry(0.75, 0.015, 5, 42), gold, [x, cy, z], [1, 1, 1],
        [0, i * PI / 4, 0]);
    }
  }
  for (let tier = 0; tier < 3; tier++) {
    const r = radius * (1 - tier * 0.28);
    const count = 24 - tier * 5;
    const level = cy + radius * (0.29 - 0.35 * tier);
    b.cylinder(gold, x, level, z, r, 0.045, 36);
    b.cylinder(-0xffdf9c, x, level - 0.08, z, 0.78 * r, 0.18, 24);
    for (let j = 0; j < count; j++) {
      const [dx, dz] = polar(j * TAU / count, r);
      const length = radius * (0.37 + 0.11 * (j % 2));
      b.cylinder(-0xfff8e1, x + dx, level - length / 2, z + dz, 0.018, length, 5);
      b.ball(j % 2 ? -0xfffef7 : -0xffeac3, x + dx, level - length, z + dz, 0.039, 0.079, 0.039);
      if (j % 4 === 0) b.glow(x + dx, level - length, z + dz);
    }
  }
  b.finish(cage ? 'Gilded crystal globe' : 'Three-tier crystal drum', parent, undefined, cage ? 1.16 : 0.56);
}

// Each complete chair is a single draw call. Vertex colors distinguish frame
// from upholstery, leaving the seat material's color free for hover/assignment.
function chairFactory({ T, root, batch }, folding) {
  const b = batch();
  if (folding) {
    b.box(linen, 0, 0.46, 0, 0.44, 0.066, 0.41);
    for (const s of sides) {
      b.box(ivory, s * 0.2, 0.45, 0.035, 0.042, 0.965, 0.043, [0.45, 0, 0]);
      b.box(ivory, s * 0.2, 0.23, 0, 0.037, 0.585, 0.039, [-0.66, 0, 0]);
    }
    b.box(ivory, 0, 0.82, 0.21, 0.45, 0.122, 0.045, [0.18, 0, 0]);
    b.box(ivory, 0, 0.14, 0.07, 0.41, 0.028, 0.028);
  } else {
    b.box(gold, 0, 0.421, 0, 0.421, 0.042, 0.414);
    // Soft, rounded square seat with a piped edge.
    const cushion = (u, v) => {
      const wave = a => Math.sign(a) * Math.sqrt(Math.abs(a));
      const r = [0.196, 0.218, 0.218, 0.204, 0][v * 4];
      return [r * wave(Math.sin(u * TAU)), [0.435, 0.449, 0.492, 0.506, 0.516][v * 4],
        r * wave(Math.cos(u * TAU))];
    };
    b.surface(-linen, 16, 4, cushion);
    for (const s of sides) {
      for (const back of sides) {
        const x = s * 0.197, z = back * 0.188;
        b.cylinder(gold, x, 0.221, z, 0.017, 0.442, 5);
        b.cylinder(brass, x, 0.023, z, 0.019, 0.046, 4);
        b.cylinder(gold, x, 0.362, z, 0.024, 0.095, 5);
      }
      b.beam(gold, [s * 0.197, 0.43, 0.188], [s * 0.218, 0.965, 0.25], 0.018);
      b.ball(gold, s * 0.218, 0.963, 0.25, 0.024, 0.033, 0.024);
      for (const y of [0.144, 0.205]) {
        b.box(gold, 0.197 * s, y, 0, 0.024, 0.025, 0.365);
        b.box(gold, 0, y, 0.188 * s, 0.4, 0.025, 0.024);
      }
    }
    for (const y of [0.597, 0.671, 0.917]) {
      b.beam(gold, [-0.216, y, 0.139 + 0.116 * y], [0.216, y, 0.139 + 0.116 * y], 0.018);
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.068;
      b.beam(gold, [x, 0.67, 0.217], [x, 0.92, 0.247], 0.011, 5);
      b.cylinder(gold, x, 0.795, 0.232, 0.016, 0.077, 5);
    }
  }
  const geometry = b.geometry(true);
  const material = new T.MeshPhongMaterial({
    name: 'seat', vertexColors: true, color: 0xffffff, side: T.DoubleSide, shininess: 32,
  });
  return (table, x, z, angle, parent = root) => {
    const seatNumber = table.chairs.length + 1, id = table.id + '-c' + seatNumber;
    const mesh = new T.Mesh(geometry, material.clone());
    mesh.name = 'seat';
    mesh.userData = { chairId: id, tableId: table.id, isSeat: true };
    mesh.position.set(x, 0, z);
    mesh.rotation.y = angle;
    parent.add(mesh);
    table.chairs.push({ id, seatNumber, x, z, mesh });
  };
}

function roundLinen(b, x, z, r) {
  b.cylinder(linen, x, 0.755, z, r, 0.044, 56);
  b.surface(linen, 88, 3, (u, v) => {
    const fold = Math.sin(u * TAU * 21 + 0.3 * v) + 0.32 * Math.sin(u * TAU * 13);
    const [dx, dz] = polar(u * TAU, r + (1 - v) * (0.031 + 0.043 * fold));
    return [x + dx, 0.023 + v * 0.74 + 0.012 * fold * (1 - v), z + dz];
  }, (u, v) => {
    const value = 0.75 + 0.29 * v + 0.092 * Math.sin(u * 21 * TAU);
    return [value, value, value];
  });
}

function flowers(b, x, y, z, scale) {
  const colors = [ivory, 0xe3c8f2, 0xfff7e8, 0xb985ce, 0x8953ad, ivory];
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4, r = Math.sqrt(i / 17);
    const [dx, dz] = polar(a, r * 0.22 * scale);
    const height = y + (1 - r * r) * 0.154 * scale;
    b.ball(colors[i % colors.length], x + dx, height, z + dz, scale * 0.081);
    if (i > 7) b.ball(i % 2 ? 0x516949 : 0x75865e, x + dx * 1.24, y - 0.02 * scale,
      z + dz * 1.24, 0.048 * scale, 0.059 * scale, 0.142 * scale, false, [0.38, a, 0]);
  }
}

function placeSetting(b, glassware, x, z, angle, scale = 1) {
  b.disc(0xd1c4bc, x, 0.779, z, 0.163 * scale);
  b.disc(gold, x, 0.783, z, 0.157 * scale);
  b.disc(linen, x, 0.789, z, 0.14 * scale);
  b.disc(0xf5eced, x, 0.791, z, 0.104 * scale);
  b.box(0x9561b0, x, 0.805, z, 0.1 * scale, 0.024, 0.208 * scale, angle);
  b.box(gold, x, 0.826, z, 0.111 * scale, 0.013, 0.029, angle);
  for (const side of sides) {
    const [dx, dz] = polar(angle + side * PI / 2, 0.173 * scale);
    b.box(0xb69360, x + dx, 0.787, z + dz, 0.014, 0.01, 0.19 * scale, angle);
  }
  const [dx, dz] = polar(angle + 2.53, 0.219 * scale);
  b.disc(0xd3d7d6, x + dx, 0.781, z + dz, 0.034);
  b.cylinder(glass, x + dx, 0.828, z + dz, 0.005, 0.095, 5);
  b.cylinder(0xffd997, x + dx, 0.893, z + dz, 0.028, 0.037, 8);
  glassware.cylinder(glass, x + dx, 0.916, z + dz, 0.034, 0.091, 8);
}

// Glass hurricane, waterline, wax disc and flame.
function votive(b, glassware, x, y, z, height) {
  glassware.cylinder(glass, x, y + height / 2, z, 0.068, height, 12);
  b.cylinder(gold, x, y + 0.008, z, 0.071, 0.016, 12);
  b.cylinder(glass, x, y + height - 0.071, z, 0.06, 0.01, 12);
  b.cylinder(ivory, x, y + height - 0.053, z, 0.047, 0.026, 12);
  b.ball(-light, x, y + height, z, 0.019, 0.047, 0.019);
  b.glow(x, y + height, z);
}

const chairAngle = (index, count) => PI + (index + 0.5) * TAU / count;

// Batch one local model per place count and centrepiece style. Copies share
// buffers and materials, with only the selectable chairs needing their own tint.
function roundModel({ T, batch, crystal, shadows }, count, tall) {
  const model = new T.Group(), b = batch(), glasses = batch();
  const contacts = [[0, 0.007, 0, 0, 3.43, 1, 3.43]];
  roundLinen(b, 0, 0, roundRadius);
  const h = tall ? 0.5 : 0.13;
  b.cylinder(brass, 0, 0.795, 0, 0.117, 0.031);
  b.cylinder(gold, 0, 0.81 + h / 2, 0, tall ? 0.029 : 0.088, h);
  flowers(b, 0, 0.86 + h, 0, tall ? 1.02 : 0.75);
  for (let i = 0; i < 3; i++) {
    const [x, z] = polar(i * TAU / 3, 0.245);
    votive(b, glasses, x, 0.777, z, 0.156 + i * 0.062);
  }
  // Use compact settings on crowded rounds to keep adjacent cutlery apart.
  const scale = Math.min(1, 8.4 / count);
  for (let i = 0; i < count; i++) {
    const angle = chairAngle(i, count);
    const [x, z] = polar(angle, 0.564);
    placeSetting(b, glasses, x, z, angle, scale);
    const [cx, cz] = polar(angle, 1.012);
    contacts.push([cx, 0.009, cz, 0, 0.97, 1, 0.94]);
  }
  shadows(contacts, model);
  b.finish('60″ round • ' + count + ' settings', model, undefined, 0.37);
  glasses.finish('Stemware and hurricanes', model, crystal);
  return model;
}

function furnish(kit, { zone }, tables) {
  const { root, batch, shadows, crystal } = kit;
  const addChair = chairFactory(kit, false);
  const b = batch(), glassware = batch(), contacts = [];
  const [sweet, ...rounds] = tables;
  const { width, depth, z } = sweet;
  b.box(linen, 0, 0.389, z, width, 0.777, depth);
  for (const s of sides) {
    b.surface(linen, 92, 4, (u, v) => [(u - 0.5) * width * (1 + 0.046 * (1 - v)),
      0.012 + v * 0.762, z + s * (depth / 2 + 0.036 * (1 - v) * (1 + Math.sin(TAU * 21 * u)))]);
    placeSetting(b, glassware, s * 0.49, z - 0.15, PI);
    addChair(sweet, s * 0.49, z - 0.72, PI);
    for (let i = 0; i < 2; i++) votive(b, glassware, s * (0.76 + 0.18 * i), 0.778, z + 0.11, 0.26 + 0.12 * i);
  }
  for (let i = -2; i <= 2; i++) flowers(b, i * 0.27, 0.907 - Math.abs(i) * 0.032, z + 0.29, 1.11 - Math.abs(i) * 0.19);
  zone('sweetheart', 'Sweetheart Table', 0, 1.31, z);
  contacts.push([0, 0.009, z, 0, 4.5, 1, 2.43]);
  for (const chair of sweet.chairs) contacts.push([chair.x, 0.009, chair.z, 0, 0.97, 1, 0.94]);
  shadows(contacts);
  b.finish('Sweetheart table • lavender and floating candles', undefined, undefined, 0.37);
  glassware.finish('Glass hurricanes', undefined, crystal);

  const models = new Map();
  for (const table of rounds) {
    const count = table.seats;
    const tall = Math.floor((table.number - 1) / 2) % 2 === 0;
    const key = count + '-' + tall;
    if (!models.has(key)) models.set(key, roundModel(kit, count, tall));
    const group = models.get(key).clone();
    group.name = table.label;
    group.traverse(part => { part.raycast = ignore; });
    root.add(group);
    for (let seat = 0; seat < count; seat++) {
      const a = chairAngle(seat, count);
      const [dx, dz] = polar(a, 1.012);
      addChair(table, dx, dz, a, group);
    }
    // Leave mesh coordinates local and publish room coordinates to both views.
    table.moveTo = (x, z) => {
      table.x = x;
      table.z = z;
      group.position.set(x, 0, z);
      group.updateMatrixWorld(true);
      for (const chair of table.chairs) {
        chair.x = x + chair.mesh.position.x;
        chair.z = z + chair.mesh.position.z;
      }
    };
    table.moveTo(table.x, table.z);
  }
}

function landmarks({ batch, shadows }, { big, zone }) {
  const b = batch();
  const x = big ? 2.71 : 2.84, z = big ? 4.85 : 5.83;
  b.box(0x302733, x, 0.54, z, 1.69, 1.08, 0.66);
  for (let i = -1; i <= 1; i++) {
    b.box(0xede4f6, x + i * 0.552, 0.56, z - 0.335, 0.53, 0.975, 0.034);
  }
  b.box(0x272336, x, 1.15, z, 0.58, 0.088, 0.37);
  b.box(0x453e4a, x, 1.35, z - 0.15, 0.57, 0.35, 0.039, [-0.21, 0, 0]);
  for (const s of sides) {
    const at = x + s * 1.07;
    b.cylinder(0x302831, at, 0.8, z, 0.033, 1.6);
    b.cylinder(0x302831, at, 0.025, z, 0.169, 0.05);
    b.box(0x221e27, at, 1.81, z, 0.36, 0.59, 0.34);
    b.beam(0x433d49, [at, 1.75, z - 0.147], [at, 1.75, z - 0.188], 0.135, 16);
  }
  zone('dj', 'DJ Booth', x, 1.59, z);
  roundLinen(b, -x, z, 0.615);
  b.cylinder(gold, -x, 0.819, z, 0.34, 0.078, 32);
  for (let i = 0; i < 3; i++) {
    b.cylinder(ivory, -x, 0.96 + 0.21 * i, z, 0.274 - 0.06 * i, 0.21, 32);
    b.cylinder(gold, -x, 0.889 + 0.21 * i, z, 0.276 - 0.06 * i, 0.018, 32);
  }
  flowers(b, -x, 1.521, z, 0.48);
  zone('cake', 'Cake Table', -x, 1.79, z);
  shadows([[x, 0.006, z, 0, 3.2, 1, 1.87], [-x, 0.006, z, 0, 2.3, 1, 2.3]]);
  b.finish('Music and cake');
}

function courtyard(kit, hall) {
  const { batch, random, shadows, crystal, cutaway } = kit;
  const { id, w, d, seats, big, zone } = hall;
  const b = batch(), hurricanes = batch(), contacts = [];
  const addChair = chairFactory(kit, true);
  const rows = [], guests = seats - 2;
  const rowCount = Math.ceil(guests / (big ? 16 : 12));
  const start = -d - 4.2, altar = start - rowCount - 3.85;
  const far = altar - 6.1;
  const length = -d - far;
  b.box(0x46643f, 0, -0.128, far + length / 2, w * 2 + 5.2, 0.2, length);
  b.box(0xbfa483, 0, -0.057, far + length / 2 + 0.66, 3.2, 0.092, length - 1.32);
  b.box(0xdac8ac, 0, -0.048, -d - 1.57, w * 2, 0.08, 3.14);
  const stones = [0xe8d9bf, 0xe3d3b8, 0xd9c9b3, 0xffeacf];
  const runs = Math.ceil(-d - altar), dz = (-d - altar - 1.05) / runs;
  for (let row = 0; row < runs; row++) {
    for (let col = -2; col < 2; col++) {
      b.box(stones[Math.floor(random() * 4)], (col + 0.5) * 0.8, -0.03,
        altar + (row + 0.5) * dz, 0.794, 0.058, dz - 0.007);
    }
  }
  for (const s of sides) {
    b.box(0x58704b, (w + 1.3) * s, -0.104, 0, 2.6, 0.15, 2 * d);
    b.box(0x766746, (w + 2.44) * s, 0.27, far / 2 + d / 2, 0.23, 0.56, d - far);
    for (let i = 0; i < 32; i++) {
      const z = far + (i + 0.5) * (d - far) / 32;
      b.ball(0x344e39, s * (w + 2.03), 0.67, z, 0.68, 0.72 + random() * 0.47, 1.21, true);
    }
    for (let i = 0; i < (big ? 4 : 8); i++) {
      b.box(0xc2a780, s * (w + 1.03), 0, -d + i * 1.32, 1.8, 0.044, 1.31);
    }
    b.box(big ? 0xa3967d : 0xcebaa0, s * 3.99, -0.045, start - rowCount / 2 + 0.41,
      4.81, 0.068, rowCount + 0.99);
  }

  for (let i = 0; i < rowCount; i++) {
    const z = start - (rowCount - 1 - i);
    for (const s of sides) {
      const rank = i * 2 + Number(s > 0);
      const n = Math.floor(guests / (2 * rowCount)) + Number(rank < guests % (2 * rowCount));
      const row = { id: id + '-row' + (rank + 1), label: 'Ceremony Row ' + (rank + 1), chairs: [] };
      rows.push(row);
      for (let j = 0; j < n; j++) {
        const x = s * (2.015 + j * 0.56);
        addChair(row, x, z, 0);
        contacts.push([x, -0.005, z, 0, 1.04, 1, 0.93]);
      }
      votive(b, hurricanes, s * 1.42, 0, z + 0.16, 0.24 + (i % 2) * 0.145);
      if (i % 2 === 0) flowers(b, s * 1.48, 0.14, z - 0.19, 0.69);
    }
  }
  b.finish('Stone processional aisle • votives and roses', undefined, undefined, 0.52);
  hurricanes.finish('Aisle lanterns', undefined, crystal);
  shadows(contacts);

  if (big) pavilion(kit, altar);
  else gazebo(kit, altar);
  zone(big ? 'pavilion' : 'gazebo', big ? 'Garden Pavilion' : 'Terrace Gazebo', 0, 1.33, altar);
  zone('aisle', 'Ceremony Aisle', 0, 0.16, start - rowCount / 2);

  const grove = batch();
  for (const s of sides) {
    for (const [x, z, scale] of [[5.7, altar - 0.2, 1.25], [w - 0.25, altar + 5, 1.1],
      [w - 0.18, start - 2.1, 1.18], [w + 1.8, -d + 2, 1], [w + 1.76, 2.5, 1.11],
      [w + 1.59, d - 2, 0.92], [2.1, altar - 4.15, 1.06]]) {
      tree(grove, random, s * x, z, scale, w);
    }
    for (let j = 0; j < 14; j++) {
      grove.ball(j % 2 ? 0x364c32 : 0x506438, s * (0.4 + j * 0.88), 0.63, far + 0.87,
        1.18, 1 + random(), 1.06, true);
    }
    // Flower beds around the altar and along the low perimeter hedge.
    for (let j = 0; j < 38; j++) {
      const rear = j < 19;
      const x = s * (rear ? j * 0.61 : 3.36 + (j - 19) * 0.37);
      const z = (rear ? far + 2.16 : altar + 0.36) + random() * 0.65;
      const h = 0.29 + random() * 0.44;
      grove.ball(j % 2 ? 0x536838 : 0x6a793a, x, h * 0.35, z, 0.55, h, 0.58);
      for (let k = 0; k < 3; k++) {
        const px = x + 0.44 * (random() - 0.5), py = h * (1 + random() * 0.29);
        grove.ball([0xf3d4db, 0xac7eb2, ivory][k], px, py, z + 0.14, 0.083);
      }
      if (rear) {
        for (let k = 0; k < 6; k++) {
          grove.glow(x + s * k * 0.104, 1.23 + 0.18 * Math.cos((j + k / 6) * 1.52), z);
        }
      }
    }
    for (const z of [altar + 2.7, start + 0.52]) {
      const x = s * 5.91;
      grove.cylinder(0x322930, x, 1.16, z, 0.052, 2.32, 8);
      grove.cylinder(0x322930, x, 0.335, z, 0.13, 0.67, 8);
      for (let k = -1; k <= 1; k++) {
        const y = 2.64 - Math.abs(k) * 0.27;
        grove.beam(0x322930, [x, 1.91, z], [x + k * 0.31, y, z], 0.04);
        grove.ball(-0xffebb9, x + k * 0.31, y, z, 0.152, 0.152, 0.152, true);
        grove.glow(x + k * 0.31, y, z + 0.15);
      }
    }
  }
  grove.finish('Twinkle-lit garden', undefined, undefined, 0.57);

  // An evening horizon seen through the windows, kept out of plan views.
  const sky = cutaway('Twilight', eye => eye.y < 5 && eye.z > far && Math.abs(eye.x) < w + 2.6);
  const g = new kit.T.PlaneGeometry(1, 1, 1, 2);
  const colors = [];
  for (const hex of [0x162344, 0x394874, 0xe29a76]) {
    const c = new kit.T.Color(hex);
    colors.push(...c.toArray(), ...c.toArray());
  }
  g.setAttribute('color', new kit.T.Float32BufferAttribute(colors, 3));
  kit.instances('Dusk sky', g, kit.paint, [
    [0, 5.8, far, 0, 2 * w + 5.2, 12],
    ...sides.map(s => [s * (w + 2.6), 5.8, (far + d) / 2, PI / 2, d - far, 12]),
  ], sky);
  return rows;
}

function tree(b, random, x, z, size, wall) {
  const bark = 0x63432e;
  const greens = [0x395635, 0x778a4a, 0x294631, 0x4f7139, 0x738442];
  function wrapped(from, to, radius, steps) {
    b.beam(bark, from, to, radius, 8);
    const v = to.map((value, i) => value - from[i]);
    const a = Math.atan2(v[0], v[2]);
    const pitch = Math.atan2(Math.hypot(v[0], v[2]), v[1]);
    for (let i = 0; i < steps; i++) {
      const u = i / steps;
      const [dx, dz] = polar(i * 1.12, radius * 1.1);
      const px = from[0] + v[0] * u + dx * Math.cos(a) + dz * Math.sin(a) * Math.cos(pitch);
      const py = from[1] + v[1] * u - dz * Math.sin(pitch);
      const pz = from[2] + v[2] * u - dx * Math.sin(a) + dz * Math.cos(a) * Math.cos(pitch);
      b.glow(px, py, pz);
    }
  }
  const narrow = Math.abs(x) > wall;
  const fork = [x + size * (random() - 0.5) * 0.5, 2.1 * size, z + 0.18];
  wrapped([x, 0, z], fork, 0.24 * size, 66);
  for (let i = 0; i < 5; i++) {
    const [dx, dz] = polar(TAU * i / 5 + random() * 0.5, size * (1.44 + random()));
    // Keep side canopies outside the hall and the ceremony seating sightlines.
    const horizontal = narrow ? 0.19 : Math.abs(x) > wall - 1 ? 0.46 : 0.86;
    const tip = [fork[0] + dx * horizontal, fork[1] + (1.51 + random()) * size, fork[2] + dz];
    const bend = [fork[0] + dx * horizontal * 0.41, fork[1] + random() * 0.74 + 0.58, fork[2] + dz * 0.39];
    wrapped(fork, bend, 0.13 * size, 19);
    wrapped(bend, tip, 0.075 * size, 19);
    if (!narrow) {
      const twig = [bend[0] + dz * 0.61 * horizontal, bend[1] + 1.12, bend[2] - dx * 0.56];
      wrapped(bend, twig, 0.046, 13);
      for (let leaf = 0; leaf < 6; leaf++) {
        const [u, v] = polar(leaf * 2.4, 0.41);
        b.ball(leaf % 2 ? 0x89904b : 0x516834, twig[0] + u, twig[1] + 0.54 * random(),
          twig[2] + v, 0.43, 0.49, 0.47);
      }
    }
    for (let j = 0; j < 9; j++) {
      const [u, v] = polar(j * 2.4, size * Math.sqrt(j / 8));
      const r = size * (0.57 + random() * 0.61);
      b.ball(greens[(i + j) % greens.length], tip[0] + u * horizontal, tip[1] + random() * 1.14, tip[2] + v,
        narrow ? 0.49 : r, r * 0.81, r, false, narrow ? 0 : [random(), random(), random()]);
    }
  }
}

function tiebacks(b, x, z, y, spread) {
  for (const s of sides) {
    b.surface(0xfff3dc, 28, 15, (u, v) => {
      const distance = Math.abs(v - 0.36) / 0.64;
      const width = 0.12 + spread * distance ** 1.7 * (v < 0.36 ? 0.37 : 1);
      return [x + s * (spread - u * width), 0.19 + (y - 0.19) * v,
        z + 0.05 * Math.sin(u * TAU * 6) + 0.18 * distance];
    });
    b.cylinder(gold, x + s * (spread - 0.052), (y - 0.19) * 0.36 + 0.19, z, 0.125, 0.112);
    flowers(b, x + s * spread, y * 0.44, z + 0.126, 0.78);
  }
}

function pavilion({ batch, cutaway }, z) {
  const b = batch();
  b.box(0xd9b691, 0, 0.065, z, 5.76, 0.15, 5.14);
  b.box(0xf9e3c1, 0, 0.154, z, 5.48, 0.092, 4.87);
  for (const x of [-2.23, 2.23]) {
    b.box(0xffeaca, x, 3.14, z, 0.47, 0.32, 4.42);
    for (const s of sides) {
      const at = z + s * 1.98;
      b.box(0xffebca, x, 1.64, at, 0.43, 2.92, 0.43);
      b.box(0xe7c49c, x, 0.49, at, 0.61, 0.62, 0.61);
      b.box(ivory, x, 0.81, at, 0.64, 0.107, 0.64);
      b.box(ivory, x, 2.98, at, 0.65, 0.23, 0.65);
      if (x > 0) b.box(0xffeaca, 0, 3.14, at, 4.89, 0.32, 0.45);
    }
  }
  tiebacks(b, 0, z + 2.21, 3.05, 2.04);
  b.finish('Spanish stucco pavilion');
  const roof = batch();
  roof.box(ivory, 0, 3.31, z, 5.44, 0.16, 5.44);
  const reds = [0xb84f31, 0xbc6440, 0xe2885e, 0xa9442d];
  for (let i = 0; i < 4; i++) {
    const a = PI * i / 2;
    const panel = (u, v) => {
      const width = 2.89 * (1 - v);
      return [width * (Math.sin(a) + (2 * u - 1) * Math.cos(a)), 3.4 + v * 1.48,
        z + width * (Math.cos(a) - (2 * u - 1) * Math.sin(a))];
    };
    roof.surface(0xa6442d, 1, 1, panel);
    for (let j = 0; j < 9; j++) {
      const n = 30 - j * 3;
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n;
        roof.beam(reds[(j + k) % 4], panel(u, j / 9), panel(u, (j + 1.1) / 9), 0.083, 7);
      }
    }
    roof.beam(0xe4885e, panel(0, 0), panel(0, 1), 0.106, 10);
  }
  roof.finish('Barrel tile hip roof', cutaway('Pavilion roof', eye => eye.y < 3.4 || eye.z > z + 3.2));
}

function gazebo({ batch, cutaway, T }, z) {
  const b = batch(), roof = batch();
  roof.put(new T.CylinderGeometry(2.47, 2.47, 0.21, 8), ivory, [0, 3.035, z], [1, 1, 1], PI / 8);
  const point = (i, r, y) => {
    const [x, dz] = polar((i - 0.5) * PI / 4, r);
    return [x, y, z + dz];
  };
  for (const [radius, height, color] of [[2.48, 0.057, 0x7e7770], [2.31, 0.17, 0xb2a090], [2.2, 0.26, ivory]]) {
    b.put(new T.CylinderGeometry(radius, radius, 0.12, 8), color, [0, height, z], [1, 1, 1], PI / 8);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4;
    const [x, , pz] = point(i, 2.08, 0);
    b.box(ivory, x, 1.62, pz, 0.143, 2.65, 0.143, a);
    b.box(ivory, x, 0.56, pz, 0.206, 0.49, 0.206, a);
    b.box(ivory, x, 2.87, pz, 0.26, 0.16, 0.26, a);
    for (const side of sides) {
      b.beam(ivory, [x, 2.45, pz], point(i + side * 0.24, 1.97, 2.91), 0.056, 6);
    }
    if (i !== 0) {
      for (const h of [0.48, 1.28]) b.beam(ivory, point(i, 2.08, h), point(i + 1, 2.08, h), 0.052, 8);
      for (let j = 1; j < 10; j++) {
        const r = 2.08 * Math.cos(PI / 8) / Math.cos((j / 10 - 0.5) * PI / 4);
        b.cylinder(ivory, ...point(i + j / 10, r, 0.87), 0.029, 0.78, 6);
      }
    }
    b.beam(ivory, point(i, 2.42, 2.98), point(i + 1, 2.42, 2.98), 0.109, 8);
    // Shingle courses taper to the finial. Offset joints in adjacent courses.
    const panel = (u, v) => {
      const from = point(i, 2.57 * (1 - v), 3.04 + 2.02 * v);
      const to = point(i + 1, 2.57 * (1 - v), from[1]);
      return from.map((coord, axis) => coord + (to[axis] - coord) * u);
    };
    roof.surface(0x48362c, 1, 1, panel);
    const shingles = [0x806c62, 0x65524d, 0x847367, 0x594944];
    for (let j = 0; j < 12; j++) {
      const n = 13 - j;
      for (let k = 0; k < n; k++) {
        roof.surface(shingles[(k + j * 3) % 4], 1, 1, (u, v) => {
          const pos = panel((k + 0.02 + u * 0.96) / n, (j + v) / 12);
          pos[1] += 0.019 * (1 - v) + 0.005;
          return pos;
        });
      }
    }
    roof.beam(brass, panel(0, 0), panel(0, 1), 0.038);
    for (let j = 0; j < 25; j++) {
      const [x, y, pz] = panel(0, j / 25);
      roof.ball(-light, x, y + 0.05, pz, 0.032);
      roof.glow(x, y + 0.057, pz);
    }
  }
  tiebacks(b, 0, z + 1.99, 2.94, 0.85);
  b.finish('Octagonal gazebo • white spindle rails');
  roof.cylinder(brass, 0, 5.12, z, 0.068, 0.27);
  roof.ball(-light, 0, 5.33, z, 0.138, 0.19, 0.138, true);
  roof.glow(0, 5.34, z);
  roof.finish('Cedar shingles and festoon lights', cutaway('Gazebo roof', eye => eye.y < 3 || eye.z > z + 3.2));
}
