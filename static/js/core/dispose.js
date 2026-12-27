/** Dispose geometries, materials and their textures below a scene root. */
export function disposeObject(root) {
  if (!root) return;

  const textures = new Set();
  const materials = new Set();

  root.traverse((object) => {
    if (object.geometry) object.geometry.dispose();

    const list = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of list) {
      if (!material || materials.has(material)) continue;
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value && value.isTexture) textures.add(value);
      }
      material.dispose();
    }
  });

  for (const texture of textures) texture.dispose();
  if (root.parent) root.parent.remove(root);
}
