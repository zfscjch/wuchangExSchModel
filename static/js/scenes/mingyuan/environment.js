import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GeometryBatch, composeMatrix } from '../../core/batch.js';
import { createRng, randRange, pick } from '../../core/random.js';
import { addCourtyardLamp } from './building.js';
import { LAYOUT } from './layout.js';

const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);

const PALETTES = {
  camphor: {
    leaves: ['#52733e', '#608247', '#6d8c4f', '#466839', '#7e9655', '#577b44', '#4d6f3d'],
    accents: ['#af9651', '#c2a45c', '#927d43'],
    accentChance: 0.035,
    cores: ['#30482c', '#385231', '#405d36', '#2d452b'],
  },
  camphorGold: {
    leaves: ['#54753e', '#66864a', '#708e4e', '#4b6b3a', '#829954', '#597b43'],
    accents: ['#b99a4f', '#c9a95b', '#d2b56a', '#9d8344'],
    accentChance: 0.13,
    cores: ['#324a2d', '#3c5632', '#456038', '#2f452c'],
  },
  ginkgo: {
    leaves: ['#bca05a', '#c8ae67', '#b19550', '#d0b875', '#a38a48', '#c2a65f'],
    accents: ['#d8c184', '#cfb573'],
    accentChance: 0.08,
    cores: ['#786739', '#83703f', '#6d613a', '#8b7848'],
  },
};

const TREE_SPECS = [
  { x: -13.4, z: -11.5, height: 15.2, spread: 6.9, trunkRadius: 0.64, leaves: 1450, seed: 101, palette: 'camphor' },
  { x: 13.9, z: -11.9, height: 15.0, spread: 6.7, trunkRadius: 0.61, leaves: 1400, seed: 102, palette: 'camphorGold' },
  { x: -17.1, z: 1.1, height: 13.9, spread: 5.9, trunkRadius: 0.55, leaves: 1250, seed: 103, palette: 'camphor' },
  { x: 17.5, z: 2.1, height: 14.3, spread: 5.9, trunkRadius: 0.56, leaves: 1250, seed: 104, palette: 'camphorGold' },
  { x: -15.8, z: 31.9, height: 11.7, spread: 4.9, trunkRadius: 0.46, leaves: 980, seed: 105, palette: 'camphor', groundY: 0.2 },
  { x: 24.6, z: -4.0, height: 12.0, spread: 5.1, trunkRadius: 0.47, leaves: 760, seed: 118, palette: 'ginkgo' },
  { x: -26.5, z: -14.6, height: 13.5, spread: 5.8, trunkRadius: 0.5, leaves: 620, seed: 107, palette: 'camphor' },
  { x: 27.0, z: -14.2, height: 13.3, spread: 5.6, trunkRadius: 0.5, leaves: 620, seed: 108, palette: 'camphorGold' },
  { x: 0.5, z: -24.4, height: 15.5, spread: 6.4, trunkRadius: 0.58, leaves: 800, seed: 109, palette: 'camphor' },
  { x: -31.0, z: 8.0, height: 12.6, spread: 5.5, trunkRadius: 0.48, leaves: 560, seed: 110, palette: 'camphor' },
  { x: 32.0, z: 11.0, height: 12.9, spread: 5.6, trunkRadius: 0.5, leaves: 580, seed: 111, palette: 'camphor' },
  { x: -31.0, z: 24.0, height: 12.2, spread: 5.4, trunkRadius: 0.5, leaves: 520, seed: 112, palette: 'camphorGold' },
  { x: 31.0, z: 24.0, height: 12.3, spread: 5.5, trunkRadius: 0.48, leaves: 520, seed: 113, palette: 'ginkgo' },
  { x: -9.5, z: -23.2, height: 12.5, spread: 5.2, trunkRadius: 0.48, leaves: 500, seed: 114, palette: 'camphor' },
  { x: 12.2, z: -25.7, height: 12.8, spread: 5.4, trunkRadius: 0.5, leaves: 500, seed: 115, palette: 'camphor' },
  { x: -40.0, z: -4.0, height: 12.1, spread: 5.8, trunkRadius: 0.5, leaves: 380, seed: 116, palette: 'camphor' },
  { x: 40.0, z: 0.0, height: 12.0, spread: 5.8, trunkRadius: 0.5, leaves: 380, seed: 117, palette: 'camphor' },
  { x: -38.0, z: 39.0, height: 11.8, spread: 5.6, trunkRadius: 0.48, leaves: 360, seed: 119, palette: 'camphorGold' },
  { x: 39.0, z: 40.0, height: 11.8, spread: 5.6, trunkRadius: 0.48, leaves: 360, seed: 120, palette: 'camphor' },
  { x: -7.8, z: -30.5, height: 18.5, spread: 7.0, trunkRadius: 0.64, leaves: 1000, seed: 121, palette: 'camphor' },
  { x: 8.4, z: -31.0, height: 19.0, spread: 7.2, trunkRadius: 0.66, leaves: 1050, seed: 122, palette: 'camphorGold' },
  { x: -23.0, z: -28.0, height: 15.5, spread: 6.2, trunkRadius: 0.54, leaves: 620, seed: 123, palette: 'camphor' },
  { x: 24.0, z: -29.0, height: 16.0, spread: 6.4, trunkRadius: 0.54, leaves: 650, seed: 124, palette: 'camphor' },
  { x: -39.0, z: -25.0, height: 14.5, spread: 6.0, trunkRadius: 0.5, leaves: 420, seed: 125, palette: 'camphor' },
  { x: 39.0, z: -25.0, height: 14.2, spread: 5.9, trunkRadius: 0.5, leaves: 420, seed: 126, palette: 'camphorGold' },
  { x: -48.0, z: -12.0, height: 14.8, spread: 6.0, trunkRadius: 0.5, leaves: 400, seed: 127, palette: 'camphor' },
  { x: 50.0, z: -10.0, height: 14.2, spread: 5.8, trunkRadius: 0.5, leaves: 400, seed: 128, palette: 'camphor' },
  { x: -44.0, z: 15.0, height: 13.0, spread: 5.4, trunkRadius: 0.48, leaves: 360, seed: 129, palette: 'camphor' },
  { x: 45.0, z: 16.0, height: 13.2, spread: 5.6, trunkRadius: 0.48, leaves: 380, seed: 130, palette: 'ginkgo' },
  { x: -32.0, z: 38.0, height: 13.0, spread: 5.6, trunkRadius: 0.48, leaves: 380, seed: 131, palette: 'ginkgo' },
];

