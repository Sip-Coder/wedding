// Sunset Gardens • venue pack B

// Shared model kit
// Coordinates are metres, Y up. Guests look toward -Z from the entrance.
// Static detail is batched per cutaway. Chairs stay separate raycast targets.
const TAU = 2 * Math.PI;
const SIDES = [-1, 1];
const GOLD = 0xc59651;
const IVORY = 0xfff9ee;
const IRON = 0x30242a;
const PLUM = 0x744592;

// Raycaster also traverses invisible children. In particular, hidden roof
// panels must not consume pointer hits when the host picks against the group.
function skipScenery() {}

function modelKit(T, name) {
  const group = new T.Group();
  group.name = name;
  const shapes = new Map();
  const materials = new Map();
  const sections = new Set([group]);
  const basic = new T.MeshBasicMaterial();
  const matte = new T.MeshStandardMaterial({ roughness: .78 });
  const metal = new T.MeshStandardMaterial({ roughness: .32, metalness: .28 });
  const styles = new Map();

  function shape(key, make) {
    if (!shapes.has(key)) shapes.set(key, make());
    return shapes.get(key);
  }

  function shade(base, color) {
    const key = base.id + '/' + color;
    if (!materials.has(key)) {
      const material = base.clone();
      material.color.set(color);
      styles.set(material, base);
      materials.set(key, material);
    }
    return materials.get(key);
  }
  const lit = color => shade(matte, color);
  const bright = color => shade(basic, color);
  const polished = color => shade(metal, color);

  function node(parent, label, x = 0, y = 0, z = 0, rotationY = 0) {
    const obj = new T.Group();
    obj.name = label;
    obj.position.set(x, y, z);
    obj.rotation.y = rotationY;
    parent.add(obj);
    return obj;
  }

  // Batch a movable table in its own coordinates so one transform moves
  // the linen, place settings, decorations, chairs and contact shadows.
  function movable(label, x, z) {
    const root = node(group, label, x, 0, z);
    sections.add(root);
    return root;
  }

  // Use the renderer's per-camera LOD pass. No dependency on the host's
  // animation loop, even when orbiting between plan view and the interior.
  function cut(parent, label, test) {
    const lod = new T.LOD();
    const local = new T.Vector3();
    const surface = new T.Group();
    surface.name = label;
    parent.add(lod);
    lod.addLevel(surface, 0);
    lod.update = camera => {
      lod.worldToLocal(local.setFromMatrixPosition(camera.matrixWorld));
      surface.visible = test(local.x, local.y, local.z);
    };
    sections.add(surface);
    return surface;
  }

  function add(parent, material, geometry, x = 0, y = 0, z = 0) {
    const obj = new T.Mesh(geometry, material.isMaterial ? material : lit(material));
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }

  function box(parent, material, x, y, z, w, h, d) {
    const mesh = add(parent, material, shape('box', () => new T.BoxGeometry()), x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  }

  function ball(parent, material, x, y, z, rx, ry = rx, rz = rx) {
    const mesh = add(parent, material, shape('ball', () => new T.SphereGeometry(1, 8, 5)), x, y, z);
    mesh.scale.set(rx, ry, rz);
    return mesh;
  }

  function cyl(parent, material, x, y, z, rt, h, rb = rt, sides = 12) {
    const r = Math.max(rt, rb);
    const key = ['cyl', rt / r, rb / r, sides].join('/');
    const geo = shape(key, () => new T.CylinderGeometry(rt / r, rb / r, 1, sides));
    const mesh = add(parent, material, geo, x, y, z);
    mesh.scale.set(r, h, r);
    return mesh;
  }

  const up = new T.Vector3(0, 1, 0);
  function span(parent, material, a, b, w, d, sides) {
    const delta = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const h = delta.length();
    const mesh = sides
      ? cyl(parent, material, 0, 0, 0, w, h, w, sides)
      : box(parent, material, 0, 0, 0, w, h, d);
    mesh.position.fromArray(a).addScaledVector(delta, .5);
    mesh.quaternion.setFromUnitVectors(up, delta.normalize());
    return mesh;
  }
  const rod = (p, m, a, b, r, sides = 6) => span(p, m, a, b, r, 0, sides);
  const beam = (p, m, a, b, w, d = w) => span(p, m, a, b, w, d, 0);

  function ring(parent, material, x, y, z, radius, tube) {
    const ratio = tube / radius;
    const geo = shape('ring' + ratio, () => new T.TorusGeometry(1, ratio, 5, 24));
    const mesh = add(parent, material, geo, x, y, z);
    mesh.scale.setScalar(radius);
    return mesh;
  }

  // A tiny radial alpha map gives soft contact shadows and pools of light
  // without a shadow renderer, image fetches or a DOM/canvas dependency.
  const pixels = new Uint8Array(64 * 64 * 4).fill(255);
  for (let i = 0; i < 4096; i++) {
    const d = Math.hypot(i % 64 - 31.5, Math.floor(i / 64) - 31.5) / 32;
    pixels[4 * i + 3] = Math.round(255 * Math.max(0, 1 - d * d) ** 3);
  }
  const fade = new T.DataTexture(pixels, 64, 64);
  fade.magFilter = T.LinearFilter;
  fade.minFilter = T.LinearFilter;
  fade.needsUpdate = true;
  const plane = new T.PlaneGeometry();
  const halo = new T.MeshBasicMaterial({
    map: fade, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    side: T.DoubleSide
  });
  halo.forceSinglePass = true;
  const contact = new T.MeshBasicMaterial({
    map: fade, transparent: true, depthWrite: false, color: 0x1d101b, opacity: .35,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  });
  function glow(p, x, y, z, diameter, opacity = .45, color = 0xffbb55) {
    const m = bright(color).color.clone().multiplyScalar(opacity ** 1.8);
    const mesh = add(p, shade(halo, m.getHex()), plane, x, y, z);
    mesh.scale.set(diameter, diameter, 1);
    return mesh;
  }
  function shadow(p, x, y, z, w, d, opacity = .35) {
    const key = 'shadow' + opacity;
    if (!materials.has(key)) {
      const mat = contact.clone();
      mat.opacity = opacity;
      materials.set(key, mat);
    }
    const mesh = add(p, materials.get(key), plane, x, y, z);
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.set(w, d, 1);
    return mesh;
  }

  // Index one solid model with per-vertex colours. Used for the several
  // pieces of a chair and for small runs of heterogeneous static detail.
  function combine(parts) {
    const vertices = [], normals = [], colors = [], indices = [];
    const v = new T.Vector3(), n = new T.Matrix3();
    for (const { geometry, matrix, color } of parts) {
      const { position, normal } = geometry.attributes;
      const base = vertices.length / 3;
      n.getNormalMatrix(matrix);
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(matrix);
        vertices.push(v.x, v.y, v.z);
        v.fromBufferAttribute(normal, i).applyNormalMatrix(n);
        normals.push(v.x, v.y, v.z);
        colors.push(color.r, color.g, color.b);
      }
      if (geometry.index) {
        for (const i of geometry.index.array) indices.push(base + i);
      } else {
        for (let i = 0; i < position.count; i++) indices.push(base + i);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    return geo;
  }

  function prototype(label, make) {
    return shape(label, () => {
      const root = new T.Group();
      make(root);
      root.updateMatrixWorld(true);
      const parts = [];
      root.traverse(obj => {
        if (obj.isMesh) parts.push({
          geometry: obj.geometry, matrix: obj.matrixWorld, color: obj.material.color
        });
      });
      return combine(parts);
    });
  }

  function batch(section) {
    const groups = new Map();
    const inverse = section.matrixWorld.clone().invert();
    const collect = obj => {
      if (sections.has(obj) || obj.isLOD || obj.userData.chairId) return;
      if (obj.isMesh) {
        const material = styles.get(obj.material) || obj.material;
        if (!groups.has(material)) groups.set(material, new Map());
        const runs = groups.get(material);
        if (!runs.has(obj.geometry)) runs.set(obj.geometry, []);
        runs.get(obj.geometry).push({
          geometry: obj.geometry,
          matrix: inverse.clone().multiply(obj.matrixWorld),
          color: material === obj.material ? null : obj.material.color
        });
        obj.removeFromParent();
      } else if (obj.isGroup) {
        for (const child of [...obj.children]) collect(child);
        if (!obj.children.length) obj.removeFromParent();
      }
    };
    for (const child of [...section.children]) collect(child);
    for (const [material, runs] of groups) {
      const singles = [];
      for (const [geometry, parts] of runs) {
        if (parts.length < 5 && parts[0].color && !material.map && !geometry.attributes.color) {
          singles.push(...parts);
          continue;
        }
        const mesh = new T.InstancedMesh(geometry, material, parts.length);
        parts.forEach(({matrix, color}, i) => {
          mesh.setMatrixAt(i, matrix);
          if (color) mesh.setColorAt(i, color);
        });
        mesh.raycast = skipScenery;
        section.add(mesh);
      }
      if (singles.length) {
        const colored = material.clone();
        colored.vertexColors = true;
        const mesh = new T.Mesh(combine(singles), colored);
        mesh.raycast = skipScenery;
        section.add(mesh);
      }
    }
  }

  function finish() {
    group.updateMatrixWorld(true);
    for (const section of sections) batch(section);
    const sun = new T.DirectionalLight(0xfff4de, 1.62);
    sun.position.set(-6, 9, 5);
    group.add(new T.HemisphereLight(0xfffaff, 0xffebe3, 1.62), sun);
    group.updateMatrixWorld(true);
  }

  function light(x, y, z, intensity, distance, color = 0xffd493) {
    const lamp = new T.PointLight(color, intensity, distance, 2);
    lamp.position.set(x, y, z);
    group.add(lamp);
  }

  const k = {
    T, group, node, movable, cut, add, box, ball, cyl, rod, beam, ring, glow, shadow, shape,
    lit, bright, polished, prototype, finish, light
  };
  k.flowers = (...args) => bouquet(k, ...args);
  k.tile = (...args) => tileFloor(k, ...args);
  return k;
}

// Surface finishes
// Deterministic texture coordinates keep the brick courses, wood grain and
// floor joints continuous across a wall without a draw call per stone.
function surfaceMap(k, kind) {
  const { T } = k;
  return k.shape('texture-' + kind, () => {
    const wood = kind === 'oak', stone = kind === 'stone', rug = kind === 'carpet';
    const N = wood || stone ? 512 : 256;
    const data = new Uint8ClampedArray(N * N * 4);
    // Make each finish once per venue. Colour variants share the same map.
    const base = wood || stone ? 153 : rug ? 88 : 207;
    let random = 87;
    const seed = (a, b) => {
      const t = Math.sin(a * 87.21 + b * 45.17 + 5.33) * 3521.36;
      return t - Math.floor(t);
    };
    for (let j = 0; j < N; j++) {
      const row = j >> 5;
      const offset = Math.floor(254 * seed(row, 0));
      for (let i = 0; i < N; i++) {
        const p = (j * N + i) * 4;
        const x = i, y = j;
        random = (1664525 * random + 1013904223) >>> 0;
        const noise = random / 4294967296 - .5;
        let value = 0, tone = 0;
        if (wood) {
          const course = x >> 5;
          const u = (y + Math.floor(256 * seed(course, 0))) & 511;
          const grain = x + Math.sin(u * .04) * .53 + Math.sin(y * .011 + x * .07) * 2;
          value = 31 * (seed(course, u >> 8) - .5) + noise * 10
            + 4 * Math.sin(grain * 2.4) + 6 * Math.sin(grain * .54);
          if (!(x % 32) || !(u % 256)) value -= 40;
          if (x % 32 === 1) value += 14;
        } else if (stone) {
          const q = (i + offset) & 511;
          const col = q >> 7;
          const split = 38 + Math.floor(53 * seed(col, row));
          const w = q % 128, v = j % 32;
          const rock = seed(2 * col + +(w >= split), row);
          tone = (rock - .5) * 16;
          value = tone * 4.5 + 26 * noise + 6 * Math.sin(w * .23 + Math.sin(v * .25))
            + 7 * Math.sin(v * .52 + .1 * w);
          if (v < 2 || w < 2 || (w >= split && w < split + 2)) value = -53;
          else if (v >= 29 || w === 2 || w === split + 2) value += 21;
          else if (v <= 4) value -= 28;
        } else if (rug) {
          value = noise * 32 + (x % 4 === 0 ? -7 : 1);
        } else {
          value = noise * 6 + (seed(i >> 6, j >> 6) - .5) * 13
            + 1.7 * Math.sin(i * .065 + j * .07 + Math.sin(i * .11));
          if (i % 64 < 1 || j % 64 < 1) value -= 31;
        }
        data[p] = base + value - tone;
        data[p + 1] = base + value;
        data[p + 2] = base + value + tone;
        data[p + 3] = 255;
      }
    }
    const map = new T.DataTexture(new Uint8Array(data.buffer), N, N);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.generateMipmaps = true;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.magFilter = T.LinearFilter;
    map.anisotropy = 4;
    map.needsUpdate = true;
    return { map, gray: new T.Color(base * 0x010101).r };
  });
}

function panel(k, parent, kind, tint, x, y, z, w, h, repeat, floor = false) {
  const material = k.shape(kind + tint, () => {
    const { map, gray } = surfaceMap(k, kind);
    const color = new k.T.Color(tint).multiplyScalar(1 / gray);
    const roughness = kind === 'stone' || kind === 'carpet' ? .96 : .48;
    return new k.T.MeshStandardMaterial({ map, color, roughness, vertexColors: true });
  });
  // Bake a little contact darkening at the base of the walls. Keep
  // inlaid tiles, the aisle and stair treads free of perimeter shading.
  const edges = !floor || h >= 12;
  const geo = new k.T.PlaneGeometry(w, h, edges ? 14 : 1, edges ? 12 : 1);
  const uv = geo.attributes.uv;
  const colors = [];
  for (let i = 0; i < uv.count; i++) {
    const edge = uv.getX(i) % 1 === 0 || uv.getY(i) % 1 === 0;
    const shade = edges && edge ? .58 : 1;
    colors.push(shade, shade, shade);
    uv.setXY(i, uv.getX(i) * w / repeat, uv.getY(i) * h / repeat);
  }
  geo.setAttribute('color', new k.T.Float32BufferAttribute(colors, 3));
  const mesh = k.add(parent, material, geo, x, y, z);
  if (floor) mesh.rotation.x = -Math.PI / 2;
  if (floor && y > 0) {
    material.polygonOffset = true;
    material.polygonOffsetUnits = -2;
  }
  return mesh;
}

function tileFloor(k, p, x, y, z, w, d, size, color) {
  return panel(k, p, 'tile', color, x, y, z, w, d, 4 * size, true);
}

function bouquet(k, parent, x, y, z, radius) {
  const { T, add, shape, prototype } = k;
  const flower = shape('petal', () => new T.IcosahedronGeometry(1, 0));
  const geo = prototype('bouquet', root => {
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, c = Math.cos(a), s = Math.sin(a);
      const r = Math.sqrt(i / 11);
      const leaf = add(root, i % 2 ? 0x547152 : 0x345441, flower, c * .65, .1, s * .65);
      leaf.scale.set(.63, .14, .26);
      leaf.rotation.set(0, -a, .28, 'YXZ');
      const color = [IVORY, 0xc19be6, 0x8856b5, 0xf7e3ff, IVORY][i % 5];
      const rose = add(root, color, flower, c * r * .79, .71 - r * r * .49, s * r * .79);
      rose.scale.set(.35, .34, .35);
      rose.rotation.y = a;
    }
  });
  const mat = shape('florals', () => new T.MeshStandardMaterial({vertexColors: true}));
  add(parent, mat, geo, x, y, z).scale.setScalar(radius);
}

// One shared, fully modelled geometry per chair design. +Z is the front.
// The white cushion takes the full tint of the independent seat material.
function chairGeometry(k, style) {
  const { T, add, prototype, box, rod, cyl, ball, beam } = k;
  return prototype('chair-' + style, p => {
    if (style === 'cover') {
      const skirt = new T.CylinderGeometry(.232, .263, .45, 40, 1, true);
      const pos = skirt.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const r = pos.getY(i) < 0 ? 1 + .038 * Math.sin(i * Math.PI / 2) : 1;
        pos.setXYZ(i, pos.getX(i) * r, pos.getY(i), pos.getZ(i) * r * .95);
      }
      skirt.computeVertexNormals();
      add(p, IVORY, skirt, 0, .23, 0);
      cyl(p, 0xffffff, 0, .447, 0, .225, .059, .237, 20);
      const outline = new T.Shape();
      outline.moveTo(-.207, .17);
      outline.lineTo(.207, .17);
      outline.lineTo(.207, .752);
      outline.absarc(0, .752, .207, 0, Math.PI);
      outline.closePath();
      const back = new T.ExtrudeGeometry(outline, {
        depth: .055, bevelSize: .019, bevelThickness: .022, bevelSegments: 2, curveSegments: 8
      });
      add(p, 0xffffff, back, 0, 0, -.224);
      box(p, 0xd9bc8b, 0, .638, -.197, .456, .101, .108);
      for (const s of SIDES) {
        const loop = ball(p, 0xd4b27b, s * .058, .644, -.267, .074, .046, .035);
        loop.rotation.z = s * .46;
        beam(p, 0xc29d69, [0, .639, -.264], [s * .082, .498, -.267], .038, .014);
      }
      ball(p, 0xe9c589, 0, .634, -.299, .036);
      return;
    }
    const gold = style === 'chiavari';
    const frame = gold ? 0xe2b569 : style === 'walnut' ? 0x603727 : 0x965830;
    const rail = gold ? 0xffda86 : style === 'walnut' ? 0x79452a : 0xaa683b;
    for (const s of SIDES) {
      const x = s * .189;
      rod(p, frame, [x * 1.08, 0, .212], [x, .44, .171], .019);
      rod(p, frame, [x * 1.08, 0, -.217], [x, .456, -.161], .02);
      rod(p, frame, [x, .425, -.163], [x * 1.13, .93, -.24], .019);
      rod(p, rail, [x, .221, -.19], [x, .221, .2], .012);
      if (gold) {
        rod(p, rail, [x, .142, -.196], [x, .142, .2], .011);
        for (const y of [.61, .86]) cyl(p, rail, s * (.165 + y * .054), y, -.095 - y * .155, .026, .034, .026, 6);
      } else {
        beam(p, rail, [x, .48, -.185], [-x, .852, -.22], .038, .018);
      }
    }
    if (gold) {
      for (const y of [.61, .835, .91]) rod(p, rail, [-.21, y, -.09 - y * .16], [.21, y, -.09 - y * .16], .016);
      for (let j = -2; j <= 2; j++) rod(p, frame, [j * .065, .61, -.187], [j * .065, .84, -.23], .012);
      box(p, frame, 0, .403, 0, .429, .052, .409);
      box(p, 0xffffff, 0, .46, .025, .436, .081, .403);
    } else {
      // Curved crest rail, bowed in plan as on the photographed bistro chairs.
      const railMesh = add(p, frame, new T.BoxGeometry(.488, .069, .042, 10), 0, .898, -.273);
      const pos = railMesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) + pos.getX(i) ** 2 * .75);
      railMesh.geometry.computeVertexNormals();
      cyl(p, frame, 0, .41, .011, .234, .053, .223, 16);
      cyl(p, 0xffffff, 0, .46, .011, .22, .06, .23, 20);
    }
  });
}

