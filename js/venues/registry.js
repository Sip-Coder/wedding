import { rooms, preset } from '../arrangements.js?v=6';

// A layout can be used without WebGL. Keep identifiers stable so assignments
// survive the transition from a preview to either detailed room pack.
export const venues = [
  {
    id: 'garden', name: 'The Garden Room', subtitle: 'Grand ballroom & garden pavilion',
    capacityLabel: '125–280', min: 100, minWeekend: 125, max: 280,
    fit: '125+ Weekend Min (100 OK Sun–Thu)',
  },
  {
    id: 'terrace', name: 'The Terrace Room', subtitle: 'Garden views & outdoor gazebo',
    capacityLabel: 'Up to 110', min: 0, minWeekend: 75, max: 110,
    fit: 'Best Fit (80–100)',
  },
  {
    id: 'sunset', name: 'The Sunset Room + Chapel', subtitle: 'Intimate ballroom & indoor chapel',
    capacityLabel: 'Up to 60', min: 0, minWeekend: 0, max: 60,
    fit: 'Intimate (Up to 60 — Under 80–100 Target)',
  },
  {
    id: 'cellar', name: 'The Cellar', subtitle: 'Rustic dining hall & private patio',
    capacityLabel: '50–100', min: 50, minWeekend: 50, max: 100,
    fit: 'Best Fit (80–100)',
  },
  {
    id: 'side-yard', name: 'The Side Yard', subtitle: '8,000+ sq ft private hall · 1 mile away',
    capacityLabel: '75–100', min: 75, minWeekend: 75, max: 100,
    fit: 'Best Fit (80–100)',
  },
];

const packA = './venues-pack-a.js?v=6';
const packB = './venues-pack-b.js?v=6';
const packs = {
  garden: [packA, 'buildGardenRoom'],
  terrace: [packA, 'buildTerraceRoom'],
  sunset: [packB, 'buildSunsetRoom'],
  cellar: [packB, 'buildCellarRoom'],
  'side-yard': [packB, 'buildSideYardRoom'],
};
const loaded = new Map();

// Probe in a worker so an expected missing optional file isn't reported as
// a broken script by the browser. Share one request per pack across rooms.
async function loadPack(path) {
  if (typeof Worker !== 'undefined') {
    const probe = new Blob([`
      onmessage = ({ data }) => fetch(data, { method: 'HEAD' })
        .then(r => postMessage(r.status === 405 || r.ok && /javascript|ecmascript/i.test(r.headers.get('Content-Type'))))
        .catch(() => postMessage(false));
    `], { type: 'text/javascript' });
    const url = URL.createObjectURL(probe);
    let worker, timeout;
    try {
      worker = new Worker(url);
      const available = await new Promise(resolve => {
        timeout = setTimeout(() => resolve(false), 3500);
        worker.onmessage = e => resolve(e.data);
        worker.onerror = () => resolve(false);
        worker.postMessage(new URL(path, import.meta.url).href);
      });
      if (!available) return;
    } finally {
      clearTimeout(timeout);
      worker?.terminate();
      URL.revokeObjectURL(url);
    }
  }
  return import(path);
}

export async function buildVenue(id, THREE, opts = {}) {
  const info = venues.find(room => room.id === id);
  if (!info) throw new RangeError('Unknown venue ' + id);
  const [key, builder] = packs[id];
  if (THREE) {
    if (!loaded.has(key)) loaded.set(key, loadPack(key).catch(() => null));
    const pack = await loaded.get(key);
    if (pack?.[builder]) {
      try {
        const room = await pack[builder](THREE, opts);
        if (room?.group && room.tables?.length) return room;
      } catch (error) {
        console.warn('Using preview layout for ' + info.name, error);
      }
    }
  }
  const room = layout(info, opts.tablePlan);
  if (THREE) furnish(THREE, room, opts.monogram);
  return room;
}

const tau = Math.PI * 2;

