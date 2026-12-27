import * as THREE from 'three';
import { disposeObject } from '../../core/dispose.js';
import { createMingyuanTextures } from './textures.js';
import { createMingyuanMaterials } from './materials.js';
import { createMingyuanBuilding } from './building.js';
import { createMingyuanCourtyard } from './environment.js';
import { SCENE_ANCHORS } from './layout.js';

/**
 * Mingyuan Pavilion scene module.
 *
 * create(context) returns the contract expected by Experience:
 *   { root, anchors, update(time, dt, environment), dispose() }
 * The engine supplies camera presets, time-of-day, UI and input.
 */
export default {
  id: 'mingyuan',

  async create({ quality = 'high', renderer }) {
    const textures = createMingyuanTextures(renderer);
    const materials = createMingyuanMaterials(textures);
    const fx = {
      papers: [],
      lampMats: [],
      glows: [],
      lights: [],
    };

    const building = createMingyuanBuilding({ materials, fx });
    const courtyard = createMingyuanCourtyard({ materials, fx, quality });

    const root = new THREE.Group();
    root.name = 'mingyuan:scene';
    root.add(building.root, courtyard.root);
    for (const entry of fx.lights) root.add(entry.light);

    const applyEnvironment = (env) => {
      const lamp = env.lamp;
      const windowGlow = env.window;

      for (const material of fx.papers) {
        const factor = material.userData.glowFactor ?? 1;
        material.emissiveIntensity = 0.08 + 1.36 * windowGlow * (0.68 + 0.32 * factor);
      }
      for (const material of fx.lampMats) {
        const factor = material.userData.glowFactor ?? 1;
        material.emissiveIntensity = 0.22 + 2.45 * lamp * factor;
      }
      for (const entry of fx.glows) {
        entry.material.opacity = Math.min(1, lamp * entry.factor);
        entry.material.visible = entry.material.opacity > 0.008;
      }
      for (const entry of fx.lights) {
        entry.light.intensity = entry.baseIntensity * Math.pow(lamp, 1.22);
      }
    };

    return {
      root,
      anchors: SCENE_ANCHORS,

      update(time, _dt, env) {
        if (env) applyEnvironment(env);
        for (const tree of courtyard.treeGroups) {
          const sway = Math.sin(time * tree.speed + tree.phase) * tree.amount;
          tree.group.rotation.z = sway;
          tree.group.rotation.x = Math.cos(time * tree.speed * 0.83 + tree.phase * 1.7) * tree.amount * 0.55;
        }
      },

      dispose() {
        disposeObject(root);
        for (const material of Object.values(materials)) material.dispose();
        for (const material of [...fx.papers, ...fx.lampMats]) material.dispose();
        for (const texture of new Set(Object.values(textures))) texture.dispose();
      },
    };
  },
};