function placeChair(k, parent, table, style, x, z, rotation) {
  const seatNumber = table.chairs.length + 1;
  const id = table.id + '-c' + seatNumber;
  const material = new k.T.MeshStandardMaterial({ vertexColors: true, roughness: .64 });
  material.name = 'seat';
  const mesh = k.add(parent, material, chairGeometry(k, style), x, 0, z);
  mesh.name = id;
  mesh.rotation.y = rotation;
  Object.assign(mesh.userData, { chairId: id, tableId: table.id, seatNumber, isSeat: true });
  table.chairs.push({ id, seatNumber, x: parent.position.x + x, z: parent.position.z + z, mesh });
  k.shadow(parent, x, .012, z, .97, .97, .45);
}

// The waved hem is modelled into the fabric rather than printed onto a cone.
function linen(k, parent, radius) {
  const geo = k.shape('linen' + radius, () => {
    const g = new k.T.CylinderGeometry(radius, radius + .048, .72, 144, 3, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const hem = .5 - p.getY(i) / .72;
      const fold = Math.cos(a * 32) + .45 * Math.sin(a * 17);
      const r = radius + hem * (.049 + .029 * fold);
      p.setXYZ(i, Math.sin(a) * r, p.getY(i) + .009 * fold * hem, Math.cos(a) * r);
    }
    g.computeVertexNormals();
    return g;
  });
  k.add(parent, 0xfffcff, geo, 0, .39, 0);
  k.cyl(parent, 0xffffff, 0, .745, 0, radius + .004, .04, radius + .01, 48);
}

function placeSetting(k, parent, x, z, angle, scale = 1) {
  const { T, shape, prototype, cyl, box, add } = k;
  const geo = prototype('setting', p => {
    cyl(p, GOLD, 0, .007, 0, .151, .014, .144, 20);
    cyl(p, 0xffffff, 0, .018, 0, .134, .018, .106, 20);
    box(p, PLUM, 0, .037, 0, .087, .021, .203);
    box(p, 0xeac680, 0, .05, .018, .096, .012, .019);
    for (const s of SIDES) {
      box(p, 0xc8bbb5, .173 * s, .009, 0, .015, .012, .189);
    }
    // Stemmed glass with a fine silver rim.
    cyl(p, 0xc8dce0, .131, .046, -.145, .005, .09, .007, 5);
    cyl(p, 0xd9e5e1, .131, .112, -.145, .034, .074, .022, 8);
  });
  const material = shape('porcelain', () => new T.MeshStandardMaterial({ vertexColors: true }));
  const setting = add(parent, material, geo, x, .766, z);
  setting.rotation.y = angle;
  setting.scale.setScalar(scale);
}

