import * as THREE from 'three';
import { GeometryBatch, composeMatrix } from '../../core/batch.js';
import { cloneGlowMaterial, clonePaperMaterial } from './materials.js';
import { createRoof } from './roof.js';
import { LAYOUT, SCENE_ANCHORS } from './layout.js';

const { terrace: T, stairs: S, lower: L, upper: U, roofs: R } = LAYOUT;

function finialGeometry(scale = 1) {
  const points = [
    [0.0, 0.0],
    [0.112, 0.0],
    [0.155, 0.052],
    [0.16, 0.108],
    [0.131, 0.16],
    [0.082, 0.184],
    [0.067, 0.235],
    [0.047, 0.286],
    [0.0, 0.322],
  ].map(([x, y]) => new THREE.Vector2(x * scale, y * scale));
  return new THREE.LatheGeometry(points, 12);
}

function columnBaseGeometry() {
  const points = [
    [0.0, 0.0],
    [0.37, 0.0],
    [0.39, 0.05],
    [0.39, 0.13],
    [0.32, 0.2],
    [0.285, 0.255],
    [0.255, 0.285],
    [0.0, 0.285],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(points, 18);
}

function addPost(batch, mats, x, baseY, z, options = {}) {
  const large = options.large === true;
  const s = large ? 1.18 : 1;
  const width = 0.26 * s;
  const bodyH = (large ? 1.03 : 0.88) * s;
  batch.box(mats.stone, 0.37 * s, 0.11 * s, 0.37 * s, x, baseY + 0.055 * s, z);
  batch.box(mats.stoneLight, width, bodyH, width, x, baseY + 0.1 * s + bodyH / 2, z);
  batch.box(mats.stoneShade, width + 0.035, 0.075, width + 0.035, x, baseY + 0.13 * s + bodyH, z);
  batch.box(mats.stoneLight, width + 0.1 * s, 0.1 * s, width + 0.1 * s, x, baseY + 0.185 * s + bodyH + 0.045 * s, z);
  const finial = finialGeometry(large ? 1.2 : 1);
  batch.add(finial, mats.stoneLight, composeMatrix(x, baseY + 0.185 * s + bodyH + 0.09 * s, z));
}

function addHorizontalPanel(batch, mats, a, b, deckY) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const alongX = Math.abs(dx) >= Math.abs(dz);
  const span = Math.hypot(dx, dz);
  if (span < 0.5) return;
  const mx = (a.x + b.x) / 2;
  const mz = (a.z + b.z) / 2;
  const panelLen = Math.max(0.28, span - 0.27);
  if (alongX) {
    batch.box(mats.stonePanel, panelLen, 0.64, 0.14, mx, deckY + 0.49, mz);
    batch.box(mats.stoneLight, panelLen + 0.24, 0.105, 0.23, mx, deckY + 0.862, mz);
  } else {
    batch.box(mats.stonePanel, 0.14, 0.64, panelLen, mx, deckY + 0.49, mz);
    batch.box(mats.stoneLight, 0.23, 0.105, panelLen + 0.24, mx, deckY + 0.862, mz);
  }
}

function addBalustradePath(batch, mats, path, deckY) {
  for (let s = 0; s < path.length - 1; s += 1) {
    const a = path[s];
    const b = path[s + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const segments = Math.max(1, Math.round(len / 1.78));
    let previous = s === 0 ? null : { x: a.x, z: a.z };
    for (let k = 0; k <= segments; k += 1) {
      const t = k / segments;
      const point = { x: THREE.MathUtils.lerp(a.x, b.x, t), z: THREE.MathUtils.lerp(a.z, b.z, t) };
      if (!(s > 0 && k === 0)) addPost(batch, mats, point.x, deckY, point.z);
      if (previous) addHorizontalPanel(batch, mats, previous, point, deckY);
      previous = point;
    }
  }
}

function addStairRail(batch, mats, sideX) {
  const start = new THREE.Vector3(sideX, T.topY, S.topZ + 0.06);
  const end = new THREE.Vector3(sideX, 0.14, S.bottomZ + 0.16);
  const dy = start.y - end.y;
  const dz = end.z - start.z;
  const angle = Math.atan2(dy, dz);
  const segments = 4;

  for (let k = 0; k <= segments; k += 1) {
    const t = k / segments;
    const x = sideX;
    const y = THREE.MathUtils.lerp(start.y, end.y, t);
    const z = THREE.MathUtils.lerp(start.z, end.z, t);
    addPost(batch, mats, x, y, z, { large: k === segments });
    if (k === 0) continue;
    const pt = (k - 1) / segments;
    const y0 = THREE.MathUtils.lerp(start.y, end.y, pt);
    const z0 = THREE.MathUtils.lerp(start.z, end.z, pt);
    const segLen = Math.hypot(y - y0, z - z0);
    const midY = (y + y0) / 2;
    const midZ = (z + z0) / 2;
    batch.box(mats.stonePanel, 0.14, 0.62, Math.max(0.25, segLen - 0.28), x, midY + 0.47, midZ, angle, 0, 0);
    batch.box(mats.stoneLight, 0.23, 0.105, segLen + 0.18, x, midY + 0.846, midZ, angle, 0, 0);
  }
}

function addWindow({ root, mats, getPaper, x, y, z, width, height, rotationY = 0, paperFactor = 1, name = 'window' }) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(x, y, z);
  group.rotation.y = rotationY;

  const paper = new THREE.Mesh(new THREE.PlaneGeometry(width, height), getPaper(paperFactor));
  paper.position.z = 0.0;
  paper.receiveShadow = true;
  group.add(paper);

  const lattice = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mats.lattice);
  lattice.position.z = 0.025;
  lattice.castShadow = true;
  group.add(lattice);

  const frame = new GeometryBatch();
  const fw = 0.105;
  frame.box(mats.darkWood, width + fw * 2, fw * 1.15, 0.17, 0, height / 2 + fw * 0.5, 0.035);
  frame.box(mats.darkWood, width + fw * 2, fw * 1.15, 0.17, 0, -height / 2 - fw * 0.5, 0.035);
  frame.box(mats.darkWood, fw * 1.15, height, 0.17, -width / 2 - fw * 0.5, 0, 0.035);
  frame.box(mats.darkWood, fw * 1.15, height, 0.17, width / 2 + fw * 0.5, 0, 0.035);
  frame.box(mats.lightWood, width + fw * 2.5 + 0.16, 0.1, 0.3, 0, -height / 2 - fw - 0.055, 0.085);
  frame.box(mats.goldDull, width + fw * 2, 0.032, 0.185, 0, height / 2 + fw * 0.5, 0.12);
  group.add(frame.build({ castShadow: true, receiveShadow: true, name: `${name}:frame` }));
  root.add(group);
  return group;
}