// Mirror each pack's chair order and spacing even when Three.js is unavailable.
function layout(info, plan = preset(info.id, 'classic')) {
  const { id } = info;
  const { halfWidth, halfDepth, obstacles } = rooms[id];
  const firstPack = packs[id][0] === packA;
  const dance = obstacles.find(o => o.id === 'dance');
  // The exclusion includes both chairs behind the sweetheart table.
  const z = obstacles.find(o => o.id === 'sweetheart').z + (firstPack ? .26 : .29);
  const sweet = {
    id: id + '-sweetheart', label: 'Sweetheart Table', shape: 'rect', x: 0, z, chairs: [],
    width: firstPack ? 2.24 : 1.86, depth: firstPack ? .86 : .8,
  };
  function seat(table, dx, dz) {
    const seatNumber = table.chairs.length + 1;
    table.chairs.push({ id: table.id + '-c' + seatNumber, seatNumber, dx, dz,
      x: table.x + dx, z: table.z + dz, mesh: null });
  }
  for (const side of [-1, 1]) seat(sweet, side * (firstPack ? .49 : .395), firstPack ? -.72 : -.68);
  const tables = [sweet];
  for (const { number, x, z, seats, shape } of plan) {
    const farm = shape === 'rect';
    const table = {
      id: id + '-t' + number, number, label: (farm ? 'Farm Table ' : 'Table ') + number, x, z, chairs: [],
      ...(farm ? { shape: 'rect', width: 4.18, depth: 1 } : { shape: 'round', radius: .762 }),
    };
    if (farm) {
      for (const side of [-1, 1]) {
        const count = side < 0 ? Math.ceil(seats / 2) : Math.floor(seats / 2);
        for (let i = 0; i < count; i++) seat(table, (i - (count - 1) / 2) * (4.11 / count), side * .78);
      }
    } else {
      const radius = firstPack ? 1.012 : 1.046;
      for (let i = 0; i < seats; i++) {
        const a = firstPack ? Math.PI + (i + .5) * tau / seats : tau * i / seats + Math.PI / 8;
        seat(table, Math.sin(a) * radius, Math.cos(a) * radius);
      }
    }
    table.moveTo = (nextX, nextZ) => {
      table.x = nextX;
      table.z = nextZ;
      for (const chair of table.chairs) {
        chair.x = nextX + chair.dx;
        chair.z = nextZ + chair.dz;
      }
      table.group?.position.set(nextX, 0, nextZ);
      table.group?.updateMatrixWorld(true);
    };
    tables.push(table);
  }
  const span = Math.max(halfWidth, halfDepth);
  return {
    ...info, group: null, tables, width: 2 * halfWidth, depth: 2 * halfDepth,
    cameraPreset: { pos: [0, 2.6 * span, 1.4 * span], target: [0, .55, -.3] },
    zones: [
      { id: 'sweetheart', label: sweet.label, pos: [0, .8, sweet.z] },
      { id: 'dance-floor', label: 'Dance Floor', pos: [dance.x, .02, dance.z] },
    ],
  };
}

// Bake detail into textures instead of rendering a full shadow map.
function surface(T, w, h, draw, color) {
  if (typeof document === 'undefined') return new T.MeshBasicMaterial({ color });
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({ map });
}