function candle(k, p, x, z, h) {
  const { cyl, ball, bright, glow, shape, T } = k;
  const glass = shape('glass', () => new T.MeshStandardMaterial({
    color: 0xd2e7ed, transparent: true, opacity: .38, roughness: .14, depthWrite: false
  }));
  cyl(p, glass, x, .77 + h / 2, z, .061, h);
  cyl(p, 0xfff4d9, x, .733 + h, z, .05, .038);
  ball(p, bright(0xffe2a1), x, .788 + h, z, .017, .037, .017);
  glow(p, x, .798 + h, z, .42, .69);
}

function addTable(k, room, type, x, z, seats, index = room.tables.length) {
  const round = type === 'round', couple = type === 'sweetheart';
  const id = room.id + '-' + (couple ? type : 't' + index);
  const radius = .762;
  const width = couple ? 1.86 : 4.18, depth = couple ? .8 : 1;
  const label = couple ? 'Sweetheart Table' : (round ? 'Table ' : 'Farm Table ') + index;
  const table = {
    id, label, number: couple ? undefined : index, shape: round ? 'round' : 'rect', x, z, rotation: 0,
    ...(round ? { radius } : { width, depth }), chairs: []
  };
  room.tables.push(table);
  const style = { sunset: 'wood', cellar: 'walnut', 'side-yard': 'chiavari' }[room.id];
  const p = couple ? k.node(k.group, label, x, 0, z) : k.movable(label, x, z);
  const { box, cyl, beam, flowers, shadow } = k;
  if (!couple) {
    table.moveTo = (nextX, nextZ) => {
      table.x = nextX;
      table.z = nextZ;
      p.position.set(nextX, 0, nextZ);
      for (const chair of table.chairs) {
        chair.x = nextX + chair.mesh.position.x;
        chair.z = nextZ + chair.mesh.position.z;
      }
      p.updateMatrixWorld(true);
    };
  }

  if (round) {
    linen(k, p, radius);
    shadow(p, 0, .009, 0, 3.3, 3.3, .53);
    for (let j = 0; j < seats; j++) {
      const a = TAU * j / seats + Math.PI / 8;
      const u = Math.sin(a), v = Math.cos(a);
      placeChair(k, p, table, style, 1.046 * u, 1.046 * v, a + Math.PI);
      placeSetting(k, p, u * .555, v * .555, a, Math.min(1, 9 / seats));
    }
    if (style === 'chiavari' && index % 2 === 1) {
      for (const s of SIDES) {
        beam(p, GOLD, [s * .12, .77, -.1], [s * .12, 1.4, -.1], .015);
        beam(p, GOLD, [s * .12, .77, .1], [s * .12, 1.4, .1], .015);
      }
      cyl(p, GOLD, 0, 1.395, 0, .19, .024);
      flowers(p, 0, 1.414, 0, .346);
    } else {
      flowers(p, 0, .795, -.081, .19);
    }
    candle(k, p, .119, .121, .263);
    candle(k, p, -.08, .157, .175);
    candle(k, p, -.205, .041, .315);
    return;
  }

  shadow(p, 0, .01, 0, width * 1.52, depth * 2.64, .53);
  if (couple) {
    box(p, 0xfffcff, 0, .399, 0, width, .73, depth);
    for (const s of SIDES) {
      for (let i = -12; i <= 12; i++) cyl(p, 0xfffcff, i * .074, .389, s * .383, .035, .702, .053, 8);
    }
  } else {
    for (let j = -2; j <= 2; j++) {
      box(p, [0x955735, 0xad7040, 0x8b4d2a][Math.abs(j)], 0, .728, j * .2, width, .072, .198);
    }
    for (const s of SIDES) {
      for (const t of SIDES) {
        beam(p, 0x744326, [s * 1.46, .04, t * .43], [s * 1.46, .693, -t * .42], .093);
      }
    }
    box(p, 0x754527, 0, .255, 0, 3.36, .085, .084);
  }
  box(p, 0xc6a4d7, 0, .768, couple ? .212 : 0, width, .006, .292);
  for (const s of SIDES) {
    box(p, 0xc6a4d7, s * (width / 2 + .008), .466, couple ? .212 : 0, .016, .606, .292);
    if (couple && s > 0) continue;
    const count = couple ? 2 : s < 0 ? Math.ceil(seats / 2) : Math.floor(seats / 2);
    for (let j = 0; j < count; j++) {
      const u = (j - (count - 1) / 2) * (couple ? .79 : 4.11 / count);
      placeChair(k, p, table, style, u, s * (depth / 2 + .28), s > 0 ? Math.PI : 0);
      placeSetting(k, p, u, s * (depth / 2 - .2), s > 0 ? 0 : Math.PI);
    }
  }
  for (let i = couple ? -1 : -2; i <= (couple ? 1 : 2); i++) {
    flowers(p, i * (couple ? .25 : .77), .794, couple ? .286 : 0, couple ? .214 : .15);
  }
  for (const s of SIDES) {
    candle(k, p, s * (width / 2 - .226), couple ? .24 : 0, .256);
    if (!couple) candle(k, p, s * .446, 0, .187);
  }
}

// Bars
function addBar(k, parent, tavern) {
  const { box, cyl, rod, bright, glow, shadow } = k;
  const wood = tavern ? 0x41241c : 0x2e2122;
  const panel = tavern ? 0x613b29 : 0x443030;
  const edge = tavern ? 0x281615 : 0x211819;
  const brass = 0xc3995c;
  const stone = tavern ? 0x342525 : 0x252326;
  const lamp = bright(0xffefbc);
  const bottleColors = [0x415043, 0x803d27, 0x293b36, 0x55302f, 0x987c49];

  function bottle(x, y, z, n) {
    const color = bottleColors[n % bottleColors.length];
    const h = .15 + .025 * (n % 3);
    cyl(parent, color, x, y + h / 2, z, .038, h, .04, 8);
    cyl(parent, color, x, y + h + .02, z, .015, .04, .038, 8);
    cyl(parent, color, x, y + h + .08, z, .015, .08, .015, 8);
    cyl(parent, n % 2 ? brass : 0x752c29, x, y + h + .119, z, .017, .032, .017, 8);
    box(parent, n % 3 ? 0xeee2bc : 0xa5694e, x, y + h * .52, z + .038, .062, .08, .005);
  }

  // The Cellar has a gallery of individual framed mirrors. The tavern's
  // mirrors are recessed into a continuous corniced cabinet.
  box(parent, wood, 0, .47, .25, 6.56, .94, .48);
  box(parent, stone, 0, .97, .27, 6.64, .06, .54);
  const bays = tavern ? 3 : 6;
  const pitch = 6.36 / bays;
  const width = pitch - .24;
  const height = tavern ? 1.94 : 1.18;
  const mid = tavern ? 2.02 : 1.89;
  if (tavern) {
    box(parent, edge, 0, 2.07, .05, 6.55, 2.15, .1);
    box(parent, wood, 0, 3.11, .24, 6.61, .22, .48);
    box(parent, edge, 0, 3.26, .28, 6.77, .09, .56);
    box(parent, brass, 0, 3.02, .245, 6.64, .022, .49);
    for (let i = 0; i <= bays; i++) {
      const x = (i - bays / 2) * pitch;
      box(parent, panel, x, 2, .23, .17, 2.02, .4);
      box(parent, wood, x, 2, .435, .095, 1.83, .035);
      for (const y of [1.08, 2.92]) box(parent, wood, x, y, .25, .23, .16, .5);
    }
  }
  for (let i = 0; i < bays; i++) {
    const x = (i - (bays - 1) / 2) * pitch;
    box(parent, edge, x, mid, .088, width, height, .14);
    box(parent, brass, x, mid, .16, width - .093, height - .093, .012);
    box(parent, 0x9baba9, x, mid, .17, width - .12, height - .12, .012);
    box(parent, 0xd7ded5, x, mid + height * .22, .18, width - .12, height * .42, .01);
    box(parent, 0x788689, x - width * .19, mid, .19, .026, height - .12, .01);
    for (let j = 0; j < 3; j++) bottle(x - width * .3 + j * .1, 1, .34, 3 * i + j);
    if (tavern) {
      for (const y of [1.59, 2.18]) {
        box(parent, wood, x, y - .027, .326, width + .08, .054, .262);
        box(parent, brass, x, y - .026, .46, width + .08, .012, .012);
        for (let j = 0; j < 9; j++) {
          bottle(x + (j - 4) * .18, y, .32, i + j + (y > 2 ? 3 : 0));
        }
      }
    }
    for (let j = 0; j < 4; j++) {
      cyl(parent, 0xd7e0df, x + .015 + j * .09, 1.065, .44, .035, .13, .031, 8);
    }
  }

  // Recessed panels, overhanging bartop and continuous brass foot rail.
  shadow(parent, 0, .009, 1.39, 7.65, 1.58, .48);
  box(parent, edge, 0, .51, 1.38, 6.48, 1.02, .48);
  box(parent, wood, 0, .53, 1.39, 6.55, .87, .51);
  for (let i = -3; i <= 3; i++) {
    const x = i * .92;
    box(parent, panel, x, .54, 1.65, .844, .71, .025);
    box(parent, wood, x, .54, 1.666, .791, .657, .022);
    box(parent, brass, x, .18, 1.746, .036, .036, .2);
  }
  rod(parent, brass, [-3.21, .18, 1.84], [3.21, .18, 1.84], .025, 10);
  box(parent, brass, 0, .994, 1.36, 6.67, .026, .65);
  box(parent, stone, 0, 1.043, 1.36, 6.75, .074, .68);
  for (const x of [-2.98, 2.98]) {
    cyl(parent, brass, x, 1.101, 1.39, .079, .042);
    cyl(parent, lamp, x, 1.186, 1.39, .064, .13);
    glow(parent, x, 1.225, 1.39, .58, .36);
  }
  if (tavern) {
    // Twin taps above a recessed drip tray.
    box(parent, 0x908376, -1.8, 1.09, 1.285, .48, .02, .32);
    cyl(parent, brass, -1.8, 1.284, 1.39, .042, .37);
    rod(parent, brass, [-2, 1.47, 1.39], [-1.6, 1.47, 1.39], .042);
    for (const x of [-1.92, -1.68]) {
      rod(parent, brass, [x, 1.47, 1.39], [x, 1.445, 1.245], .023);
      cyl(parent, edge, x, 1.51, 1.25, .026, .203, .012);
    }
    box(parent, edge, 0, 3.35, .82, 6.59, .095, 1.62);
    for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) {
      cyl(parent, edge, x, 2.94, 1.34, .012, .74);
      cyl(parent, brass, x, 2.53, 1.34, .043, .16, .185);
      cyl(parent, lamp, x, 2.443, 1.34, .161, .018);
      glow(parent, x, 2.4, 1.34, .84, .36);
    }
  }
}