function addBracketCluster(batch, mats, x, y, z, scale) {
  const s = scale;
  const lx = (dx) => x + dx * s;
  const ly = (dy) => y + dy * s;
  const lz = (dz) => z + dz * s;

  // Base block and its little gilt seat
  batch.box(mats.lightWood, 0.3 * s, 0.16 * s, 0.3 * s, x, ly(0.08), z);
  batch.box(mats.goldDull, 0.34 * s, 0.04 * s, 0.34 * s, x, ly(0.026), z);

  // Lower cross arms
  batch.box(mats.lightWood, 0.94 * s, 0.115 * s, 0.16 * s, x, ly(0.24), z);
  batch.box(mats.lightWood, 0.16 * s, 0.115 * s, 0.94 * s, x, ly(0.255), z);
  for (const dx of [-0.43, 0.43]) {
    batch.box(mats.goldDull, 0.1 * s, 0.13 * s, 0.2 * s, lx(dx), ly(0.24), z);
  }
  for (const dz of [-0.43, 0.43]) {
    batch.box(mats.goldDull, 0.2 * s, 0.13 * s, 0.1 * s, x, ly(0.255), lz(dz));
  }
  for (const dx of [-0.3, 0.3]) batch.box(mats.lightWood, 0.17 * s, 0.16 * s, 0.2 * s, lx(dx), ly(0.37), z);
  for (const dz of [-0.3, 0.3]) batch.box(mats.lightWood, 0.2 * s, 0.16 * s, 0.17 * s, x, ly(0.39), lz(dz));

  // Upper arms, teal inserts read as painted timber from below
  batch.box(mats.brownWood, 0.76 * s, 0.1 * s, 0.14 * s, x, ly(0.47), z);
  batch.box(mats.brownWood, 0.14 * s, 0.1 * s, 0.76 * s, x, ly(0.49), z);
  for (const dx of [-0.31, 0.31]) {
    batch.box(mats.tealPaint, 0.13 * s, 0.058 * s, 0.155 * s, lx(dx), ly(0.47), z);
  }
  for (const dz of [-0.31, 0.31]) {
    batch.box(mats.tealPaint, 0.155 * s, 0.058 * s, 0.13 * s, x, ly(0.49), lz(dz));
  }

  // Crown blocks
  batch.box(mats.lightWood, 0.32 * s, 0.105 * s, 0.32 * s, x, ly(0.555), z);
  batch.box(mats.goldDull, 0.39 * s, 0.045 * s, 0.24 * s, x, ly(0.61), z);
  batch.box(mats.goldDull, 0.24 * s, 0.045 * s, 0.39 * s, x, ly(0.613), z);
}

function addBracketRing(batch, mats, { xHalf, zFront, zBack, originY, scale, spacing = 1.4 }) {
  const acrossIntervals = Math.max(4, Math.round((xHalf * 2) / spacing));
  const sideIntervals = Math.max(4, Math.round((zFront - zBack) / spacing));
  for (const z of [zFront, zBack]) {
    for (let i = 0; i <= acrossIntervals; i += 1) {
      addBracketCluster(batch, mats, THREE.MathUtils.lerp(-xHalf, xHalf, i / acrossIntervals), originY, z, scale);
    }
  }
  for (const x of [-xHalf, xHalf]) {
    for (let i = 1; i < sideIntervals; i += 1) {
      addBracketCluster(batch, mats, x, originY, THREE.MathUtils.lerp(zBack, zFront, i / sideIntervals), scale);
    }
  }

  // Eave purlin carrying the bracket ring
  batch.box(mats.brownWood, xHalf * 2 + 0.5, 0.14, 0.26, 0, originY - 0.07, zFront);
  batch.box(mats.brownWood, xHalf * 2 + 0.5, 0.14, 0.26, 0, originY - 0.07, zBack);
  batch.box(mats.brownWood, 0.26, 0.14, zFront - zBack + 0.28, -xHalf, originY - 0.07, (zFront + zBack) / 2);
  batch.box(mats.brownWood, 0.26, 0.14, zFront - zBack + 0.28, xHalf, originY - 0.07, (zFront + zBack) / 2);
}

