import * as THREE from 'three';

/** Four looks for the site. Scene modules read the blended `lamp` / `window` values. */
export const TIME_PROFILES = {
  dawn: {
    label: '晨光',
    clock: '06:40',
    skyTop: '#4d7097',
    skyHorizon: '#f3cba3',
    sunColor: '#ffd9b0',
    sunIntensity: 2.75,
    sunPosition: [-26, 16, 24],
    hemiSky: '#b8d1e9',
    hemiGround: '#5e4b35',
    hemiIntensity: 1.08,
    fillColor: '#9ab9dd',
    fillIntensity: 0.5,
    fogColor: '#cfbca7',
    fogNear: 42,
    fogFar: 142,
    exposure: 1.04,
    cloudColor: '#ffe5ca',
    cloudOpacity: 0.52,
    lamp: 0.2,
    window: 0.2,
    stars: 0,
    sunGlow: 1.05,
  },
  afternoon: {
    label: '晴昼',
    clock: '15:20',
    skyTop: '#3c7eb5',
    skyHorizon: '#f3d9b7',
    sunColor: '#ffebca',
    sunIntensity: 3.7,
    sunPosition: [-14, 30, 31],
    hemiSky: '#c9dcf0',
    hemiGround: '#806349',
    hemiIntensity: 1.42,
    fillColor: '#a8c4e3',
    fillIntensity: 0.72,
    fogColor: '#d5c5ad',
    fogNear: 52,
    fogFar: 170,
    exposure: 1.2,
    cloudColor: '#fff6e8',
    cloudOpacity: 0.82,
    lamp: 0.1,
    window: 0.12,
    stars: 0,
    sunGlow: 1.12,
  },
  dusk: {
    label: '暮色',
    clock: '17:45',
    skyTop: '#24385f',
    skyHorizon: '#e69467',
    sunColor: '#ffb16c',
    sunIntensity: 3.05,
    sunPosition: [27, 8.5, 19],
    hemiSky: '#94a3cc',
    hemiGround: '#4d3c34',
    hemiIntensity: 0.86,
    fillColor: '#837cb5',
    fillIntensity: 0.32,
    fogColor: '#a67d6e',
    fogNear: 36,
    fogFar: 120,
    exposure: 1.03,
    cloudColor: '#f4aa83',
    cloudOpacity: 0.58,
    lamp: 0.76,
    window: 0.7,
    stars: 0.14,
    sunGlow: 1.25,
  },
  night: {
    label: '夜色',
    clock: '20:10',
    skyTop: '#050c1c',
    skyHorizon: '#172a46',
    sunColor: '#a3bde8',
    sunIntensity: 0.52,
    sunPosition: [-18, 25, 18],
    hemiSky: '#3c5273',
    hemiGround: '#1c1b20',
    hemiIntensity: 0.42,
    fillColor: '#536e9e',
    fillIntensity: 0.17,
    fogColor: '#0a1726',
    fogNear: 30,
    fogFar: 105,
    exposure: 1.1,
    cloudColor: '#263957',
    cloudOpacity: 0.16,
    lamp: 1,
    window: 1,
    stars: 0.95,
    sunGlow: 0.3,
  },
};

const COLOR_KEYS = [
  'skyTop',
  'skyHorizon',
  'sunColor',
  'hemiSky',
  'hemiGround',
  'fillColor',
  'fogColor',
  'cloudColor',
];

const NUMBER_KEYS = [
  'sunIntensity',
  'hemiIntensity',
  'fillIntensity',
  'fogNear',
  'fogFar',
  'exposure',
  'cloudOpacity',
  'lamp',
  'window',
  'stars',
  'sunGlow',
];

function makeState(profile) {
  const state = {};
  for (const key of COLOR_KEYS) state[key] = new THREE.Color(profile[key]);
  for (const key of NUMBER_KEYS) state[key] = profile[key];
  state.sunPosition = new THREE.Vector3(...profile.sunPosition);
  return state;
}

function createCloudTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const puffs = [
    [126, 182, 108, 0.58],
    [218, 158, 118, 0.7],
    [315, 144, 144, 0.82],
    [412, 151, 126, 0.76],
    [500, 164, 140, 0.66],
    [602, 182, 106, 0.54],
    [278, 197, 158, 0.7],
    [420, 202, 172, 0.66],
    [540, 206, 132, 0.56],
    [155, 212, 132, 0.46],
    [365, 123, 98, 0.62],
    [470, 132, 90, 0.56],
    [242, 138, 80, 0.48],
  ];

  for (const [x, y, radius, alpha] of puffs) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(255,255,255,${alpha})`);
    gradient.addColorStop(0.42, `rgba(255,255,255,${alpha * 0.8})`);
    gradient.addColorStop(0.75, `rgba(255,255,255,${alpha * 0.28})`);
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

/**
 * Owns the sky dome, drifting cloud sprites, sun/moon key light, fill light,
 * fog and exposure. It cross-fades every value instead of snapping profiles.
 */
export class Atmosphere {
  constructor(scene, renderer, options = {}) {
    this.scene = scene;
    this.renderer = renderer;
    this.quality = options.quality || 'high';
    this.targetKey = options.timeOfDay || 'afternoon';
    this.state = makeState(TIME_PROFILES[this.targetKey] || TIME_PROFILES.afternoon);
    this.target = makeState(TIME_PROFILES[this.targetKey] || TIME_PROFILES.afternoon);
    this.transitioning = false;
    this.elapsed = 0;
    this.shadowDirty = true;
    this._tempColor = new THREE.Color();

    this._buildSky();
    this._buildLights();
    this._buildClouds();
    this._apply();
  }

  _buildSky() {
    this.uniforms = {
      uTopColor: { value: new THREE.Color() },
      uHorizonColor: { value: new THREE.Color() },
      uSunColor: { value: new THREE.Color() },
      uSunDirection: { value: new THREE.Vector3(0, 1, 0) },
      uSunGlow: { value: 1 },
      uStars: { value: 0 },
    };

    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: this.uniforms,
      vertexShader: `
        varying vec3 vWorldDirection;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldDirection = worldPosition.xyz - cameraPosition;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDirection;
        uniform float uSunGlow;
        uniform float uStars;
        varying vec3 vWorldDirection;

        float hash13(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        void main() {
          vec3 dir = normalize(vWorldDirection);
          float h = clamp(dir.y, 0.0, 1.0);
          float gradient = smoothstep(0.015, 0.33, h);
          vec3 color = mix(uHorizonColor, uTopColor, gradient);

          // A low warm band gives the horizon air depth without a hard seam.
          float horizonGlow = exp(-h * 11.0) * 0.12;
          color = mix(color, uHorizonColor, horizonGlow);

          vec3 sunDir = normalize(uSunDirection);
          float cosTheta = max(dot(dir, sunDir), 0.0);
          float halo = pow(cosTheta, 9.0);
          float disc = smoothstep(0.99945, 0.99982, cosTheta);
          color += uSunColor * (halo * 0.3 + disc * 2.4) * uSunGlow;

          vec3 starCell = floor(dir * 240.0);
          float n = hash13(starCell);
          vec3 starPos = fract(dir * 240.0) - 0.5;
          float star = step(0.9945, n) * smoothstep(0.4, 0.04, length(starPos));
          star *= smoothstep(0.02, 0.24, dir.y);
          color += vec3(0.82, 0.88, 1.0) * star * uStars * 1.8;

          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    this.sky = new THREE.Mesh(new THREE.SphereGeometry(260, 48, 24), material);
    this.sky.renderOrder = -20;
    this.sky.frustumCulled = false;
    this.scene.add(this.sky);
  }

  _buildLights() {
    this.sunTarget = new THREE.Object3D();
    this.sunTarget.position.set(0, 5, 0);
    this.scene.add(this.sunTarget);

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.target = this.sunTarget;
    this.sun.castShadow = true;
    const shadowSize = this.quality === 'low' ? 1024 : 2048;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.camera.left = -32;
    this.sun.shadow.camera.right = 32;
    this.sun.shadow.camera.top = 30;
    this.sun.shadow.camera.bottom = -30;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 120;
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.055;
    this.scene.add(this.sun);

    this.fill = new THREE.DirectionalLight(0xffffff, 0.4);
    this.fill.position.set(24, 16, 26);
    this.fill.target = this.sunTarget;
    this.scene.add(this.fill);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
    this.scene.add(this.hemi);

    this.scene.fog = new THREE.Fog(0xd1c5b2, 48, 152);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
  }

  _buildClouds() {
    this.cloudTexture = createCloudTexture();
    this.clouds = new THREE.Group();
    this.clouds.name = 'atmosphere:clouds';
    this.cloudSprites = [];

    // A loose ring of cloud banks around the site: whichever direction the
    // camera faces, a few puffs sit in the upper sky without obstructing the roof.
    const placements = [
      // High banks for eye-level views that tilt up toward the roof.
      [-150, 220, 86, 118, 42, 0.86],
      [-111, 232, 92, 124, 44, 0.86],
      [-70, 225, 86, 120, 42, 0.82],
      [-28, 218, 80, 110, 40, 0.78],
      [18, 224, 88, 112, 40, 0.8],
      [64, 230, 86, 120, 42, 0.82],
      [110, 228, 90, 116, 42, 0.82],
      [158, 224, 86, 114, 40, 0.8],
      [-171, 226, 84, 110, 40, 0.8],
      // Low, warm banks along the horizon for the slightly downward courtyard view.
      [-157, 235, 19, 125, 32, 0.62],
      [-131, 240, 20, 110, 30, 0.58],
      [-102, 232, 19, 120, 30, 0.62],
      [-72, 228, 21, 100, 28, 0.55],
      [-25, 235, 22, 105, 30, 0.55],
      [35, 235, 23, 110, 30, 0.6],
      [95, 240, 22, 115, 32, 0.6],
      [150, 238, 22, 110, 30, 0.58],
    ];

    for (const [azimuth, radius, y, width, height, opacity] of placements) {
      const angle = (azimuth * Math.PI) / 180;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const material = new THREE.SpriteMaterial({
        map: this.cloudTexture,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: false,
      });
      const sprite = new THREE.Sprite(material);
      sprite.position.set(x, y, z);
      sprite.scale.set(width, height, 1);
      sprite.userData.baseOpacity = opacity;
      sprite.renderOrder = -10;
      this.clouds.add(sprite);
      this.cloudSprites.push(sprite);
    }
    this.scene.add(this.clouds);
  }

  setTimeOfDay(key, options = {}) {
    if (!TIME_PROFILES[key]) return;
    this.targetKey = key;
    this.target = makeState(TIME_PROFILES[key]);

    if (options.immediate) {
      this.state = makeState(TIME_PROFILES[key]);
      this.transitioning = false;
      this._apply();
      this.shadowDirty = true;
      this.renderer.shadowMap.needsUpdate = true;
    } else {
      this.transitioning = true;
    }
  }

  update(dt) {
    this.elapsed += dt;
    let stillMoving = false;

    if (this.transitioning) {
      const k = 1 - Math.exp(-Math.min(dt, 0.1) * 1.8);
      for (const key of COLOR_KEYS) {
        this.state[key].lerp(this.target[key], k);
      }
      for (const key of NUMBER_KEYS) {
        this.state[key] += (this.target[key] - this.state[key]) * k;
      }
      this.state.sunPosition.lerp(this.target.sunPosition, k);

      const sunDelta = this.state.sunPosition.distanceTo(this.target.sunPosition);
      stillMoving =
        sunDelta > 0.015 ||
        Math.abs(this.state.exposure - this.target.exposure) > 0.0008 ||
        Math.abs(this.state.stars - this.target.stars) > 0.002;
      if (!stillMoving) {
        this.state = makeState(TIME_PROFILES[this.targetKey]);
        this.transitioning = false;
      }
      this._apply();
      this.shadowDirty = true;
      this.renderer.shadowMap.needsUpdate = true;
    }

    if (this.clouds) {
      this.clouds.rotation.y = Math.sin(this.elapsed * 0.012) * 0.018;
      this.clouds.position.x = Math.sin(this.elapsed * 0.022) * 2.2;
    }

    return {
      key: this.targetKey,
      label: TIME_PROFILES[this.targetKey].label,
      lamp: this.state.lamp,
      window: this.state.window,
      stars: this.state.stars,
      transitioning: stillMoving,
    };
  }

  _apply() {
    const s = this.state;
    this.uniforms.uTopColor.value.copy(s.skyTop);
    this.uniforms.uHorizonColor.value.copy(s.skyHorizon);
    this.uniforms.uSunColor.value.copy(s.sunColor);
    this.uniforms.uSunDirection.value.copy(s.sunPosition).normalize();
    this.uniforms.uSunGlow.value = s.sunGlow;
    this.uniforms.uStars.value = s.stars;

    this.sun.color.copy(s.sunColor);
    this.sun.intensity = s.sunIntensity;
    this.sun.position.copy(s.sunPosition).normalize().multiplyScalar(72).add(this.sunTarget.position);

    this.fill.color.copy(s.fillColor);
    this.fill.intensity = s.fillIntensity;
    this.hemi.color.copy(s.hemiSky);
    this.hemi.groundColor.copy(s.hemiGround);
    this.hemi.intensity = s.hemiIntensity;

    this.scene.fog.color.copy(s.fogColor);
    this.scene.fog.near = s.fogNear;
    this.scene.fog.far = s.fogFar;
    this.renderer.toneMappingExposure = s.exposure;

    if (this.cloudSprites) {
      for (const sprite of this.cloudSprites) {
        sprite.material.color.copy(s.cloudColor);
        sprite.material.opacity = s.cloudOpacity * sprite.userData.baseOpacity;
      }
    }
  }

  dispose() {
    this.sky.geometry.dispose();
    this.sky.material.dispose();
    this.cloudTexture.dispose();
    for (const sprite of this.cloudSprites) sprite.material.dispose();
    this.scene.remove(this.sky, this.clouds, this.sun, this.fill, this.hemi, this.sunTarget);
    if (this.sun.shadow.map) {
      this.sun.shadow.map.dispose();
      this.sun.shadow.map = null;
    }
  }
}