function addLimb(batch, material, start, end, radiusStart, radiusEnd, radialSegments = 7) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const length = direction.length();
  if (length < 0.001) return;
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  const quaternion = new THREE.Quaternion().setFromUnitVectors(UP, direction.normalize());
  const matrix = new THREE.Matrix4().compose(mid, quaternion, new THREE.Vector3(1, 1, 1));
  batch.add(
    new THREE.CylinderGeometry(radiusEnd, radiusStart, length, radialSegments, 1),
    material,
    matrix,
  );
}

function buildTree({ spec, root, mats, barkBatch, treeGroups, quality }) {
  const rng = createRng(spec.seed);
  const palette = PALETTES[spec.palette] || PALETTES.camphor;
  const foliage = new THREE.Group();
  foliage.name = `tree:${spec.seed}`;
  foliage.position.set(spec.x, 0, spec.z);
  root.add(foliage);

  const baseY = spec.groundY ?? 0.07;
  const h = spec.height;
  const spread = spec.spread;
  const baseRadius = spec.trunkRadius;

  const bendX = (rng() - 0.5) * h * 0.07;
  const bendZ = (rng() - 0.5) * h * 0.07;
  const world = (x, y, z) => new THREE.Vector3(x + spec.x, y, z + spec.z);
  const p0 = world(0, baseY, 0);
  const p1 = world(bendX * 0.32, baseY + h * 0.18, bendZ * 0.32);
  const p2 = world(bendX * 0.8, baseY + h * 0.4, bendZ * 0.8);
  const p3 = world(bendX, baseY + h * 0.64, bendZ);

  addLimb(barkBatch, mats.bark, p0, p1, baseRadius * 1.08, baseRadius * 0.82, 9);
  addLimb(barkBatch, mats.bark, p1, p2, baseRadius * 0.84, baseRadius * 0.66, 8);
  addLimb(barkBatch, mats.bark, p2, p3, baseRadius * 0.68, baseRadius * 0.42, 8);

  // A few root flares anchor the tall trunks to the ground.
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * TAU + rng() * 0.7;
    const r0 = baseRadius * 0.42;
    const r1 = baseRadius * (1.25 + rng() * 0.28);
    addLimb(
      barkBatch,
      mats.bark,
      world(Math.cos(angle) * r0, baseY + baseRadius * 0.55, Math.sin(angle) * r0),
      world(Math.cos(angle) * r1, baseY - 0.04, Math.sin(angle) * r1),
      baseRadius * 0.32,
      baseRadius * 0.12,
      6,
    );
  }

  // Crown is built from overlapping ellipsoid lobes for a broad, irregular canopy.
  const crownCenter = new THREE.Vector3(bendX, baseY + h * 0.76, bendZ);
  const lobes = [];
  const lobeCount = 7 + Math.floor(rng() * 3);
  for (let i = 0; i < lobeCount; i += 1) {
    const angle = rng() * TAU;
    const radial = Math.sqrt(rng()) * spread * 0.46;
    const rx = spread * randRange(rng, 0.27, 0.37);
    const ry = h * randRange(rng, 0.1, 0.15);
    lobes.push({
      center: crownCenter.clone().add(new THREE.Vector3(
        Math.cos(angle) * radial,
        randRange(rng, -h * 0.105, h * 0.145),
        Math.sin(angle) * radial,
      )),
      rx,
      ry,
      rz: rx * randRange(rng, 0.86, 1.12),
    });
  }
  // A top lobe unifies the silhouette.
  lobes.push({
    center: crownCenter.clone().add(new THREE.Vector3(bendX * 0.18, h * 0.135, bendZ * 0.18)),
    rx: spread * 0.32,
    ry: h * 0.13,
    rz: spread * 0.31,
  });

  for (const lobe of lobes) {
    const frac = 0.35 + rng() * 0.4;
    const start = new THREE.Vector3(
      bendX * frac,
      baseY + h * (0.28 + frac * 0.42),
      bendZ * frac,
    );
    const end = lobe.center.clone().lerp(start, 0.2);
    const mid = start.clone().lerp(end, 0.52);
    mid.y += h * randRange(rng, 0.02, 0.065);
    // Crown lobes live in the swaying group's local space; branch tubes live
    // in the static bark batch, so lift them into the tree's world position.
    start.x += spec.x;
    start.z += spec.z;
    end.x += spec.x;
    end.z += spec.z;
    mid.x += spec.x;
    mid.z += spec.z;
    const rStart = baseRadius * randRange(rng, 0.3, 0.42);
    addLimb(barkBatch, mats.bark, start, mid, rStart, rStart * 0.58, 6);
    addLimb(barkBatch, mats.bark, mid, end, rStart * 0.58, 0.045, 6);
  }

  // Rejection-free scatter through the union of lobes; weights favour larger lobes.
  const leafQuality = (quality === 'low' ? 0.55 : quality === 'medium' ? 0.8 : 1) * 1.9;
  const leafCount = Math.max(160, Math.round(spec.leaves * leafQuality));
  const leafGeometry = new THREE.PlaneGeometry(1, 0.667);
  const leaves = new THREE.InstancedMesh(leafGeometry, mats.leaf, leafCount);
  leaves.name = `tree:${spec.seed}:leaves`;
  leaves.frustumCulled = false;
  leaves.receiveShadow = true;
  leaves.castShadow = false;
  leaves.instanceMatrix.setUsage(THREE.StaticDrawUsage);

  const weights = lobes.map((lobe) => lobe.rx * lobe.ry * lobe.rz);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const leafPalette = palette.leaves.map((hex) => new THREE.Color(hex));
  const accentPalette = palette.accents.map((hex) => new THREE.Color(hex));
  const leafSize = spec.leafSize ?? 1.22;

  for (let i = 0; i < leafCount; i += 1) {
    let cursor = rng() * totalWeight;
    let lobe = lobes[0];
    for (let j = 0; j < lobes.length; j += 1) {
      cursor -= weights[j];
      if (cursor <= 0) {
        lobe = lobes[j];
        break;
      }
    }
    const z = rng() * 2 - 1;
    const theta = rng() * TAU;
    const radial = 0.42 + 0.58 * Math.cbrt(rng());
    const rxy = Math.sqrt(Math.max(0, 1 - z * z));
    dummy.position.set(
      lobe.center.x + radial * rxy * Math.cos(theta) * lobe.rx,
      lobe.center.y + radial * z * lobe.ry,
      lobe.center.z + radial * rxy * Math.sin(theta) * lobe.rz,
    );
    dummy.rotation.set(rng() * TAU, rng() * TAU, rng() * TAU);
    const size = leafSize * randRange(rng, 0.3, 0.5);
    dummy.scale.set(size, size, size);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);

    const useAccent = rng() < palette.accentChance;
    color.copy(pick(rng, useAccent ? accentPalette : leafPalette));
    color.multiplyScalar(randRange(rng, 0.82, 1.12));
    leaves.setColorAt(i, color);
  }
  leaves.instanceColor.needsUpdate = true;
  leaves.instanceMatrix.needsUpdate = true;

  // Darker inner volumes make the canopy read as a mass, not just loose cards.
  const coreGeometry = new THREE.IcosahedronGeometry(1, 1);
  const cores = new THREE.InstancedMesh(coreGeometry, mats.foliageCore, lobes.length);
  cores.name = `tree:${spec.seed}:core`;
  // Leaf cards stay lightweight; large dark core shadows would flatten the
  // sunlit timber facade, so only static trunks and branches cast canopy shade.
  cores.castShadow = false;
  cores.receiveShadow = true;
  cores.frustumCulled = false;
  const corePalette = palette.cores.map((hex) => new THREE.Color(hex));
  for (let i = 0; i < lobes.length; i += 1) {
    const lobe = lobes[i];
    dummy.position.copy(lobe.center);
    dummy.position.y -= lobe.ry * 0.08;
    dummy.rotation.set(rng() * TAU, rng() * TAU, rng() * TAU);
    dummy.scale.set(lobe.rx * 0.36, lobe.ry * 0.46, lobe.rz * 0.36);
    dummy.updateMatrix();
    cores.setMatrixAt(i, dummy.matrix);
    color.copy(pick(rng, corePalette)).multiplyScalar(randRange(rng, 0.86, 1.05));
    cores.setColorAt(i, color);
  }
  cores.instanceColor.needsUpdate = true;

  foliage.add(cores, leaves);
  treeGroups.push({
    group: foliage,
    phase: rng() * TAU,
    speed: randRange(rng, 0.25, 0.38),
    amount: randRange(rng, 0.0018, 0.0034),
  });
}