function createDoorAndInterior({ root, mats, getPaper, fx, batch }) {
  const frontZ = L.wallFrontZ;
  const doorHalf = 1.03;
  const floorY = 1.5;
  const doorH = 3.0;
  const doorBottom = 1.62;
  const zDoor = frontZ + 0.19;

  // Frame posts, lintel and threshold.
  batch.box(mats.redWood, 0.18, 3.34, 0.34, -1.13, 1.5 + 1.67, frontZ + 0.04);
  batch.box(mats.redWood, 0.18, 3.34, 0.34, 1.13, 1.5 + 1.67, frontZ + 0.04);
  batch.box(mats.redWood, 2.48, 0.2, 0.37, 0, 4.93, frontZ + 0.04);
  batch.box(mats.goldDull, 2.52, 0.045, 0.395, 0, 5.055, frontZ + 0.04);
  batch.box(mats.stoneLight, 2.52, 0.12, 0.56, 0, 1.57, frontZ + 0.17);
  batch.box(mats.stoneShade, 2.6, 0.1, 0.7, 0, 1.505, frontZ + 0.22);

  // Two inward-swinging leaves, hinged left/right.
  const leafGeo = new THREE.PlaneGeometry(doorHalf - 0.015, doorH);
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * doorHalf, 1.63, zDoor);
    pivot.rotation.y = -side * 1.14;
    pivot.name = side < 0 ? 'door:left' : 'door:right';
    const leaf = new THREE.Mesh(leafGeo, mats.doorLeaf);
    leaf.position.set(-side * (doorHalf - 0.015) / 2, doorH / 2, 0);
    leaf.castShadow = true;
    pivot.add(leaf);
    root.add(pivot);
  }

  // A compact foyer, visible through the open doorway.
  const roomBackZ = frontZ - 4.0;
  batch.box(mats.interiorFloor, 4.68, 0.08, 4.2, 0, floorY + 0.015, frontZ - 2.02);
  batch.box(mats.interior, 0.2, 3.7, 4.05, -2.26, 3.32, frontZ - 2.0);
  batch.box(mats.interior, 0.2, 3.7, 4.05, 2.26, 3.32, frontZ - 2.0);
  batch.box(mats.brownWood, 4.65, 3.7, 0.2, 0, 3.32, roomBackZ);
  batch.box(mats.deepWood, 4.65, 0.15, 4.15, 0, 5.18, frontZ - 2.0);

  // Altar-like console against the rear screen wall.
  batch.box(mats.darkWood, 2.25, 0.1, 0.56, 0, 2.45, roomBackZ + 0.55);
  for (const dx of [-0.92, 0.92]) {
    batch.box(mats.darkWood, 0.12, 0.92, 0.46, dx, 2.0, roomBackZ + 0.55);
  }
  batch.box(mats.darkWood, 2.0, 0.12, 0.08, 0, 2.27, roomBackZ + 0.75);
  // Porcelain vases and a low incense bowl.
  for (const [x, h, r] of [[-0.64, 0.46, 0.13], [0.73, 0.36, 0.1]]) {
    const points = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r * 0.72, 0),
      new THREE.Vector2(r, h * 0.18),
      new THREE.Vector2(r * 1.18, h * 0.45),
      new THREE.Vector2(r * 0.55, h * 0.78),
      new THREE.Vector2(r * 0.45, h * 0.96),
      new THREE.Vector2(r * 0.7, h),
      new THREE.Vector2(r * 0.56, h * 0.9),
    ];
    batch.add(
      new THREE.LatheGeometry(points, 13),
      mats.stoneLight,
      composeMatrix(x, 2.5, roomBackZ + 0.55),
    );
  }
  batch.cylinder(mats.goldDull, 0.14, 0.2, 0.16, 12, 0.05, 2.59, roomBackZ + 0.55);
  batch.cylinder(mats.goldDull, 0.035, 0.035, 0.14, 8, -0.01, 2.72, roomBackZ + 0.55);

  // Paper lattice on the rear wall gives the foyer a warm focal point.
  for (const [x, factor] of [[-1.23, 0.8], [0, 0.92], [1.23, 0.78]]) {
    addWindow({
      root,
      mats,
      getPaper,
      x,
      y: 3.42,
      z: roomBackZ + 0.115,
      width: 0.98,
      height: 0.98 * (656 / 512),
      rotationY: 0,
      paperFactor: factor,
      name: 'foyer:screen',
    });
  }

  // Ceiling lantern in the foyer.
  batch.cylinder(mats.darkWood, 0.016, 0.016, 0.85, 5, 0, 4.78, frontZ - 1.2);
  batch.cylinder(mats.goldDull, 0.18, 0.2, 0.065, 12, 0, 4.36, frontZ - 1.2);
  batch.cylinder(mats.goldDull, 0.15, 0.18, 0.05, 12, 0, 3.98, frontZ - 1.2);
  const foyerLampMat = cloneLampMaterial(mats.lanternShade, 0.95);
  fx.lampMats.push(foyerLampMat);
  const foyerLamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), foyerLampMat);
  foyerLamp.scale.set(1, 0.86, 1);
  foyerLamp.position.set(0, 4.17, frontZ - 1.2);
  root.add(foyerLamp);
  batch.cylinder(mats.redWoodDark ?? mats.redWood, 0.025, 0.035, 0.3, 6, 0, 3.82, frontZ - 1.2);

  fx.lights.push(makePointLightFx('#ffb16b', 36, 11, 2, [0, 4.42, frontZ - 1.25]));
}

function cloneLampMaterial(base, factor = 1) {
  const material = base.clone();
  material.name = `lantern-${factor}`;
  material.userData.glowFactor = factor;
  return material;
}

function addHangingLantern({ root, batch, mats, fx, x, y, z, factor = 1, scale = 1 }) {
  batch.cylinder(mats.darkWood, 0.012, 0.012, 0.38 * scale, 5, x, y + 0.43 * scale, z);
  batch.cylinder(mats.goldDull, 0.155 * scale, 0.18 * scale, 0.06 * scale, 12, x, y + 0.25 * scale, z);
  batch.cylinder(mats.goldDull, 0.13 * scale, 0.165 * scale, 0.055 * scale, 12, x, y - 0.23 * scale, z);

  const shadeMat = cloneLampMaterial(mats.lanternShade, factor);
  fx.lampMats.push(shadeMat);
  const shade = new THREE.Mesh(new THREE.SphereGeometry(0.22 * scale, 18, 12), shadeMat);
  shade.scale.set(1, 1.12, 1);
  shade.position.set(x, y, z);
  shade.castShadow = false;
  root.add(shade);

  // Fine vertical ribs read as the bamboo frame of a paper lantern.
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI;
    batch.add(
      new THREE.TorusGeometry(0.22 * scale, 0.007 * scale, 4, 16, Math.PI),
      mats.goldDull,
      composeMatrix(x, y, z, 0, a, 0, 1, 1.12, 1),
    );
  }

  batch.cylinder(mats.redWood, 0.018 * scale, 0.03 * scale, 0.26 * scale, 6, x, y - 0.37 * scale, z);
  batch.sphere(mats.goldDull, 0.045 * scale, 7, 6, x, y - 0.5 * scale, z);

  const glowMat = cloneGlowMaterial(mats.glowBase, 0.78 * factor, '#ffc27a');
  fx.glows.push({ material: glowMat, factor: factor * 0.72 });
  const glow = new THREE.Sprite(glowMat);
  glow.position.set(x, y, z + 0.02);
  glow.scale.set(1.65 * scale, 1.65 * scale, 1);
  glow.renderOrder = 5;
  root.add(glow);
}