// Indoor wedding chapel
function addChapel(k) {
  const { T, group, node, cut, add, box, ball, cyl, beam, rod, ring, tile,
    glow, shadow, bright, flowers } = k;
  const chapel = node(group, 'Indoor wedding chapel', 10.1);
  k.light(10.1, 3.16, -4.523, 4.8, 6, 0xfff7e3);
  const plaster = 0xfff3e1, moulding = 0xfffbf2, stone = 0xead6ba;
  const oak = 0x915328, iron = 0x372729, brass = 0xb48148;
  const lamp = bright(0xfff0c0);
  const sides = [-1, 1];
  tile(chapel, 0, 0, 0, 7.8, 13, .56, 0xe2c8aa);
  tile(chapel, 0, .008, 1.45, 1.68, 10.08, .56, 0x99674f);
  for (const s of sides) box(chapel, brass, .844 * s, .007, 1.45, .015, .009, 10.08);

  // Real recessed openings with a curved soffit, used for the niches and fanlights.
  function spandrel(parent, width, rise, height, depth, spring, inset, color) {
    const r = width / 2;
    const arch = new T.Shape();
    arch.moveTo(-r, height);
    arch.lineTo(-r, 0);
    arch.absellipse(0, 0, r, rise, Math.PI, 0, true);
    arch.lineTo(r, height);
    arch.closePath();
    add(parent, color, new T.ExtrudeGeometry(arch, {
      depth, bevelEnabled: false, curveSegments: 10
    }), 0, spring, inset);
  }

  function taper(parent, x, y, z) {
    cyl(parent, brass, x, y, z, .076, .036, .042);
    cyl(parent, moulding, x, y + .082, z, .041, .14);
    ball(parent, lamp, x, y + .19, z, .027, .056, .027);
    glow(parent, x, y + .19, z, .44, .65);
  }

  // Splayed feet and scrolling arms like the iron floor candlesticks in the alcoves.
  function stand(parent, x, y, z, h) {
    cyl(parent, iron, x, y + h / 2 + .075, z, .018, h - .15);
    for (let i = 0; i < 3; i++) {
      const leg = node(parent, 'Scroll foot', x, y, z, i * Math.PI * 2 / 3);
      rod(leg, iron, [0, .26, 0], [.14, .022, 0], .012);
      ring(leg, iron, .18, .052, 0, .043, .01);
    }
    ball(parent, brass, x, y + h - .18, z, .038, .068, .038);
    taper(parent, x, y + h, z);
    shadow(parent, x, y + .012, z, .64, .42);
  }

  for (const s of sides) {
    const side = cut(chapel, 'Chapel side wall', (x, y) => y < 4 || (s * x < 3.9 && (s > 0 || y < 10)));
    const wall = node(side, 'Arcade', 3.9 * s, 0, 0, -s * Math.PI / 2);
    const bays = [[-3.8, 1.1, 1.89], [-1.95, 1.7, 1.97], [1.1, 2.9, 1.96], [4.45, 1.8, 2.65]];
    let start = -6.5;
    for (const [z, w, spring] of bays) {
      const end = z - w / 2;
      box(wall, plaster, s * (end + start) / 2, 2.25, .12, end - start, 4.5, .24);
      box(wall, stone, s * (end + start) / 2, .083, .25, end - start, .166, .04);
      start = z + w / 2;
      const bay = node(wall, 'Recess', s * z);
      if (s < 0 && z === 4.45) {
        box(bay, plaster, 0, 3.575, .12, w, 1.85, .24);
        for (const edge of sides) {
          box(bay, moulding, edge * .957, 1.325, .257, .114, 2.65, .048);
          box(bay, stone, edge * .922, 1.325, .285, .022, 2.65, .014);
        }
        box(bay, moulding, 0, 2.72, .26, 2.06, .14, .06);
        box(bay, stone, 0, 2.812, .274, 2.16, .044, .095);
        continue;
      }
      const rise = w * .37;
      box(bay, 0xecd7c0, 0, 2.25, .022, w, 4.5, .044);
      spandrel(bay, w, rise, 4.5 - spring, .20, spring, .04, plaster);
      cyl(bay, lamp, 0, spring + rise - .03, .136, .06, .02);
      glow(bay, 0, spring + rise - .15, .18, 1.15, .53);
      if (w > 2) {
        stand(bay, -.35, 0, .26, 1.34);
        stand(bay, .23, 0, .24, 1.08);
      } else {
        box(bay, iron, 0, 1.42, .07, .078, .52, .05);
        for (const edge of sides) {
          ring(bay, iron, edge * .065, 1.45, .115, .068, .011);
          rod(bay, iron, [0, 1.31, .105], [edge * .124, 1.55, .165], .012);
          taper(bay, edge * .124, 1.55, .165);
        }
      }
    }
    box(wall, plaster, s * (6.5 + start) / 2, 2.25, .12, 6.5 - start, 4.5, .24);
    box(wall, moulding, 0, 4.37, .248, 13, .14, .083);
    box(wall, stone, 0, 4.454, .269, 13, .04, .106);
  }

  const entry = cut(chapel, 'Chapel entrance', (x, y, z) => z < 6.5);
  box(entry, plaster, 0, 2.25, 6.5, 7.8, 4.5, .1);
  for (const s of sides) {
    box(entry, oak, s * .493, 1.23, 6.41, .978, 2.46, .095);
    for (const y of [.61, 1.82]) {
      box(entry, 0x6a402d, s * .493, y, 6.354, .78, .99, .026);
      box(entry, oak, s * .493, y, 6.334, .695, .91, .024);
    }
    ball(entry, brass, s * .117, 1.08, 6.292, .055);
  }

  const roof = cut(chapel, 'Vault and king-post trusses', (x, y) => y < 4 && x > -3.9);
  for (const s of sides) {
    beam(roof, plaster, [s * 3.9, 4.47, 0], [0, 5.94, 0], .14, 13.05);
    const gable = new T.Shape();
    gable.moveTo(-3.9, 4.48);
    gable.lineTo(3.9, 4.48);
    gable.lineTo(0, 5.95);
    gable.closePath();
    add(roof, plaster, new T.ShapeGeometry(gable), 0, 0, s * 6.46).rotation.y = s > 0 ? Math.PI : 0;
  }
  for (const z of [-2.26, 1.03, 4.32]) {
    const frame = node(roof, 'Pegged timber frame', 0, 0, z);
    box(frame, oak, 0, 4.14, 0, 7.5, .197, .195);
    box(frame, oak, 0, 4.96, 0, .19, 1.56, .19);
    box(frame, iron, 0, 4.18, 0, .76, .297, .207);
    for (const s of sides) {
      beam(frame, oak, [s * 3.71, 4.29, 0], [0, 5.72, 0], .204, .197);
      beam(frame, oak, [0, 4.17, 0], [s * 1.52, 5.12, 0], .177, .174);
      box(frame, iron, s * 3.575, 4.25, 0, .3, .43, .213);
      beam(frame, iron, [s * .976, 4.78, 0], [s * 1.2, 4.92, 0], .193, .19);
      for (const x of [.25, 3.545]) ball(frame, brass, s * x, 4.15, 0, .032, .032, .12);
      cyl(frame, lamp, s * 2.73, 4.02, 0, .064, .044);
      glow(frame, s * 2.73, 4, 0, .9);
    }
  }

  // Four picture windows bend around the dais, with arched clerestories above.
  const bay = cut(chapel, 'Altar bay', (x, y, z) => z > -6.5);
  const sky = bright(0xdaeff6);
  box(bay, sky, 0, 2.23, -7, 7.8, 4.46, .04);
  box(bay, plaster, 0, 4.48, -6.16, 7.8, .064, 1.7);
  for (const s of sides) {
    box(bay, plaster, 3.78 * s, 2.23, -6.75, .2, 4.46, .5);
    for (const [x1, z1, x2, z2] of [[.77, -6.33, 2.19, -6.33], [2.19, -6.33, 3.68, -5.54]]) {
      const w = Math.hypot(x2 - x1, z2 - z1);
      const win = node(bay, 'Garden window', s * (x1 + x2) / 2, 0, (z1 + z2) / 2,
        -s * Math.atan2(z2 - z1, x2 - x1));
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * w * .35 - (x1 > 1 ? s * .25 : 0);
        const h = 2.6 + .87 * Math.sin(5 * i + x1 * 3 + s);
        const z = -.42 + .11 * Math.cos(i + s);
        cyl(win, 0x83694d, x, h / 2, z, .032, h, .067);
        ball(win, 0x81af78, x, h, z, .48, 1.06, .19);
        ball(win, 0xb9ce79, x - .08, h + .37, z + .08, .41, .73, .15);
        ball(win, 0x4b8762, x, 1.03, z + .16, .52, .66, .21);
      }
      box(win, plaster, 0, .395, 0, w, .79, .2);
      box(win, plaster, 0, 2.84, 0, w, .26, .2);
      glow(win, 0, 2.71, .158, 3.32, .028, 0xffffeb);
      spandrel(win, w, .46, .8, .2, 3.7, -.1, plaster);
      for (const edge of sides) box(win, moulding, edge * (w / 2 - .044), 2.52, 0, .098, 3.96, .245);
      for (const y of [.79, 2.71, 2.98]) box(win, moulding, 0, y, .043, w, .064, .276);
    }
  }

  // Recessed centre pier with a dark iron trefoil grille.
  box(bay, plaster, 0, 2.24, -6.32, 1.55, 4.48, .31);
  box(bay, stone, 0, 2.47, -6.14, 1.13, 3.19, .08);
  box(bay, moulding, 0, 2.46, -6.092, 1.02, 3.07, .06);
  box(bay, iron, 0, 3.11, -6.015, .042, 1.23, .04);
  box(bay, iron, 0, 2.51, -6.015, .802, .045, .04);
  ring(bay, iron, 0, 3.65, -6.015, .199, .031);
  for (const s of sides) {
    box(bay, iron, s * .38, 2.986, -6.015, .04, .94, .04);
    ring(bay, iron, s * .215, 3.45, -6.015, .166, .026);
    for (const y of [2.66, 2.92, 3.18]) {
      rod(bay, iron, [0, y - .065, -6.015], [s * .225, y + .091, -6.015], .016);
      ring(bay, iron, s * .209, y + .023, -6.015, .071, .015);
    }
  }

  const dais = node(chapel, 'Two-step altar');
  box(dais, 0x8e5c45, 0, .15, -4.767, 7.34, .3, 1.716);
  const apron = new T.Shape();
  apron.moveTo(-3.58, 5.625);
  apron.lineTo(3.58, 5.625);
  apron.lineTo(2.19, 6.33);
  apron.lineTo(-2.19, 6.33);
  apron.closePath();
  add(dais, 0xad7f61, new T.ExtrudeGeometry(apron, {
    depth: .303, bevelEnabled: false
  })).rotation.x = -Math.PI / 2;
  tile(dais, 0, .303, -4.767, 7.34, 1.716, .57, 0xad7f61);
  box(dais, brass, 0, .29, -3.906, 7.34, .026, .023);
  box(dais, 0x795441, 0, .075, -3.65, 3.57, .15, .514);
  tile(dais, 0, .154, -3.65, 3.57, .514, .57, 0xaf8267);
  box(dais, brass, 0, .137, -3.39, 3.57, .024, .02);
  for (const s of sides) {
    stand(dais, s * 2.69, .303, -4.83, 1.24);
    glow(dais, s * 2.27, .31, -5.34, 2.43, .16, 0xffebc2).rotation.x = -Math.PI / 2;
    box(dais, oak, s * .982, 1.492, -4.98, .09, 2.38, .09);
    shadow(dais, s * .982, .317, -4.98, .85, .47);
  }
  box(dais, oak, 0, 2.68, -4.98, 2.14, .095, .095);
  // A gathered silk swag falls past the top rail to pool at the left foot.
  for (let i = 0; i < 3; i++) {
    const fold = new T.CatmullRomCurve3([
      [-1.13 + i * .088, .36, -4.82], [-.95, 1.37, -4.88], [-1, 2.57, -4.87],
      [-.74, 2.68, -4.87], [0, 2.39 + i * .07, -4.84], [.75, 2.54 + i * .06, -4.87],
      [1, 2.71, -4.98], [1.06, 2.35, -5.03]
    ].map(v => new T.Vector3(...v)));
    add(dais, i === 1 ? 0xefe2ce : moulding, new T.TubeGeometry(fold, 30, .058, 6), 0, 0, 0);
  }
  for (const [x, y, r] of [[-.91, 2.65, .29], [-.59, 2.71, .18], [-.36, 2.68, .106],
    [-1.05, 2.37, .207], [-.962, 2.12, .139], [.976, 1.35, .219], [1.067, 1.103, .153],
    [.99, .917, .096]]) {
    const spray = node(dais, 'Floral spray', x, y, -4.87);
    spray.rotation.set(1.38, 0, x * y, 'ZXY');
    flowers(spray, 0, 0, 0, r);
  }
}

