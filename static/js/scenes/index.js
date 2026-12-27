import { SceneRegistry } from '../core/scene-registry.js';

/**
 * Built-in scene registry. To add a scene:
 *   1. put its folder under scenes/ and export `{ id, create(context) }`;
 *   2. add its manifest entry in scenes.json;
 *   3. register its lazy loader here.
 */
export const sceneRegistry = new SceneRegistry();

sceneRegistry.register('mingyuan', () => import('./mingyuan/index.js'));