function addEaveLights({ root, fx, mats, roofPoints, roof, spacing = 0.52 }) {
  const positions = [];
  const addEdge = (fn, uMin = -0.94, uMax = 0.94, span = 1) => {
    const count = Math.max(2, Math.floor((span * (uMax - uMin)) / spacing));
    for (let i = 0; i <= count; i += 1) {
      const u = THREE.MathUtils.lerp(uMin, uMax, i / count);
      positions.push(fn(u, 0.972));
    }
  };

  addEdge((u, v) => roof.frontBackPoint(1, u, v).add(new THREE.Vector3(0, -0.155, -0.09)), -0.955, 0.955, roof.cfg.width);
  addEdge((u, v) => roof.frontBackPoint(-1, u, v).add(new THREE.Vector3(0, -0.155, 0.09)), -0.955, 0.955, roof.cfg.width);
  addEdge((u, v) => roof.sidePoint(1, u, v).add(new THREE.Vector3(-0.09, -0.155, 0)), -0.94, 0.94, roof.cfg.depth * 1.5);
  addEdge((u, v) => roof.sidePoint(-1, u, v).add(new THREE.Vector3(0.09, -0.155, 0)), -0.94, 0.94, roof.cfg.depth * 1.5);

  const pointGeo = new THREE.BufferGeometry().setFromPoints(positions);
  const pointMat = new THREE.PointsMaterial({
    map: mats.glowBase.map,
    color: '#ffd08a',
    size: 0.66,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    fog: false,
  });
  pointMat.name = 'eave-glow-points';
  const glow = new THREE.Points(pointGeo, pointMat);
  glow.name = 'eave-glow';
  glow.renderOrder = 4;
  root.add(glow);
  fx.glows.push({ material: pointMat, factor: 0.56 });

  const bulbGeo = new THREE.SphereGeometry(0.043, 7, 5);
  const bulbs = new THREE.InstancedMesh(bulbGeo, mats.lampBulb, positions.length);
  bulbs.name = 'eave-bulbs';
  const dummy = new THREE.Object3D();
  positions.forEach((p, i) => {
    dummy.position.copy(p);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  });
  bulbs.instanceMatrix.needsUpdate = true;
  bulbs.castShadow = false;
  root.add(bulbs);
}

function addCourtyardLamp({ root, batch, mats, fx, x, z, height = 3.15, light = true, factor = 0.9 }) {
  // Slim courtyard lantern post in dark bronze.
  batch.cylinder(mats.darkMetal, 0.16, 0.22, 0.18, 10, x, 0.09, z);
  batch.cylinder(mats.darkMetal, 0.06, 0.085, height, 9, x, height / 2 + 0.1, z);
  batch.cylinder(mats.darkMetal, 0.032, 0.032, 0.64, 6, x + 0.27, height - 0.13, z, 0, 0, Math.PI / 2);
  batch.box(mats.darkMetal, 0.3, 0.075, 0.3, x + 0.56, height - 0.2, z);
  batch.cylinder(mats.darkMetal, 0.09, 0.14, 0.08, 8, x + 0.56, height - 0.26, z);
  batch.cylinder(mats.darkMetal, 0.13, 0.18, 0.07, 8, x + 0.56, height - 0.68, z);
  const lanternMat = cloneLampMaterial(mats.lanternShade, factor);
  fx.lampMats.push(lanternMat);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.37, 8, 1, false), lanternMat);
  shade.position.set(x + 0.56, height - 0.475, z);
  root.add(shade);

  const glowMat = cloneGlowMaterial(mats.glowBase, 0.6 * factor, '#ffc27a');
  fx.glows.push({ material: glowMat, factor: factor * 0.55 });
  const glow = new THREE.Sprite(glowMat);
  glow.position.set(x + 0.56, height - 0.48, z + 0.03);
  glow.scale.set(1.4, 1.4, 1);
  root.add(glow);

  if (light) {
    fx.lights.push(makePointLightFx('#ffc27a', 9, 8.5, 2, [x + 0.56, height - 0.5, z]));
  }
}

