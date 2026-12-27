import { Experience } from './core/experience.js';
import { sceneRegistry } from './scenes/index.js';

const TIME_OPTIONS = [
  {
    key: 'dawn',
    label: '晨光',
    clock: '06:40',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18h18M6 21h12M7.5 18a4.5 4.5 0 0 1 9 0"/><path d="M12 6.4V9M5.3 9.3l1.8 1.8M18.7 9.3l-1.8 1.8"/></svg>',
  },
  {
    key: 'afternoon',
    label: '晴昼',
    clock: '15:20',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.5"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/></svg>',
  },
  {
    key: 'dusk',
    label: '暮色',
    clock: '17:45',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18h18M6 21h12M8 18a4 4 0 0 1 8 0M12 5.8v3.4M5.3 9.3l1.9 1.8M18.7 9.3l-1.9 1.8M2.8 14h2.1M19.1 14h2.1"/></svg>',
  },
  {
    key: 'night',
    label: '夜色',
    clock: '20:10',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.2 14.5A7.8 7.8 0 0 1 9.5 4.8a8.2 8.2 0 1 0 9.7 9.7Z"/><path d="M17.4 4.8v2.6M16.1 6.1h2.6"/></svg>',
  },
];

const dom = {};
const state = {
  catalog: null,
  meta: null,
  engine: null,
  hotspots: new Map(),
  activeHighlight: null,
  currentViewId: null,
  tourActive: false,
  switching: false,
  loaded: false,
  toastTimer: null,
  tourTimer: null,
  loaderHideTimer: null,
};

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
const pad2 = (value) => String(value).padStart(2, '0');

function cacheDom() {
  dom.app = $('app');
  dom.canvas = $('scene-canvas');
  dom.sceneTabs = $('scene-tabs');
  dom.openArchive = $('open-archive');
  dom.archiveDialog = $('archive-dialog');
  dom.archiveClose = $('archive-close');
  dom.archiveImage = $('archive-image');
  dom.archiveKicker = $('archive-kicker');
  dom.archiveTitle = $('archive-title');
  dom.archiveParagraphs = $('archive-paragraphs');
  dom.archiveNotes = $('archive-notes');
  dom.archiveFacts = $('archive-facts');
  dom.archiveCredit = $('archive-credit');
  dom.archiveCaption = $('archive-caption');
  dom.heroEyebrow = $('hero-eyebrow');
  dom.heroTitle = $('hero-title');
  dom.heroEnglish = $('hero-english');
  dom.heroLead = $('hero-lead');
  dom.heroDesc = $('hero-desc');
  dom.heroTags = $('hero-tags');
  dom.heroLocation = $('hero-location');
  dom.heroMeta = $('hero-meta');
  dom.viewEyebrow = $('view-eyebrow');
  dom.viewCaption = $('view-caption');
  dom.viewPresets = $('view-presets');
  dom.tourToggle = $('tour-toggle');
  dom.tourLabel = $('tour-label');
  dom.timeButtons = $('time-buttons');
  dom.fullscreenToggle = $('fullscreen-toggle');
  dom.discovery = $('discovery');
  dom.discoveryClose = $('discovery-close');
  dom.discoveryIndex = $('discovery-index');
  dom.discoveryKicker = $('discovery-kicker');
  dom.discoveryTitle = $('discovery-title');
  dom.discoverySummary = $('discovery-summary');
  dom.discoveryDetail = $('discovery-detail');
  dom.discoveryView = $('discovery-view');
  dom.hotspotLayer = $('hotspot-layer');
  dom.toast = $('toast');
  dom.loading = $('loading');
  dom.loadingScene = $('loading-scene');
  dom.loadingBar = $('loading-bar');
  dom.loadingStatus = $('loading-status');
  dom.loadingError = $('loading-error');
  dom.loadingRetry = $('loading-retry');
}

function readBootstrap() {
  const node = $('scene-bootstrap');
  if (!node) throw new Error('页面缺少 scene-bootstrap 数据。');
  const data = JSON.parse(node.textContent || '{}');
  if (!data.catalog || !Array.isArray(data.catalog.scenes)) {
    throw new Error('场景目录数据格式无效。');
  }
  return data;
}

