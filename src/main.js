import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DishStore } from './data/dishes.js';
import { OBSERVER_PRESETS, formatLST } from './astronomy/constellations.js';
import { SkyDome } from './scene/SkyDome.js';
import { KitchenWorld } from './scene/KitchenWorld.js';
import { RecipeModal } from './ui/RecipeModal.js';
import { UploadModal } from './ui/UploadModal.js';
import { soundFX } from './ui/sound.js';

const CHEF_CALLOUTS = [
  'Come in. The wok is hot.',
  'Everything on the counter is something you cooked.',
  'Clear night. Go out and look up when you are done.',
  'Pick a plate. I will walk you through it.',
  'Add a dish and it goes on the counter.'
];

const SOUND_OFF_ICON =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l4 6M21 9l-4 6"/></svg>';
const SOUND_ON_ICON =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>';

const ZONE_LABELS = {
  outside: 'Outside',
  inside: 'The kitchen',
  dishes: 'The counter',
  stargaze: 'The night sky'
};

const CAMERA_ZONES = {
  // 1. Standing out in the dark quiet plain, gazing at the lone warm glowing kitchen under the Milky Way
  outside: {
    pos: new THREE.Vector3(-3.4, 2.35, 13.6),
    target: new THREE.Vector3(0.35, 2.05, 0.2)
  },
  // 2. Stepped through the open doorway right inside the warm glowing kitchen!
  inside: {
    pos: new THREE.Vector3(-1.05, 1.95, 2.55),
    target: new THREE.Vector3(0.25, 1.65, -1.15)
  },
  // 3. Intimate counter view of all the dishes plated & steaming inside
  dishes: {
    pos: new THREE.Vector3(0.35, 2.28, 2.52),
    target: new THREE.Vector3(0.35, 1.46, 0.62)
  },
  // 4. Walked outside down the stepping stones away from the kitchen light, looking up at the real starry sky
  stargaze: {
    pos: new THREE.Vector3(-5.8, 1.6, 14.3),
    target: new THREE.Vector3(-2.4, 7.5, 8.6)
  }
};

// --- Initialize Three.js ---
const canvas = document.getElementById('astro-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
// Deep pure starlit night distance fade — no city glow
scene.fog = new THREE.FogExp2(0x03050d, 0.0082);

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 360);
camera.position.set(-6.5, 3.4, 27);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 0.8;
controls.maxDistance = 26;
controls.maxPolarAngle = Math.PI * 0.95; // Allows looking straight up to the zenith!
controls.minPolarAngle = 0.08;
controls.target.copy(CAMERA_ZONES.outside.target);

// --- Build Sky & World ---
const skyDome = new SkyDome(scene);
const kitchen = new KitchenWorld(scene);

// --- Smooth Zone Transitions & Free-Roam WASD Walking ---
let camTween = null;
let activeZone = 'outside';
const keysDown = new Set();

function moveCameraTo(pos, target, duration = 1.35) {
  camTween = {
    startPos: camera.position.clone(),
    startTarget: controls.target.clone(),
    endPos: pos.clone(),
    endTarget: target.clone(),
    t: 0,
    duration
  };
}

const skyPanelEl = document.getElementById('skyPanel');
const dishDockEl = document.getElementById('dishDock');
const zoneIndicatorEl = document.getElementById('zoneIndicator');

function goToZone(zoneName) {
  const z = CAMERA_ZONES[zoneName];
  if (!z) return;
  activeZone = zoneName;
  moveCameraTo(z.pos, z.target, zoneName === 'stargaze' || zoneName === 'outside' ? 1.45 : 1.2);

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cam === zoneName);
  });

  zoneIndicatorEl.textContent = ZONE_LABELS[zoneName] || '';

  // Keep UI whisper-clean: only show Stargazer drawer when looking at stars, and dish tray when browsing My Dishes
  if (zoneName === 'stargaze') {
    skyPanelEl.classList.remove('hidden-drawer');
    skyDome.setLineIntensity(true);
    soundFX.playStarChime();
  } else {
    skyPanelEl.classList.add('hidden-drawer');
    skyDome.setLineIntensity(false);
    soundFX.playClick();
  }

  dishDockEl.classList.toggle('collapsed', zoneName !== 'dishes');
}

controls.addEventListener('start', () => {
  camTween = null;
});

window.addEventListener('keydown', (e) => {
  // Don't hijack typing inside inputs/textareas
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  keysDown.add(e.key.toLowerCase());
});
window.addEventListener('keyup', (e) => keysDown.delete(e.key.toLowerCase()));

