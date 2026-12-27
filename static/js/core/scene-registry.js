/**
 * Scene modules are looked up by the id in scenes.json. A module only needs
 * to export `{ id, create(context) }`; the engine owns cameras, light and UI.
 */
export class SceneRegistry {
  constructor() {
    this.factories = new Map();
  }

  register(id, loader) {
    if (!id || typeof loader !== 'function') {
      throw new TypeError('register(id, loader) 需要场景 id 与加载函数。');
    }
    if (this.factories.has(id)) {
      throw new Error(`场景 ${id} 已注册。`);
    }
    this.factories.set(id, loader);
    return this;
  }

  has(id) {
    return this.factories.has(id);
  }

  ids() {
    return [...this.factories.keys()];
  }

  async load(id) {
    const loader = this.factories.get(id);
    if (!loader) {
      throw new Error(`场景 ${id} 尚未在前端注册。`);
    }

    const loaded = await loader();
    const module = loaded?.default ?? loaded;
    if (!module || typeof module.create !== 'function') {
      throw new Error(`场景 ${id} 必须导出包含 create(context) 的对象。`);
    }
    if (module.id && module.id !== id) {
      throw new Error(`场景注册 id ${id} 与模块 id ${module.id} 不一致。`);
    }
    return module;
  }
}
