import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Atmosphere } from './atmosphere.js';
import { disposeObject } from './dispose.js';

const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/**
 * Rendering engine shared by every campus scene. Scene modules receive a
 * context and return `{ root, anchors, update, dispose }`; navigation, time,
 * camera tweening and DOM overlays stay here and in main.js.
 */
export class Experience extends EventTarget {
  constructor({ canvas, registry, quality = 'high' }) {
    super();
    this.canvas = canvas;
    this.registry = registry;
    this.quality = quality;
    this.running = true;
    this.sceneId = null;
    this.meta = null;
    this._views = null;
    this.activeViewId = null;
    this.module = null;
    this.atmosphere = null;
    this.tween = null;
    this.autoRotate = false;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c1917');

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const pixelRatioCap = quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioCap));

    this.camera = new THREE.PerspectiveCamera(36, 1, 0.15, 650);
    this.camera.position.set(21, 10, 27);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.rotateSpeed = 0.52;
    this.controls.zoomSpeed = 0.72;
    this.controls.panSpeed = 0.62;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 9;
    this.controls.maxDistance = 62;
    this.controls.minPolarAngle = 0.2;
    this.controls.maxPolarAngle = 1.505;
    this.controls.autoRotateSpeed = 0.48;
    this.controls.target.set(0, 8, 0.5);

    this._tempVec = new THREE.Vector3();
    this._anchorVec = new THREE.Vector3();
    this._anchorDir = new THREE.Vector3();

    this._onControlsStart = () => {
      this.activeViewId = null;
      if (this.tween) this._cancelTween(true);
      this.dispatchEvent(new CustomEvent('userinteract'));
    };
    this.controls.addEventListener('start', this._onControlsStart);

    this._onResize = () => this._applyViewport();
    window.addEventListener('resize', this._onResize);
    window.visualViewport?.addEventListener('resize', this._onResize);
    this._applyViewport();

    this._lastFrame = performance.now();
    this.elapsedTime = 0;
    this._loop = this._loop.bind(this);
    this.raf = requestAnimationFrame(this._loop);
  }

  _applyViewport() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.width = width;
    this.height = height;

    const pixelRatioCap = this.quality === 'low' ? 1 : this.quality === 'medium' ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioCap));
    this.renderer.setSize(width, height, false);

    this.camera.aspect = width / height;
    const shift = width >= 1024 ? Math.round(width * 0.068) : 0;
    // A small vertical lens offset on portrait screens leaves room for the
    // editorial heading above and keeps the courtyard clear of the bottom dock.
    const shiftY = width < 960 && width / height < 0.85 ? Math.round(height * 0.13) : 0;
    if (shift > 0 || shiftY > 0) {
      this.camera.setViewOffset(width, height, -shift, -shiftY, width, height);
    } else {
      this.camera.clearViewOffset();
    }
    this.camera.updateProjectionMatrix();

    const baseMaxDistance = this.meta?.cameraLimits?.maxDistance ?? 60;
    this.controls.maxDistance = this.camera.aspect < 1
      ? Math.max(baseMaxDistance, 135)
      : baseMaxDistance;

    // Portrait screens need a wider world footprint than the landscape
    // presets were authored for; dolly the active preset back instead of
    // distorting the lens or cropping the pavilion.
    if (this.meta && this.activeViewId && this._views && !this.tween) {
      const view = this._views.get(this.activeViewId);
      if (view) this._applyView(view);
    }
  }

  async loadScene(meta) {
    if (!meta || !meta.id) throw new Error('缺少场景元数据。');
    this.dispatchEvent(new CustomEvent('loading', { detail: { stage: 'module', meta } }));

    const module = await this.registry.load(meta.id);
    this._disposeCurrent();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1716');
    scene.name = `campus:${meta.id}`;
    this.scene = scene;
    this.meta = meta;
    this._views = new Map((meta.views || []).map((view) => [view.id, view]));
    this.activeViewId = null;
    this.autoRotate = false;

    this.atmosphere = new Atmosphere(scene, this.renderer, {
      timeOfDay: meta.timeOfDay || 'afternoon',
      quality: this.quality,
    });

    this.dispatchEvent(new CustomEvent('loading', { detail: { stage: 'build', meta } }));

    let instance;
    try {
      instance = await module.create({
        meta,
        quality: this.quality,
        renderer: this.renderer,
        atmosphere: this.atmosphere,
        camera: this.camera,
      });
    } catch (error) {
      this._disposeCurrent();
      throw error;
    }

    if (!instance || !instance.root) {
      this._disposeCurrent();
      throw new Error(`场景 ${meta.id} 的 create() 必须返回包含 root 的对象。`);
    }

    instance.root.name = instance.root.name || `${meta.id}:root`;
    scene.add(instance.root);
    this.module = instance;
    this.sceneId = meta.id;
    this.anchors = instance.anchors || {};
    this.controls.minDistance = meta.cameraLimits?.minDistance ?? 8.5;
    this.controls.maxDistance = this.camera.aspect < 1
      ? Math.max(meta.cameraLimits?.maxDistance ?? 60, 135)
      : (meta.cameraLimits?.maxDistance ?? 60);

    const firstView =
      this._views.get(meta.defaultView) || (meta.views && meta.views[0]);
    if (firstView) {
      this._applyView(firstView);
      this.dispatchEvent(new CustomEvent('viewchange', { detail: { viewId: firstView.id } }));
    }

    this.atmosphere.setTimeOfDay(meta.timeOfDay || 'afternoon', { immediate: true });

    this.dispatchEvent(new CustomEvent('loading', { detail: { stage: 'compile', meta } }));
    if (typeof this.renderer.compileAsync === 'function') {
      try {
        await this.renderer.compileAsync(this.scene, this.camera);
      } catch (error) {
        console.warn('场景预编译未完成，将按需编译着色器。', error);
      }
    }

    this.dispatchEvent(new CustomEvent('scenechange', { detail: { meta, module: instance } }));
    return instance;
  }

  _disposeCurrent() {
    this._cancelTween(false);
    if (this.module) {
      try {
        if (typeof this.module.dispose === 'function') this.module.dispose();
        else disposeObject(this.module.root);
      } catch (error) {
        console.warn('释放场景时出现错误。', error);
      }
      this.module = null;
    }
    if (this.atmosphere) {
      this.atmosphere.dispose();
      this.atmosphere = null;
    }
    if (this.scene) this.scene.clear();
    this.anchors = {};
    this.sceneId = null;
    this.activeViewId = null;
    this.autoRotate = false;
    if (this.controls) this.controls.autoRotate = false;
  }

  _applyView(view) {
    const resolved = this._resolveView(view);
    this.camera.position.copy(resolved.position);
    this.controls.target.copy(resolved.target);
    this.camera.fov = resolved.fov;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.activeViewId = view.id;
  }

  _resolveView(view) {
    const position = new THREE.Vector3().fromArray(view.position);
    const target = new THREE.Vector3().fromArray(view.target);
    let fov = view.fov || 36;
    const aspect = this.camera.aspect || 1;

    if (aspect < 1) {
      const fit = THREE.MathUtils.clamp(1.12 / Math.max(aspect, 0.42), 1, 2.8);
      position.sub(target).multiplyScalar(fit).add(target);
      fov = Math.min(55, fov + (1 - aspect) * 4);
    }
    return { position, target, fov };
  }

  setView(viewId, options = {}) {
    const view = this._views?.get(viewId);
    if (!view) return Promise.resolve(false);
    const resolved = this._resolveView(view);
    const duration = options.duration ?? 1.85;

    if (options.immediate || this.reducedMotion) {
      this._cancelTween(false);
      this._applyView(view);
      this.controls.autoRotate = this.autoRotate;
      this.dispatchEvent(new CustomEvent('viewchange', { detail: { viewId } }));
      return Promise.resolve(true);
    }

    if (this.tween) {
      const previous = this.tween;
      this.tween = null;
      previous.resolve(false);
    }

    this.controls.autoRotate = false;
    this.emit('viewchange', { viewId, pending: true });

    return new Promise((resolve) => {
      this.tween = {
        viewId,
        elapsed: 0,
        duration,
        fromPosition: this.camera.position.clone(),
        toPosition: resolved.position,
        fromTarget: this.controls.target.clone(),
        toTarget: resolved.target,
        fromFov: this.camera.fov,
        toFov: resolved.fov,
        resolve,
      };
    });
  }

  _stepTween(dt) {
    if (!this.tween) return;
    const tween = this.tween;
    tween.elapsed += dt;
    const t = Math.min(1, tween.elapsed / tween.duration);
    const eased = easeInOutCubic(t);

    this.camera.position.lerpVectors(tween.fromPosition, tween.toPosition, eased);
    this.controls.target.lerpVectors(tween.fromTarget, tween.toTarget, eased);
    this.camera.fov = THREE.MathUtils.lerp(tween.fromFov, tween.toFov, eased);
    this.camera.updateProjectionMatrix();

    if (t >= 1) {
      this.tween = null;
      this.activeViewId = tween.viewId;
      this.controls.autoRotate = this.autoRotate;
      this.controls.update();
      this.emit('viewchange', { viewId: tween.viewId });
      tween.resolve(true);
    }
  }

  _cancelTween(notify = true) {
    if (!this.tween) return;
    const tween = this.tween;
    this.tween = null;
    tween.resolve(false);
    this.controls.autoRotate = this.autoRotate;
    if (notify) this.emit('viewchange', { viewId: 'free' });
  }

  setTimeOfDay(key, options = {}) {
    if (!this.atmosphere) return;
    this.atmosphere.setTimeOfDay(key, options);
    this.emit('timechange', { key, pending: !options.immediate });
  }

  setAutoRotate(enabled) {
    this.autoRotate = Boolean(enabled);
    this.controls.autoRotate = this.autoRotate && !this.tween;
  }

  emit(name, detail = {}) {
    this.dispatchEvent(new CustomEvent(name, { detail }));
  }

  /** Project a world-space anchor into CSS pixels, optionally with facing test. */
  projectAnchor(position, normal) {
    const vec = this._tempVec.fromArray(position);
    if (normal) {
      this._anchorDir.copy(this.camera.position).sub(vec).normalize();
      const facing = this._anchorDir.x * normal[0] + this._anchorDir.y * normal[1] + this._anchorDir.z * normal[2];
      if (facing < 0.03) return null;
    }

    this._anchorVec.copy(vec).project(this.camera);
    if (this._anchorVec.z < -1 || this._anchorVec.z > 1) return null;
    const x = (this._anchorVec.x * 0.5 + 0.5) * this.width;
    const y = (-this._anchorVec.y * 0.5 + 0.5) * this.height;
    if (x < -60 || x > this.width + 60 || y < -60 || y > this.height + 60) return null;
    return { x, y };
  }

  _loop() {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this._loop);
    const now = performance.now();
    const dt = Math.min((now - this._lastFrame) / 1000, 0.05);
    this._lastFrame = now;
    this.elapsedTime += dt;
    const elapsed = this.elapsedTime;

    this._stepTween(dt);
    let env = null;
    if (this.atmosphere) env = this.atmosphere.update(dt);
    if (this.module?.update) this.module.update(elapsed, dt, env);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.emit('frame', { elapsed, dt, env });
  }

  dispose() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this._onResize);
    window.visualViewport?.removeEventListener('resize', this._onResize);
    this.controls.removeEventListener('start', this._onControlsStart);
    this._disposeCurrent();
    this.controls.dispose();
    this.renderer.dispose();
  }
}