// --- Toast & Chef Speech ---
const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
}

const chefBubbleEl = document.getElementById('chef-bubble');
let chefBubbleTimer = null;
let calloutIdx = 0;
function triggerChefSpeak(customText) {
  const line = customText || CHEF_CALLOUTS[calloutIdx++ % CHEF_CALLOUTS.length];
  chefBubbleEl.textContent = line;
  chefBubbleEl.classList.add('visible');
  clearTimeout(chefBubbleTimer);
  chefBubbleTimer = setTimeout(() => chefBubbleEl.classList.remove('visible'), 3600);
}

// --- Dish State, World Tags & Dish Tray ---
let dishes = DishStore.loadAll();
const worldLabelsEl = document.getElementById('world-labels');
const dishCountBadge = document.getElementById('dishCountBadge');
let dishTagEls = new Map();

function openDishById(dishId) {
  const dish = dishes.find((d) => d.id === dishId);
  if (!dish) return;
  soundFX.playClick();

  const station = kitchen.getDishStationById(dishId);
  if (station) {
    const p = station.group.position;
    const focusTarget = new THREE.Vector3(p.x, p.y + 0.34, p.z);
    // Approach smoothly from inside the room side
    const offset = p.x > 3.0 ? new THREE.Vector3(-1.4, 0.65, 0.25) : new THREE.Vector3(0, 0.68, 1.45);
    moveCameraTo(p.clone().add(offset), focusTarget, 0.85);
  }
  recipeModal.open(dish);
}

function syncDishesUI() {
  kitchen.setDishes(dishes);
  dishCountBadge.textContent = String(dishes.length);

  worldLabelsEl.innerHTML = '';
  dishTagEls = new Map();
  dishes.forEach((dish) => {
    const btn = document.createElement('button');
    btn.className = 'dish-world-tag';
    btn.style.setProperty('--tag-accent', dish.accent || '#ffb85c');
    btn.innerHTML = `
      <span class="tag-dot"></span>
      <span>${dish.name}</span>
      <span class="tag-cta">View</span>
    `;
    btn.addEventListener('click', () => openDishById(dish.id));
    worldLabelsEl.appendChild(btn);
    dishTagEls.set(dish.id, btn);
  });

  dishDockEl.innerHTML = '';
  dishes.forEach((dish) => {
    const chip = document.createElement('button');
    chip.className = 'dish-chip';
    chip.innerHTML = `
      <img src="${dish.image}" alt="${dish.name}" />
      <span>
        <span class="dish-chip-name">${dish.name}</span>
        <span class="dish-chip-meta">${dish.isStarter ? 'House' : 'Yours'} · ${dish.steps?.length || 1} steps</span>
      </span>
    `;
    chip.addEventListener('click', () => openDishById(dish.id));
    dishDockEl.appendChild(chip);
  });
}

// --- Modals ---
const recipeModal = new RecipeModal(document.getElementById('recipeModal'), {
  onClose: () => {},
  onDeleteDish: (dishId) => {
    DishStore.removeDish(dishId);
    dishes = DishStore.loadAll();
    syncDishesUI();
    showToast('Removed from the counter.');
  }
});

const uploadModal = new UploadModal(document.getElementById('uploadModal'), {
  onPublish: (newDish) => {
    const saved = DishStore.saveUserDish(newDish);
    dishes = DishStore.loadAll();
    syncDishesUI();
    kitchen.triggerWokToss();
    goToZone('dishes');
    triggerChefSpeak(`${saved.name}. On the counter.`);
    showToast(`Saved: ${saved.name}`);
  }
});

// --- Real-Time Stargazer HUD ---
const observerSelect = document.getElementById('observerSelect');
const skyClockEl = document.getElementById('skyClock');
const skyLstEl = document.getElementById('skyLst');
const skyVisibleCountEl = document.getElementById('skyVisibleCount');
const timeWarpSlider = document.getElementById('timeWarpSlider');
const timeWarpLabel = document.getElementById('timeWarpLabel');
const warpPlayBtn = document.getElementById('warpPlayBtn');
const warpResetBtn = document.getElementById('warpResetBtn');
const toggleLines = document.getElementById('toggleLines');
const toggleStarLabels = document.getElementById('toggleStarLabels');
const starLabelsEl = document.getElementById('star-labels');
const conCard = document.getElementById('constellationCard');

let starLabelEls = new Map();
let showStarLabels = true;
let isWarpingSky = false;
let selectedConstellationId = null;

