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
  '🔥 WOK HEI ONLINE! Watch the sparks fly!',
  '🍜 Oxtail broth’s been simmering since Orion rose!',
  '✨ Look up — real stars overhead while we cook!',
  '🌶️ Honey-jerk glaze just hit peak caramelization!',
  '⚡ Drop your own dish on the counter anytime!',
  '🥢 High heat, quick wrists, zero boring recipes!'
];

const CAMERA_PRESETS = {
  kitchen: {
    pos: new THREE.Vector3(0.35, 3.8, 9.0),
    target: new THREE.Vector3(0, 2.45, -0.4)
  },
  chef: {
    pos: new THREE.Vector3(-0.35, 3.25, 4.1),
    target: new THREE.Vector3(0.05, 2.6, -0.9)
  },
  dishes: {
    pos: new THREE.Vector3(0.0, 2.75, 5.7),
    target: new THREE.Vector3(0.0, 2.0, 0.65)
  },
  stargaze: {
    // Rooftop gaze angled ~44 deg up into the real-time constellation dome (8 units away, well inside OrbitControls range)
    pos: new THREE.Vector3(0.0, 2.0, 4.2),
    target: new THREE.Vector3(0.0, 7.6, -1.6)
  }
};

// --- Initialize Three.js Renderer, Scene & Camera ---
const canvas = document.getElementById('astro-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x070a1a, 0.0052);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 320);
camera.position.copy(CAMERA_PRESETS.kitchen.pos);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 2.4;
controls.maxDistance = 17.5;
controls.maxPolarAngle = Math.PI * 0.94; // Allows tilting smoothly UP to near-zenith!
controls.minPolarAngle = 0.08;
controls.target.copy(CAMERA_PRESETS.kitchen.target);

// --- Build Worlds ---
const skyDome = new SkyDome(scene);
const kitchen = new KitchenWorld(scene);

// --- Camera Transition Tween State ---
let camTween = null;
let activePreset = 'kitchen';

function moveCameraTo(pos, target, duration = 1.05) {
  camTween = {
    startPos: camera.position.clone(),
    startTarget: controls.target.clone(),
    endPos: pos.clone(),
    endTarget: target.clone(),
    t: 0,
    duration
  };
}

function setCameraPreset(name) {
  const preset = CAMERA_PRESETS[name];
  if (!preset) return;
  activePreset = name;
  moveCameraTo(preset.pos, preset.target, name === 'stargaze' ? 1.25 : 0.95);

  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cam === name);
  });

  const skyPanel = document.getElementById('skyPanel');
  skyPanel.classList.toggle('stargaze-active', name === 'stargaze');
  if (name === 'stargaze') {
    skyPanel.classList.remove('collapsed');
    document.getElementById('skyCollapseBtn').textContent = '−';
    soundFX.playStarChime();
  } else {
    soundFX.playClick();
  }
}

controls.addEventListener('start', () => {
  // User grabbed the camera — cancel active tween so dragging feels instant
  camTween = null;
});

// --- Toast & Chef Bubble Helpers ---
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

// --- Dish State, Floating 3D Labels & Bottom Dish Dock ---
let dishes = DishStore.loadAll();
const worldLabelsEl = document.getElementById('world-labels');
const dishDockEl = document.getElementById('dishDock');
let dishTagEls = new Map();

function openDishById(dishId) {
  const dish = dishes.find((d) => d.id === dishId);
  if (!dish) return;
  soundFX.playClick();

  // Gently frame the selected dish pedestal in 3D before opening modal
  const station = kitchen.getDishStationById(dishId);
  if (station) {
    const p = station.group.position;
    const focusTarget = new THREE.Vector3(p.x, p.y + 1.0, p.z);
    const focusPos = new THREE.Vector3(p.x * 0.72, p.y + 1.45, p.z + 3.4);
    moveCameraTo(focusPos, focusTarget, 0.75);
  }
  recipeModal.open(dish);
}

