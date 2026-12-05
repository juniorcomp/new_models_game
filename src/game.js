// =========================================================================
// LOOP PRINCIPAL, SIMULAÇÃO DE TRABALHO, CLIMA E INTERFACE
// =========================================================================

import {
  W, H, SHIFT_REAL_SECONDS, SHIFT_START_HOUR, SHIFT_END_HOUR,
  CRATE_GOAL, BASKET_MAX, ORANGES_PER_CRATE,
  VALUE_PER_RIPE, PENALTY_GREEN, PENALTY_ROTTEN,
  BASE_SPEED, MIN_SPEED_FACTOR, LADDER_SPEED_MULT,
  BASE_HARVEST_TIME, TIRED_HARVEST_MULT,
  WATER_COOLDOWN, WATER_DRINK_TIME, WATER_RECOVERY,
  PLAY_BOUNDS, CRATE_STATION, SHADE_STATION, LADDER_START,
  TREE_LAYOUT, CANOPY_SLOTS
} from './config.js';
import { SoundFX } from './audio.js';
import {
  clamp, dist, createBackgroundCanvas, createAmbientLife,
  updateAmbientLife, isBlocked, isInShade
} from './world.js';
import {
  drawCrateStation, drawWaterStationProps, drawShadeAwning,
  drawOrangeTree, drawFallenOrange, drawGroundLadder,
  drawPlayer, drawFlyingFruits, drawAmbientOverlays,
  drawProgressBars, drawLightingAndVignette
} from './sprites.js';

// =========================================================================
// ELEMENTOS DOM
// =========================================================================
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const hudClock = document.getElementById('hud-clock');
const hudWeatherBadge = document.getElementById('hud-weather-badge');
const hudCrates = document.getElementById('hud-crates');
const hudBasketText = document.getElementById('hud-basket-text');
const basketBar = document.getElementById('basket-bar');
const hudFatigueText = document.getElementById('hud-fatigue-text');
const fatigueBar = document.getElementById('fatigue-bar');
const hudLadder = document.getElementById('hud-ladder');
const hudMoney = document.getElementById('hud-money');
const muteBtn = document.getElementById('mute-btn');
const eventToast = document.getElementById('event-toast');

const startOverlay = document.getElementById('start-overlay');
const scoreOverlay = document.getElementById('score-overlay');
const endOverlay = document.getElementById('end-overlay');
const startBtn = document.getElementById('start-btn');
const toReportBtn = document.getElementById('to-report-btn');
const backScoreBtn = document.getElementById('back-score-btn');
const restartBtn = document.getElementById('restart-btn');

// =========================================================================
// UTILITÁRIOS DE FORMATAÇÃO
// =========================================================================
function formatBRL(v) {
  const sign = v < 0 ? '-' : '';
  return sign + 'R$ ' + Math.abs(v).toFixed(2).replace('.', ',');
}