function findScene(id) {
  return state.catalog.scenes.find((scene) => scene.id === id) || null;
}

function qualityFromEnvironment() {
  const requested = new URLSearchParams(window.location.search).get('quality');
  if (['high', 'medium', 'low'].includes(requested)) return requested;
  if (window.matchMedia('(max-width: 720px)').matches) return 'medium';
  return 'high';
}

/* --------------------------------------------------------------------------
   Toast, loading and recoverable errors
   -------------------------------------------------------------------------- */

function showToast(message) {
  if (!message) return;
  dom.toast.textContent = message;
  dom.toast.classList.add('is-visible');
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => dom.toast.classList.remove('is-visible'), 3200);
}

function setProgress(percent, status) {
  dom.loadingBar.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  if (status) dom.loadingStatus.textContent = status;
}

function showLoading(meta) {
  window.clearTimeout(state.loaderHideTimer);
  dom.loading.hidden = false;
  dom.loading.classList.remove('is-leaving', 'is-error');
  dom.loadingError.hidden = true;
  dom.loadingRetry.hidden = true;
  dom.loadingScene.textContent = meta?.name || '明远楼';
  dom.loadingStatus.textContent = '铺展庭院与天光…';
  setProgress(8);
  dom.app.setAttribute('aria-busy', 'true');
}

function showFatal(title, message) {
  window.clearTimeout(state.loaderHideTimer);
  dom.loading.hidden = false;
  dom.loading.classList.remove('is-leaving');
  dom.loading.classList.add('is-error');
  dom.loadingScene.textContent = state.meta?.name || '明远楼';
  dom.loadingError.hidden = false;
  dom.loadingError.textContent = `${title}。${message}`;
  dom.loadingRetry.hidden = false;
  dom.app.setAttribute('aria-busy', 'false');
}

/* --------------------------------------------------------------------------
   Top bar / hero / time / views
   -------------------------------------------------------------------------- */

function buildSceneTabs() {
  dom.sceneTabs.replaceChildren();
  for (const scene of state.catalog.scenes) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'scene-tab';
    button.dataset.scene = scene.id;
    button.dataset.status = scene.status;

    const index = document.createElement('span');
    index.className = 'scene-tab__index';
    index.textContent = scene.index;
    index.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'scene-tab__label';
    label.textContent = scene.navLabel || scene.name;
    button.append(index, label);

    if (scene.status !== 'available') {
      button.classList.add('is-planned');
      const soon = document.createElement('span');
      soon.className = 'scene-tab__soon';
      soon.textContent = '待启';
      button.append(soon);
      button.setAttribute('aria-label', `${scene.name}（即将开放）`);
    }

    button.addEventListener('click', () => onSceneTabClick(scene));
    dom.sceneTabs.append(button);
  }
}