OBSERVER_PRESETS.forEach((p) => {
  const opt = document.createElement('option');
  opt.value = p.id;
  opt.textContent = p.label;
  observerSelect.appendChild(opt);
});

function selectConstellation(con) {
  if (!con) {
    selectedConstellationId = null;
    skyDome.setHighlightedConstellation(null);
    conCard.classList.add('hidden');
    return;
  }
  soundFX.playStarChime();
  selectedConstellationId = con.id;
  skyDome.setHighlightedConstellation(con.id);

  document.getElementById('conName').textContent = con.name;
  document.getElementById('conCoords').textContent = `${con.altDeg}° ${con.compass}`;
  document.getElementById('conSubtitle').textContent = con.subtitle;
  document.getElementById('conLore').textContent = con.lore;
  document.getElementById('conBrightest').textContent = con.brightest;
  conCard.classList.remove('hidden');

  if (activeZone === 'stargaze') {
    const origin = CAMERA_ZONES.stargaze.pos.clone();
    const dir = con.worldPos.clone().normalize();
    const target = origin.clone().addScaledVector(dir, 8.5);
    moveCameraTo(origin, target, 0.95);
  }
}

function refreshAstronomyUI() {
  const { simDate, lstDeg, visibleCount } = skyDome.updateAstronomy(new Date());

  skyClockEl.textContent = simDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
  skyLstEl.textContent = formatLST(lstDeg);
  skyVisibleCountEl.textContent = `${visibleCount} visible`;

  const mins = Math.round(skyDome.timeOffsetMinutes);
  if (Math.abs(mins) < 2) {
    timeWarpLabel.textContent = 'Now';
  } else {
    const sign = mins > 0 ? '+' : '-';
    const abs = Math.abs(mins);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    timeWarpLabel.textContent = `${sign}${h}h ${String(m).padStart(2, '0')}m`;
  }

  const visibleIds = new Set(skyDome.constellationMeta.map((c) => c.id));
  starLabelEls.forEach((el, id) => {
    if (!visibleIds.has(id)) {
      el.remove();
      starLabelEls.delete(id);
    }
  });

  skyDome.constellationMeta.forEach((con) => {
    let el = starLabelEls.get(con.id);
    if (!el) {
      el = document.createElement('button');
      el.className = 'star-label-pill';
      el.textContent = con.name;
      el.addEventListener('click', () => selectConstellation(con));
      starLabelsEl.appendChild(el);
      starLabelEls.set(con.id, el);
    }
    el.classList.toggle('active', selectedConstellationId === con.id);
    if (selectedConstellationId === con.id) {
      document.getElementById('conCoords').textContent = `${con.altDeg}° ${con.compass}`;
    }
  });
}

observerSelect.addEventListener('change', () => {
  const preset = OBSERVER_PRESETS.find((p) => p.id === observerSelect.value);
  if (!preset) return;
  soundFX.playClick();
  skyDome.setObserver(preset.lat, preset.lon);
  refreshAstronomyUI();
  showToast(`Sky tuned to ${preset.label}`);
});

document.getElementById('geoBtn').addEventListener('click', () => {
  if (!navigator.geolocation) {
    showToast('Geolocation not supported in this browser.');
    return;
  }
  showToast('Locating…');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      skyDome.setObserver(pos.coords.latitude, pos.coords.longitude);
      refreshAstronomyUI();
      soundFX.playStarChime();
      showToast(`Sky set to your location (${pos.coords.latitude.toFixed(1)}°, ${pos.coords.longitude.toFixed(1)}°)`);
    },
    () => showToast('Location unavailable. Choose a city instead.'),
    { timeout: 6000 }
  );
});

timeWarpSlider.addEventListener('input', () => {
  skyDome.timeOffsetMinutes = Number(timeWarpSlider.value);
  refreshAstronomyUI();
});

warpPlayBtn.addEventListener('click', () => {
  soundFX.playClick();
  isWarpingSky = !isWarpingSky;
  warpPlayBtn.textContent = isWarpingSky ? 'Pause' : 'Play';
  warpPlayBtn.classList.toggle('active', isWarpingSky);
});

warpResetBtn.addEventListener('click', () => {
  soundFX.playClick();
  isWarpingSky = false;
  warpPlayBtn.textContent = 'Play';
  warpPlayBtn.classList.remove('active');
  skyDome.timeOffsetMinutes = 0;
  timeWarpSlider.value = '0';
  refreshAstronomyUI();
});