// Drapery, garden windows and lighting
function cake(k, x, z) {
  const p = k.node(k.group, 'Cake table', x, 0, z);
  linen(k, p, .52);
  k.shadow(p, 0, .012, 0, 2.5, 2.3, .55);
  k.cyl(p, GOLD, 0, .795, 0, .292, .052, .24, 28);
  for (let i = 0; i < 3; i++) {
    const r = .228 - i * .052;
    k.cyl(p, IVORY, 0, .909 + i * .171, 0, r, .176, r, 32);
    k.cyl(p, GOLD, 0, .84 + i * .171, 0, r + .003, .019, r + .003, 32);
    k.flowers(p, r * .68, .94 + i * .171, r * .7, .051);
  }
  k.flowers(p, 0, 1.345, 0, .103);
}

// A pleated width of fabric that can be gathered to one side at sash height.
function drape(k, p, x, z, w, h, color, gather = 0) {
  const steps = Math.ceil(w * 30);
  const g = new k.T.PlaneGeometry(w, h, steps, 16);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / w;
    const v = .5 - pos.getY(i) / h;
    const tie = Math.max(0, 1 - Math.abs(v - .67) * (v > .67 ? 2 : 1.47));
    const pinch = gather * tie * tie;
    const ripple = Math.cos(TAU * u * Math.round(w * 5.1));
    pos.setXYZ(i, w * (u * (1 - Math.abs(pinch)) + pinch * .51),
      pos.getY(i) + .019 * v * ripple, .042 * ripple + .19 * tie * Math.abs(gather));
  }
  g.computeVertexNormals();
  k.add(p, color, g, x, h / 2 + .03, z);
}

// The swag is a shallow catenary with scalloped, layered gold folds.
function valance(k, p, x, y, z, w) {
  const g = new k.T.PlaneGeometry(w, 1, 32, 20);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2 / w, v = .5 - pos.getY(i);
    const sag = .113 + .336 * Math.sqrt(Math.max(0, 1 - u * u));
    pos.setY(i, -v * sag);
    pos.setZ(i, .055 * Math.cos(v * 24) + sag * .32);
  }
  g.computeVertexNormals();
  k.add(p, 0xf3d49c, g, x, y, z);
}

function festoon(k, p, a, b, sag, count, edison = false) {
  const { rod, cyl, add, shape, T, bright, glow } = k;
  const bulb = shape('bulb', () => new T.IcosahedronGeometry(1, 0));
  let last = a;
  for (let j = 1; j <= count; j++) {
    const t = j / count;
    const [x, y, z] = a.map((v, i) => v + (b[i] - v) * t - (i === 1 ? 4 * sag * t * (1 - t) : 0));
    rod(p, edison ? IRON : 0xc8a675, last, [x, y, z], edison ? .008 : .004, 4);
    const r = edison ? .04 : .02;
    if (edison) cyl(p, IRON, x, y - .045, z, .022, .097, .022, 6);
    const drop = edison ? .134 : .025;
    add(p, bright(0xffe6a7), bulb, x, y - drop, z).scale.set(r, r * 1.41, r);
    glow(p, x, y - drop, z, r * 12, .54);
    last = [x, y, z];
  }
}

function lantern(k, p, x, y, z) {
  k.box(p, IRON, x, y, z, .113, .382, .093);
  k.cyl(p, k.bright(0xffe8b4), x, y + .098, z + .101, .077, .263, .064, 8);
  for (const t of SIDES) k.cyl(p, GOLD, x, y + .098 + t * .138, z + .101, .084, .023, .084, 8);
  k.glow(p, x, y + .16, z + .188, 1.22, .36);
}

function doors(k, parent, x, z, color, width = 1.9) {
  const p = k.node(parent, 'Double doors', x, 0, z);
  for (const s of SIDES) {
    k.box(p, color, s * width / 4, 1.194, 0, width / 2 - .015, 2.388, .143);
    k.box(p, 0x452a20, s * (width / 2 + .042), 1.23, .064, .092, 2.46, .14);
    for (const h of [.59, 1.736]) {
      k.box(p, 0x452a20, s * width / 4, h, .073, width / 2 - .212, .92, .021);
      k.box(p, color, s * width / 4, h, .094, width / 2 - .255, .86, .027);
    }
    k.box(p, GOLD, s * .135, 1.08, .143, .049, .348, .055);
  }
  k.box(p, 0x452a20, 0, 2.45, .087, width + .26, .115, .15);
}

function garden(k, p, w) {
  const { box, bright, rod, ball, shadow } = k;
  box(p, bright(0xe0f6ff), 0, 1.95, -1.411, w, 3.9, .043);
  box(p, 0x657f44, 0, 0, -.74, w, .066, 1.436);
  for (let j = 0; j < 15; j++) {
    const x = (j - 7) * (w - 1.3) / 14;
    const h = 1.45 + Math.sin(j * 4.77) * .82;
    const z = -1.06 + (j % 2) * .31;
    if (j % 3 === 0) {
      rod(p, 0x655236, [x, .01, z], [x - .35, 2.9, z], .077);
      ball(p, 0x87ac58, x, 3.28, z, .887, .72, .49);
    }
    ball(p, j % 3 ? 0x648453 : 0x426645, x, h / 2, z, .764, h * .63, .46);
    ball(p, j % 3 ? 0xb9cc75 : 0x90af56, x + .19, h, z, .596, .76, .446);
    ball(p, 0x7da553, x - .156, .6, -.461, .52, .601, .282);
    shadow(p, x, .05, z, 1.8, 1.42);
  }
}

function windowWall(k, parent, x, w, color, patio = false) {
  const { node, box, T, shape } = k;
  const p = node(parent, patio ? 'French patio doors' : 'Garden windows', x);
  const sill = patio ? .055 : .63;
  const glass = shape('window glass', () => new T.MeshBasicMaterial({
    color: 0xbfe2ef, transparent: true, opacity: .128, depthWrite: false
  }));
  if (!patio) box(p, color, 0, sill / 2, 0, w, sill, .18);
  box(p, glass, 0, (sill + 3.18) / 2, .01, w, 3.18 - sill, .018);
  for (const y of [sill, 2.51, 3.16]) box(p, color, 0, y, .013, w, .112, .205);
  for (let i = -2; i <= 2; i++) box(p, color, (w - .096) * i / 4, 1.61, .01, .101, 3.22, .16);
  if (patio) {
    for (const s of SIDES) box(p, GOLD, s * .109, 1.103, .152, .024, .387, .075);
  }
}

function chandelier(k, parent, x, z) {
  const { node, ring, ball, cyl, rod, polished, glow, bright } = k;
  const p = node(parent, 'Bronze and crystal chandelier', x, 2.717, z);
  const bronze = polished(0x86512d), gem = polished(0xf9edff);
  const socket = polished(0xb78849);
  cyl(p, bronze, 0, .825, 0, .024, 1.3);
  cyl(p, bronze, 0, 1.457, 0, .139, .115, .062);
  ball(p, socket, 0, .323, 0, .109, .221, .109);
  for (const y of [-.126, .083, .548]) cyl(p, bronze, 0, y, 0, .123, .081, .089);
  ball(p, gem, 0, -.248, 0, .071, .124, .071);
  for (let i = 0; i < 10; i++) {
    const arm = node(p, 'Sconce', 0, 0, 0, i * TAU / 10);
    const h = i % 2 ? 0 : .184;
    const reach = i % 2 ? .553 : .396;
    const corners = [[0, .067, 0], [.166, .236, 0], [.308, .029, 0], [reach, h + .084, 0]];
    for (let j = 0; j < 3; j++) rod(arm, bronze, corners[j], corners[j + 1], .014);
    ring(arm, bronze, reach - .061, .008 + h, 0, .091, .012);
    rod(arm, socket, [0, .568, 0], [.31, .116, 0], .01);
    for (const [u, y] of [[reach - .047, h - .084], [.303, .029]]) {
      cyl(arm, gem, u, y - .088, 0, .033, .155, .001, 6);
    }
    cyl(arm, socket, reach, .108 + h, 0, .064, .044, .031);
    cyl(arm, IVORY, reach, .178 + h, 0, .026, .12);
    ball(arm, bright(0xffedb5), reach, .269 + h, 0, .028, .056, .028);
    glow(p, reach * Math.cos(i * TAU / 10), .264 + h, -reach * Math.sin(i * TAU / 10), .51, .44);
  }
  glow(p, 0, .14, 0, 2.5, .145);
}

