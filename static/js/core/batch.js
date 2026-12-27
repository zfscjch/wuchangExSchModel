import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _position = new THREE.Vector3();
const _quaternion = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();

export function composeMatrix(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _position.set(x, y, z);
  _euler.set(rx, ry, rz, 'XYZ');
  _quaternion.setFromEuler(_euler);
  _scale.set(sx, sy, sz);
  return new THREE.Matrix4().compose(_position, _quaternion, _scale);
}

/**
 * Collect geometry per material and merge it into a single draw call. Roofs
 * and glowing objects stay separate; repetitive boxes, brackets, balusters
 * and branches benefit most from this.
 */
export class GeometryBatch {
  constructor() {
    this.buckets = new Map();
  }

  add(geometry, material, matrix = null) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    geometry.dispose();
    if (matrix) g.applyMatrix4(matrix);
    if (!this.buckets.has(material)) this.buckets.set(material, []);
    this.buckets.get(material).push(g);
    return this;
  }

  box(material, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    return this.add(new THREE.BoxGeometry(w, h, d), material, composeMatrix(x, y, z, rx, ry, rz));
  }

  rounded(material, w, h, d, radius, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    // Rounded geometry is imported lazily by the caller when needed.
    if (!this.RoundedBoxGeometry) {
      throw new Error('RoundedBoxGeometry 尚未注入 GeometryBatch。');
    }
    return this.add(
      new this.RoundedBoxGeometry(w, h, d, 3, radius),
      material,
      composeMatrix(x, y, z, rx, ry, rz),
    );
  }

  cylinder(material, radiusTop, radiusBottom, height, radialSegments, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, openEnded = false) {
    return this.add(
      new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments, 1, openEnded),
      material,
      composeMatrix(x, y, z, rx, ry, rz),
    );
  }

  sphere(material, radius, widthSegments, heightSegments, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    return this.add(
      new THREE.SphereGeometry(radius, widthSegments, heightSegments),
      material,
      composeMatrix(x, y, z, 0, 0, 0, sx, sy, sz),
    );
  }

  tube(material, points, radius = 0.1, tubularSegments = 32, radialSegments = 6, closed = false, curveType = 'centripetal') {
    const curve = points.isCurve
      ? points
      : new THREE.CatmullRomCurve3(points.map((p) => (Array.isArray(p) ? new THREE.Vector3(...p) : p)), closed, curveType);
    return this.add(new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, closed), material);
  }

  extrude(material, shape, depth = 0.1, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, bevel = false) {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel,
      bevelSize: bevel ? 0.025 : 0,
      bevelThickness: bevel ? 0.025 : 0,
      bevelSegments: bevel ? 2 : 1,
      curveSegments: 12,
    });
    return this.add(geometry, material, composeMatrix(x, y, z, rx, ry, rz));
  }

  get size() {
    let count = 0;
    for (const bucket of this.buckets.values()) count += bucket.length;
    return count;
  }

  build(options = {}) {
    const {
      castShadow = true,
      receiveShadow = true,
      name = 'mingyuan:batch',
      renderOrder = 0,
    } = options;
    const group = new THREE.Group();
    group.name = name;

    for (const [material, list] of this.buckets) {
      if (!list.length) continue;
      const merged = mergeGeometries(list, false);
      for (const geometry of list) geometry.dispose();
      if (!merged) throw new Error(`合并几何失败：${material.name || material.type}`);
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      mesh.renderOrder = renderOrder;
      mesh.name = `${name}:${material.name || material.type}`;
      group.add(mesh);
    }
    this.buckets.clear();
    return group;
  }
}