function updateActiveTab(sceneId) {
  for (const button of dom.sceneTabs.querySelectorAll('.scene-tab')) {
    const active = button.dataset.scene === sceneId && button.dataset.status === 'available';
    button.classList.toggle('is-active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
}

async function onSceneTabClick(scene) {
  if (state.switching) return;
  if (scene.id === state.meta?.id && scene.status === 'available') return;
  if (scene.status !== 'available') {
    showToast(scene.plannedNote || `${scene.name}场景已预留接口，正在建设中。`);
    return;
  }
  await switchScene(scene);
}

function buildTimeButtons() {
  dom.timeButtons.replaceChildren();
  for (const option of TIME_OPTIONS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'time-btn';
    button.dataset.time = option.key;
    button.title = `${option.label} · ${option.clock}`;
    button.setAttribute('aria-label', `切换至${option.label}`);
    const icon = document.createElement('span');
    icon.className = 'time-btn__icon';
    icon.innerHTML = option.icon;
    const label = document.createElement('span');
    label.className = 'time-btn__label';
    label.textContent = `${option.label} · ${option.clock}`;
    button.append(icon, label);
    button.addEventListener('click', () => {
      if (!state.engine || state.switching) return;
      state.engine.setTimeOfDay(option.key);
      setActiveTime(option.key);
    });
    dom.timeButtons.append(button);
  }
}

function setActiveTime(key) {
  for (const button of dom.timeButtons.querySelectorAll('.time-btn')) {
    const active = button.dataset.time === key;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

function renderViewButtons(meta) {
  dom.viewPresets.replaceChildren();
  const views = meta.views || [];
  views.forEach((view, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'view-btn';
    button.dataset.view = view.id;
    button.title = view.caption || view.label;
    const number = document.createElement('span');
    number.className = 'view-btn__num';
    number.textContent = pad2(index + 1);
    number.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = view.label;
    button.append(number, label);
    button.addEventListener('click', () => {
      if (!state.meta?.views?.some((item) => item.id === view.id)) return;
      stopTour(false);
      state.engine.setView(view.id, { duration: 1.85 });
    });
    dom.viewPresets.append(button);
  });
}

function setActiveViewButton(viewId) {
  for (const button of dom.viewPresets.querySelectorAll('.view-btn')) {
    const active = button.dataset.view === viewId;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

function syncViewUi(viewId) {
  state.currentViewId = viewId;
  if (!state.meta) return;
  if (viewId === 'free') {
    setActiveViewButton(null);
    dom.viewEyebrow.textContent = 'FREE ORBIT';
    dom.viewCaption.textContent = '自由视角，随心漫游';
    return;
  }
  const view = (state.meta.views || []).find((item) => item.id === viewId);
  if (!view) return;
  setActiveViewButton(view.id);
  dom.viewEyebrow.textContent = view.eyebrow || 'VIEW';
  dom.viewCaption.textContent = view.caption || view.label;
}

function renderHero(meta) {
  const total = state.catalog.scenes.length;
  document.title = `${meta.name} · 数字校园｜湖北省武昌实验中学`;
  dom.heroEyebrow.textContent = meta.eyebrow || '';
  dom.heroTitle.textContent = meta.name;
  dom.heroEnglish.textContent = (meta.englishName || '').toUpperCase();
  dom.heroLead.textContent = meta.lead || '';
  dom.heroDesc.textContent = meta.summary || '';
  dom.heroLocation.textContent = meta.location || '湖北省武昌实验中学';
  dom.heroMeta.textContent = `${meta.index || '01'} / ${pad2(total)} 校园场景`;

  dom.heroTags.replaceChildren();
  for (const tag of meta.tags || []) {
    const item = document.createElement('li');
    item.textContent = tag;
    dom.heroTags.append(item);
  }

  dom.loadingScene.textContent = meta.name;
  dom.archiveImage.src = meta.asset || dom.archiveImage.getAttribute('src');
  dom.archiveImage.alt = `${meta.name}的参考影像`;
}

function renderArchive(meta) {
  const archive = meta.archive || {};
  dom.archiveKicker.textContent = archive.kicker || '楼宇档案';
  dom.archiveTitle.textContent = archive.title || meta.name;
  dom.archiveParagraphs.replaceChildren();
  for (const text of archive.paragraphs || []) {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    dom.archiveParagraphs.append(paragraph);
  }
  dom.archiveNotes.replaceChildren();
  for (const text of archive.notes || []) {
    const item = document.createElement('li');
    item.textContent = text;
    dom.archiveNotes.append(item);
  }
  dom.archiveFacts.replaceChildren();
  for (const fact of meta.facts || []) {
    const wrap = document.createElement('div');
    const term = document.createElement('dt');
    term.textContent = fact.label;
    const detail = document.createElement('dd');
    detail.textContent = fact.value;
    wrap.append(term, detail);
    dom.archiveFacts.append(wrap);
  }
  dom.archiveCredit.textContent = archive.credit || meta.credit || '';
  dom.archiveCaption.textContent = archive.referenceCaption || '参考影像';
}

function renderSceneChrome(meta) {
  dom.hotspotLayer.replaceChildren();
  state.hotspots.clear();
  state.activeHighlight = null;
  state.currentViewId = meta.defaultView || meta.views?.[0]?.id || null;
  dom.discovery.hidden = true;
  document.body.classList.remove('has-discovery');

  renderHero(meta);
  renderViewButtons(meta);
  renderArchive(meta);
  setActiveTime(meta.timeOfDay || 'afternoon');
  updateActiveTab(meta.id);
}

/* --------------------------------------------------------------------------
   Discovery hotspots
   -------------------------------------------------------------------------- */

function buildHotspots(meta) {
  dom.hotspotLayer.replaceChildren();
  state.hotspots.clear();
  for (const highlight of meta.highlights || []) {
    const anchor = state.engine.anchors?.[highlight.id];
    if (!anchor) continue;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hotspot is-hidden';
    button.dataset.highlight = highlight.id;
    button.setAttribute('aria-label', `观察点 ${highlight.index}：${highlight.title}，${highlight.kicker}`);

    const ring = document.createElement('span');
    ring.className = 'hotspot__ring';
    ring.setAttribute('aria-hidden', 'true');
    const dot = document.createElement('span');
    dot.className = 'hotspot__dot';
    dot.textContent = highlight.index;
    dot.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'hotspot__label';
    const title = document.createElement('b');
    title.textContent = highlight.title;
    const kicker = document.createElement('small');
    kicker.textContent = highlight.kicker;
    label.append(title, kicker);

    button.append(ring, dot, label);
    button.addEventListener('click', () => openDiscovery(highlight.id));
    dom.hotspotLayer.append(button);
    state.hotspots.set(highlight.id, { button, anchor });
  }
  updateHotspots();
}

function updateHotspots() {
  if (!state.engine || !state.hotspots.size) return;
  for (const entry of state.hotspots.values()) {
    const projected = state.engine.projectAnchor(entry.anchor.position, entry.anchor.normal);
    if (!projected) {
      entry.button.classList.add('is-hidden');
      continue;
    }
    entry.button.classList.remove('is-hidden');
    entry.button.style.transform = `translate3d(${projected.x.toFixed(1)}px, ${projected.y.toFixed(1)}px, 0)`;
    entry.button.classList.toggle('hotspot--left', projected.x > window.innerWidth - 250);
  }
}

function openDiscovery(id) {
  if (!state.meta) return;
  const highlight = (state.meta.highlights || []).find((item) => item.id === id);
  if (!highlight) return;
  stopTour(false);
  state.activeHighlight = id;

  dom.discoveryIndex.textContent = highlight.index;
  dom.discoveryKicker.textContent = highlight.kicker;
  dom.discoveryTitle.textContent = highlight.title;
  dom.discoverySummary.textContent = highlight.summary;
  dom.discoveryDetail.textContent = highlight.detail;
  dom.discoveryView.dataset.view = highlight.view || '';
  dom.discovery.hidden = false;
  document.body.classList.add('has-discovery');

  for (const [key, entry] of state.hotspots) {
    entry.button.classList.toggle('is-active', key === id);
  }
}

function closeDiscovery() {
  if (dom.discovery.hidden) return;
  dom.discovery.hidden = true;
  document.body.classList.remove('has-discovery');
  state.activeHighlight = null;
  for (const entry of state.hotspots.values()) entry.button.classList.remove('is-active');
}

function onDiscoveryView() {
  const highlight = (state.meta?.highlights || []).find((item) => item.id === state.activeHighlight);
  if (!highlight || !highlight.view || !state.engine) return;
  stopTour(false);
  state.engine.setView(highlight.view, { duration: 1.9 });
}

/* --------------------------------------------------------------------------
   Archive dialog
   -------------------------------------------------------------------------- */

function openArchive() {
  if (state.switching || !state.meta || !dom.archiveDialog) return;
  stopTour(false);
  if (typeof dom.archiveDialog.showModal === 'function') {
    if (!dom.archiveDialog.open) dom.archiveDialog.showModal();
  } else {
    dom.archiveDialog.setAttribute('open', '');
  }
  document.body.classList.add('has-dialog');
}

function closeArchive() {
  if (!dom.archiveDialog.open) return;
  if (typeof dom.archiveDialog.close === 'function') dom.archiveDialog.close();
  else dom.archiveDialog.removeAttribute('open');
}

/* --------------------------------------------------------------------------
   Auto tour and fullscreen
   -------------------------------------------------------------------------- */

function clearTourTimer() {
  window.clearTimeout(state.tourTimer);
  state.tourTimer = null;
}

function stopTour(announce = true) {
  if (!state.tourActive) return;
  state.tourActive = false;
  clearTourTimer();
  state.engine?.setAutoRotate(false);
  dom.tourToggle.setAttribute('aria-pressed', 'false');
  dom.tourLabel.textContent = '自动巡游';
  if (announce) showToast('已停止自动巡游');
}

function scheduleTourStep() {
  clearTourTimer();
  state.tourTimer = window.setTimeout(() => {
    if (!state.tourActive || !state.meta || !state.engine) return;
    const views = state.meta.views || [];
    if (!views.length) return;
    let currentIndex = views.findIndex((view) => view.id === state.currentViewId);
    if (currentIndex < 0) currentIndex = 0;
    const next = views[(currentIndex + 1) % views.length];
    state.engine.setView(next.id, { duration: 2.5 });
    scheduleTourStep();
  }, 7200);
}

function startTour() {
  if (!state.engine || state.switching || !(state.meta?.views || []).length) return;
  if (state.tourActive) return;
  state.tourActive = true;
  state.engine.setAutoRotate(true);
  dom.tourToggle.setAttribute('aria-pressed', 'true');
  dom.tourLabel.textContent = '停止巡游';
  scheduleTourStep();
  showToast('自动巡游已开启 · 沿四个机位慢慢看明远');
}

function toggleTour() {
  if (state.tourActive) stopTour(true);
  else startTour();
}

function updateFullscreenButton() {
  const active = Boolean(document.fullscreenElement);
  dom.fullscreenToggle.setAttribute('aria-label', active ? '退出全屏' : '进入全屏');
  dom.fullscreenToggle.title = active ? '退出全屏' : '全屏';
  dom.fullscreenToggle.classList.toggle('is-active', active);
}

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      if (typeof document.documentElement.requestFullscreen !== 'function') {
        showToast('当前浏览器未开放全屏接口，可按 F11 尝试。');
        return;
      }
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch (error) {
    console.warn('全屏切换未成功。', error);
    showToast('浏览器未允许进入全屏，可按 F11 手动切换。');
  }
}

/* --------------------------------------------------------------------------
   Scene loading and engine wiring
   -------------------------------------------------------------------------- */

function updateUrl(sceneId) {
  const url = new URL(window.location.href);
  if (sceneId === state.catalog.defaultScene) url.searchParams.delete('scene');
  else url.searchParams.set('scene', sceneId);
  if (url.href !== window.location.href) {
    window.history.replaceState({ scene: sceneId }, '', url);
  }
}

async function switchScene(meta, { initial = false } = {}) {
  if (state.switching || !meta || meta.status !== 'available') return;
  stopTour(false);
  closeDiscovery();
  closeArchive();
  state.switching = true;
  state.meta = meta;
  renderSceneChrome(meta);
  updateUrl(meta.id);
  showLoading(meta);

  try {
    await state.engine.loadScene(meta);
    buildHotspots(meta);
    setProgress(97, '点亮檐下灯火…');
    // Avoid tying scene readiness to requestAnimationFrame: background tabs
    // throttle it to ~1fps, which would otherwise leave the loader stuck.
    await wait(260);
    setProgress(100, '檐角已明，请入庭院');
    await wait(210);

    state.loaded = true;
    state.switching = false;
    dom.app.setAttribute('aria-busy', 'false');
    if (initial || !document.body.classList.contains('is-ready')) {
      document.body.classList.remove('is-booting');
      document.body.classList.add('is-ready');
    }
    dom.loading.classList.add('is-leaving');
    state.loaderHideTimer = window.setTimeout(() => {
      dom.loading.hidden = true;
    }, 1050);
  } catch (error) {
    console.error('场景加载失败。', error);
    state.switching = false;
    dom.app.setAttribute('aria-busy', 'false');
    showFatal('场景未能点亮', '请确认浏览器已启用 WebGL 2 与硬件加速后重试。');
  }
}

function bindEngineEvents() {
  const engine = state.engine;

  engine.addEventListener('loading', (event) => {
    const stage = event.detail?.stage;
    if (stage === 'module') setProgress(43, '解开重檐与飞檐的骨架…');
    else if (stage === 'build') setProgress(61, '雕琢木构、花窗与丹墀…');
    else if (stage === 'compile') setProgress(86, '为瓦面与木构铺陈光影…');
  });

  engine.addEventListener('viewchange', (event) => {
    syncViewUi(event.detail?.viewId || 'free');
  });

  engine.addEventListener('timechange', (event) => {
    if (event.detail?.key) setActiveTime(event.detail.key);
  });

  engine.addEventListener('userinteract', () => {
    if (state.tourActive) stopTour(false);
  });

  engine.addEventListener('frame', updateHotspots);
}

function setupGlobalInteraction() {
  dom.openArchive.addEventListener('click', openArchive);
  dom.archiveClose.addEventListener('click', closeArchive);
  dom.archiveDialog.addEventListener('click', (event) => {
    if (event.target === dom.archiveDialog) closeArchive();
  });
  dom.archiveDialog.addEventListener('close', () => {
    document.body.classList.remove('has-dialog');
  });

  dom.discoveryClose.addEventListener('click', closeDiscovery);
  dom.discoveryView.addEventListener('click', onDiscoveryView);
  dom.tourToggle.addEventListener('click', toggleTour);
  dom.fullscreenToggle.addEventListener('click', toggleFullscreen);
  dom.loadingRetry.addEventListener('click', () => window.location.reload());
  document.addEventListener('fullscreenchange', updateFullscreenButton);

  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = (event.target?.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select'].includes(tag)) return;

    if (event.key === 'Escape') {
      if (!dom.archiveDialog.open) closeDiscovery();
      return;
    }
    if (dom.archiveDialog.open) return;

    if (['1', '2', '3', '4'].includes(event.key)) {
      const view = (state.meta?.views || [])[Number(event.key) - 1];
      if (view && state.engine && !state.switching) {
        stopTour(false);
        state.engine.setView(view.id, { duration: 1.85 });
      }
    } else if (event.key.toLowerCase() === 't') {
      toggleTour();
    }
  });

  window.addEventListener('resize', () => {
    updateHotspots();
    if (state.tourActive) scheduleTourStep();
  });

  dom.canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    showToast('图形上下文暂时丢失，正在等待恢复…');
  });
  dom.canvas.addEventListener('webglcontextrestored', () => {
    window.location.reload();
  });
}

function attachDiagnostics() {
  window.__wuchangCampus = {
    engine: state.engine,
    registry: sceneRegistry,
    getState: () => ({
      ready: state.loaded && !state.switching,
      sceneId: state.meta?.id || null,
      viewId: state.currentViewId,
      timeKey: state.engine?.atmosphere?.targetKey || null,
      hotspots: [...state.hotspots.keys()],
      activeHighlight: state.activeHighlight,
      tourActive: state.tourActive,
      archiveOpen: Boolean(dom.archiveDialog.open),
    }),
  };
}

async function init() {
  cacheDom();
  const bootstrap = readBootstrap();
  state.catalog = bootstrap.catalog;

  buildSceneTabs();
  buildTimeButtons();
  setupGlobalInteraction();

  const requested = findScene(bootstrap.initialSceneId);
  const fallback = findScene(state.catalog.defaultScene) || state.catalog.scenes.find((scene) => scene.status === 'available');
  const initial = requested?.status === 'available' ? requested : fallback;
  if (!initial) throw new Error('目录中没有可漫游的场景。');

  try {
    state.engine = new Experience({
      canvas: dom.canvas,
      registry: sceneRegistry,
      quality: qualityFromEnvironment(),
    });
  } catch (error) {
    console.error('渲染器启动失败。', error);
    state.meta = initial;
    renderHero(initial);
    dom.loading.hidden = false;
    showFatal('无法启动三维渲染', `请确认浏览器已启用 WebGL 2 与硬件加速后重试。${error?.message ? `（${error.message}）` : ''}`);
    return;
  }

  bindEngineEvents();
  attachDiagnostics();
  await switchScene(initial, { initial: true });
}

init().catch((error) => {
  console.error('数字校园启动失败。', error);
  if (dom.loading) {
    dom.loading.hidden = false;
    dom.loading.classList.remove('is-leaving');
    dom.loading.classList.add('is-error');
    dom.loadingError.hidden = false;
    dom.loadingError.textContent = `页面未能完成初始化。${error?.message || ''}`;
    dom.loadingRetry.hidden = false;
  }
});
