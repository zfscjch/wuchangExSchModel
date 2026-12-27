import * as THREE from 'three';
import { composeMatrix } from '../../core/batch.js';

const { lerp, clamp } = THREE.MathUtils;

/**
 * One sweeping roof: two curved front/back faces, two hip faces, upturned
 * corners, tube ridges and a geometric gable accent. Coordinates are world
 * space so repeated pieces can share the building's merged geometry batches.
 */
export function createRoof({
  name = 'roof',
  width,
  depth,
  ridgeHalf,
  height,
  baseY,
  centerZ = 0,
  cornerLift = 0.75,
  flareX = 0.55,
  flareZ = 0.34,
  gables = false,
  ridgeOrnaments = true,
  materials,
  batch,
  woodBatch,
}) {
  const group = new THREE.Group();
  group.name = name;
  const cfg = { width, depth, ridgeHalf, height, baseY, centerZ, cornerLift, flareX, flareZ };
  const profile = (v) => 1 - Math.pow(v, 0.82);
  const cornerAmount = (u, v) => Math.pow(Math.abs(u), 6) * Math.pow(v, 5);

  const frontBackPoint = (sign, u, v) => {
    const c = cornerAmount(u, v);
    const half = lerp(ridgeHalf, width / 2, v);
    return new THREE.Vector3(
      u * half + Math.sign(u) * flareX * c,
      baseY + height * profile(v) + cornerLift * c,
      centerZ + sign * (depth / 2 * v + flareZ * c),
    );
  };

  const sidePoint = (sx, u, v) => {
    const c = cornerAmount(u, v);
    const half = lerp(ridgeHalf, width / 2, v);
    return new THREE.Vector3(
      sx * (half + flareX * c),
      baseY + height * profile(v) + cornerLift * c,
      centerZ + u * depth / 2 * v + Math.sign(u) * flareZ * c,
    );
  };

  const tileColSpacing = 0.355;
  const tileRowSpacing = 0.39;
  const slopeLen = Math.hypot(height, depth / 2);

  const makeSurface = (pointFn, uCount, vCount, uSpan) => {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let iv = 0; iv <= vCount; iv += 1) {
      const v = iv / vCount;
      for (let iu = 0; iu <= uCount; iu += 1) {
        const u = (iu / uCount) * 2 - 1;
        const p = pointFn(u, v);
        positions.push(p.x, p.y, p.z);
        uvs.push(
          (u * 0.5 + 0.5) * uSpan / (tileColSpacing * 4),
          v * (slopeLen / (tileRowSpacing * 4)),
        );
      }
    }
    for (let iv = 0; iv < vCount; iv += 1) {
      for (let iu = 0; iu < uCount; iu += 1) {
        const a = iv * (uCount + 1) + iu;
        const b = a + 1;
        const c = a + (uCount + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, materials.roofTile);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  group.add(
    makeSurface((u, v) => frontBackPoint(1, u, v), 44, 18, width),
    makeSurface((u, v) => frontBackPoint(-1, u, v), 44, 18, width),
    makeSurface((u, v) => sidePoint(1, u, v), 24, 18, depth),
    makeSurface((u, v) => sidePoint(-1, u, v), 24, 18, depth),
  );

  const curveFrom = (points) => new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const addTube = (material, curve, radius, segments = 42, radial = 7) => {
    batch.add(new THREE.TubeGeometry(curve, segments, radius, radial, false), material);
  };
  const sampleEave = (fn, from = -1, to = 1, count = 36) => {
    const points = [];
    for (let i = 0; i <= count; i += 1) {
      const u = lerp(from, to, i / count);
      points.push(fn(u));
    }
    return points;
  };

  // Eave edges: slate drip edge with a timber fascia just below it.
  for (const sign of [1, -1]) {
    const fn = (u) => frontBackPoint(sign, u, 1);
    const edge = sampleEave(fn, -1, 1, 40);
    addTube(materials.roofRidge, curveFrom(edge), 0.092, 56, 7);

    const wooden = sampleEave((u) => {
      const p = fn(u);
      p.y -= 0.19;
      p.z -= sign * 0.09;
      return p;
    }, -0.975, 0.975, 34);
    const curve = curveFrom(wooden);
    woodBatch.add(new THREE.TubeGeometry(curve, 46, 0.086, 6, false), materials.brownWood);
  }
  for (const sx of [1, -1]) {
    const fn = (u) => sidePoint(sx, u, 1);
    const edge = sampleEave(fn, -1, 1, 28);
    addTube(materials.roofRidge, curveFrom(edge), 0.092, 42, 7);

    const wooden = sampleEave((u) => {
      const p = fn(u);
      p.y -= 0.19;
      p.x -= sx * 0.09;
      return p;
    }, -0.97, 0.97, 24);
    const curve = curveFrom(wooden);
    woodBatch.add(new THREE.TubeGeometry(curve, 34, 0.086, 6, false), materials.brownWood);
  }

  // Four curved hip ridges sweep into upturned, horn-like tips.
  const cornerCurves = [];
  for (const sx of [1, -1]) {
    for (const sz of [1, -1]) {
      const points = [];
      const vs = [0.035, 0.13, 0.27, 0.43, 0.6, 0.76, 0.9, 1];
      for (const v of vs) points.push(frontBackPoint(sz, sx, v));
      const eave = points[points.length - 1].clone();
      points.push(
        eave.clone().add(new THREE.Vector3(sx * 0.2, 0.16, sz * 0.14)),
        eave.clone().add(new THREE.Vector3(sx * 0.5, 0.5, sz * 0.32)),
        eave.clone().add(new THREE.Vector3(sx * 0.72, 0.97, sz * 0.46)),
      );
      const curve = curveFrom(points);
      cornerCurves.push(curve);
      addTube(materials.roofRidge, curve, 0.128, 34, 7);

      // Ridge guardians: three subdued beads riding the last rise.
      for (let k = 0; k < 3; k += 1) {
        const at = curve.getPointAt(0.83 + k * 0.045);
        batch.add(
          new THREE.SphereGeometry(0.115 - k * 0.009, 8, 6),
          materials.roofRidge,
          composeMatrix(at.x, at.y + 0.17 + k * 0.02, at.z, 0, 0, 0, 1, 1.2, 1),
        );
      }
      batch.add(
        new THREE.SphereGeometry(0.095, 8, 6),
        materials.goldDull,
        composeMatrix(
          points[points.length - 1].x,
          points[points.length - 1].y + 0.06,
          points[points.length - 1].z,
        ),
      );
    }
  }

  // Main ridge and its curled chi-wen ends.
  const ridgeY = baseY + height;
  batch.cylinder(materials.roofRidge, 0.145, 0.17, ridgeHalf * 2 + 0.5, 9, 0, ridgeY + 0.085, centerZ, 0, 0, Math.PI / 2);
  batch.cylinder(materials.roofRidgeLight, 0.042, 0.042, ridgeHalf * 2 + 0.24, 6, 0, ridgeY + 0.235, centerZ, 0, 0, Math.PI / 2);
  for (let i = -Math.floor(ridgeHalf / 0.46); i <= Math.floor(ridgeHalf / 0.46); i += 1) {
    batch.sphere(materials.roofRidge, 0.055, 7, 5, i * 0.46, ridgeY + 0.225, centerZ, 1, 0.72, 1);
  }

  if (ridgeOrnaments) {
    for (const sx of [1, -1]) {
      const rh = ridgeHalf;
      const pts = [
        [sx * (rh - 0.12), ridgeY + 0.1, centerZ],
        [sx * (rh + 0.14), ridgeY + 0.3, centerZ],
        [sx * (rh + 0.38), ridgeY + 0.68, centerZ],
        [sx * (rh + 0.31), ridgeY + 1.08, centerZ],
        [sx * (rh + 0.02), ridgeY + 1.2, centerZ],
        [sx * (rh - 0.23), ridgeY + 1.0, centerZ],
      ].map((p) => new THREE.Vector3(...p));
      const curl = curveFrom(pts);
      addTube(materials.roofRidge, curl, 0.15, 24, 8);
      // Gold throat band where the horn grows out of the main ridge.
      batch.add(
        new THREE.TorusGeometry(0.155, 0.026, 6, 14),
        materials.goldDull,
        composeMatrix(sx * (rh + 0.01), ridgeY + 0.26, centerZ, 0, Math.PI / 2, 0.12),
      );
    }
  }

  // Radial tile ends and timber rafters under the eave.
  const capGeometry = new THREE.CylinderGeometry(0.07, 0.075, 0.075, 9);
  const rafterGeometry = new THREE.CylinderGeometry(0.045, 0.055, 0.54, 6);
  const capMatrices = [];
  const rafterMatrices = [];

  const addAlongEdge = (fn, orientation) => {
    const spacing = 0.382;
    const span = width;
    const count = Math.floor(span / spacing);
    for (let i = 1; i < count; i += 1) {
      const u = lerp(-0.965, 0.965, i / count);
      const p = fn(u);
      const position = p.clone();
      const q = new THREE.Quaternion();
      if (orientation === 'front' || orientation === 'back') {
        position.z += (orientation === 'front' ? 1 : -1) * 0.035;
        q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
      } else {
        position.x += (orientation === 'right' ? 1 : -1) * 0.035;
        q.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
      }
      capMatrices.push(new THREE.Matrix4().compose(position, q, new THREE.Vector3(1, 1, 1)));

      const rp = p.clone();
      if (orientation === 'front' || orientation === 'back') {
        rp.z -= (orientation === 'front' ? 1 : -1) * 0.25;
        rp.y -= 0.255;
        q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
      } else {
        rp.x -= (orientation === 'right' ? 1 : -1) * 0.25;
        rp.y -= 0.255;
        q.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
      }
      rafterMatrices.push(new THREE.Matrix4().compose(rp, q, new THREE.Vector3(1, 1, 1)));
    }
  };

  addAlongEdge((u) => frontBackPoint(1, u, 0.992), 'front');
  addAlongEdge((u) => frontBackPoint(-1, u, 0.992), 'back');
  const sideCount = Math.floor(depth / 0.382);
  // Side edges use the depth as span; reuse addAlongEdge with a custom mapper.
  const addAlongSide = (sx) => {
    for (let i = 1; i < sideCount; i += 1) {
      const u = lerp(-0.955, 0.955, i / sideCount);
      const p = sidePoint(sx, u, 0.992);
      const position = p.clone();
      position.x += sx * 0.035;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
      capMatrices.push(new THREE.Matrix4().compose(position, q, new THREE.Vector3(1, 1, 1)));

      const rp = p.clone();
      rp.x -= sx * 0.25;
      rp.y -= 0.255;
      rafterMatrices.push(new THREE.Matrix4().compose(rp, q.clone(), new THREE.Vector3(1, 1, 1)));
    }
  };
  addAlongSide(1);
  addAlongSide(-1);

  const caps = new THREE.InstancedMesh(capGeometry, materials.roofRidgeLight, capMatrices.length);
  caps.name = `${name}:tile-caps`;
  caps.castShadow = false;
  caps.receiveShadow = true;
  capMatrices.forEach((matrix, i) => caps.setMatrixAt(i, matrix));
  caps.instanceMatrix.needsUpdate = true;
  group.add(caps);

  const rafters = new THREE.InstancedMesh(rafterGeometry, materials.lightWood, rafterMatrices.length);
  rafters.name = `${name}:rafters`;
  rafters.castShadow = false;
  rafters.receiveShadow = true;
  rafterMatrices.forEach((matrix, i) => rafters.setMatrixAt(i, matrix));
  rafters.instanceMatrix.needsUpdate = true;
  group.add(rafters);

  // Ceiling underneath the curved roof; keeps the tile back faces hidden.
  const soffit = new THREE.Mesh(new THREE.PlaneGeometry(width - 1.05, depth - 1.05), materials.roofSoffit);
  soffit.rotation.x = -Math.PI / 2;
  soffit.position.set(0, baseY + 0.12, centerZ);
  soffit.receiveShadow = true;
  group.add(soffit);

  if (gables) {
    for (const sx of [1, -1]) {
      addGableAccent({ sx, cfg, profile, materials, batch });
    }
  }

  return { group, cornerCurves, frontBackPoint, sidePoint, ridgeY };
}

function addGableAccent({ sx, cfg, profile, materials, batch }) {
  const { width, depth, ridgeHalf, height, baseY, centerZ } = cfg;
  const xLocal = lerp(ridgeHalf, width / 2, 0.21) + 0.06;
  const base = baseY + height * 0.43;
  const triH = height * 0.53;
  const triHalf = 1.72;

  // Triangular timber tympanum, rotated to face east or west.
  const shape = new THREE.Shape();
  shape.moveTo(-triHalf, 0);
  shape.lineTo(triHalf, 0);
  shape.lineTo(0, triH);
  shape.closePath();
  batch.extrude(
    materials.deepWood,
    shape,
    0.12,
    sx * xLocal,
    base,
    centerZ,
    0,
    (sx * Math.PI) / 2,
    0,
  );

  const inner = new THREE.Shape();
  inner.moveTo(-triHalf * 0.82, 0.14);
  inner.lineTo(triHalf * 0.82, 0.14);
  inner.lineTo(0, triH * 0.85);
  inner.closePath();
  batch.extrude(
    materials.brownWood,
    inner,
    0.035,
    sx * (xLocal + 0.13),
    base,
    centerZ,
    0,
    (sx * Math.PI) / 2,
    0,
  );

  // Exposed raking beams (bargeboards), one per slope.
  const slope = Math.hypot(triHalf, triH);
  const angle = Math.atan2(triH, triHalf);
  for (const sz of [1, -1]) {
    const cy = base + triH * 0.5 + 0.02;
    const cz = centerZ + sz * triHalf * 0.5;
    batch.box(
      materials.darkWood,
      0.23,
      0.19,
      slope + 0.22,
      sx * (xLocal + 0.16),
      cy,
      cz,
      sz * angle,
      0,
      0,
    );
    batch.box(
      materials.goldDull,
      0.05,
      0.045,
      slope + 0.05,
      sx * (xLocal + 0.295),
      cy + 0.045,
      cz,
      sz * angle,
      0,
      0,
    );
  }

  // Timber lattice on the tympanum face.
  const faceX = sx * (xLocal + 0.195);
  for (const [yOff, barW] of [[0.55, triHalf * 1.52], [1.1, triHalf * 1.06], [1.58, triHalf * 0.54]]) {
    batch.box(materials.lightWood, 0.075, 0.075, barW, faceX, base + yOff, centerZ);
  }
  for (const zOff of [-1.02, -0.48, 0.48, 1.02]) {
    const top = triH * (1 - Math.abs(zOff) / triHalf);
    if (top > 0.6) {
      batch.box(materials.lightWood, 0.07, top - 0.22, 0.07, faceX, base + (top + 0.22) / 2, centerZ + zOff);
    }
  }

  // Hanging fish pendant and a gilt ring under the gable apex.
  const pendant = new THREE.Shape();
  pendant.moveTo(0, 0);
  pendant.bezierCurveTo(0.28, -0.2, 0.26, -0.62, 0.03, -0.86);
  pendant.bezierCurveTo(-0.22, -0.62, -0.27, -0.2, 0, 0);
  batch.extrude(
    materials.goldDull,
    pendant,
    0.065,
    sx * (xLocal + 0.24),
    base + triH - 0.03,
    centerZ,
    0,
    (sx * Math.PI) / 2,
    0,
    true,
  );
  batch.add(
    new THREE.TorusGeometry(0.24, 0.055, 7, 20),
    materials.gold,
    composeMatrix(sx * (xLocal + 0.3), base + triH - 0.78, centerZ, 0, (sx * Math.PI) / 2, 0),
  );
  const crest = new THREE.SphereGeometry(0.12, 9, 7);
  batch.add(
    crest,
    materials.roofRidge,
    composeMatrix(sx * (xLocal + 0.3), base + triH + 0.06, centerZ),
  );
}