function syncDishesUI() {
  kitchen.setDishes(dishes);

  // Rebuild floating 3D dish labels
  worldLabelsEl.innerHTML = '';
  dishTagEls = new Map();
  dishes.forEach((dish) => {
    const btn = document.createElement('button');
    btn.className = 'dish-world-tag';
    btn.style.setProperty('--tag-accent', dish.accent || '#00f0ff');
    btn.innerHTML = `
      <span class="tag-dot"></span>
      <span>${dish.name}</span>
      <span class="tag-cta">COOK →</span>
    `;
    btn.addEventListener('click', () => openDishById(dish.id));
    worldLabelsEl.appendChild(btn);
    dishTagEls.set(dish.id, btn);
  });

  // Rebuild bottom quick-select dish dock
  dishDockEl.innerHTML = '';
  dishes.forEach((dish) => {
    const chip = document.createElement('button');
    chip.className = 'dish-chip';
    chip.style.setProperty('--chip-accent', dish.accent || '#00f0ff');
    chip.innerHTML = `
      <img src="${dish.image}" alt="${dish.name}" />
      <span class="dish-chip-info">
        <span class="dish-chip-name">${dish.name}</span>
        <span class="dish-chip-meta">${'🔥'.repeat(dish.heatLevel || 3)} · ${dish.steps?.length || 1} steps</span>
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
    DishStore.removeUserDish(dishId);
    dishes = DishStore.loadAll();
    syncDishesUI();
    showToast('Dish removed from the Sky-Kitchen.');
  }
});

const uploadModal = new UploadModal(document.getElementById('uploadModal'), {
  onPublish: (newDish) => {
    const saved = DishStore.saveUserDish(newDish);
    dishes = DishStore.loadAll();
    syncDishesUI();
    kitchen.triggerWokToss();
    setCameraPreset('dishes');
    triggerChefSpeak(`🚀 "${saved.name}" just touched down on the counter!`);
    showToast(`✨ "${saved.name}" is now live in the 3D Sky-Kitchen!`);
  }
});

// --- Stargazer & Real-Time Constellation HUD ---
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
  document.getElementById('conCoords').textContent = `ALT ${con.altDeg}° · ${con.compass} (${con.azDeg}°)`;
  document.getElementById('conSubtitle').textContent = con.subtitle;
  document.getElementById('conLore').textContent = con.lore;
  document.getElementById('conBrightest').textContent = con.brightest;
  conCard.classList.remove('hidden');

  // Gently aim camera toward that constellation if we're in Stargaze mode
  if (activePreset === 'stargaze') {
    const origin = new THREE.Vector3(0, 2.0, 4.2);
    const dir = con.worldPos.clone().normalize();
    const target = origin.clone().addScaledVector(dir, 8.0);
    moveCameraTo(origin, target, 0.9);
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
  skyVisibleCountEl.textContent = `${visibleCount} overhead`;

  const mins = Math.round(skyDome.timeOffsetMinutes);
  if (Math.abs(mins) < 2) {
    timeWarpLabel.textContent = 'LIVE NOW';
  } else {
    const sign = mins > 0 ? '+' : '-';
    const abs = Math.abs(mins);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    timeWarpLabel.textContent = `${sign}${h}h ${String(m).padStart(2, '0')}m`;
  }

  // Rebuild star label buttons to match currently visible constellations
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
      el.textContent = `✦ ${con.name}`;
      el.addEventListener('click', () => selectConstellation(con));
      starLabelsEl.appendChild(el);
      starLabelEls.set(con.id, el);
    }
    el.classList.toggle('active', selectedConstellationId === con.id);
    // Keep selected constellation card coordinates fresh
    if (selectedConstellationId === con.id) {
      document.getElementById('conCoords').textContent = `ALT ${con.altDeg}° · ${con.compass} (${con.azDeg}°)`;
    }
  });
}

observerSelect.addEventListener('change', () => {
  const preset = OBSERVER_PRESETS.find((p) => p.id === observerSelect.value);
  if (!preset) return;
  soundFX.playClick();
  skyDome.setObserver(preset.lat, preset.lon);
  refreshAstronomyUI();
  showToast(`🌌 Sky locked to ${preset.label} (${preset.lat.toFixed(1)}°, ${preset.lon.toFixed(1)}°)`);
});

document.getElementById('geoBtn').addEventListener('click', () => {
  if (!navigator.geolocation) {
    showToast('Geolocation not supported in this browser.');
    return;
  }
  showToast('Locating your night sky...');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      skyDome.setObserver(latitude, longitude);
      refreshAstronomyUI();
      soundFX.playStarChime();
      showToast(`✨ Synced to your live sky (${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°)`);
    },
    () => {
      showToast('Location permission declined — pick any city preset!');
    },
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
  warpPlayBtn.textContent = isWarpingSky ? '⏸ PAUSE SKY' : '▶ SPIN SKY';
  warpPlayBtn.classList.toggle('active', isWarpingSky);
});

warpResetBtn.addEventListener('click', () => {
  soundFX.playClick();
  isWarpingSky = false;
  warpPlayBtn.textContent = '▶ SPIN SKY';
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

document.getElementById('skyCollapseBtn').addEventListener('click', () => {
  const panel = document.getElementById('skyPanel');
  const collapsed = panel.classList.toggle('collapsed');
  document.getElementById('skyCollapseBtn').textContent = collapsed ? '+' : '−';
});

// --- Top & Bottom HUD Controls ---
document.querySelectorAll('.cam-btn').forEach((btn) => {
  btn.addEventListener('click', () => setCameraPreset(btn.dataset.cam));
});

document.getElementById('wokTossBtn').addEventListener('click', () => {
  soundFX.playWokToss();
  kitchen.triggerWokToss();
  triggerChefSpeak();
});

document.getElementById('openUploadBtn').addEventListener('click', () => {
  soundFX.playClick();
  uploadModal.open();
});

const soundBtn = document.getElementById('soundToggleBtn');
soundBtn.addEventListener('click', () => {
  const muted = soundFX.toggleMute();
  soundBtn.textContent = muted ? '🔇' : '🔊';
  showToast(muted ? 'Sound muted' : 'Sound effects enabled');
});

// --- 3D Raycasting for Clicking & Hovering Dishes + Chef ---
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
  // Distinguish clean click from orbit drag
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

// --- Project 3D Positions to Screen Space for Crisp Labels ---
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

function updateProjectedOverlays() {
  const modalOpen =
    document.getElementById('recipeModal').classList.contains('open') ||
    document.getElementById('uploadModal').classList.contains('open');

  // 1. Floating Dish Tags
  kitchen.dishStations.forEach((st) => {
    const el = dishTagEls.get(st.dish.id);
    if (!el) return;
    if (modalOpen || activePreset === 'stargaze') {
      el.style.display = 'none';
      return;
    }
    const anchor = new THREE.Vector3(
      st.group.position.x,
      st.group.position.y + st.cardHolder.position.y + 0.72,
      st.group.position.z
    );
    const pt = projectToScreen(anchor);
    if (pt.visible && pt.x > -40 && pt.x < window.innerWidth + 40 && pt.y > 50 && pt.y < window.innerHeight - 90) {
      el.style.display = 'flex';
      el.style.left = `${pt.x}px`;
      el.style.top = `${pt.y}px`;
    } else {
      el.style.display = 'none';
    }
  });

  // 2. Chef Callout Bubble Anchor (above chef's head)
  const chefHead = new THREE.Vector3(
    kitchen.chefGroup.position.x + 0.15,
    kitchen.chefGroup.position.y + 4.45,
    kitchen.chefGroup.position.z
  );
  const chefPt = projectToScreen(chefHead);
  if (chefPt.visible) {
    chefBubbleEl.style.left = `${Math.max(150, Math.min(window.innerWidth - 150, chefPt.x))}px`;
    chefBubbleEl.style.top = `${Math.max(110, chefPt.y)}px`;
  }

  // 3. Constellation Labels
  if (showStarLabels && !modalOpen) {
    skyDome.constellationMeta.forEach((con) => {
      const el = starLabelEls.get(con.id);
      if (!el) return;
      const pt = projectToScreen(con.worldPos);
      // Keep constellation labels strictly in the upper sky portion so they don't clutter kitchen counter
      const yLimit = activePreset === 'stargaze' ? window.innerHeight - 110 : window.innerHeight * 0.44;
      if (pt.visible && pt.x > 40 && pt.x < window.innerWidth - 40 && pt.y > 76 && pt.y < yLimit) {
        el.style.display = 'block';
        el.style.left = `${pt.x}px`;
        el.style.top = `${pt.y}px`;
      } else {
        el.style.display = 'none';
      }
    });
  }
}

// --- Resize Handler ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  skyDome.bgStarsMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 2);
  skyDome.catStarsMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 2);
});

// --- Boot Initial State ---
syncDishesUI();
refreshAstronomyUI();

// Welcome chef callout shortly after launch
setTimeout(() => {
  triggerChefSpeak('🔥 Welcome to ASTRO WOK! Click any dish or hit STARGAZE!');
}, 900);

// --- Main Animation Loop ---
const clock = new THREE.Clock();
let astroTickAccum = 0;

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Smooth camera preset transitions
  if (camTween) {
    camTween.t += delta / camTween.duration;
    const raw = Math.min(1, camTween.t);
    // Cubic ease-in-out
    const ease = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
    camera.position.lerpVectors(camTween.startPos, camTween.endPos, ease);
    controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, ease);
    if (raw >= 1) camTween = null;
  }

  controls.update();

  // Continuous real-time sky rotation when Time Warp Play is active (or every 15s in live mode)
  if (isWarpingSky) {
    skyDome.timeOffsetMinutes += delta * 45; // 45 sky-minutes per second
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
  kitchen.update(elapsed, delta, camera, hoveredDishId);
  updateProjectedOverlays();

  renderer.render(scene, camera);
}

animate();