// Sunset Room
function addSunset(k) {
  const { box, add, shape, T, cyl, node, group, cut, glow, bright } = k;
  const plaster = 0xffeed6, trim = 0xfffbf3, border = 0xe5ceb2;
  box(group, 0x644e43, 0, -.148, 0, 12.4, .2, 13);
  box(group, 0xb19e89, 10.1, -.148, 0, 7.8, .2, 13);
  panel(k, group, 'carpet', 0x514346, 0, 0, 0, 12.4, 13, 1.14, true);
  k.tile(group, 0, .004, .53, 4.06, 4.64, .58, 0xb29a86);
  for (const s of SIDES) {
    box(group, GOLD, s * 2.033, .004, .53, .019, .007, 4.65);
    box(group, GOLD, 0, .004, .53 + s * 2.322, 4.06, .007, .019);
  }

  const rear = cut(group, 'Sweetheart alcove', (x, y, z) => z > -6.5);
  k.light(0, 2.638, -4.468, 3.31, 5);
  box(rear, plaster, 0, 1.854, -6.553, 12.4, 3.708, .117);
  for (const s of SIDES) {
    const x = s * 2.65;
    box(rear, plaster, x, 1.85, -6.22, .384, 3.7, .62);
    box(rear, trim, x, .098, -6.2, .422, .196, .68);
    box(rear, trim, x, 3.438, -6.2, .483, .182, .701);
    drape(k, rear, s * 1.956, -6.068, .984, 3.512, 0xe1b67e, s * .78);
    lantern(k, rear, s * 3.21, 2.54, -6.308);
    box(rear, IRON, s * 5.66, 2.883, -6.28, .328, .48, .336);
  }
  drape(k, rear, 0, -6.339, 5.17, 3.52, IVORY);
  for (let i = -2; i <= 2; i++) valance(k, rear, i * .973, 3.554, -6.014, 1.037);
  const bulbs = shape('bulb', () => new T.IcosahedronGeometry(1, 0));
  for (let i = -12; i <= 12; i++) {
    const x = .188 * i;
    cyl(rear, 0xe2cfa5, x, 1.77, -6.272, .004, 3.43, .004, 4);
    for (let j = 0; j < 19; j++) {
      const y = .101 + j * .17 + .057 * Math.sin(i * 32 + j);
      add(rear, bright(0xffedae), bulbs, x, y, -6.246).scale.setScalar(.019);
      glow(rear, x, y, -6.23, .255, .349);
    }
  }
  cake(k, 4.74, -5.52);

  const windows = cut(group, 'Window bay', x => x > -6.2);
  const left = node(windows, 'Garden elevation', -6.17, 0, 0, Math.PI / 2);
  garden(k, left, 13);
  for (const x of [-3.056, 3.056]) windowWall(k, left, x, 5.518, trim);
  for (const x of [-6.157, 0, 6.157]) {
    box(left, plaster, x, 1.85, 0, x === 0 ? .609 : .691, 3.7, .221);
    box(left, trim, x, .077, .122, .651, .154, .056);
  }
  box(left, plaster, 0, 3.45, 0, 13, .502, .208);
  const shared = cut(group, 'Doorway to chapel', (x, y) => x < 6.2 && y < 10);
  // Keep the partition footprint and actual passage legible in plan.
  for (const [z, length] of [[-1.475, 10.05], [5.925, 1.15]]) {
    box(group, trim, 6.24, .201, z, .308, .402, length);
  }
  const right = node(shared, 'Chapel passage', 6.2, 0, 0, -Math.PI / 2);
  box(right, plaster, -1.475, 1.85, .057, 10.05, 3.7, .114);
  box(right, plaster, 5.925, 1.85, .057, 1.15, 3.7, .114);
  box(right, plaster, 4.45, 3.175, .057, 1.8, 1.05, .114);
  box(right, trim, -1.475, .083, .14, 10.05, .166, .058);
  for (const x of [3.515, 5.385]) box(right, trim, x, 1.35, .154, .113, 2.7, .101);
  box(right, trim, 4.45, 2.708, .154, 2.01, .116, .101);
  for (const x of [-4.81, -.95, 2.43]) lantern(k, right, x, 2.137, .156);
  const front = cut(group, 'Entrance', (x, y, z) => z < 6.49);
  box(front, plaster, 0, 1.85, 6.542, 12.4, 3.7, .104);
  doors(k, node(front, 'Entrance doors', 0, 0, 6.41, Math.PI), 0, 0, 0x834e30);

  const tray = cut(group, 'Coffered tray and chandeliers', (x, y) => y < 3.61 && x < 6.2);
  box(tray, trim, 0, 4.246, 0, 12.4, .162, 13);
  for (const s of SIDES) {
    for (const [inset, y, h, color] of [
      [1.08, 3.666, .182, trim], [1.215, 3.81, .12, border],
      [1.303, 3.907, .1, trim], [1.368, 4.078, .244, plaster]
    ]) {
      box(tray, color, s * (6.2 - inset / 2), y, 0, inset, h, 13);
      box(tray, color, 0, y, s * (6.5 - inset / 2), 12.4 - 2 * inset, h, inset);
    }
    chandelier(k, tray, s * 2.892, -.192);
    k.light(s * 2.892, 2.898, -.192, 3.18, 5.6, 0xffedca);
    for (let i = -3; i <= 3; i++) {
      cyl(tray, bright(0xfff3cf), i * 1.675, 3.565, s * 5.931, .066, .033);
      cyl(tray, bright(0xfff3cf), s * 5.671, 3.565, i * 1.63, .066, .033);
    }
  }
}

// The Cellar
function masonry(k, p, x, y, z, w, h, color = 0xb19982) {
  k.box(p, 0x9e8b7d, x, y, z - .068, w, h, .124);
  panel(k, p, 'stone', color, x, y, z, w, h, 2.41);
}

// A lit hedge along the outer edge of the patio. The trees stand on the
// other side of the low garden wall, beyond the paved walking surface.
function terrace(k, palm) {
  const { T, group, node, box, cyl, rod, cut, ball, glow, bright, shadow, shape, add } = k;
  const wallX = palm ? 9.3 : 8.7;
  const length = palm ? 20.4 : 16.96;
  const p = node(group, 'Patio', wallX);
  box(p, 0x755941, 2.34, -.158, 0, 4.68, .22, length);
  k.tile(p, 2.34, 0, 0, 4.68, length, palm ? .6 : .344, palm ? 0xb7a28a : 0xb29379);
  box(p, 0xa98467, 4.52, .273, 0, .32, .546, length);
  box(p, 0xe9d3b2, 4.52, .57, 0, .39, .069, length);
  for (let i = 0; i < length * 2; i++) {
    const z = .5 - length / 2 + i * .486;
    ball(p, i % 2 ? 0x49693d : 0x627b37, 4.31, .583, z, .35, .41, .392);
    ball(p, i % 3 ? 0x799746 : 0x324f35, 4.36, .767, z - .116, .31, .342, .331);
    if (i % 4 === 0) k.flowers(p, 4.1, .765, z, .192);
  }
  const roof = cut(p, 'Patio lights', (x, y) => y < 3.68);
  if (palm) {
    box(roof, 0x55352a, 1.76, 3.63, 0, 3.52, .155, length);
    for (let i = -10; i <= 10; i++) box(roof, 0x764832, 1.79, 3.503, i, 3.58, .15, .113);
    box(p, 0x412a25, 3.26, 3.371, 0, .23, .254, length);
  }
  const pitch = (length - .82) / 4;
  for (let i = -2; i <= 2; i++) {
    const z = i * pitch;
    if (palm) {
      box(p, 0x58392a, 3.26, 1.64, z, .182, 3.28, .182);
      box(p, 0xa58461, 3.26, .43, z, .345, .86, .345);
      box(p, 0xe4c398, 3.26, .864, z, .4, .086, .4);
      if (i % 2 === 0) palmTree(k, p, 4.56, z, 5.95 - .35 * Math.abs(i));
    } else {
      const x = 4.23;
      rod(p, 0x785332, [x, .22, z], [x, 3.025, z], .115);
      for (let j = 0; j < 9; j++) {
        const a = j * 2.39;
        const y = 2.607 + j * .145;
        const dx = Math.cos(a) * .586, dz = Math.sin(a) * .756;
        rod(p, 0x684425, [x, 1.522, z], [x + dx, y, z + dz], .035);
        ball(p, [0x3e5931, 0x84a951, 0x678444][j % 3], x + dx, y, z + dz, .627, .812, .672);
      }
      for (let j = 0; j < 19; j++) {
        const y = .79 + j * .079, u = x + .132 * Math.sin(j), v = z + .132 * Math.cos(j);
        add(p, bright(0xffdc7b), shape('bud', () => new T.IcosahedronGeometry(1)), u, y, v).scale.setScalar(.025);
        glow(p, u, y, v, .327, .44).rotation.y = Math.PI / 2;
      }
    }
    if (i === 2) continue;
    const span = palm ? 3.24 : 4.2;
    const at = (z + pitch / 2);
    festoon(k, roof, [0, 3.09, z], [span, 3.07, at], .31, 10, true);
    festoon(k, roof, [span, 3.07, at], [0, 3.09, z + pitch], .31, 10, true);
    const stand = node(p, 'Patio cocktail table', palm ? 2.45 : 2.94, 0, at);
    cyl(stand, IRON, 0, .029, 0, .265, .058, .309, 16);
    cyl(stand, IRON, 0, .542, 0, .043, 1.027);
    cyl(stand, IRON, 0, 1.053, 0, .444, .054, .435, 24);
    cyl(stand, GOLD, 0, 1.103, 0, .097, .045);
    cyl(stand, bright(0xffdf9c), 0, 1.214, 0, .063, .207);
    glow(stand, 0, 1.24, 0, .73, .51);
    shadow(stand, 0, .008, 0, 1.56, 1.34);
  }
}

function cellarCeiling(k) {
  const { box, cyl, rod, ring, polished, bright, glow, group, cut } = k;
  const roof = cut(group, 'Exposed joists, HVAC and café lights', (x, y) => y < 3.28 && x < 8.7);
  const zinc = polished(0xb7b5aa), joist = 0x2a2020;
  box(roof, 0x271c1e, 0, 4.36, 0, 17.5, .112, 17.1);
  for (let i = -16; i <= 16; i++) box(roof, joist, 0, 4.18, i * .51, 17.4, .253, .091);
  for (let i = -3; i <= 3; i++) box(roof, 0x1e1717, i * 2.556, 3.998, 0, .156, .198, 17);
  // Galvanised supply trunks with crimp bands and circular vent diffusers.
  for (const x of [-6.96, -2.34, 2.34, 6.96]) {
    rod(roof, zinc, [x, 3.729, -8.49], [x, 3.729, 8.49], .174, 16);
    for (let i = -5; i <= 5; i++) {
      const z = i * 1.513;
      rod(roof, 0x787b79, [x, 3.729, z - .015], [x, 3.729, z + .015], .183, 16);
      if (i % 3) continue;
      cyl(roof, zinc, x, 3.535, z, .121, .303, .138);
      cyl(roof, 0xe2dfd7, x, 3.394, z, .135, .113, .299, 20);
      cyl(roof, 0x545351, x, 3.335, z, .245, .012, .25, 20);
      for (const r of [.102, .19]) ring(roof, zinc, x, 3.32, z, r, .028).rotation.x = Math.PI / 2;
    }
  }
  for (const s of SIDES) rod(roof, zinc, [-8.7, 3.742, s * 6.19], [8.7, 3.742, s * 6.19], .159, 16);
  for (let j = -2; j <= 2; j++) {
    const z = 3.15 * j;
    for (const s of SIDES) {
      festoon(k, roof, [-8.6, 3.71, z - s * 1.57], [8.62, 3.71, z + s * 1.57], .622, 19, true);
      const x = s * 4.68;
      cyl(roof, IRON, x, 3.423, z, .014, 1.079);
      cyl(roof, 0x1e1514, x, 2.909, z, .052, .179, .238, 18);
      cyl(roof, bright(0xffe4a3), x, 2.813, z, .206, .021);
      glow(roof, x, 2.781, z, .97, .288);
    }
  }
}