toggleLines.addEventListener('change', () => {
  soundFX.playClick();
  skyDome.setShowLines(toggleLines.checked);
});

toggleStarLabels.addEventListener('change', () => {
  soundFX.playClick();
  showStarLabels = toggleStarLabels.checked;
  starLabelsEl.style.display = showStarLabels ? 'block' : 'none';
});

document.getElementById('skyToggleBtn').addEventListener('click', () => {
  soundFX.playClick();
  skyPanelEl.classList.toggle('hidden-drawer');
});

document.getElementById('skyCloseBtn').addEventListener('click', () => {
  soundFX.playClick();
  skyPanelEl.classList.add('hidden-drawer');
});

// --- Top & Bottom Navigation Events ---
document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => goToZone(btn.dataset.cam));
});

document.getElementById('brandHomeBtn').addEventListener('click', () => goToZone('outside'));

document.getElementById('openUploadBtn').addEventListener('click', () => {
  soundFX.playClick();
  uploadModal.open();
});

const soundBtn = document.getElementById('soundToggleBtn');
soundBtn.addEventListener('click', () => {
  const on = soundFX.toggle();
  soundBtn.innerHTML = on ? SOUND_ON_ICON : SOUND_OFF_ICON;
  soundBtn.setAttribute('aria-pressed', String(on));
  showToast(on ? 'Sound on' : 'Sound off');
});

// --- 3D Raycasting for Clicking Plates & Chef ---
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let hoveredDishId = null;
let pointerDownPos = { x: 0, y: 0 };

function updatePointer(e) {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
}

canvas.addEventListener('pointermove', (e) => {
  updatePointer(e);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(kitchen.interactiveMeshes, false);
  if (hits.length > 0) {
    const ud = hits[0].object.userData;
    hoveredDishId = ud.type === 'dish' ? ud.dishId : null;
    canvas.style.cursor = 'pointer';
  } else {
    hoveredDishId = null;
    canvas.style.cursor = 'grab';
  }
});

canvas.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('pointerup', (e) => {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 6) return;

  updatePointer(e);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(kitchen.interactiveMeshes, false);
  if (hits.length > 0) {
    const ud = hits[0].object.userData;
    if (ud.type === 'dish') {
      openDishById(ud.dishId);
    } else if (ud.type === 'chef') {
      soundFX.playWokToss();
      kitchen.triggerWokToss();
      triggerChefSpeak();
    }
  }
});

// --- Helper: Is camera currently inside the kitchen pavilion? ---
function getCameraInsideFactor() {
  const p = camera.position;
  // Kitchen interior spans x: [-4.6, 4.6], z: [-3.1, 3.3]
  const dx = Math.max(0, Math.abs(p.x) - 4.4);
  const dz = Math.max(0, Math.abs(p.z - 0.1) - 3.3);
  const distOut = Math.hypot(dx, dz);
  return 1 - THREE.MathUtils.smoothstep(distOut, 0, 5.5);
}

// --- Project 3D Positions to Screen Space ---
const tmpVec = new THREE.Vector3();
function projectToScreen(worldPos) {
  tmpVec.copy(worldPos).project(camera);
  const visible = tmpVec.z >= -1 && tmpVec.z <= 1;
  return {
    visible,
    x: (tmpVec.x * 0.5 + 0.5) * window.innerWidth,
    y: (-tmpVec.y * 0.5 + 0.5) * window.innerHeight
  };
}