export function createMingyuanBuilding({ materials: mats, fx }) {
  const root = new THREE.Group();
  root.name = 'mingyuan:building';
  const batch = new GeometryBatch();
  const paperCache = new Map();

  const getPaper = (factor) => {
    const key = factor.toFixed(2);
    if (!paperCache.has(key)) {
      const material = clonePaperMaterial(mats.paperBase, factor);
      paperCache.set(key, material);
      fx.papers.push(material);
    }
    return paperCache.get(key);
  };

  // ---------------------------------------------------------------------------
  // Terrace and stair
  // ---------------------------------------------------------------------------
  batch.box(mats.stoneShade, T.bodyWidth + 0.52, 0.3, T.bodyDepth + 0.52, 0, 0.15, T.centerZ);
  batch.box(mats.stone, T.bodyWidth, T.bodyHeight, T.bodyDepth, 0, T.bodyHeight / 2, T.centerZ);
  batch.box(mats.stoneShade, T.bodyWidth + 0.14, 0.12, T.bodyDepth + 0.14, 0, 1.06, T.centerZ);
  batch.box(mats.stone, T.capWidth, T.capHeight, T.capDepth, 0, T.capY, T.centerZ);
  batch.box(mats.stoneLight, T.capWidth + 0.12, 0.075, T.capDepth + 0.12, 0, 1.405, T.centerZ);
  batch.box(mats.stoneShade, T.capWidth + 0.06, 0.07, T.capDepth + 0.06, 0, 1.495, T.centerZ);

  const terraceFloor = new THREE.Mesh(new THREE.PlaneGeometry(T.capWidth - 0.2, T.capDepth - 0.2), mats.paving);
  terraceFloor.rotation.x = -Math.PI / 2;
  terraceFloor.position.set(0, T.topY + 0.004, T.centerZ);
  terraceFloor.receiveShadow = true;
  terraceFloor.name = 'terrace:floor';
  root.add(terraceFloor);

  // Steps: each box reaches from its riser to the foot for a solid stair mass.
  const stepTopAt = (i) => T.topY - (i + 1) * S.rise;
  for (let i = 0; i < S.steps; i += 1) {
    const zStart = S.topZ + i * S.run;
    const depth = S.bottomZ - zStart + 0.06;
    const top = stepTopAt(i);
    batch.box(mats.stone, S.width, top + 0.02, depth, 0, (top - 0.02) / 2, zStart + depth / 2);
    const nose = batch;
    nose.box(mats.stoneLight, S.width + 0.05, 0.065, 0.16, 0, top - 0.03, zStart + 0.065);
  }
  // Side cheek walls along the flight
  for (const sx of [-1, 1]) {
    batch.box(mats.stoneShade, 0.28, 0.6, S.bottomZ - S.topZ + 0.4, sx * (S.width / 2 + 0.15), 0.45, (S.topZ + S.bottomZ) / 2);
  }
  // Low landing band below the bottom step
  batch.box(mats.stoneShade, S.width + 0.9, 0.12, 0.7, 0, 0.06, S.bottomZ + 0.42);
  batch.box(mats.stoneLight, S.width + 1.08, 0.07, 0.78, 0, 0.135, S.bottomZ + 0.42);

  // Central carved ramp
  const rampDy = T.topY - 0.05;
  const rampDz = S.bottomZ - S.topZ + 0.19;
  const rampAngle = Math.atan2(rampDy, rampDz);
  const rampSlopeLen = Math.hypot(rampDy, rampDz);
  const rampCenter = new THREE.Vector3(0, 0.86, (S.topZ + S.bottomZ) / 2 + 0.02);
  const normal = new THREE.Vector3(0, Math.cos(rampAngle), Math.sin(rampAngle));
  batch.box(mats.stoneShade, S.rampWidth + 0.12, 0.22, rampSlopeLen, rampCenter.x, rampCenter.y, rampCenter.z, rampAngle, 0, 0);
  for (const sx of [-1, 1]) {
    batch.box(mats.stoneLight, 0.17, 0.25, rampSlopeLen, rampCenter.x + sx * (S.rampWidth / 2 + 0.07), rampCenter.y + 0.08, rampCenter.z, rampAngle, 0, 0);
  }
  batch.box(mats.stoneLight, S.rampWidth + 0.48, 0.22, 0.25, 0, 1.56, S.topZ - 0.02);
  batch.box(mats.stoneLight, S.rampWidth + 0.48, 0.2, 0.28, 0, 0.18, S.bottomZ + 0.12);

  const ramp = new THREE.Mesh(new THREE.PlaneGeometry(S.rampWidth, rampSlopeLen), mats.relief);
  ramp.rotation.x = -Math.PI / 2 + rampAngle;
  ramp.position.copy(rampCenter).addScaledVector(normal, 0.117);
  ramp.receiveShadow = true;
  ramp.name = 'stair:relief-ramp';
  root.add(ramp);

  // White marble balustrades around the terrace and down both sides of the stair.
  addBalustradePath(batch, mats, [
    { x: -S.railX, z: S.topZ - 0.14 },
    { x: -T.halfWidth + 0.25, z: S.topZ - 0.14 },
    { x: -T.halfWidth + 0.25, z: T.backZ + 0.16 },
    { x: T.halfWidth - 0.25, z: T.backZ + 0.16 },
    { x: T.halfWidth - 0.25, z: S.topZ - 0.14 },
    { x: S.railX, z: S.topZ - 0.14 },
  ], T.topY);
  addStairRail(batch, mats, -S.railX);
  addStairRail(batch, mats, S.railX);

  // ---------------------------------------------------------------------------
  // Ground-floor timber frame
  // ---------------------------------------------------------------------------
  const colXs = [-7.6, -4.56, -1.52, 1.52, 4.56, 7.6];
  const sideZs = [L.frontZ, 1.47, -2.01, L.backZ];
  const colH = L.colTop - T.topY;
  const colY = T.topY + colH / 2;
  const addColumn = (x, z) => {
    batch.add(columnBaseGeometry(), mats.stoneLight, composeMatrix(x, T.topY, z));
    batch.cylinder(mats.redWood, 0.222, 0.258, colH, 16, x, colY, z);
    batch.add(
      new THREE.TorusGeometry(0.238, 0.028, 6, 20),
      mats.goldDull,
      composeMatrix(x, 1.88, z, Math.PI / 2, 0, 0),
    );
    batch.add(
      new THREE.TorusGeometry(0.226, 0.03, 6, 20),
      mats.goldDull,
      composeMatrix(x, L.colTop - 0.53, z, Math.PI / 2, 0, 0),
    );
    // A little carved capital that visually seats the lintel on each column.
    batch.box(mats.darkWood, 0.54, 0.12, 0.54, x, L.colTop - 0.09, z);
    batch.box(mats.goldDull, 0.44, 0.035, 0.44, x, L.colTop - 0.145, z);
  };

  for (const x of colXs) {
    addColumn(x, L.frontZ);
    addColumn(x, L.backZ);
  }
  for (const x of [-7.6, 7.6]) {
    for (const z of sideZs) {
      if (z === L.frontZ || z === L.backZ) continue;
      addColumn(x, z);
    }
  }

  // Main painted architrave ring and its upper plate.
  batch.box(mats.beamPainted, 15.82, 0.46, 0.35, 0, 5.48, L.frontZ);
  batch.box(mats.beamPainted, 15.82, 0.46, 0.35, 0, 5.48, L.backZ);
  batch.box(mats.beamPainted, 0.35, 0.46, 10.8 + 0.35, -7.6, 5.48, (L.frontZ + L.backZ) / 2);
  batch.box(mats.beamPainted, 0.35, 0.46, 10.8 + 0.35, 7.6, 5.48, (L.frontZ + L.backZ) / 2);
  batch.box(mats.greenPaint, 15.96, 0.16, 0.42, 0, 5.79, L.frontZ);
  batch.box(mats.greenPaint, 15.96, 0.16, 0.42, 0, 5.79, L.backZ);
  batch.box(mats.greenPaint, 0.42, 0.16, 10.98, -7.6, 5.79, (L.frontZ + L.backZ) / 2);
  batch.box(mats.greenPaint, 0.42, 0.16, 10.98, 7.6, 5.79, (L.frontZ + L.backZ) / 2);
  batch.box(mats.goldDull, 15.82, 0.04, 0.365, 0, 5.255, L.frontZ);
  batch.box(mats.goldDull, 15.82, 0.04, 0.365, 0, 5.255, L.backZ);

  // Carved fretwork friezes between front/back columns and side bays.
  const addFret = (width, x, y, z, rotationY = 0) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 6.4), mats.fretwork);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotationY;
    mesh.castShadow = true;
    root.add(mesh);
  };
  const fretH = (width) => width / 6.4;
  for (let i = 0; i < colXs.length - 1; i += 1) {
    const gap = colXs[i + 1] - colXs[i];
    const mid = (colXs[i] + colXs[i + 1]) / 2;
    const w = gap - 0.48;
    addFret(w, mid, 5.225 - fretH(w) / 2, L.frontZ + 0.195, 0);
    addFret(w, mid, 5.225 - fretH(w) / 2, L.backZ - 0.195, Math.PI);
  }
  for (let i = 0; i < sideZs.length - 1; i += 1) {
    const gap = sideZs[i + 1] - sideZs[i];
    const mid = (sideZs[i] + sideZs[i + 1]) / 2;
    const w = Math.abs(gap) - 0.48;
    addFret(w, 7.795, 5.225 - fretH(w) / 2, mid, Math.PI / 2);
    addFret(w, -7.795, 5.225 - fretH(w) / 2, mid, -Math.PI / 2);
  }

  // Carved corner brackets under the beam (翘角雀替 simplified as ruyi wings).
  const addQueti = (directionShape, x, y, z, rotY = 0) => {
    const shape = directionShape
      ? (() => {
          const s = new THREE.Shape();
          s.moveTo(0, 0);
          s.lineTo(0, -0.42);
          s.lineTo(0.16, -0.42);
          s.bezierCurveTo(0.19, -0.25, 0.37, -0.1, 0.68, 0.0);
          s.closePath();
          return s;
        })()
      : (() => {
          const s = new THREE.Shape();
          s.moveTo(0, 0);
          s.lineTo(0, -0.42);
          s.lineTo(-0.16, -0.42);
          s.bezierCurveTo(-0.19, -0.25, -0.37, -0.1, -0.68, 0.0);
          s.closePath();
          return s;
        })();
    batch.extrude(mats.goldDull, shape, 0.075, x, y, z, 0, rotY, 0);
  };
  for (const x of colXs) {
    for (const z of [L.frontZ + 0.205, L.backZ - 0.28]) {
      addQueti(true, x + 0.2, 5.27, z);
      addQueti(false, x - 0.2, 5.27, z);
    }
  }
  for (const x of [-7.805, 7.545]) {
    for (const z of sideZs) {
      addQueti(true, x, 5.27, z + 0.2, Math.PI / 2);
      addQueti(false, x, 5.27, z - 0.2, Math.PI / 2);
    }
  }

  // ---------------------------------------------------------------------------
  // Ground-floor walls, windows and doorway
  // ---------------------------------------------------------------------------
  const f = L.wallFrontZ;
  const b = L.wallBackZ;
  const wallH = L.wallTopY - L.wallBottomY;
  const wallMidY = (L.wallTopY + L.wallBottomY) / 2;

  // Front wall is split around the central opening.
  batch.box(mats.brownWood, 4.65, wallH, 0.3, -3.625, wallMidY, f - 0.15);
  batch.box(mats.brownWood, 4.65, wallH, 0.3, 3.625, wallMidY, f - 0.15);
  batch.box(mats.brownWood, 2.6, 0.76, 0.3, 0, 5.12, f - 0.15);
  // Back and side walls of the inner hall.
  batch.box(mats.brownWood, L.wallWidth, wallH, 0.3, 0, wallMidY, b + 0.15);
  batch.box(mats.brownWood, 0.3, wallH, L.wallDepth, -L.wallWidth / 2 + 0.15, wallMidY, L.wallCenterZ);
  batch.box(mats.brownWood, 0.3, wallH, L.wallDepth, L.wallWidth / 2 - 0.15, wallMidY, L.wallCenterZ);

  // Timber battens and horizontal bands of the front wall.
  for (const x of [-3.74, -1.28, 1.28, 3.74, -5.86, 5.86]) {
    batch.box(mats.darkWood, 0.2, wallH - 0.06, 0.22, x, wallMidY, f + 0.015);
    batch.box(mats.goldDull, 0.22, 0.075, 0.26, x, 4.76, f + 0.03);
  }
  for (const y of [2.18, 4.79]) {
    batch.box(mats.darkWood, 11.66, 0.13, 0.22, 0, y, f + 0.01);
    batch.box(mats.goldDull, 11.66, 0.035, 0.235, 0, y + 0.065, f + 0.015);
  }
  batch.box(mats.darkWood, 11.66, 0.16, 0.24, 0, 2.0, f + 0.005);
  batch.box(mats.stoneShade, 11.82, 0.34, 0.38, 0, 1.66, f - 0.005);

  const frontWindowSpecs = [
    { x: -4.82, width: 1.54, factor: 0.82 },
    { x: -2.48, width: 1.74, factor: 1.0 },
    { x: 2.48, width: 1.74, factor: 0.9 },
    { x: 4.82, width: 1.54, factor: 1.04 },
  ];
  for (const spec of frontWindowSpecs) {
    const height = spec.width * (656 / 512);
    const yc = 4.55 - height / 2;
    addWindow({
      root, mats, getPaper,
      x: spec.x,
      y: yc,
      z: f + 0.025,
      width: spec.width,
      height,
      paperFactor: spec.factor,
      name: 'lower-front:lattice',
    });
  }
  // Slender muntin-like secondary mullions between front bays
  for (const x of [-3.74, -1.28, 1.28, 3.74]) {
    batch.box(mats.brownWood, 0.15, 2.8, 0.2, x, 3.58, f + 0.14);
  }

  // Back windows
  for (const [i, spec] of [
    { x: -4.2, factor: 0.78 },
    { x: -1.42, factor: 0.88 },
    { x: 1.42, factor: 0.84 },
    { x: 4.2, factor: 0.94 },
  ].entries()) {
    const width = 1.62;
    addWindow({
      root, mats, getPaper,
      x: spec.x,
      y: 4.55 - width * (656 / 512) / 2,
      z: b - 0.025,
      width,
      height: width * (656 / 512),
      rotationY: Math.PI,
      paperFactor: spec.factor,
      name: 'lower-back:lattice',
    });
  }

  // Side windows
  for (const sx of [-1, 1]) {
    const specs = [
      { z: -2.72, width: 1.5, factor: 0.85 },
      { z: -0.55, width: 1.66, factor: 0.95 },
      { z: 1.68, width: 1.56, factor: 0.9 },
    ];
    for (const spec of specs) {
      const height = spec.width * (656 / 512);
      addWindow({
        root, mats, getPaper,
        x: sx * (L.wallWidth / 2) + sx * 0.025,
        y: 4.5 - height / 2,
        z: spec.z,
        width: spec.width,
        height,
        rotationY: sx * Math.PI / 2,
        paperFactor: spec.factor,
        name: 'lower-side:lattice',
      });
    }
    // dark corner posts / belt on the side wall
    batch.box(mats.darkWood, 0.2, 3.7, 0.2, sx * (L.wallWidth / 2 + 0.03), 3.4, L.wallCenterZ);
  }

  // Transom over the central portal: a warm paper panel behind pierced wood.
  const transomPaper = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 0.44), getPaper(0.42));
  transomPaper.position.set(0, 5.09, f + 0.295);
  root.add(transomPaper);
  const transom = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 0.44), mats.fretwork);
  transom.position.set(0, 5.09, f + 0.32);
  root.add(transom);

  createDoorAndInterior({ root, mats, getPaper, fx, batch });

  // ---------------------------------------------------------------------------
  // Roofs
  // ---------------------------------------------------------------------------
  const lowerRoof = createRoof({
    name: 'roof:lower',
    ...R.lower,
    gables: false,
    ridgeOrnaments: false,
    materials: mats,
    batch,
    woodBatch: batch,
  });
  root.add(lowerRoof.group);
  addEaveLights({ root, fx, mats, roofPoints: lowerRoof, roof: { ...lowerRoof, cfg: R.lower } });

  // Bracket ring under lower eave
  addBracketRing(batch, mats, {
    xHalf: 8.22,
    zFront: 5.42,
    zBack: -6.38,
    originY: 5.9,
    scale: 0.63,
    spacing: 1.38,
  });

  // ---------------------------------------------------------------------------
  // Upper storey
  // ---------------------------------------------------------------------------
  const uCenterY = (U.bottomY + U.topY) / 2;
  const uHeight = U.topY - U.bottomY;
  batch.box(mats.plaster, U.width, uHeight, U.depth, 0, uCenterY, U.centerZ);
  batch.box(mats.darkWood, U.width + 0.28, 0.18, U.depth + 0.28, 0, U.bottomY + 0.42, U.centerZ);
  batch.box(mats.darkWood, U.width + 0.22, 0.2, U.depth + 0.22, 0, U.topY - 0.07, U.centerZ);

  // Upper wall corner posts and bay pilasters
  for (const x of [-5.46, 5.46]) {
    for (const z of [U.frontZ + 0.02, U.backZ - 0.02]) {
      batch.box(mats.redWood, 0.22, 4.38, 0.22, x, 9.9, z);
      batch.box(mats.goldDull, 0.27, 0.07, 0.27, x, 8.08, z);
      batch.box(mats.goldDull, 0.27, 0.07, 0.27, x, 11.71, z);
    }
  }
  for (const x of [-3.24, -1.08, 1.08, 3.24]) {
    batch.box(mats.brownWood, 0.18, 2.76, 0.16, x, 9.47, U.frontZ + 0.075);
    batch.box(mats.goldDull, 0.22, 0.07, 0.2, x, 8.25, U.frontZ + 0.09);
    batch.box(mats.goldDull, 0.22, 0.07, 0.2, x, 10.67, U.frontZ + 0.09);
  }
  for (const sx of [-1, 1]) {
    for (const z of [-2.5, -0.45, 1.6]) {
      batch.box(mats.brownWood, 0.16, 2.76, 0.18, sx * (U.width / 2 + 0.075), 9.47, z);
      batch.box(mats.goldDull, 0.2, 0.07, 0.22, sx * (U.width / 2 + 0.09), 8.25, z);
      batch.box(mats.goldDull, 0.2, 0.07, 0.22, sx * (U.width / 2 + 0.09), 10.67, z);
    }
  }

  // Horizontal sill and carved frieze on upper facade
  const upperWindowW = 1.56;
  const upperWindowH = upperWindowW * (656 / 512);
  const upperWindowY = 9.53;
  for (const [i, x] of [-4.32, -2.16, 0, 2.16, 4.32].entries()) {
    const factor = [0.84, 1.0, 0.92, 0.98, 0.86][i];
    addWindow({
      root, mats, getPaper,
      x,
      y: upperWindowY,
      z: U.frontZ + 0.025,
      width: upperWindowW,
      height: upperWindowH,
      paperFactor: factor,
      name: 'upper-front:lattice',
    });
  }
  batch.box(mats.darkWood, 10.68, 0.12, 0.24, 0, 8.47, U.frontZ + 0.06);
  batch.box(mats.darkWood, 10.68, 0.12, 0.24, 0, 10.59, U.frontZ + 0.06);
  batch.box(mats.beamPainted, 10.55, 0.24, 0.09, 0, 10.6, U.frontZ + 0.18);
  batch.box(mats.goldDull, 10.62, 0.035, 0.105, 0, 10.742, U.frontZ + 0.185);

  // Back upper windows
  for (const [i, x] of [-3.05, 0, 3.05].entries()) {
    addWindow({
      root, mats, getPaper,
      x,
      y: upperWindowY,
      z: U.backZ - 0.025,
      width: 1.58,
      height: 1.58 * (656 / 512),
      rotationY: Math.PI,
      paperFactor: [0.84, 0.95, 0.9][i],
      name: 'upper-back:lattice',
    });
  }
  batch.box(mats.beamPainted, 10.55, 0.24, 0.09, 0, 10.6, U.backZ - 0.18);
  // Side upper windows
  for (const sx of [-1, 1]) {
    for (const [i, z] of [-2.32, -0.45, 1.42].entries()) {
      addWindow({
        root, mats, getPaper,
        x: sx * (U.width / 2 + 0.025),
        y: upperWindowY,
        z,
        width: 1.45,
        height: 1.45 * (656 / 512),
        rotationY: sx * Math.PI / 2,
        paperFactor: [0.86, 1.0, 0.9][i],
        name: 'upper-side:lattice',
      });
    }
    batch.box(mats.beamPainted, 0.09, 0.24, 6.12, sx * (U.width / 2 + 0.18), 10.6, U.centerZ);
  }

  // Main plaque, framed as a real projecting piece.
  const plaqueW = 3.38;
  const plaqueH = plaqueW * (384 / 1024);
  const plaqueY = 11.32;
  const plaqueZ = U.frontZ + 0.25;
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(plaqueW, plaqueH), mats.plaque);
  plaque.position.set(0, plaqueY, plaqueZ);
  plaque.name = 'plaque:mingyuan';
  root.add(plaque);
  batch.box(mats.darkWood, plaqueW + 0.34, 0.16, 0.16, 0, plaqueY + plaqueH / 2 + 0.065, plaqueZ - 0.04);
  batch.box(mats.darkWood, plaqueW + 0.34, 0.16, 0.16, 0, plaqueY - plaqueH / 2 - 0.065, plaqueZ - 0.04);
  batch.box(mats.darkWood, 0.16, plaqueH + 0.29, 0.16, -plaqueW / 2 - 0.065, plaqueY, plaqueZ - 0.04);
  batch.box(mats.darkWood, 0.16, plaqueH + 0.29, 0.16, plaqueW / 2 + 0.065, plaqueY, plaqueZ - 0.04);
  batch.box(mats.goldDull, plaqueW + 0.5, 0.035, 0.09, 0, plaqueY + plaqueH / 2 + 0.145, plaqueZ - 0.025);
  batch.box(mats.goldDull, plaqueW + 0.5, 0.035, 0.09, 0, plaqueY - plaqueH / 2 - 0.145, plaqueZ - 0.025);

  // Eave brackets of the upper roof
  addBracketRing(batch, mats, {
    xHalf: 6.5,
    zFront: U.frontZ + 0.9,
    zBack: U.backZ - 0.9,
    originY: 12.0,
    scale: 0.57,
    spacing: 1.48,
  });

  const upperRoof = createRoof({
    name: 'roof:upper',
    ...R.upper,
    gables: true,
    ridgeOrnaments: true,
    materials: mats,
    batch,
    woodBatch: batch,
  });
  root.add(upperRoof.group);
  addEaveLights({ root, fx, mats, roofPoints: upperRoof, roof: { ...upperRoof, cfg: R.upper } });

  // ---------------------------------------------------------------------------
  // Lanterns and warm point lights
  // ---------------------------------------------------------------------------
  for (const x of [-6.08, -3.04, 3.04, 6.08]) {
    addHangingLantern({ root, batch, mats, fx, x, y: 4.72, z: L.frontZ + 0.03, factor: x === 3.04 ? 1 : 0.85 });
  }
  for (const sx of [-1, 1]) {
    addHangingLantern({ root, batch, mats, fx, x: sx * 7.58, y: 4.72, z: 0.02, factor: 0.82, scale: 0.92 });
  }

  // Warm facade washes (only visible at dusk/night)
  fx.lights.push(
    makePointLightFx('#ffc07e', 34, 13, 2, [-5.1, 5.05, 4.9]),
    makePointLightFx('#ffc07e', 34, 13, 2, [5.1, 5.05, 4.9]),
    makePointLightFx('#ffd09a', 26, 12, 2, [0, 11.28, 3.55]),
    makePointLightFx('#ffbb79', 19, 10, 2, [8.25, 4.8, -0.55]),
    makePointLightFx('#ffbb79', 19, 10, 2, [-8.25, 4.8, -0.55]),
  );

  root.add(batch.build({ castShadow: true, receiveShadow: true, name: 'mingyuan:architecture-batch' }));
  return { root, anchors: SCENE_ANCHORS };
}

function makePointLightFx(color, intensity, distance, decay, position) {
  const light = new THREE.PointLight(color, 0, distance, decay);
  light.position.set(...position);
  return { light, baseIntensity: intensity };
}

export { addCourtyardLamp };