function glow(ctx, x, y, w, h, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, h);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, color.slice(0, 7) + '00');
  ctx.fillStyle = gradient;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function floorFinish(ctx, room, random, monogram) {
  const { width, depth, id } = room;
  const carpet = id === 'garden' || id === 'sunset';
  const oak = id === 'side-yard' || id === 'cellar';
  ctx.scale(2048 / width, 1536 / depth);
  ctx.translate(width / 2, depth / 2);
  ctx.fillStyle = carpet ? '#765458' : oak ? '#9d7052' : '#c9ad94';
  ctx.fillRect(-width / 2, -depth / 2, width, depth);
  if (!carpet) {
    for (let j = -35; j < 35; j++) {
      for (let i = -5; i <= 5; i++) {
        const x = 2.65 * i + (j % 3) * .87, y = j * .28;
        ctx.fillStyle = `hsla(31, ${oak ? 54 : 47}%, ${77 + random() * 18}%, ${oak ? .2 : .59})`;
        ctx.fillRect(x, y, 2.641, .27);
        for (let k = 0; k < 8; k++) {
          ctx.fillStyle = random() > .5 ? '#fff8e417' : '#8b62440f';
          ctx.fillRect(x + random(), y + random() * .26, random() * 1.6, .01);
        }
      }
    }
  } else {
    for (let i = 0; i < 50000; i++) {
      ctx.fillStyle = random() < .5 ? '#3c1a290d' : '#f1b09218';
      ctx.fillRect((random() - .5) * width, (random() - .5) * depth, .03, .04);
    }
  }

  // A parquet inset with fine brass edging marks the open dance floor.
  const dance = rooms[id].obstacles.find(o => o.id === 'dance');
  ctx.save();
  ctx.translate(dance.x, dance.z);
  ctx.scale(dance.width / 5.08, dance.depth / 5.08);
  ctx.fillStyle = oak ? '#c39570' : '#fff8ed';
  ctx.fillRect(-2.54, -2.54, 5.08, 5.08);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#fee3b528' : '#805a3c04';
    ctx.fillRect(-2.5, -2.5 + i * 5 / 9, 5, 5 / 9);
  }
  ctx.strokeStyle = '#bb915b';
  for (const r of [2.4, 2.53]) {
    ctx.lineWidth = r === 2.4 ? .013 : .042;
    ctx.strokeRect(-r, -r, 2 * r, 2 * r);
  }
  if (monogram) {
    ctx.scale(.01, .01);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = oak ? '#573b42' : '#77537f';
    ctx.font = 'italic 134px Georgia, serif';
    ctx.fillText(monogram, 0, 9, 350);
    ctx.fillStyle = oak ? '#fff0cc' : '#be945e';
    for (const s of [-1, 1]) {
      ctx.save();
      if (s === -1) ctx.rotate(Math.PI);
      ctx.translate(0, 115);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-9, -9, 18, 18);
      ctx.rotate(-Math.PI / 4);
      for (const side of [-1, 1]) {
        ctx.fillRect(side * 26, -1.8, side * 62, 3.6);
        ctx.beginPath();
        ctx.arc(side * 102, 0, 4.8, 0, tau);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.restore();
  for (let x = -width / 2; x <= width / 2; x += 3.5) {
    glow(ctx, x, -depth / 2, 2.7, 5, '#fff1cbab');
  }
  for (const direction of [-1, 1]) {
    for (let z = -depth / 2; z < depth / 2; z += 1.5) {
      glow(ctx, direction * width / 2, z, .68, 2, '#331c346b');
    }
  }
}

// Keep contact shadows local so no footprint remains after a move.
function tableShadow(T, table) {
  const w = table.radius || table.width / 2, h = table.radius || table.depth / 2;
  const material = surface(T, 256, 256, ctx => {
    ctx.translate(128, 128);
    ctx.scale(128 / (w + 1.9), 128 / (h + 1.9));
    glow(ctx, .14, .21, w + 1.6, h + 1.6, '#4225289c');
    for (const r of [1, .45]) glow(ctx, 0, 0, w + r, h + r, '#382630fc');
    for (const { dx, dz } of table.chairs) {
      glow(ctx, dx + .07, dz + .11, .635, .623, '#42252db8');
      glow(ctx, dx, dz, .42, .42, '#311723b3');
    }
  });
  material.transparent = true;
  material.depthWrite = false;
  const mesh = new T.Mesh(new T.PlaneGeometry(2 * (w + 1.9), 2 * (h + 1.9)), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = .005;
  return mesh;
}

function wallFinish(ctx, width, id, random) {
  const dark = id === 'side-yard' || id === 'cellar';
  const curtain = id === 'sunset' && width === 2 * rooms[id].halfWidth;
  const panes = width > 18 ? 5 : 3;
  const pitch = 2048 / panes;
  ctx.fillStyle = dark ? '#8c6049' : '#ecddd0';
  ctx.fillRect(0, 0, 2048, 512);
  if (dark) {
    const plank = id === 'cellar' ? 47 : 190;
    for (let i = 0; i < 23; i++) {
      for (let x = -plank + i % 2 * plank / 2; x < 2048; x += plank) {
        ctx.fillStyle = `hsl(18 28% ${26 + random() * 20}%)`;
        ctx.fillRect(x, i * 23, plank - 2, 21);
      }
    }
  }

  for (let i = 0; i < panes; i++) {
    const x = pitch * (i + .5), r = pitch * .375;
    glow(ctx, x, 315, pitch, 350, '#fff5dacf');
    if (curtain) {
      for (let j = -pitch / 2; j < pitch / 2; j += 40) {
        const fold = ctx.createLinearGradient(x + j, 0, x + j + 40, 0);
        fold.addColorStop(0, '#bd9d9f');
        fold.addColorStop(.44, '#fff9ee');
        fold.addColorStop(1, '#baa4af');
        ctx.fillStyle = fold;
        ctx.fillRect(x + j, 0, 41, 512);
        const lightX = x + j + 18;
        ctx.fillStyle = '#ffde9977';
        ctx.fillRect(lightX, 0, 1.3, 512);
        for (let y = 10 + random() * 55; y < 500; y += 40 + random() * 32) {
          glow(ctx, lightX, y, 18, 23, '#fff8c1');
          ctx.fillStyle = '#fffff0';
          ctx.fillRect(lightX - 2, y - 3, 5, 6);
        }
      }
      continue;
    }
    // Layers of dusk foliage, window mullions, and pin lights seen through glass.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - r, 438);
    ctx.lineTo(x - r, 154);
    if (dark) ctx.lineTo(x + r, 154);
    else ctx.ellipse(x, 154, r, 115, 0, Math.PI, tau);
    ctx.lineTo(x + r, 438);
    ctx.closePath();
    ctx.strokeStyle = dark ? '#4a3228' : '#c4b1a5';
    ctx.lineWidth = 32;
    ctx.stroke();
    ctx.strokeStyle = dark ? '#6a4638' : '#fff9f3';
    ctx.lineWidth = 25;
    ctx.stroke();
    ctx.clip();
    const sky = ctx.createLinearGradient(0, 25, 0, 420);
    sky.addColorStop(0, '#9395bf');
    sky.addColorStop(.42, '#fddeb5');
    sky.addColorStop(1, '#645d57');
    ctx.fillStyle = sky;
    ctx.fillRect(x - r, 0, 2 * r, 442);
    for (let j = 0; j < 650; j++) {
      const dx = (random() - .5) * 2 * r;
      const y = 425 - random() * (165 + 265 * Math.abs(dx / r));
      ctx.fillStyle = `hsla(${95 + random() * 60}, 20%, ${16 + random() * 36}%, .55)`;
      ctx.beginPath();
      ctx.arc(x + dx, y, 3 + random() * 22, 0, tau);
      ctx.fill();
    }
    for (let j = 0; j < 150; j++) {
      const dx = (random() - .5) * 2 * r;
      const y = 408 - random() * (140 + 220 * Math.abs(dx / r));
      const size = 6 + random() * 12;
      glow(ctx, x + dx, y, size, size, '#ffc753cf');
      ctx.fillStyle = '#fff4be';
      ctx.fillRect(x + dx - 1, y - 1, 3, 4);
    }
    ctx.fillStyle = dark ? '#503b36' : '#fff9f3';
    for (const dx of [-.5, 0, .5]) ctx.fillRect(x + dx * r - 4, 0, 8, 450);
    ctx.fillRect(x - r, 151, 2 * r, 14);
    ctx.restore();
    glow(ctx, x - pitch / 2, 344, 115, 270, dark ? '#ff9f44a9' : '#b97bff96');
  }
  ctx.fillStyle = '#21132840';
  ctx.fillRect(0, 0, 2048, 9);
  ctx.fillRect(0, 485, 2048, 10);
}

// Keep each frame a single raycastable mesh, sharing geometry across chairs.
function chairFrame(T, crossBack) {
  const positions = [], normals = [];
  function rail(x, y, z, w, h, d, angle = 0) {
    const part = new T.BoxGeometry(w, h, d).toNonIndexed();
    part.rotateZ(angle).translate(x, y, z);
    positions.push(...part.attributes.position.array);
    normals.push(...part.attributes.normal.array);
  }
  for (const s of [-1, 1]) {
    rail(s * .235, .505, .225, .044, 1, .044);
    rail(s * .235, .23, -.225, .044, .46, .044);
    rail(s * .235, .2, 0, .028, .028, .44);
    if (crossBack) rail(0, .752, .225, .042, .531, .03, s * .953);
  }
  if (!crossBack) {
    for (let i = -2; i <= 2; i++) rail(i * .074, .805, .225, .025, .29, .028);
  }
  for (const y of [.16, .43, .64, .925, .982]) rail(0, y, .225, .47, .035, .045);
  const frame = new T.BufferGeometry();
  frame.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  frame.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  return frame;
}

function pleatedLinen(T) {
  const cloth = new T.CylinderGeometry(1, 1.04, .76, 128, 4, true);
  const p = cloth.attributes.position;
  const colors = [];
  for (let i = 0; i < p.count; i++) {
    const u = (.38 - p.getY(i)) / .76;
    const a = Math.atan2(p.getX(i), p.getZ(i));
    const fold = (Math.sin(a * 24) + .35 * Math.cos(a * 15)) * Math.sqrt(u);
    const shade = .98 - u * .24 + fold * .14;
    p.setXYZ(i, p.getX(i) * (1 + .049 * fold), p.getY(i), p.getZ(i) * (1 + .049 * fold));
    colors.push(shade, shade, shade);
  }
  cloth.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  cloth.computeVertexNormals();
  return cloth;
}

function furnish(T, room, monogram) {
  const group = room.group = new T.Group();
  const { id, width, depth } = room;
  const rustic = id === 'side-yard' || id === 'cellar';
  const rear = -depth / 2;
  let seed = 1859;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  const floor = new T.Mesh(new T.PlaneGeometry(width, depth),
    surface(T, 2048, 1536, ctx => floorFinish(ctx, room, random, monogram), 0xeedcca));
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  function wall(x, z, span, angle) {
    const mat = surface(T, 2048, 512, ctx => wallFinish(ctx, span, id, random), 0xf2e6dc);
    const panel = new T.Mesh(new T.PlaneGeometry(span, 4.6), mat);
    panel.rotation.y = angle;
    panel.position.set(x, 2.3, z);
    group.add(panel);
  }
  wall(0, rear, width, 0);
  for (const s of [-1, 1]) wall(s * width / 2, 0, depth, -s * Math.PI / 2);

  // Instancing lets all the flowers, table settings, and fairy lights share
  // just a handful of calls, leaving the individual chairs independently editable.
  const solid = new T.MeshLambertMaterial({ emissive: 0x201b24 });
  const lit = new T.MeshBasicMaterial();
  const brass = new T.MeshPhongMaterial({ specular: 0xffecc0, shininess: 23, emissive: 0x39200e });
  const box = new T.BoxGeometry(), disk = new T.CylinderGeometry(1, 1, 1, 24);
  const bud = new T.IcosahedronGeometry(1, 0), ring = new T.TorusGeometry(1, .022, 6, 56);
  const batches = new Map(), part = new T.Object3D();
  function place(form, mat, color, x, y, z, w, h, d, ry = 0, rz = 0) {
    const key = form.id + ':' + mat.id;
    if (!batches.has(key)) batches.set(key, { form, mat, parts: [] });
    part.position.set(x, y, z);
    part.rotation.set(0, ry, rz);
    part.scale.set(w, h, d);
    part.updateMatrix();
    batches.get(key).parts.push({ matrix: part.matrix.clone(), color });
  }
  function finishBatches(parent) {
    const color = new T.Color();
    for (const { form, mat, parts } of batches.values()) {
      const batch = new T.InstancedMesh(form, mat, parts.length);
      parts.forEach(({ matrix, color: tint }, i) => {
        batch.setMatrixAt(i, matrix);
        batch.setColorAt(i, color.setHex(tint));
      });
      parent.add(batch);
    }
    batches.clear();
  }
  const gold = 0xe1b371, white = 0xfff9f3, trim = rustic ? 0x613c2c : white;
  function bouquet(x, y, z, r) {
    for (let i = 0; i < 25; i++) {
      const a = i * 2.4, t = Math.sqrt(i / 25);
      const dx = Math.sin(a) * r, dz = Math.cos(a) * r;
      const color = [0xefdbff, 0x8c48bf, 0xac72e5, 0xfff9ec, 0xd4a0eb][i % 5];
      place(bud, solid, color, x + dx * t, y + r * (.9 - t), z + dz * t,
        r * .33, r * .29, r * .31, a, a);
      if (i % 2) {
        place(bud, solid, i % 3 ? 0x476c4f : 0x849461, x + dx * 1.03, y, z + dz * 1.03,
          r * .19, r * .21, r * .59, a, .4);
      }
    }
  }
  function topiary(x, z) {
    place(disk, solid, white, x, .27, z, .32, .54, .32);
    place(disk, brass, gold, x, .51, z, .337, .058, .337);
    place(disk, solid, 0x59412a, x, .94, z, .059, .95, .059);
    const greens = [0x4d7050, 0x6b8553, 0x496343, 0x758e57, 0x365637];
    for (let i = 0; i < 96; i++) {
      const a = 2.4 * i, h = i / 48 - 1;
      const r = (.51 + random() * .18) * Math.sqrt(1 - h * h);
      const dx = Math.sin(a), dz = Math.cos(a), y = 1.81 + h * .84;
      place(bud, solid, greens[i % 5], x + dx * r, y, z + dz * r, .233, .24, .195, a, h);
      if (i % 2) {
        place(bud, lit, 0xffebb1, x + dx * (r + .204), y, z + dz * (r + .204), .031, .03, .03);
      }
    }
  }
  function candle(x, y, z, h) {
    place(disk, brass, gold, x, y + .011, z, .07, .022, .07);
    place(disk, lit, 0xffe8b9, x, y + h / 2, z, .055, h, .055);
    place(bud, lit, 0xfffdda, x, y + h + .041, z, .024, .057, .024);
  }

  const frame = chairFrame(T, rustic || id === 'sunset');
  const cushion = new T.BoxGeometry(.524, .107, .483);
  const wood = new T.MeshPhongMaterial({
    color: rustic ? 0x693e24 : id === 'sunset' ? 0x986444 : 0xe1b980,
    emissive: 0x372410, specular: 0xffd19b, shininess: 29,
  });
  const pad = new T.MeshLambertMaterial({ color: white, emissive: 0x4d4445 });
  const linen = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x392f35 });
  const pleats = pleatedLinen(T);

  const shadows = new Map();
  for (const table of room.tables) {
    const model = table.group = new T.Group();
    model.position.set(table.x, 0, table.z);
    group.add(model);
    const couple = table === room.tables[0];
    if (typeof document !== 'undefined') {
      const key = couple ? 'couple' : table.shape + table.chairs.length;
      if (!shadows.has(key)) shadows.set(key, tableShadow(T, table));
      model.add(shadows.get(key).clone());
    }
    if (table.shape === 'round') {
      place(disk, solid, white, 0, .795, 0, table.radius, .043, table.radius);
      place(pleats, linen, white, 0, .41, 0, table.radius, 1, table.radius);
      place(disk, solid, 0xd5a8ef, 0, .821, 0, .32, .008, .32);
      place(disk, brass, gold, 0, .845, 0, .15, .04, .15);
      place(disk, brass, gold, 0, 1.004, 0, .047, .3, .047);
      place(disk, brass, gold, 0, 1.154, 0, .184, .076, .184);
      bouquet(0, 1.235, 0, .28);
      for (let j = 0; j < 3; j++) {
        const a = tau * j / 3;
        candle(.27 * Math.sin(a), .835, .27 * Math.cos(a), .12 + j * .037);
      }
    } else if (couple) {
      place(box, solid, white, 0, .425, 0, table.width, .79, table.depth);
      place(box, solid, 0xc8a0e1, 0, .59, table.depth / 2, table.width, .38, .02);
      for (let i = -3; i <= 3; i++) bouquet(i * table.width / 7, .91, .28, .21);
    } else {
      place(box, solid, 0x9c6034, 0, .77, 0, table.width, .09, table.depth);
      place(box, solid, 0xf9ede3, 0, .82, 0, table.width, .013, .3);
      for (let i = -2; i <= 2; i++) {
        bouquet(i * .8, .933, 0, .14);
        if (i !== 2) candle(i * .8 + .4, .837, 0, .18);
      }
      for (const s of [-1, 1]) place(box, solid, 0x764b2b, s * 1.6, .37, 0, .17, .74, .92);
    }

    for (const chair of table.chairs) {
      const { dx, dz } = chair;
      const angle = table.shape === 'round' ? Math.atan2(dx, dz) : dz < 0 ? Math.PI : 0;
      const mesh = chair.mesh = new T.Group();
      mesh.position.set(dx, 0, dz);
      mesh.rotation.y = angle;
      const legs = new T.Mesh(frame, wood), seat = new T.Mesh(cushion, pad);
      legs.name = 'frame';
      seat.name = 'cushion';
      seat.position.set(0, .474, -.038);
      mesh.add(legs, seat);
      mesh.traverse(part => {
        part.userData.chairId = chair.id;
        part.userData.tableId = table.id;
      });
      model.add(mesh);

      const round = table.shape === 'round';
      const distance = round ? Math.hypot(dx, dz) - .56 : .5;
      const px = dx - Math.sin(angle) * distance, pz = dz - Math.cos(angle) * distance;
      const r = round ? Math.min(.16, 1.5 / table.chairs.length) : .16;
      place(disk, brass, gold, px, .83, pz, r, .016, r);
      place(disk, solid, white, px, .845, pz, r * .9, .017, r * .9);
      place(box, solid, 0x975bc8, px, .868, pz, .105, .024, .216, angle);
      place(box, brass, gold, px, .884, pz, .11, .01, .038, angle);
    }
    finishBatches(model);
  }

  // Finish the cutaway with a floral hoop, columns and beaded pendant lights.
  place(box, solid, trim, 0, 4.52, rear, width, .16, .23);
  place(box, solid, trim, 0, .098, rear, width, .196, .12);
  const bays = width > 18 ? 5 : 3;
  for (let i = 0; i <= bays; i++) {
    const x = (i / bays - .5) * width;
    place(box, solid, trim, x, 2.3, rear + .07, .28, 4.6, .24);
    place(box, solid, trim, x, 4.26, rear + .07, .46, .22, .35);
    place(box, solid, trim, x, .28, rear + .07, .46, .56, .39);
    if (i && i < bays) {
      place(box, brass, gold, x, 2.5, rear + .273, .12, .71, .12);
      place(disk, lit, 0xfff1ce, x, 2.65, rear + .41, .16, .35, .16);
    }
  }
  for (const s of [-1, 1]) {
    topiary(s * (width / 2 - .95), rear + .88);
    place(box, solid, trim, s * width / 2, 4.52, 0, .23, .16, depth);
    place(box, solid, trim, s * width / 2, .087, 0, .13, .174, depth);
    place(disk, solid, white, s * 1.98, .57, rear + 1.76, .219, 1.14, .219);
    place(disk, brass, gold, s * 1.98, 1.15, rear + 1.76, .284, .066, .284);
    bouquet(s * 1.98, 1.32, rear + 1.76, .462);
    for (let i = 0; i < 4; i++) candle(s * (1.65 + i * .18), .02, rear + 2.2, .18 + i * .1);
    const cx = s * width * .282;
    place(disk, brass, gold, cx, 4.116, rear + 2.15, .021, .94, .021);
    for (const [r, y] of [[.55, 3.66], [.344, 3.44], [.171, 3.22]]) {
      place(disk, brass, gold, cx, y, rear + 2.15, r, .09, r);
      for (let i = 0; i < 22; i++) {
        const a = tau * i / 22;
        place(bud, lit, i % 3 ? 0xffecc2 : 0xfffcf4, cx + Math.sin(a) * r, y - .149,
          rear + 2.15 + Math.cos(a) * r, .082, .226, .082, a);
      }
    }
  }
  if (id === 'garden') {
    // A pleated valance follows each of the Palladian window arches.
    for (let i = 0; i < 150; i++) {
      const u = (i + .5) / 150;
      const sag = .7 * Math.abs(Math.sin(u * bays * Math.PI));
      place(disk, solid, white, (u - .5) * width, 4.51 - sag / 2, rear + .214, .118, sag + .154, .104);
    }
  }
  if (rustic) {
    for (const s of [-1, 1]) {
      place(box, solid, trim, s * width / 4, 4.9, rear + .26, width / 2 + .74, .25, .2, 0, -s * .167);
    }
    if (id === 'side-yard') {
      const stone = [0x89746b, 0x9c897c, 0x846b66, 0xb09885, 0xb08a74];
      place(box, solid, 0x483538, 0, 2.425, rear + .07, 4.46, 4.85, .16);
      for (let j = 0; j < 19; j++) {
        for (let i = 0; i < 8; i++) {
          place(box, solid, stone[Math.floor(random() * 5)], (i - 3.5) * .555, .13 + .255 * j,
            rear + .166, .542, .24, .05 + .043 * random());
        }
      }
      place(box, solid, 0x4a3227, 0, 2.06, rear + .19, 4.69, .22, .38);
      place(box, solid, 0x301e1c, 0, .91, rear + .19, 2.25, 1.82, .19);
      for (let i = -3; i <= 3; i++) candle(i * .265, .025, rear + .365, .53 + random() * .57);
    }
  }
  if (id === 'cellar') {
    for (let i = 0; i < 32; i++) {
      const u = (i + .5) / 32;
      const y = 4.45 - Math.sin(u * Math.PI) * .92;
      place(disk, solid, 0x3f3235, (u - .5) * width, y, rear + 3.05, .038, .11, .038);
      place(bud, lit, 0xffce74, (u - .5) * width, y - .14, rear + 3.05, .082, .127, .082);
    }
  }
  for (let i = 0; i <= 118; i++) {
    const u = i / 118;
    const y = 4.43 - Math.abs(Math.sin(u * Math.PI * bays)) * .61;
    place(bud, lit, 0xfff6c5, (u - .5) * width, y, rear + .455, .039, .055, .039);
  }
  for (const r of [1.48, 1.58]) place(ring, brass, gold, 0, 1.621, rear + .544, r, r, r);
  for (let i = -7; i <= 10; i++) {
    const a = .127 * i;
    bouquet(Math.sin(a) * 1.534, 1.62 + Math.cos(a) * 1.534, rear + .586,
      .186 + .089 * Math.cos(a * 6));
  }

  finishBatches(group);
  group.updateMatrixWorld(true);
}