function formatRestTime(sec) {
  const s = Math.round(sec);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}m ${r}s`;
}

// =========================================================================
// ESTADO GLOBAL
// =========================================================================
const bgCanvas = createBackgroundCanvas();
const ambient = createAmbientLife();

let gameState = 'start'; // 'start' | 'playing' | 'ended'
let elapsed = 0;
let animTime = 0;
let screenShake = 0;
let goalCelebrated = false;

// Recorde máximo da sessão atual (persiste na aba via sessionStorage)
const SESSION_KEY = 'colheita_pomar_session_best_v1';
let sessionRecord = loadSessionRecord();

function loadSessionRecord() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        bestNet: Number(parsed.bestNet) || 0,
        bestCrates: Number(parsed.bestCrates) || 0,
        shiftsPlayed: Number(parsed.shiftsPlayed) || 0
      };
    }
  } catch (_) {}
  return { bestNet: 0, bestCrates: 0, shiftsPlayed: 0 };
}

function saveSessionRecord() {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionRecord));
  } catch (_) {}
}

// Clima dinâmico
let toastTimer = 0;
let peakHeatAnnounced = false;
let sunsetAnnounced = false;
let breezeTimer = 0;
let nextBreezeAt = 48;

let stats = {};
const player = {
  x: 150, y: 156, dir: 'right', walkPhase: 0, moving: false,
  basket: [], fatigue: 0, waterCooldown: 0, drinkingTimer: 0,
  harvestProgress: 0, harvestTarget: null, harvestKind: null,
  harvestUsingLadder: false, harvestPauseAfterRipe: 0,
  moveTarget: null, fullAlerted: false
};
const ladder = { x: LADDER_START.x, y: LADDER_START.y, carried: false };

let trees = [];
let fallenFruits = [];
let flyingFruits = [];
let particles = [];
let floatTexts = [];

const keys = Object.create(null);
let actionPressedThisFrame = false;

// =========================================================================
// TOAST DE EVENTOS DINÂMICOS
// =========================================================================
function showToast(msg, duration = 3.2) {
  eventToast.textContent = msg;
  eventToast.classList.remove('hidden');
  toastTimer = duration;
}

// =========================================================================
// INICIALIZAÇÃO DO TURNO
// =========================================================================
function initShift() {
  elapsed = 0;
  screenShake = 0;
  goalCelebrated = false;
  peakHeatAnnounced = false;
  sunsetAnnounced = false;
  breezeTimer = 0;
  nextBreezeAt = 42 + Math.random() * 22;
  toastTimer = 0;
  eventToast.classList.add('hidden');

  stats = {
    cratesClosed: 0,
    ripePool: 0,
    totalRipeDelivered: 0,
    greenDiscarded: 0,
    rottenDiscarded: 0,
    restSeconds: 0,
    highFatigueSeconds: 0,
    grossEarnings: 0,
    totalPenalties: 0
  };

  player.x = 148;
  player.y = 154;
  player.dir = 'right';
  player.walkPhase = 0;
  player.moving = false;
  player.basket = [];
  player.fatigue = 0;
  player.waterCooldown = 0;
  player.drinkingTimer = 0;
  player.harvestProgress = 0;
  player.harvestTarget = null;
  player.harvestKind = null;
  player.harvestUsingLadder = false;
  player.harvestPauseAfterRipe = 0;
  player.moveTarget = null;
  player.fullAlerted = false;

  ladder.x = LADDER_START.x;
  ladder.y = LADDER_START.y;
  ladder.carried = false;

  particles = [];
  floatTexts = [];
  fallenFruits = [];
  flyingFruits = [];

  trees = TREE_LAYOUT.map((pos, idx) => {
    const slots = CANOPY_SLOTS.map(() => {
      const r = Math.random();
      if (r < 0.56) return { state: 'ripe', timer: 18 + Math.random() * 28 };
      if (r < 0.80) return { state: 'green', timer: 8 + Math.random() * 14 };
      return { state: 'empty', timer: 6 + Math.random() * 14 };
    });
    let ripeCount = slots.filter(s => s.state === 'ripe').length;
    for (let i = 0; i < slots.length && ripeCount < 5; i++) {
      if (slots[i].state !== 'ripe') {
        slots[i].state = 'ripe';
        slots[i].timer = 20 + Math.random() * 25;
        ripeCount++;
      }
    }
    return {
      id: idx, x: pos.x, y: pos.y, slots,
      shake: 0, swayOffset: Math.random() * Math.PI * 2
    };
  });

  for (let i = 0; i < 4; i++) {
    spawnFallenFruitNear(trees[(i * 2 + 1) % trees.length]);
  }

  updateHUD();
}

function spawnFallenFruitNear(tree) {
  if (fallenFruits.length >= 12) return;
  const angle = Math.random() * Math.PI * 2;
  const radius = 20 + Math.random() * 16;
  const fx = clamp(tree.x + Math.cos(angle) * radius, PLAY_BOUNDS.left + 10, PLAY_BOUNDS.right - 10);
  const fy = clamp(tree.y + 10 + Math.sin(angle) * (radius * 0.6), PLAY_BOUNDS.top + 14, PLAY_BOUNDS.bottom - 10);
  fallenFruits.push({ x: Math.round(fx), y: Math.round(fy) });
}

function addFloatText(x, y, text, color = '#fff7d6') {
  floatTexts.push({ x, y, text, color, life: 1.3, maxLife: 1.3, vy: -22 });
}

function spawnParticles(x, y, color, count = 6, speed = 32) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = speed * (0.4 + Math.random() * 0.85);
    particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 15,
      color,
      size: Math.random() < 0.5 ? 2 : 3,
      life: 0.35 + Math.random() * 0.35
    });
  }
}

function spawnFlyingFruit(sx, sy, ex, ey, kind, arcH = 22) {
  flyingFruits.push({ sx, sy, ex, ey, kind, arcH, t: 0, duration: 0.28 });
}

// =========================================================================
// CONTROLES (TECLADO + CLIQUE / TOQUE)
// =========================================================================
window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
    e.preventDefault();
  }
  SoundFX.unlock();

  if (code === 'KeyM') {
    toggleMuteUI();
    return;
  }
  if (code === 'KeyQ' && !keys[code] && gameState === 'playing') {
    dropLadder();
    return;
  }
  if ((code === 'KeyE' || code === 'Space') && !keys[code]) {
    actionPressedThisFrame = true;
  }
  keys[code] = true;

  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
    player.moveTarget = null;
  }
});

window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

canvas.addEventListener('pointerdown', (e) => {
  if (gameState !== 'playing') return;
  SoundFX.unlock();
  const rect = canvas.getBoundingClientRect();
  const cx = ((e.clientX - rect.left) / rect.width) * W;
  const cy = ((e.clientY - rect.top) / rect.height) * H;

  if (dist(cx, cy, player.x, player.y) < 22) {
    actionPressedThisFrame = true;
    player.moveTarget = { x: player.x, y: player.y, autoInteract: true };
    return;
  }
  player.moveTarget = {
    x: clamp(cx, PLAY_BOUNDS.left, PLAY_BOUNDS.right),
    y: clamp(cy, PLAY_BOUNDS.top, PLAY_BOUNDS.bottom),
    autoInteract: true
  };
});

function toggleMuteUI() {
  const m = SoundFX.toggleMute();
  muteBtn.textContent = m ? '🔇 Mudo' : '🔊 Som';
}
muteBtn.addEventListener('click', () => { SoundFX.unlock(); toggleMuteUI(); });

startBtn.addEventListener('click', () => {
  SoundFX.unlock();
  startOverlay.classList.add('hidden');
  scoreOverlay.classList.add('hidden');
  endOverlay.classList.add('hidden');
  initShift();
  gameState = 'playing';
  SoundFX.shiftBell(false);
  showToast('☀ Bom dia! Turno iniciado — 07:00', 2.8);
});

toReportBtn.addEventListener('click', () => {
  SoundFX.unlock();
  scoreOverlay.classList.add('hidden');
  endOverlay.classList.remove('hidden');
});

backScoreBtn.addEventListener('click', () => {
  SoundFX.unlock();
  endOverlay.classList.add('hidden');
  scoreOverlay.classList.remove('hidden');
});

restartBtn.addEventListener('click', () => {
  SoundFX.unlock();
  scoreOverlay.classList.add('hidden');
  endOverlay.classList.add('hidden');
  initShift();
  gameState = 'playing';
  SoundFX.shiftBell(false);
  showToast('☀ Novo turno iniciado — 07:00', 2.6);
});

// =========================================================================
// INTERAÇÕES E ESCADA
// =========================================================================
function getTreeCounts(tree) {
  let ripeLow = 0, ripeHigh = 0, greenLow = 0, greenHigh = 0;
  for (let i = 0; i < tree.slots.length; i++) {
    const s = tree.slots[i];
    const isHigh = CANOPY_SLOTS[i].high;
    if (s.state === 'ripe') {
      if (isHigh) ripeHigh++; else ripeLow++;
    } else if (s.state === 'green') {
      if (isHigh) greenHigh++; else greenLow++;
    }
  }
  const ripeReachable = ladder.carried ? (ripeLow + ripeHigh) : ripeLow;
  const greenReachable = ladder.carried ? (greenLow + greenHigh) : greenLow;
  return {
    ripeLow, ripeHigh, greenLow, greenHigh,
    ripeReachable, greenReachable,
    ripe: ripeLow + ripeHigh,
    green: greenLow + greenHigh
  };
}

function dropLadder() {
  if (!ladder.carried) return;
  ladder.carried = false;
  ladder.x = clamp(Math.round(player.x + 12), PLAY_BOUNDS.left + 12, PLAY_BOUNDS.right - 12);
  ladder.y = clamp(Math.round(player.y + 6), PLAY_BOUNDS.top + 12, PLAY_BOUNDS.bottom - 12);
  player.harvestUsingLadder = false;
  SoundFX.ladderDrop();
  addFloatText(player.x, player.y - 28, 'Escada solta', '#e8cfa0');
  updateHUD();
}

function pickupLadder() {
  if (ladder.carried) return;
  ladder.carried = true;
  SoundFX.ladderPickup();
  spawnParticles(ladder.x, ladder.y, '#c99356', 6, 22);
  addFloatText(player.x, player.y - 28, 'Pegou a escada!', '#ffd166');
  updateHUD();
}

function findNearestInteractable() {
  if (dist(player.x, player.y, CRATE_STATION.interactX, CRATE_STATION.interactY) <= CRATE_STATION.interactR) {
    return { type: 'crates' };
  }
  if (dist(player.x, player.y, SHADE_STATION.interactX, SHADE_STATION.interactY) <= SHADE_STATION.interactR) {
    return { type: 'water' };
  }
  if (!ladder.carried && dist(player.x, player.y, ladder.x, ladder.y) <= 30) {
    return { type: 'ladder' };
  }

  let bestFallen = null;
  let bestFallenD = 20;
  for (const f of fallenFruits) {
    const d = dist(player.x, player.y, f.x, f.y);
    if (d < bestFallenD) { bestFallenD = d; bestFallen = f; }
  }

  let bestTree = null;
  let bestTreeD = 42;
  for (const t of trees) {
    const d = dist(player.x, player.y, t.x, t.y + 6);
    if (d < bestTreeD) { bestTreeD = d; bestTree = t; }
  }

  if (bestFallen && (!bestTree || bestFallenD < 15)) {
    return { type: 'fallen', target: bestFallen };
  }
  if (bestTree) return { type: 'tree', target: bestTree };
  if (bestFallen) return { type: 'fallen', target: bestFallen };
  return null;
}

// =========================================================================
// UPDATE PRINCIPAL
// =========================================================================
function getCurrentGameHour() {
  return SHIFT_START_HOUR + (elapsed / SHIFT_REAL_SECONDS) * (SHIFT_END_HOUR - SHIFT_START_HOUR);
}

function update(dt) {
  animTime += dt;
  if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 14);
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) eventToast.classList.add('hidden');
  }

  const breezeActive = breezeTimer > 0;
  updateAmbientLife(ambient, dt, breezeActive);
  updateEffects(dt);

  if (gameState !== 'playing') return;

  // 1. Relógio e Eventos Climáticos
  elapsed += dt;
  if (elapsed >= SHIFT_REAL_SECONDS) {
    elapsed = SHIFT_REAL_SECONDS;
    finishShift();
    return;
  }

  const gameHour = getCurrentGameHour();
  const isPeakHeat = gameHour >= 11.5 && gameHour <= 14.5;

  if (isPeakHeat && !peakHeatAnnounced) {
    peakHeatAnnounced = true;
    SoundFX.weatherCue(true);
    showToast('🔥 Sol a pino! O calor acelera a fadiga — hidrate-se!', 4.2);
  }
  if (gameHour >= 15.0 && !sunsetAnnounced) {
    sunsetAnnounced = true;
    showToast('🌇 Reta final do turno! Últimas entregas antes das 17:00', 3.6);
  }

  if (breezeTimer > 0) {
    breezeTimer = Math.max(0, breezeTimer - dt);
  } else if (elapsed >= nextBreezeAt && elapsed < SHIFT_REAL_SECONDS - 18) {
    breezeTimer = 11;
    nextBreezeAt = elapsed + 48 + Math.random() * 25;
    SoundFX.weatherCue(false);
    showToast('🍃 Brisa fresca no pomar! Calor aliviado por alguns segundos', 3.4);
  }

  // 2. Árvores
  updateTrees(dt);

  // 3. Cooldowns & Bebendo água
  if (player.waterCooldown > 0) player.waterCooldown = Math.max(0, player.waterCooldown - dt);
  if (player.harvestPauseAfterRipe > 0) player.harvestPauseAfterRipe = Math.max(0, player.harvestPauseAfterRipe - dt);

  if (player.drinkingTimer > 0) {
    player.drinkingTimer -= dt;
    stats.restSeconds += dt;
    if (Math.random() < dt * 12) {
      spawnParticles(player.x, player.y - 14, '#6ec6ff', 1, 18);
    }
    if (player.drinkingTimer <= 0) {
      player.drinkingTimer = 0;
      const before = player.fatigue;
      player.fatigue = Math.max(0, player.fatigue - WATER_RECOVERY);
      addFloatText(player.x, player.y - 30, `-${Math.round(before - player.fatigue)}% Fadiga`, '#7ee8fa');
    }
    updateHUD();
    actionPressedThisFrame = false;
    return;
  }

  // 4. Movimentação com peso combinado (Balaio + Escada)
  let mx = 0, my = 0;
  if (keys.KeyW || keys.ArrowUp) my -= 1;
  if (keys.KeyS || keys.ArrowDown) my += 1;
  if (keys.KeyA || keys.ArrowLeft) mx -= 1;
  if (keys.KeyD || keys.ArrowRight) mx += 1;

  let autoActionFromClick = false;
  if (mx === 0 && my === 0 && player.moveTarget) {
    const dx = player.moveTarget.x - player.x;
    const dy = player.moveTarget.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d > 5) {
      mx = dx / d;
      my = dy / d;
    } else {
      if (player.moveTarget.autoInteract) autoActionFromClick = true;
      player.moveTarget = null;
    }
  } else if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    mx /= len;
    my /= len;
  }

  const loadRatio = player.basket.length / BASKET_MAX;
  const basketFactor = 1 - loadRatio * (1 - MIN_SPEED_FACTOR);
  const ladderFactor = ladder.carried ? LADDER_SPEED_MULT : 1;
  const overloadPenalty = (ladder.carried && loadRatio > 0.25) ? (1 - loadRatio * 0.22) : 1;
  const tiredSpeedFactor = player.fatigue > 85 ? 0.88 : 1;
  const weightFactor = basketFactor * ladderFactor * overloadPenalty * tiredSpeedFactor;
  const moveSpeed = BASE_SPEED * weightFactor;

  player.moving = (mx !== 0 || my !== 0);
  if (player.moving) {
    if (Math.abs(mx) > Math.abs(my)) {
      player.dir = mx > 0 ? 'right' : 'left';
    } else {
      player.dir = my > 0 ? 'down' : 'up';
    }
    const stepX = mx * moveSpeed * dt;
    const stepY = my * moveSpeed * dt;
    if (!isBlocked(player.x + stepX, player.y, trees)) player.x += stepX;
    if (!isBlocked(player.x, player.y + stepY, trees)) player.y += stepY;

    player.walkPhase += dt * (9.0 * weightFactor);
    if (Math.random() < dt * 5) {
      spawnParticles(player.x, player.y + 5, '#c9a370', 1, 10);
    }
    player.harvestProgress = 0;
    player.harvestTarget = null;
    player.harvestUsingLadder = false;
  } else {
    player.walkPhase = 0;
  }

  // 5. Fadiga / Calor / Sombra
  const inShade = isInShade(player.x, player.y);
  const shiftProgress = elapsed / SHIFT_REAL_SECONDS;
  let sunIntensity = 0.82 + 0.50 * Math.sin(shiftProgress * Math.PI);
  if (isPeakHeat) sunIntensity *= 1.18;
  if (breezeActive) sunIntensity *= 0.65;

  if (inShade) {
    stats.restSeconds += dt;
    player.fatigue = Math.max(0, player.fatigue - 2.0 * dt);
  } else {
    let rise = 0.72 * sunIntensity;
    if (player.moving) {
      const overloadFatigue = (ladder.carried && loadRatio > 0.35) ? (loadRatio * 1.40) : 0;
      rise += (1.25 + loadRatio * 1.45 + (ladder.carried ? 0.90 : 0) + overloadFatigue) * sunIntensity;
    }
    if (player.harvestProgress > 0) {
      rise += (1.65 + (player.harvestUsingLadder ? 0.45 : 0)) * sunIntensity;
    }
    player.fatigue = clamp(player.fatigue + rise * dt, 0, 100);
  }
  if (player.fatigue > 75) {
    stats.highFatigueSeconds += dt;
  }

  // 6. Interações
  const actionHeld = !!(keys.KeyE || keys.Space);
  const actionTrigger = actionPressedThisFrame || autoActionFromClick;
  const near = findNearestInteractable();

  if (near && (actionHeld || actionTrigger)) {
    if (near.type === 'crates' && actionTrigger) {
      handleUnloadCrates();
    } else if (near.type === 'water' && actionTrigger) {
      handleDrinkWater();
    } else if (near.type === 'ladder' && actionTrigger) {
      pickupLadder();
    } else if (near.type === 'tree') {
      handleHarvestTree(near.target, dt, actionTrigger);
    } else if (near.type === 'fallen') {
      handlePickFallen(near.target, dt);
    }
  } else {
    if (!near && actionTrigger && ladder.carried) {
      dropLadder();
    }
    player.harvestProgress = 0;
    player.harvestTarget = null;
    player.harvestKind = null;
    player.harvestUsingLadder = false;
  }

  actionPressedThisFrame = false;
  updateHUD();
}

function updateTrees(dt) {
  for (const t of trees) {
    if (t.shake > 0) t.shake = Math.max(0, t.shake - dt * 5);
    for (const s of t.slots) {
      s.timer -= dt;
      if (s.timer <= 0) {
        if (s.state === 'empty') {
          s.state = 'green';
          s.timer = 12 + Math.random() * 14;
        } else if (s.state === 'green') {
          s.state = 'ripe';
          s.timer = 26 + Math.random() * 28;
        } else if (s.state === 'ripe') {
          if (Math.random() < 0.24 && fallenFruits.length < 10) {
            s.state = 'empty';
            s.timer = 10 + Math.random() * 12;
            spawnFallenFruitNear(t);
          } else {
            s.timer = 22 + Math.random() * 20;
          }
        }
      }
    }
  }
}

function handleHarvestTree(tree, dt, freshPress) {
  if (player.basket.length >= BASKET_MAX) {
    if (freshPress) {
      SoundFX.basketFull();
      addFloatText(player.x, player.y - 28, 'Balaio cheio!', '#ffd166');
    }
    player.harvestProgress = 0;
    player.harvestUsingLadder = false;
    return;
  }

  const counts = getTreeCounts(tree);
  if (counts.ripeReachable === 0 && counts.ripeHigh > 0 && !ladder.carried) {
    if (freshPress) {
      SoundFX.tooHigh();
      addFloatText(player.x, player.y - 28, 'Muito alto! Pegue a escada', '#ffd166');
    }
    player.harvestProgress = 0;
    player.harvestUsingLadder = false;
    return;
  }

  if (counts.ripeReachable === 0 && counts.greenReachable === 0) {
    player.harvestProgress = 0;
    player.harvestUsingLadder = false;
    return;
  }

  const kind = counts.ripeReachable > 0 ? 'ripe' : 'green';
  if (kind === 'green' && !freshPress && player.harvestPauseAfterRipe > 0) {
    player.harvestProgress = 0;
    player.harvestUsingLadder = false;
    return;
  }

  const needsHigh = (kind === 'ripe' && counts.ripeLow === 0 && counts.ripeHigh > 0) ||
                    (kind === 'green' && counts.greenLow === 0 && counts.greenHigh > 0);
  player.harvestUsingLadder = ladder.carried && needsHigh;

  if (player.harvestTarget !== tree || player.harvestKind !== kind) {
    player.harvestTarget = tree;
    player.harvestKind = kind;
    player.harvestProgress = 0;
  }

  const tiredMult = player.fatigue > 75 ? TIRED_HARVEST_MULT : 1.0;
  player.harvestProgress += dt / (BASE_HARVEST_TIME * tiredMult);
  tree.shake = 0.65;

  if (player.harvestProgress >= 1) {
    player.harvestProgress = 0;
    let pickedKind = kind;
    if (kind === 'ripe' && player.fatigue > 75 && counts.greenReachable > 0 && Math.random() < 0.14) {
      pickedKind = 'green';
    }

    let slotIdx = tree.slots.findIndex((s, i) => s.state === pickedKind && !CANOPY_SLOTS[i].high);
    if (slotIdx === -1 && ladder.carried) {
      slotIdx = tree.slots.findIndex((s, i) => s.state === pickedKind && CANOPY_SLOTS[i].high);
    }

    if (slotIdx !== -1) {
      const slot = tree.slots[slotIdx];
      const pos = CANOPY_SLOTS[slotIdx];
      slot.state = 'empty';
      slot.timer = 11 + Math.random() * 13;
      player.basket.push(pickedKind);
      tree.shake = 1.0;

      // Fruta voando em arco da copa até o balaio do catador
      spawnFlyingFruit(tree.x + pos.dx, tree.y + pos.dy, player.x, player.y - 14, pickedKind, 18);

      if (pickedKind === 'ripe') {
        SoundFX.pickRipe(pos.high);
        spawnParticles(tree.x + pos.dx, tree.y + pos.dy, '#ff981a', 5, 26);
        spawnParticles(tree.x + pos.dx, tree.y + pos.dy, '#4f8c2b', 3, 22);
        addFloatText(player.x, player.y - 28, pos.high ? '+1 Madura (Topo!)' : '+1 Madura', '#ffd166');
        if (getTreeCounts(tree).ripeReachable === 0) {
          player.harvestPauseAfterRipe = 0.45;
        }
      } else {
        SoundFX.pickBad();
        spawnParticles(tree.x + pos.dx, tree.y + pos.dy, '#84cc45', 5, 24);
        addFloatText(player.x, player.y - 28, 'Ops! Verde!', '#b7f07a');
      }

      if (player.basket.length >= BASKET_MAX) {
        SoundFX.basketFull();
        addFloatText(player.x, player.y - 42, 'Balaio cheio!', '#ff9f43');
        player.fullAlerted = true;
      }
    }
  }
}

function handlePickFallen(fruit, dt) {
  if (player.basket.length >= BASKET_MAX) {
    SoundFX.basketFull();
    addFloatText(player.x, player.y - 28, 'Balaio cheio!', '#ffd166');
    player.harvestProgress = 0;
    return;
  }
  if (player.harvestTarget !== fruit) {
    player.harvestTarget = fruit;
    player.harvestKind = 'rotten';
    player.harvestProgress = 0;
  }
  const tiredMult = player.fatigue > 75 ? TIRED_HARVEST_MULT : 1.0;
  player.harvestProgress += dt / (0.30 * tiredMult);

  if (player.harvestProgress >= 1) {
    player.harvestProgress = 0;
    const idx = fallenFruits.indexOf(fruit);
    if (idx !== -1) fallenFruits.splice(idx, 1);
    player.basket.push('rotten');
    SoundFX.pickBad();
    spawnFlyingFruit(fruit.x, fruit.y, player.x, player.y - 14, 'rotten', 14);
    spawnParticles(fruit.x, fruit.y, '#8d5b2d', 5, 20);
    addFloatText(player.x, player.y - 28, 'Caída/Ruim!', '#ff8075');

    if (player.basket.length >= BASKET_MAX) {
      SoundFX.basketFull();
      addFloatText(player.x, player.y - 42, 'Balaio cheio!', '#ff9f43');
    }
  }
}

function handleUnloadCrates() {
  if (player.basket.length === 0) {
    addFloatText(player.x, player.y - 26, 'Balaio vazio', '#d9cbb3');
    return;
  }

  let ripe = 0, green = 0, rotten = 0;
  const sampleCount = Math.min(player.basket.length, 6);
  for (let i = 0; i < sampleCount; i++) {
    spawnFlyingFruit(
      player.x, player.y - 14,
      CRATE_STATION.interactX + (i - 2) * 5, CRATE_STATION.y + 32,
      player.basket[i], 24 + i * 2
    );
  }
  for (const item of player.basket) {
    if (item === 'ripe') ripe++;
    else if (item === 'green') green++;
    else rotten++;
  }
  player.basket = [];
  player.fullAlerted = false;

  const gross = ripe * VALUE_PER_RIPE;
  const penalty = green * PENALTY_GREEN + rotten * PENALTY_ROTTEN;

  stats.totalRipeDelivered += ripe;
  stats.greenDiscarded += green;
  stats.rottenDiscarded += rotten;
  stats.grossEarnings += gross;
  stats.totalPenalties += penalty;

  stats.ripePool += ripe;
  let newlyClosed = 0;
  while (stats.ripePool >= ORANGES_PER_CRATE) {
    stats.ripePool -= ORANGES_PER_CRATE;
    stats.cratesClosed++;
    newlyClosed++;
  }

  SoundFX.deposit(newlyClosed > 0, (green + rotten) > 0);
  spawnParticles(CRATE_STATION.interactX, CRATE_STATION.y + 34, '#ff9f1c', 10, 34);

  if (newlyClosed > 0) {
    screenShake = 3.2;
    spawnParticles(CRATE_STATION.interactX, CRATE_STATION.y + 24, '#ffd166', 10, 44);
    addFloatText(CRATE_STATION.interactX, CRATE_STATION.y + 12, `+${newlyClosed} Caixote! +${formatBRL(gross)}`, '#9be564');
  } else if (ripe > 0) {
    addFloatText(CRATE_STATION.interactX, CRATE_STATION.y + 12, `+${ripe} boas (+${formatBRL(gross)})`, '#ffd166');
  }
  if (penalty > 0) {
    addFloatText(CRATE_STATION.interactX, CRATE_STATION.y + 26, `Desconto -${formatBRL(penalty)}`, '#ff8075');
  }

  if (!goalCelebrated && stats.cratesClosed >= CRATE_GOAL) {
    goalCelebrated = true;
    SoundFX.goalReached();
    showToast('★ Meta de 8 caixotes batida! Continue até as 17:00 para lucrar mais!', 4.0);
  }
}

function handleDrinkWater() {
  if (player.waterCooldown > 0) {
    addFloatText(player.x, player.y - 28, `Aguarde ${Math.ceil(player.waterCooldown)}s`, '#b8d8f0');
    return;
  }
  if (player.fatigue < 3) {
    addFloatText(player.x, player.y - 28, 'Já está hidratado!', '#9be564');
    return;
  }
  player.drinkingTimer = WATER_DRINK_TIME;
  player.waterCooldown = WATER_COOLDOWN;
  SoundFX.drinkWater();
  spawnParticles(SHADE_STATION.jugX, SHADE_STATION.jugY - 8, '#5dc3ff', 9, 26);
}

function updateEffects(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 58 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const f = floatTexts[i];
    f.life -= dt;
    f.y += f.vy * dt;
    if (f.life <= 0) floatTexts.splice(i, 1);
  }
  for (let i = flyingFruits.length - 1; i >= 0; i--) {
    flyingFruits[i].t += dt;
    if (flyingFruits[i].t >= flyingFruits[i].duration) flyingFruits.splice(i, 1);
  }
}

// =========================================================================
// PONTUAÇÃO DO TURNO, RECORDE DA SESSÃO E RELATÓRIO DO DIA
// =========================================================================
function computeGrade(net, crates) {
  if (crates >= CRATE_GOAL + 2 || net >= 180) return { letter: 'S', cls: 'grade-s' };
  if (crates >= CRATE_GOAL) return { letter: 'A', cls: '' };
  if (crates >= Math.ceil(CRATE_GOAL * 0.6)) return { letter: 'B', cls: 'grade-b' };
  return { letter: 'C', cls: 'grade-c' };
}

function finishShift() {
  gameState = 'ended';
  SoundFX.shiftBell(true);
  updateHUD();

  const net = Math.max(0, stats.grossEarnings - stats.totalPenalties);
  const totalBad = stats.greenDiscarded + stats.rottenDiscarded;
  const grade = computeGrade(net, stats.cratesClosed);

  // Atualiza recorde máximo da sessão
  sessionRecord.shiftsPlayed += 1;
  const isNewRecord = (sessionRecord.shiftsPlayed === 1 && (net > 0 || stats.cratesClosed > 0)) ||
    net > sessionRecord.bestNet ||
    (net === sessionRecord.bestNet && stats.cratesClosed > sessionRecord.bestCrates);

  if (isNewRecord) {
    sessionRecord.bestNet = net;
    sessionRecord.bestCrates = stats.cratesClosed;
  }
  saveSessionRecord();

  // --- Preenche Etapa 1: Tela de Pontuação & Recorde ---
  const scoreBadge = document.getElementById('score-badge');
  if (stats.cratesClosed >= CRATE_GOAL) {
    scoreBadge.textContent = '★ Meta Batida! Excelente Turno ★';
    scoreBadge.className = 'report-badge win';
  } else {
    scoreBadge.textContent = 'Fim de Turno — 17:00';
    scoreBadge.className = 'report-badge done';
  }

  const gradeEl = document.getElementById('score-grade');
  gradeEl.textContent = grade.letter;
  gradeEl.className = `score-grade ${grade.cls}`.trim();

  document.getElementById('score-net').textContent = formatBRL(net);
  document.getElementById('score-crates-line').textContent =
    `${stats.cratesClosed}/${CRATE_GOAL} caixotes fechados • ${stats.totalRipeDelivered} maduras`;

  const recordCard = document.getElementById('record-card');
  const newRecordPill = document.getElementById('new-record-pill');
  recordCard.classList.toggle('is-new', isNewRecord);
  newRecordPill.classList.toggle('hidden', !isNewRecord);

  document.getElementById('session-best-money').textContent = formatBRL(sessionRecord.bestNet);
  document.getElementById('session-best-detail').textContent =
    `Melhor marca: ${sessionRecord.bestCrates} caixote${sessionRecord.bestCrates === 1 ? '' : 's'} • Turno #${sessionRecord.shiftsPlayed} da sessão`;

  // --- Preenche Etapa 2: Relatório Final Detalhado ---
  const badge = document.getElementById('report-badge');
  if (stats.cratesClosed >= CRATE_GOAL) {
    badge.textContent = '★ Meta Batida! Excelente Colheita ★';
    badge.className = 'report-badge win';
  } else {
    badge.textContent = 'Turno Encerrado — 17:00';
    badge.className = 'report-badge done';
  }

  document.getElementById('rep-crates').textContent =
    `${stats.cratesClosed}/${CRATE_GOAL}` + (stats.ripePool > 0 ? ` (+${stats.ripePool}/12 avulsas)` : '');
  document.getElementById('rep-ripe').textContent = `${stats.totalRipeDelivered}`;
  document.getElementById('rep-bad').textContent =
    `${totalBad} (${stats.greenDiscarded} verdes, ${stats.rottenDiscarded} caídas)`;
  document.getElementById('rep-rest').textContent = formatRestTime(stats.restSeconds);
  document.getElementById('rep-tired').textContent = formatRestTime(stats.highFatigueSeconds);
  document.getElementById('rep-gross').textContent = formatBRL(stats.grossEarnings);
  document.getElementById('rep-penalty').textContent = `-${formatBRL(stats.totalPenalties)}`;
  document.getElementById('rep-net').textContent = formatBRL(net);
  document.getElementById('rep-session-best').textContent =
    `${formatBRL(sessionRecord.bestNet)} (${sessionRecord.bestCrates} cx)`;

  // Gráfico de distribuição do tempo
  const restPct = clamp((stats.restSeconds / SHIFT_REAL_SECONDS) * 100, 0, 100);
  const tiredPct = clamp((stats.highFatigueSeconds / SHIFT_REAL_SECONDS) * 100, 0, 100 - restPct);
  const activePct = Math.max(0, 100 - restPct - tiredPct);
  document.getElementById('bar-active').style.width = `${activePct.toFixed(1)}%`;
  document.getElementById('bar-tired').style.width = `${tiredPct.toFixed(1)}%`;
  document.getElementById('bar-rest').style.width = `${restPct.toFixed(1)}%`;

  const insightEl = document.getElementById('rep-insight');
  if (stats.highFatigueSeconds > 35) {
    insightEl.textContent =
      'Você trabalhou muito tempo exausto (>75%): a colheita ficou mais lenta e os descartes pesaram no bolso. Pausas curtas na água custam alguns segundos, mas rendem mais no fim do turno!';
  } else if (stats.restSeconds >= 8 && stats.cratesClosed >= CRATE_GOAL) {
    insightEl.textContent =
      'Equilíbrio exemplar! Mesmo pausando na sombra (tempo sem colher), o descanso sustentou sua velocidade e precisão para bater a meta do dia.';
  } else if (stats.restSeconds < 4) {
    insightEl.textContent =
      'Quase não pausou na sombra. Sob sol forte e carga pesada, gerenciar pausas rápidas de hidratação evita a queda brusca de desempenho.';
  } else {
    insightEl.textContent =
      'Descansar consome tempo remunerado por produção, mas é essencial para manter o ritmo, evitar erros de colheita e sustentar a jornada inteira.';
  }

  // Abre primeiro a Tela de Pontuação; o jogador clica para ver o Relatório Final
  endOverlay.classList.add('hidden');
  scoreOverlay.classList.remove('hidden');
}