function updateProjectedOverlays(insideFactor) {
  const modalOpen =
    document.getElementById('recipeModal').classList.contains('open') ||
    document.getElementById('uploadModal').classList.contains('open');

  // 1. Dish world tags ONLY appear when inside the kitchen (or hovering a plate!) — keeps outside pure & uncluttered
  kitchen.dishStations.forEach((st) => {
    const el = dishTagEls.get(st.dish.id);
    if (!el) return;
    const isHovered = hoveredDishId === st.dish.id;
    if (modalOpen || (insideFactor < 0.45 && !isHovered)) {
      el.style.display = 'none';
      return;
    }
    const anchor = new THREE.Vector3(
      st.group.position.x,
      st.group.position.y + 0.78,
      st.group.position.z
    );
    const pt = projectToScreen(anchor);
    if (pt.visible && pt.x > 20 && pt.x < window.innerWidth - 20 && pt.y > 54 && pt.y < window.innerHeight - 100) {
      el.style.display = 'flex';
      el.style.left = `${pt.x}px`;
      el.style.top = `${pt.y}px`;
    } else {
      el.style.display = 'none';
    }
  });

  // 2. Chef callout bubble
  const chefHead = new THREE.Vector3(
    kitchen.chefGroup.position.x,
    kitchen.chefGroup.position.y + 2.55,
    kitchen.chefGroup.position.z
  );
  const chefPt = projectToScreen(chefHead);
  if (chefPt.visible) {
    chefBubbleEl.style.left = `${Math.max(140, Math.min(window.innerWidth - 140, chefPt.x))}px`;
    chefBubbleEl.style.top = `${Math.max(96, chefPt.y)}px`;
  }

  // 3. Constellation names ONLY appear when outside (and looking at the sky)
  const showOutsideStars = showStarLabels && !modalOpen && insideFactor < 0.35;
  skyDome.constellationMeta.forEach((con) => {
    const el = starLabelEls.get(con.id);
    if (!el) return;
    if (!showOutsideStars) {
      el.style.display = 'none';
      return;
    }
    const pt = projectToScreen(con.worldPos);
    const yLimit = activeZone === 'stargaze' ? window.innerHeight - 100 : window.innerHeight * 0.42;
    if (pt.visible && pt.x > 40 && pt.x < window.innerWidth - 40 && pt.y > 68 && pt.y < yLimit) {
      el.style.display = 'block';
      el.style.left = `${pt.x}px`;
      el.style.top = `${pt.y}px`;
    } else {
      el.style.display = 'none';
    }
  });
}

// --- Resize Handler ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  skyDome.bgStarsMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 2);
  skyDome.catStarsMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 2);
});

// --- Opening title ---
const introEl = document.getElementById('intro');
document.body.classList.add('is-intro');
function enterWorld() {
  if (!document.body.classList.contains('is-intro')) return;
  document.body.classList.remove('is-intro');
  introEl.classList.add('gone');
  setTimeout(() => introEl.remove(), 1200);
  moveCameraTo(CAMERA_ZONES.outside.pos, CAMERA_ZONES.outside.target, 2.6);
}
document.getElementById('introEnter').addEventListener('click', enterWorld);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') enterWorld();
});

// --- Boot ---
syncDishesUI();
refreshAstronomyUI();

// --- Main Loop ---
const clock = new THREE.Clock();
let astroTickAccum = 0;
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const moveVec = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Smooth zone camera glide
  if (camTween) {
    camTween.t += delta / camTween.duration;
    const raw = Math.min(1, camTween.t);
    const ease = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
    camera.position.lerpVectors(camTween.startPos, camTween.endPos, ease);
    controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, ease);
    if (raw >= 1) camTween = null;
  }

  // Free-roam WASD / Arrow walking across the dark plain and right inside the kitchen!
  if (keysDown.size > 0) {
    const speed = 5.2 * delta;
    camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 0.0001) forward.normalize();
    right.crossVectors(forward, camera.up).normalize();
    moveVec.set(0, 0, 0);

    if (keysDown.has('w') || keysDown.has('arrowup')) moveVec.add(forward);
    if (keysDown.has('s') || keysDown.has('arrowdown')) moveVec.sub(forward);
    if (keysDown.has('d') || keysDown.has('arrowright')) moveVec.add(right);
    if (keysDown.has('a') || keysDown.has('arrowleft')) moveVec.sub(right);

    if (moveVec.lengthSq() > 0) {
      camTween = null;
      moveVec.normalize().multiplyScalar(speed);
      camera.position.add(moveVec);
      controls.target.add(moveVec);
      // Keep player comfortably grounded above terrain
      camera.position.y = Math.max(1.3, Math.min(10, camera.position.y));
    }
  }

  controls.update();

  // Crossfade ambient audio between outside night breeze & inside kitchen sizzle
  const insideFactor = getCameraInsideFactor();
  soundFX.setInsideBlend(insideFactor);

  // Real-time sky rotation
  if (isWarpingSky) {
    skyDome.timeOffsetMinutes += delta * 45;
    if (skyDome.timeOffsetMinutes > 720) skyDome.timeOffsetMinutes = -720;
    timeWarpSlider.value = String(Math.round(skyDome.timeOffsetMinutes));
    refreshAstronomyUI();
  } else {
    astroTickAccum += delta;
    if (astroTickAccum >= 15) {
      astroTickAccum = 0;
      refreshAstronomyUI();
    }
  }

  skyDome.update(elapsed, delta);
  kitchen.update(elapsed, delta, hoveredDishId);
  updateProjectedOverlays(insideFactor);

  renderer.render(scene, camera);
}

animate();