function createPottedPlants(root, batch, mats) {
  const potProfile = [
    [0.0, 0.0],
    [0.24, 0.0],
    [0.28, 0.04],
    [0.31, 0.2],
    [0.35, 0.46],
    [0.38, 0.5],
    [0.33, 0.5],
    [0.27, 0.08],
    [0.0, 0.08],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  for (const sx of [-1, 1]) {
    for (const xAbs of [11.45, 9.28, 7.2]) {
      const x = sx * xAbs;
      const z = 7.62;
      const y = LAYOUT.terrace.topY;
      batch.add(new THREE.LatheGeometry(potProfile, 14), mats.pot, composeMatrix(x, y, z));
      batch.cylinder(mats.stoneShade, 0.28, 0.3, 0.06, 12, x, y + 0.51, z);
      // Clipped little boxwood standard in each pot.
      batch.cylinder(mats.bark, 0.045, 0.065, 0.68, 7, x, y + 0.84, z);
      batch.sphere(mats.boxwood, 0.39, 10, 8, x, y + 1.34, z, 1, 1.12, 1);
      batch.sphere(mats.boxwood, 0.28, 9, 7, x + 0.13, y + 1.55, z - 0.05, 1, 1, 1);
      batch.sphere(mats.boxwood, 0.26, 9, 7, x - 0.14, y + 1.25, z + 0.08, 1, 0.9, 1);
    }
  }
  void root;
}

function addFlowerDrifts(root, mats) {
  const rng = createRng(317);
  const count = 260;
  const geometry = new THREE.SphereGeometry(0.065, 6, 4);
  const mesh = new THREE.InstancedMesh(geometry, mats.flower, count);
  mesh.name = 'garden:flowers';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  const palette = ['#f1e4c8', '#eed4c5', '#dca7a0', '#f2d78b', '#fff2d9'].map((c) => new THREE.Color(c));
  const dummy = new THREE.Object3D();
  let placed = 0;
  for (let attempt = 0; attempt < 1400 && placed < count; attempt += 1) {
    const side = rng() > 0.5 ? 1 : -1;
    const x = side * randRange(rng, 10.52, 11.02);
    const z = randRange(rng, 17.05, 34.1);
    if (rng() < 0.25 && Math.abs(z - 19.4) < 1.2) continue;
    dummy.position.set(x + (rng() - 0.5) * 0.42, 0.62 + rng() * 0.35, z);
    const s = randRange(rng, 0.65, 1.25);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(rng() * TAU, rng() * TAU, rng() * TAU);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    mesh.setColorAt(placed, pick(rng, palette));
    placed += 1;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  root.add(mesh);
}

function addLawnBed({ root, batch, mats, x, z, width, depth, side }) {
  const curbGeo = new RoundedBoxGeometry(width + 0.46, 0.18, depth + 0.46, 4, 0.48);
  batch.add(curbGeo, mats.stoneShade, composeMatrix(x, 0.075, z));
  const grassGeo = new RoundedBoxGeometry(width, 0.18, depth, 4, 0.42);
  batch.add(grassGeo, mats.grass, composeMatrix(x, 0.14, z));

  // Clipped boxwood borders along the inner, path-facing edge of each lawn.
  const hedgeMat = mats.boxwood;
  const innerX = side * (Math.abs(x) - width / 2 + 0.56);
  batch.add(
    new RoundedBoxGeometry(0.8, 0.62, depth - 1.85, 4, 0.29),
    hedgeMat,
    composeMatrix(innerX, 0.57, z),
  );
  // A low outer hedge closes the garden room without blocking the tree trunks.
  batch.add(
    new RoundedBoxGeometry(0.62, 0.52, depth - 5.6, 4, 0.26),
    hedgeMat,
    composeMatrix(side * (Math.abs(x) + width / 2 - 0.48), 0.52, z),
  );

  // Corner topiary balls.
  for (const [dx, dz, r] of [
    [-width / 2 + 1.28, -depth / 2 + 1.32, 0.64],
    [width / 2 - 1.28, -depth / 2 + 1.32, 0.58],
    [-width / 2 + 1.25, depth / 2 - 1.3, 0.7],
    [width / 2 - 1.28, depth / 2 - 1.28, 0.62],
  ]) {
    batch.sphere(hedgeMat, r, 11, 8, x + dx, 0.47 + r * 0.72, z + dz, 1.05, 0.9, 1.05);
  }
}

function addBench(batch, mats, x, z) {
  batch.box(mats.stoneShade, 0.42, 0.42, 0.34, x, 0.24, z - 0.74);
  batch.box(mats.stoneShade, 0.42, 0.42, 0.34, x, 0.24, z + 0.74);
  batch.box(mats.stoneLight, 0.68, 0.14, 2.18, x, 0.53, z);
  batch.box(mats.stoneShade, 0.76, 0.07, 2.26, x, 0.24, z);
  for (const dz of [-0.45, 0.45]) {
    batch.box(mats.stone, 0.46, 0.055, 0.86, x, 0.624, z + dz);
  }
}

export function createMingyuanCourtyard({ materials: mats, fx, quality = 'high' }) {
  const root = new THREE.Group();
  root.name = 'mingyuan:courtyard';
  const batch = new GeometryBatch();
  const barkBatch = new GeometryBatch();
  const treeGroups = [];

  // Lawns and a broad paved forecourt.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), mats.grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.045;
  ground.receiveShadow = true;
  ground.name = 'site:lawn-base';
  root.add(ground);

  const paving = new THREE.Mesh(new THREE.PlaneGeometry(52, 62), mats.paving);
  paving.rotation.x = -Math.PI / 2;
  paving.position.set(0, 0.0, 20.5);
  paving.receiveShadow = true;
  paving.name = 'site:forecourt-paving';
  root.add(paving);

  // Restrained stone inlays outline the processional axis.
  for (const sx of [-1, 1]) {
    batch.box(mats.stoneShade, 0.3, 0.028, 29.6, sx * 8.92, 0.018, 30.7);
    batch.box(mats.stoneLight, 0.12, 0.032, 29.3, sx * 8.55, 0.022, 30.7);
  }
  batch.box(mats.stoneShade, 19.2, 0.026, 0.34, 0, 0.018, 15.82);
  batch.box(mats.stoneLight, 19.0, 0.03, 0.13, 0, 0.024, 15.62);
  batch.box(mats.stoneShade, 21.6, 0.026, 0.34, 0, 0.018, 36.35);
  batch.box(mats.stoneLight, 21.4, 0.03, 0.13, 0, 0.024, 36.56);

  // Bronze-and-stone compass medallion in the forecourt.
  const medallionZ = 26.1;
  const medallion = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), mats.emblem);
  medallion.rotation.x = -Math.PI / 2;
  medallion.position.set(0, 0.036, medallionZ);
  medallion.receiveShadow = true;
  medallion.name = 'site:mingyuan-medallion';
  root.add(medallion);
  const halo = new THREE.Mesh(new THREE.RingGeometry(2.165, 2.43, 80), mats.goldDull);
  halo.rotation.x = -Math.PI / 2;
  halo.position.set(0, 0.026, medallionZ);
  halo.receiveShadow = true;
  root.add(halo);
  const halo2 = new THREE.Mesh(new THREE.RingGeometry(2.46, 2.52, 80), mats.stoneShade);
  halo2.rotation.x = -Math.PI / 2;
  halo2.position.set(0, 0.02, medallionZ);
  halo2.receiveShadow = true;
  root.add(halo2);

  for (const side of [-1, 1]) {
    addLawnBed({
      root,
      batch,
      mats,
      x: side * 15.15,
      z: 25.6,
      width: 10.2,
      depth: 19.0,
      side,
    });
  }
  addFlowerDrifts(root, mats);
  createPottedPlants(root, batch, mats);
  addBench(batch, mats, -7.38, 29.3);
  addBench(batch, mats, 7.38, 29.3);

  // Trees frame the pavilion, with golden foliage carried from the campus imagery.
  for (const spec of TREE_SPECS) {
    buildTree({ spec, root, mats, barkBatch, treeGroups, quality });
  }
  root.add(barkBatch.build({ castShadow: true, receiveShadow: true, name: 'site:tree-trunks' }));

  // Courtyard lanterns: the two nearest the steps also cast a small warm pool.
  addCourtyardLamp({ root, batch, mats, fx, x: -8.48, z: 16.3, height: 3.12, light: true, factor: 0.92 });
  addCourtyardLamp({ root, batch, mats, fx, x: 8.48, z: 16.3, height: 3.12, light: true, factor: 0.92 });
  addCourtyardLamp({ root, batch, mats, fx, x: -8.48, z: 39.0, height: 3.12, light: false, factor: 0.86 });
  addCourtyardLamp({ root, batch, mats, fx, x: 8.48, z: 39.0, height: 3.12, light: false, factor: 0.86 });

  root.add(batch.build({ castShadow: true, receiveShadow: true, name: 'mingyuan:garden-batch' }));

  return { root, treeGroups };
}