// =========================================================================
// ATUALIZAÇÃO DO HUD
// =========================================================================
function updateHUD() {
  const totalGameMinutes = (SHIFT_END_HOUR - SHIFT_START_HOUR) * 60;
  const currentMin = Math.floor((elapsed / SHIFT_REAL_SECONDS) * totalGameMinutes);
  const hh = SHIFT_START_HOUR + Math.floor(currentMin / 60);
  const mm = currentMin % 60;
  hudClock.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

  const gameHour = getCurrentGameHour();
  hudWeatherBadge.className = 'weather-pill';
  if (breezeTimer > 0) {
    hudWeatherBadge.textContent = 'Brisa';
    hudWeatherBadge.classList.add('breeze');
  } else if (gameHour >= 11.5 && gameHour <= 14.5) {
    hudWeatherBadge.textContent = 'Sol Forte';
    hudWeatherBadge.classList.add('hot');
  } else if (gameHour >= 15.0) {
    hudWeatherBadge.textContent = 'Tarde';
    hudWeatherBadge.classList.add('sunset');
  } else {
    hudWeatherBadge.textContent = 'Manhã';
  }

  hudCrates.innerHTML = `${stats.cratesClosed}/${CRATE_GOAL} <span class="hud-sub">(${stats.ripePool}/12)</span>`;
  hudCrates.classList.toggle('goal-done', stats.cratesClosed >= CRATE_GOAL);

  const bCount = player.basket.length;
  hudBasketText.textContent = `${bCount}/${BASKET_MAX}`;
  basketBar.style.width = `${(bCount / BASKET_MAX) * 100}%`;
  basketBar.classList.toggle('full', bCount >= BASKET_MAX);

  const fat = Math.round(player.fatigue);
  hudFatigueText.textContent = `${fat}%`;
  fatigueBar.style.width = `${fat}%`;
  fatigueBar.classList.remove('warn', 'danger');
  if (fat > 75) fatigueBar.classList.add('danger');
  else if (fat > 45) fatigueBar.classList.add('warn');

  hudLadder.textContent = ladder.carried ? 'Na mão' : 'No pomar';
  hudLadder.style.color = ladder.carried ? '#ffd166' : '#cbbba0';

  const net = Math.max(0, stats.grossEarnings - stats.totalPenalties);
  hudMoney.textContent = formatBRL(net);
}

