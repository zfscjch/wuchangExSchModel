import * as THREE from 'three';

const standard = (params) => new THREE.MeshStandardMaterial(params);

export function createMingyuanMaterials(textures) {
  const materials = {
    grass: standard({ map: textures.grass, roughness: 1, metalness: 0, color: '#e4e2d2' }),
    paving: standard({ map: textures.paving, roughness: 0.86, metalness: 0.01, color: '#eee7d6' }),
    stone: standard({ map: textures.stone, roughness: 0.9, metalness: 0, color: '#f1ebdf' }),
    stoneShade: standard({ map: textures.stone, roughness: 0.92, metalness: 0, color: '#b9b7af' }),
    stoneLight: standard({ map: textures.stone, roughness: 0.86, metalness: 0, color: '#fffaf0' }),
    stonePanel: standard({
      map: textures.panelRelief,
      bumpMap: textures.panelRelief,
      bumpScale: 0.045,
      roughness: 0.86,
      metalness: 0,
      color: '#f4efe4',
    }),
    relief: standard({
      map: textures.relief,
      bumpMap: textures.relief,
      bumpScale: 0.075,
      roughness: 0.82,
      metalness: 0,
      color: '#f9f5eb',
    }),
    darkStone: standard({ color: '#575b56', roughness: 0.94 }),
    plaster: standard({ map: textures.stone, color: '#b57a52', roughness: 0.94, metalness: 0 }),
    plasterInner: standard({ color: '#76533d', roughness: 0.94 }),
    redWood: standard({ map: textures.woodRed, roughness: 0.46, metalness: 0.02, color: '#ffffff' }),
    redWoodDark: standard({ map: textures.woodRed, roughness: 0.5, metalness: 0.02, color: '#9f8a80' }),
    brownWood: standard({ map: textures.woodBrown, roughness: 0.66, metalness: 0.01 }),
    lightWood: standard({ map: textures.woodLight, roughness: 0.6, metalness: 0.01 }),
    darkWood: standard({ color: '#2c1a12', roughness: 0.76, metalness: 0.02 }),
    deepWood: standard({ color: '#1b100b', roughness: 0.9 }),
    beamPainted: standard({ map: textures.beam, roughness: 0.6, metalness: 0.03, color: '#ffffff' }),
    greenPaint: standard({ color: '#1b4a48', roughness: 0.58, metalness: 0.04 }),
    tealPaint: standard({ color: '#3d8580', roughness: 0.58, metalness: 0.04 }),
    gold: standard({ color: '#ba8e4e', roughness: 0.36, metalness: 0.5, emissive: '#2d1a07', emissiveIntensity: 0.25 }),
    goldDull: standard({ color: '#8d6d41', roughness: 0.52, metalness: 0.36 }),
    roofTile: standard({
      map: textures.roofTile,
      bumpMap: textures.roofTile,
      bumpScale: 0.075,
      roughness: 0.55,
      metalness: 0.09,
      color: '#e4ebea',
      side: THREE.DoubleSide,
    }),
    roofRidge: standard({ color: '#26343a', roughness: 0.52, metalness: 0.12, side: THREE.DoubleSide }),
    roofRidgeLight: standard({ color: '#51636a', roughness: 0.46, metalness: 0.1 }),
    roofSoffit: standard({ map: textures.woodBrown, color: '#77655d', roughness: 0.92, side: THREE.DoubleSide }),
    fretwork: standard({
      map: textures.fretwork,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      roughness: 0.62,
      metalness: 0.06,
    }),
    lattice: standard({
      map: textures.lattice,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.55,
      metalness: 0.02,
    }),
    doorLeaf: standard({
      map: textures.doorLeaf,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.5,
      metalness: 0.03,
    }),
    plaque: standard({
      map: textures.plaque,
      roughness: 0.44,
      metalness: 0.08,
      emissive: '#3d2b15',
      emissiveIntensity: 0.26,
    }),
    paperBase: standard({
      map: textures.paper,
      roughness: 0.96,
      metalness: 0,
      emissive: '#ffb45e',
      emissiveMap: textures.paper,
      emissiveIntensity: 0.14,
      color: '#ffffff',
    }),
    interior: standard({ color: '#120b08', roughness: 1, metalness: 0 }),
    interiorFloor: standard({ map: textures.paving, color: '#4e3829', roughness: 0.75 }),
    lanternShade: standard({
      color: '#e6a15b',
      emissive: '#ffad5b',
      emissiveIntensity: 0.2,
      roughness: 0.6,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    }),
    lampBulb: standard({
      color: '#ffe3b0',
      emissive: '#ffbd69',
      emissiveIntensity: 1.2,
      roughness: 0.35,
    }),
    leafVein: standard({ color: '#6c4e2d', roughness: 0.86 }),
    leafGold: standard({ color: '#b59252', roughness: 0.8 }),
    soil: standard({ color: '#3b3024', roughness: 1 }),
    planter: standard({ color: '#635f56', roughness: 0.8 }),
    darkMetal: standard({ color: '#1f2625', roughness: 0.4, metalness: 0.6 }),
    glass: standard({ color: '#96a7a2', roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.22 }),
    emblem: standard({
      map: textures.emblem,
      alphaTest: 0.35,
      roughness: 0.5,
      metalness: 0.26,
      side: THREE.DoubleSide,
    }),
    leaf: standard({
      map: textures.leaf,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.86,
      metalness: 0,
      color: '#ffffff',
    }),
    bark: standard({ map: textures.bark, roughness: 0.98, metalness: 0 }),
    foliageCore: standard({ color: '#ffffff', roughness: 0.95, metalness: 0 }),
    boxwood: standard({ color: '#6d8a54', roughness: 0.98, metalness: 0 }),
    pot: standard({ color: '#884c33', roughness: 0.82, metalness: 0.02 }),
    flower: standard({ color: '#ffffff', roughness: 0.86, metalness: 0 }),
    glowBase: new THREE.SpriteMaterial({
      map: textures.glow,
      color: '#ffc27a',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false,
    }),
  };

  for (const [name, material] of Object.entries(materials)) material.name = name;
  return materials;
}

export function clonePaperMaterial(base, factor = 1) {
  const material = base.clone();
  material.name = `paper-${factor}`;
  material.userData.glowFactor = factor;
  return material;
}

export function cloneGlowMaterial(base, factor = 1, color) {
  const material = base.clone();
  material.name = `glow-${factor}`;
  material.userData.glowFactor = factor;
  if (color) material.color.set(color);
  return material;
}