function addCellar(k) {
  const { group, box, node, cut, glow, bright, cyl } = k;
  const plaster = 0xf3dfc4, trim = 0xfffaed;
  box(group, 0x9c836a, 0, -.142, 0, 17.4, .188, 17);
  k.tile(group, 0, 0, 0, 17.4, 17, .91, 0xd9ccbb);
  k.light(-4.78, 2.786, -6.804, 4.3, 5.44);
  k.light(1.28, 2.446, -6.748, 3.4, 4.2);
  const rear = cut(group, 'Cellar back wall', (x, y, z) => z > -8.5);
  box(rear, plaster, -5.14, 2.15, -8.565, 7.12, 4.3, .13);
  masonry(k, rear, 3.56, 2.15, -8.49, 10.28, 4.3);
  addBar(k, node(rear, 'Six-mirror bar', -4.98, 0, -8.48), false);
  doors(k, rear, 7.122, -8.387, 0xcdac83, 1.708);
  // Linen backdrop, brass hoop and asymmetrical fresh flowers.
  drape(k, rear, 0, -8.314, 2.88, 3.36, IVORY);
  k.ring(rear, GOLD, 0, 1.372, -8.119, 1.292, .024);
  for (let i = 0; i < 13; i++) {
    const a = i < 8 ? .733 + i * .202 : 3.343 + (i - 8) * .152;
    k.flowers(rear, Math.cos(a) * 1.29, 1.378 + Math.sin(a) * 1.29, -8.07, i % 2 ? .173 : .223);
  }
  cake(k, 4.68, -7.47);

  const stone = cut(group, 'Stacked ledgestone', x => x > -8.7);
  const left = node(stone, 'West wall', -8.7, 0, 0, Math.PI / 2);
  masonry(k, left, 0, 2.145, 0, 17, 4.29);
  for (const x of [-6.78, 2.17]) doors(k, left, x, .079, 0xd7c0aa, 1.497);
  for (const [wall, xs, z] of [[rear, [2.18, 3.99, 5.8, 7.62], -8.37],
    [left, [-7.54, -5.69, -3.84, -1.99, -.14, 1.71, 3.56, 5.41, 7.26], .116]]) {
    for (const x of xs) {
      cyl(wall, IRON, x, 3.712, z, .067, .149);
      cyl(wall, bright(0xffdfaf), x, 3.63, z, .061, .022);
      glow(wall, x, 3.406, z, 1.56, .405).scale.x = 1.108;
      glow(wall, x, .48, z, 1.96, .22).scale.x = .907;
    }
  }

  const glass = cut(group, 'Doors to the side patio', (x, y) => x < 8.7 || y < 3.2);
  const right = node(glass, 'East elevation', 8.7, 0, 0, -Math.PI / 2);
  for (const x of [-5.5, 0, 5.5]) windowWall(k, right, x, 4.24, trim, true);
  box(right, plaster, 0, 3.743, 0, 17, 1.114, .179);
  for (const x of [-8.06, -2.75, 2.75, 8.06]) {
    box(right, plaster, x, 1.6, 0, Math.abs(x) > 3 ? .88 : 1.26, 3.2, .183);
    lantern(k, right, x, 2.02, .166);
    lantern(k, node(right, 'Courtyard lantern', x, 0, 0, Math.PI), 0, 2.392, .128);
  }
  const front = cut(group, 'Cellar entrance', (x, y, z) => z < 8.49);
  box(front, plaster, 0, 2.15, 8.571, 17.4, 4.3, .14);
  doors(k, node(front, 'Entrance', 0, 0, 8.4, Math.PI), 0, 0, 0x503227, 2.12);
  cellarCeiling(k);
  terrace(k, false);
}

// The Side Yard
function palmTree(k, p, x, z, h) {
  const { node, cyl, rod, add, T, bright, glow, shape } = k;
  const palm = node(p, 'Fan palm', x, 0, z);
  cyl(palm, 0x997252, 0, h / 2, 0, .131, h, .205);
  for (let j = 0; j < 24; j++) {
    const y = .24 + j * (h - .38) / 24;
    const r = .218 - .003 * j;
    cyl(palm, 0x6d5138, 0, y, 0, r, .088, r - .031, 9);
    const u = r * Math.sin(j * 1.4), v = r * Math.cos(j * 1.4);
    cyl(palm, bright(0xffde94), u, y, v, .022, .045, .022, 6);
    glow(palm, u, y, v, .39, .41);
  }
  // Arch the pinnate fronds over the top of the eaves in two tiers.
  const blade = shape('leaf', () => new T.OctahedronGeometry(.5));
  for (let j = 0; j < 14; j++) {
    const stalk = node(palm, 'Palm frond', 0, h, 0, j * 2.4);
    const len = j < 8 ? 1.936 : 1.459;
    const rise = j < 8 ? .759 : 1.765;
    let prev = [0, 0, 0];
    for (let i = 1; i <= 8; i++) {
      const t = i / 8;
      const point = [0, t * (rise - 1.287 * t), t * len];
      rod(stalk, 0x829239, prev, point, .019, 4);
      for (const s of SIDES) {
        const w = .13 + .51 * Math.sin(t * 2.81);
        const leaf = add(stalk, [0x3d6429, 0x598031, 0x769440][(j + i) % 3],
          blade, s * w * .32, point[1] - .072, point[2] + .134);
        leaf.scale.set(w, .062, .26);
        leaf.rotation.set(.2, -s * .579, -s * .459);
      }
      prev = point;
    }
  }
}

function wheel(k, roof, x, z) {
  const { node, rod, ring, cyl, ball, glow, polished, bright } = k;
  const light = node(roof, 'Candle wheel', x, 4.004, z);
  const iron = polished(0x4d3324);
  for (const y of [0, .081]) ring(light, iron, 0, y, 0, 1.014, .038).rotation.x = Math.PI / 2;
  for (let i = 0; i < 24; i++) {
    const a = i * TAU / 24, u = Math.sin(a), v = Math.cos(a);
    cyl(light, iron, u, .128, v, .048, .18, .046, 8);
    cyl(light, IVORY, u, .247, v, .028, .092, .028, 8);
    ball(light, bright(0xffe4a3), u, .311, v, .027, .059, .027);
    glow(light, u, .314, v, .464, .347);
    if (i % 6 === 0) rod(light, iron, [u, .147, v], [0, 1.347, 0], .013);
  }
  cyl(light, iron, 0, 1.447, 0, .027, .32);
  ball(light, GOLD, 0, 1.342, 0, .058);
}

function timberVault(k) {
  const { T, group, cut, add, node, box, beam, glow } = k;
  const roof = cut(group, 'X-braced vault and canopy', (x, y) => y < 4.69 && Math.abs(x) < 9.31);
  const cream = 0xffedcf, wood = 0x503126, edge = 0x362225;
  for (const s of SIDES) {
    beam(roof, cream, [s * 9.35, 5.928, 0], [0, 8.802, 0], .159, 22.12);
    const gable = new T.Shape();
    gable.moveTo(-9.35, 5.84);
    gable.lineTo(0, 8.802);
    gable.lineTo(9.35, 5.84);
    gable.closePath();
    const face = add(roof, cream, new T.ShapeGeometry(gable), 0, 0, s * 10.99);
    face.rotation.y = s > 0 ? Math.PI : 0;
    box(roof, edge, s * 9.15, 5.777, 0, .323, .283, 22);
    glow(roof, s * 4.861, 7.074, 0, 7.51, .068).rotation.x = Math.PI / 2;
  }
  box(roof, edge, 0, 8.472, 0, .345, .396, 22);
  for (let i = -2; i <= 2; i++) {
    const z = i * 4.46;
    const truss = node(roof, 'Timber truss', 0, 0, z);
    box(truss, wood, 0, 5.577, 0, 18.49, .337, .326);
    box(truss, wood, 0, 6.994, 0, .291, 2.714, .283);
    for (const s of SIDES) {
      beam(truss, wood, [s * 9.176, 5.677, 0], [0, 8.436, 0], .329, .329);
      beam(truss, wood, [s * 4.53, 5.683, 0], [-s * 2.646, 7.662, 0], .253, .252);
      beam(truss, wood, [s * 8.781, 5.607, 0], [s * 5.531, 6.757, 0], .252, .241);
      box(truss, edge, s * 9.01, 5.396, 0, .473, .575, .449);
      for (const u of [.151, .36]) k.ball(truss, GOLD, s * (8.719 + u), 5.477, 0, .037, .037, .241);
      if (Math.abs(i) === 1) wheel(k, roof, s * 4.079, z);
    }
  }

  // Pendulous points of light hang under the beams, clear of the rings.
  for (let i = -5; i <= 5; i++) {
    const z = i * 1.937;
    festoon(k, roof, [-9.18, 5.379, z], [9.18, 5.379, z], .698, 32);
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.921;
    festoon(k, roof, [x, 5.403, -10.923], [x, 5.403, 10.923], .704, 37);
  }
}

function hearth(k, p) {
  const { box, node, glow, bright, rod, cyl, flowers } = k;
  const rock = 0x987d66, edge = 0x44291c;
  masonry(k, p, 0, 2.019, -10.382, 3.29, 4.038, rock);
  for (const s of SIDES) {
    const ret = node(p, 'Fireplace return', 1.642 * s, 0, -10.695, s * Math.PI / 2);
    masonry(k, ret, 0, 2.019, 0, .626, 4.038, rock);
  }
  box(p, 0x805f49, 0, .143, -10.128, 3.52, .286, .724);
  box(p, 0xb89c7e, 0, .296, -10.096, 3.62, .121, .765);
  box(p, edge, 0, 1.138, -10.266, 2.351, 1.566, .256);
  box(p, 0x221a19, 0, 1.091, -10.109, 1.978, 1.41, .072);
  box(p, edge, 0, 1.952, -10.174, 2.616, .143, .469);
  box(p, 0x673d29, 0, 2.049, -10.152, 2.741, .066, .512);
  for (const s of SIDES) {
    box(p, 0x724634, s * 1.081, 1.157, -10.098, .119, 1.442, .164);
    rod(p, 0x553224, [s * .772, .532, -9.976], [-s * .521, .643, -9.993], .084);
    flowers(p, s * 1.328, .409, -10.065, .229);
  }
  k.light(0, 1.109, -9.512, 2.88, 3.98, 0xff9744);
  // Curved tongues of flame with a low, brighter inner core.
  const flame = new k.T.Shape();
  flame.moveTo(-.109, 0);
  flame.bezierCurveTo(-.23, .362, .06, .58, -.014, 1);
  flame.bezierCurveTo(.229, .518, -.03, .47, .128, 0);
  flame.closePath();
  const fire = new k.T.ShapeGeometry(flame, 6);
  for (let j = 0; j < 15; j++) {
    const x = (j - 7) * .104;
    const h = .335 + .245 * Math.cos(2 * x) + .213 * Math.sin(11 * j);
    const tongue = k.add(p, bright(0xe86316), fire, x, .597, -10.017);
    tongue.scale.y = h;
    tongue.rotation.z = .264 * Math.sin(j);
    k.add(p, bright(0xffca5a), fire, x, .591, -9.953).scale.set(.79, h * .56, 1);
    k.ball(p, bright(0xffb42e), x, .597, -9.927, .101, .056, .057);
  }
  rod(p, 0x503529, [-.719, .496, -9.874], [.754, .501, -9.872], .082);
  glow(p, 0, .731, -9.783, 2.63, .592, 0xff8828);
  glow(p, 0, .017, -9.281, 3.532, .192, 0xff8726).rotation.x = -Math.PI / 2;
  for (let j = -3; j <= 3; j++) {
    cyl(p, IVORY, j * .283, 2.153, -10.071, .039, .139);
    k.ball(p, bright(0xffe498), j * .283, 2.249, -10.071, .022, .05, .022);
    glow(p, j * .283, 2.248, -10.071, .44, .36);
  }
}