// =========================================================================
// RENDERIZAÇÃO PRINCIPAL
// =========================================================================
function render() {
  ctx.save();
  if (screenShake > 0.1) {
    const sx = Math.round((Math.random() - 0.5) * screenShake * 2);
    const sy = Math.round((Math.random() - 0.5) * screenShake * 2);
    ctx.translate(sx, sy);
  }

  // 1. Terreno pré-renderizado
  ctx.drawImage(bgCanvas, 0, 0);

  // 2. Destino de clique/toque
  if (player.moveTarget) {
    const pulse = 4 + Math.sin(animTime * 10) * 1.5;
    ctx.strokeStyle = 'rgba(255, 241, 168, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(Math.round(player.moveTarget.x), Math.round(player.moveTarget.y), pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 3. Frutas caídas e escada no chão
  for (const f of fallenFruits) drawFallenOrange(ctx, f.x, f.y);
  if (!ladder.carried) {
    const nearLadder = dist(player.x, player.y, ladder.x, ladder.y) <= 34;
    drawGroundLadder(ctx, ladder.x, ladder.y, nearLadder);
  }

  // 4. Y-sorting de entidades
  const renderList = [
    { y: CRATE_STATION.y + 52, draw: () => drawCrateStation(ctx, stats) },
    { y: SHADE_STATION.jugY + 10, draw: () => drawWaterStationProps(ctx, player.waterCooldown) },
    { y: player.y + 6, draw: () => drawPlayer(ctx, player, ladder, animTime) }
  ];
  const breezeActive = breezeTimer > 0;
  for (const t of trees) {
    renderList.push({ y: t.y + 6, draw: () => drawOrangeTree(ctx, t, animTime, breezeActive, player) });
  }
  renderList.sort((a, b) => a.y - b.y);
  for (const item of renderList) item.draw();

  // 5. Toldo da sombra (acima do jogador)
  drawShadeAwning(ctx);

  // 6. Frutas voando em arco e partículas
  drawFlyingFruits(ctx, flyingFruits);
  for (const p of particles) {
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }

  // 7. Ambiente vivo (sombras de nuvens, folhas ao vento, borboletas)
  drawAmbientOverlays(ctx, ambient, animTime);

  // 8. Barras de progresso e dicas contextuais
  if (gameState === 'playing') {
    if (player.harvestProgress > 0 || player.drinkingTimer > 0) {
      drawProgressBars(ctx, player);
    }
    if (player.drinkingTimer <= 0) {
      drawContextPrompt();
    }
    drawStatusBadge();
  }

  // 9. Textos flutuantes
  drawFloatTexts();

  // 10. Luz do dia e vinheta de fadiga
  const gameHour = getCurrentGameHour();
  const isPeakHeat = gameHour >= 11.5 && gameHour <= 14.5;
  drawLightingAndVignette(ctx, elapsed / SHIFT_REAL_SECONDS, player.fatigue, isPeakHeat, animTime);

  ctx.restore();
}

function drawStatusBadge() {
  let tag = '';
  let color = '';
  if (isInShade(player.x, player.y) && player.fatigue > 4) {
    tag = 'Sombra: recuperando...';
    color = '#7ee8fa';
  } else if (ladder.carried && player.basket.length >= 8) {
    tag = 'Sobrecarga (Balaio + Escada)';
    color = '#ff9f43';
  }
  if (!tag) return;

  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  const y = Math.round(player.y + 18);
  ctx.fillStyle = '#17110b';
  ctx.fillText(tag, Math.round(player.x) + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(tag, Math.round(player.x), y);
}

function drawContextPrompt() {
  const near = findNearestInteractable();
  if (!near) return;

  let label = '';
  let accent = '#ffd166';

  if (near.type === 'crates') {
    if (player.basket.length > 0) {
      label = `[E] Descarregar (${player.basket.length})`;
      accent = '#9be564';
    } else {
      label = 'Caixotes (Balaio vazio)';
      accent = '#d8ccb8';
    }
  } else if (near.type === 'water') {
    if (player.waterCooldown > 0) {
      label = `Água em ${Math.ceil(player.waterCooldown)}s`;
      accent = '#9ac8e6';
    } else {
      label = '[E] Beber Água';
      accent = '#7ee8fa';
    }
  } else if (near.type === 'ladder') {
    label = '[E] Pegar Escada';
    accent = '#ffd166';
  } else if (near.type === 'fallen') {
    label = player.basket.length >= BASKET_MAX ? 'Balaio cheio!' : '[E] Caída (Desconto!)';
    accent = '#ff8075';
  } else if (near.type === 'tree') {
    const counts = getTreeCounts(near.target);
    if (player.basket.length >= BASKET_MAX) {
      label = 'Balaio cheio! Vá aos caixotes';
      accent = '#ff9f43';
    } else if (counts.ripeReachable > 0) {
      const highHint = (!ladder.carried && counts.ripeHigh > 0) ? ` (+${counts.ripeHigh} no alto)` : '';
      label = `[E] Colher (${counts.ripeReachable} madura${counts.ripeReachable > 1 ? 's' : ''}${highHint})`;
      accent = '#ffd166';
    } else if (counts.ripeHigh > 0 && !ladder.carried) {
      label = `Muito alto (${counts.ripeHigh})! Pegue a escada`;
      accent = '#ff9f43';
    } else if (counts.greenReachable > 0) {
      label = '[E] Só verdes (Desconto!)';
      accent = '#b7f07a';
    } else {
      label = 'Árvore regenerando...';
      accent = '#cbbba0';
    }
  }

  if (!label) return;

  ctx.font = 'bold 9px monospace';
  const textW = ctx.measureText(label).width;
  const padX = 6;
  const boxW = Math.ceil(textW + padX * 2);
  const boxH = 15;
  const bx = clamp(Math.round(player.x - boxW / 2), 8, W - boxW - 8);
  const by = clamp(Math.round(player.y - 54), 8, H - boxH - 8);

  ctx.fillStyle = 'rgba(20, 14, 9, 0.90)';
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.fillText(label, bx + boxW / 2, by + 10.5);
}

function drawFloatTexts() {
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  for (const f of floatTexts) {
    const alpha = clamp(f.life / f.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#17110b';
    ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y) + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
    ctx.restore();
  }
}

// =========================================================================
// LOOP
// =========================================================================
initShift();
let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