function addSideYard(k) {
  const { group, node, box, cut, glow } = k;
  const plaster = 0xffe9cb, wood = 0x45261d, trim = 0x673729;
  box(group, 0x5e382a, 0, -.149, 0, 18.6, .202, 22);
  panel(k, group, 'oak', 0x967156, 0, 0, 0, 18.6, 22, 3.1, true);
  k.light(-7.85, 2.247, -6.7, 2.31, 4.17);
  const back = cut(group, 'Fireplace wall', (x, y, z) => z > -11);
  box(back, plaster, 0, 2.966, -11.079, 18.6, 5.932, .157);
  hearth(k, back);
  for (const s of SIDES) {
    const x = s * 3.978;
    box(back, 0x7c5e48, x, 1.766, -10.945, 4.559, 3.524, .105);
    box(back, 0xd1ac82, x, 1.706, -10.873, 4.251, 3.297, .063);
    doors(k, back, x, -10.742, 0x744525, 2.14);
    for (const t of SIDES) {
      drape(k, back, x + t * 1.153, -10.496, 2.362, 3.453, 0xfffcf6, t * .888);
    }
    box(back, wood, x, 3.578, -10.743, 4.72, .169, .613);
    glow(back, x, 2.95, -10.668, 3.667, .207);
    lantern(k, back, s * 7.293, 2.199, -10.887);
  }
  box(back, wood, 0, 3.841, -10.764, 18.6, .482, .489);
  box(back, trim, 0, 4.135, -10.698, 18.6, .092, .566);
  cake(k, 3.47, -9.06);

  for (const s of SIDES) {
    const side = cut(group, s < 0 ? 'Tavern wall' : 'Patio wall', (x, y) => s * x < 9.3 || y < 3.4);
    const wall = node(side, 'Timber gallery', s * 9.3, 0, 0, -s * Math.PI / 2);
    box(wall, plaster, 0, 4.543, -.096, 22, 2.779, .162);
    box(wall, wood, 0, 3.848, .055, 22, .485, .453);
    box(wall, trim, 0, 3.625, .086, 22, .077, .491);
    box(wall, trim, 0, 4.133, .072, 22, .093, .494);
    for (const z of [-7.944, .045, 7.944]) {
      box(wall, 0x684633, z, 3.842, .288, 6.031, .371, .037);
      box(wall, wood, z, 3.842, .315, 5.933, .307, .024);
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 4.4;
      if (s > 0 && i % 2 === 0) {
        windowWall(k, wall, x, 4.08, wood, true);
        for (const t of SIDES) box(wall, wood, x + t * 2.12, 1.603, -.044, .16, 3.206, .206);
      } else {
        box(wall, plaster, x, 1.602, -.079, 4.4, 3.204, .158);
        box(wall, trim, x, .122, .029, 4.4, .244, .073);
        if (s > 0 || i < 1) lantern(k, wall, x, 2.183, .109);
      }
    }
    if (s < 0) {
      addBar(k, node(wall, 'Tavern bar', 6.85), true);
      doors(k, wall, -6.467, .085, trim);
    }
  }
  const entry = cut(group, 'Entry and clerestories', (x, y, z) => z < 11);
  const front = node(entry, 'Entry gallery', 0, 0, 11, Math.PI);
  box(front, plaster, 0, 2.969, -.081, 18.6, 5.938, .162);
  box(front, wood, 0, 3.843, .106, 18.6, .478, .362);
  for (const x of [-4.727, -1.576, 1.576, 4.727]) {
    for (const y of [1.95, 4.952]) {
      box(front, wood, x, y, .069, 1.876, 1.491, .151);
      box(front, 0x6e7c7f, x, y, .158, 1.674, 1.325, .033);
      for (const t of SIDES) box(front, wood, x, y + t * .202, .181, 1.686, .046, .02);
    }
  }
  for (const x of [-7.452, 7.452]) doors(k, front, x, .099, trim);
  timberVault(k);
  terrace(k, true);
}

// Public builders
function venue(k, id, name, subtitle, capacityLabel, minWeekend, pos, target, zones) {
  return {
    id, name, subtitle, capacityLabel, minWeekend, group: k.group,
    cameraPreset: { pos, target }, tables: [],
    zones: zones.map(([id, label, pos]) => ({ id, label, pos }))
  };
}

function complete(k, room, opts) {
  // The host can supply its actual canvas aspect ratio. Portrait screens
  // need a longer viewing distance to keep the outside seats on screen.
  const viewport = typeof window !== 'undefined' ? window.innerWidth / window.innerHeight : 0;
  const aspect = opts?.aspect || opts?.camera?.aspect || viewport;
  if (room.id === 'sunset' && aspect > 0 && aspect < .8) {
    room.cameraPreset.pos = [3.75 - 13.1 / aspect, 18.7 / aspect, .32];
  } else if (aspect > 0 && aspect < 1.45) {
    const { pos, target } = room.cameraPreset;
    for (let i = 1; i <= 2; i++) pos[i] = target[i] + (pos[i] - target[i]) * 1.45 / aspect;
  }
  k.finish();
  return room;
}

function guestTables(k, room, plan) {
  for (const { number, x, z, seats, shape } of plan) {
    addTable(k, room, shape === 'rect' ? 'farm' : 'round', x, z, seats, number);
  }
}

// Standalone builders retain their original reception sizes and positions.
function rounds(positions, seats) {
  const n = Math.ceil(seats / 8);
  return positions.slice(0, n).map(([x, z], i) => ({
    x, z, seats: Math.floor(seats / n) + (i < seats % n ? 1 : 0)
  }));
}

function receptionSize(opts, fallback, minimum) {
  const count = Number(opts?.guestCount ?? opts?.guests);
  return Number.isFinite(count) && count > 0
    ? Math.max(minimum, Math.min(100, Math.round(count))) : fallback;
}

export function buildSunsetRoom(THREE, opts = {}) {
  const k = modelKit(THREE, 'The Sunset Room & Chapel');
  const room = venue(k, 'sunset', 'The Sunset Room', 'Intimate reception & adjoining indoor chapel',
    'Up to 60 guests', 0, [5, 18, 19], [3.75, .6, 0], [
      ['sweetheart', 'Sweetheart Table', [0, .8, -4.76]],
      ['dance', 'Dance Floor', [0, .02, .5]],
      ['chapel', 'Indoor Wedding Chapel', [10.1, 1.2, 1.5]],
      ['altar', 'Chapel Altar', [10.1, 1.5, -4.97]],
      ['cake', 'Cake Table', [4.74, .88, -5.52]]
    ]);
  addSunset(k);
  addChapel(k);
  addTable(k, room, 'sweetheart', 0, -4.76, 2);
  guestTables(k, room, opts?.tablePlan ?? rounds([
    [-3.45, -3.19], [3.45, -3.19], [-3.45, .41], [3.45, .41],
    [-3.45, 4.01], [3.45, 4.01]
  ], 48));

  // The same guests attend both events. Keep ceremony targets distinct
  // and group by pew so the reception headcount and table map stay correct.
  room.ceremonyRows = [];
  for (let i = 0; i < 9; i++) {
    const z = -2.65 + .81 * i;
    const row = { id: 'sunset-chapel-r' + (i + 1), label: 'Chapel Row ' + (i + 1), chairs: [] };
    for (const s of SIDES) {
      for (let j = 0; j < 3; j++) {
        placeChair(k, k.group, row, 'cover', 10.1 + s * (1.18 + j * .58), z, Math.PI);
      }
      if (i % 2 === 0) {
        const x = 10.1 + s * .96;
        k.flowers(k.group, x, .69, z + .15, .098);
        for (const t of SIDES) {
          k.beam(k.group, PLUM, [x, .69, z + .16], [x + t * .038, .28, z + .206], .062, .011);
        }
      }
    }
    room.ceremonyRows.push(row);
  }
  return complete(k, room, opts);
}

export function buildCellarRoom(THREE, opts = {}) {
  const k = modelKit(THREE, 'The Cellar');
  const room = venue(k, 'cellar', 'The Cellar', 'Exposed stone, farm tables & a garden courtyard',
    '50–100 guests', 50, [6.6, 17.7, 20.4], [.9, .8, 0], [
      ['sweetheart', 'Sweetheart Table', [0, .8, -6.36]],
      ['dance', 'Dance Floor', [0, .02, -.34]],
      ['bar', 'Cellar Bar', [-4.98, 1.1, -7.12]],
      ['patio', 'Side Patio', [10.74, .65, .15]],
      ['cake', 'Cake Table', [4.68, .89, -7.47]]
    ]);
  addCellar(k);
  addTable(k, room, 'sweetheart', 0, -6.36, 2);
  // The photographic mixed layout is 24 + 48 + 2 = 74. The inner
  // pairs expand the two dining wings without closing the centre aisle.
  guestTables(k, room, opts?.tablePlan ?? [
    ...SIDES.map(s => ({ shape: 'rect', x: s * 4.71, z: -3.73, seats: 12 })),
    ...rounds([
      [-6.37, -.48], [6.37, -.48], [-6.37, 2.85], [6.37, 2.85],
      [-6.37, 6.18], [6.37, 6.18], [-2.98, 6.18], [2.98, 6.18],
      [-2.98, 2.85], [2.98, 2.85]
    ], receptionSize(opts, 74, 50) - 26)
  ]);
  return complete(k, room, opts);
}

export function buildSideYardRoom(THREE, opts = {}) {
  const k = modelKit(THREE, 'The Side Yard');
  const room = venue(k, 'side-yard', 'The Side Yard', '8,000+ sq ft private venue · 1 mile from Sunset Gardens',
    '75–100 guests', 75, [4, 20.7, 23.9], [1, .65, 0], [
      ['sweetheart', 'Sweetheart Table', [0, .8, -7.97]],
      ['dance', 'Hardwood Dance Floor', [0, .02, 0]],
      ['fireplace', 'Stone Fireplace', [0, 1.59, -10.4]],
      ['bar', 'Tavern Bar', [-7.9, 1.12, -6.85]],
      ['patio', 'Palm Patio', [11.48, .6, 0]],
      ['cake', 'Cake Table', [3.47, .95, -9.06]]
    ]);
  addSideYard(k);
  addTable(k, room, 'sweetheart', 0, -7.97, 2);
  guestTables(k, room, opts?.tablePlan ?? rounds([
    [-3.78, -4.01], [3.78, -4.01], [-3.78, -.1], [3.78, -.1],
    [-3.78, 3.81], [3.78, 3.81], [-7.19, -1.42], [7.19, -4.01],
    [-7.19, 2.49], [7.19, -.1], [7.19, 3.81], [-7.19, 6.4], [3.78, 7.72]
  ], receptionSize(opts, 90, 75) - 2));
  return complete(k, room, opts);
}

if (typeof window !== 'undefined') {
  window.WEDDING_VENUES = window.WEDDING_VENUES || {};
  Object.assign(window.WEDDING_VENUES, {
    sunset: buildSunsetRoom, cellar: buildCellarRoom, sideyard: buildSideYardRoom
  });
}
