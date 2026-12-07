// =========================================================================
// RENDERIZAÇÃO PIXEL ART 16-BIT (PERSONAGEM HUMANO, ÁRVORES, ESTAÇÕES, CLIMA)
// =========================================================================

import {
  W, H, CANOPY_SLOTS, ORANGES_PER_CRATE, CART_MAX, SHADE_STATION, WATER_DRINK_TIME
} from './config.js';
import { clamp } from './world.js';

// ----- Estação de Descarga com Caminhonete Rural e Pilha de Caixotes -----
export function drawCrateStation(ctx, stats) {
  const baseX = 38;
  const baseY = 46;

  // Caminhonete rural estacionada na lateral esquerda da plataforma
  drawFarmTruck(ctx, baseX, baseY - 2);

  // Placa de madeira "CAIXOTES"
  ctx.fillStyle = '#1b1108';
  ctx.fillRect(baseX + 52, baseY - 12, 46, 13);
  ctx.fillStyle = '#bd854b';
  ctx.fillRect(baseX + 53, baseY - 11, 44, 11);
  ctx.fillStyle = '#2d1a0b';
  ctx.fillRect(baseX + 73, baseY + 1, 4, 6);
  ctx.fillStyle = '#241307';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CAIXOTES', baseX + 75, baseY - 3);

  // Caixote aberto de recepção
  drawWoodenCrate(ctx, baseX + 50, baseY + 22, stats.ripePool > 0, stats.ripePool / ORANGES_PER_CRATE);

  // Pilha dinâmica de caixotes fechados
  const stackSpots = [
    { x: baseX + 74, y: baseY + 24 },
    { x: baseX + 94, y: baseY + 24 },
    { x: baseX + 74, y: baseY + 10 },
    { x: baseX + 94, y: baseY + 10 },
    { x: baseX + 84, y: baseY - 2 },
    { x: baseX + 62, y: baseY + 34 },
    { x: baseX + 84, y: baseY + 34 },
    { x: baseX + 94, y: baseY - 2 }
  ];
  const shown = Math.min(stats.cratesClosed, stackSpots.length);
  for (let i = 0; i < shown; i++) {
    drawWoodenCrate(ctx, stackSpots[i].x, stackSpots[i].y, true, 1);
  }
}

function drawFarmTruck(ctx, x, y) {
  // Sombra da caminhonete
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.fillRect(x + 2, y + 40, 44, 6);
  // Caçamba de madeira (traseira da caminhonete)
  ctx.fillStyle = '#1c1209';
  ctx.fillRect(x, y + 2, 44, 24);
  ctx.fillStyle = '#8f5a2c';
  ctx.fillRect(x + 2, y + 4, 40, 20);
  ctx.fillStyle = '#a86e3b';
  ctx.fillRect(x + 2, y + 4, 40, 4);
  ctx.fillRect(x + 2, y + 12, 40, 4);
  // Cabine vermelha rústica
  ctx.fillStyle = '#1c1209';
  ctx.fillRect(x + 4, y + 24, 36, 17);
  ctx.fillStyle = '#b83b2b';
  ctx.fillRect(x + 6, y + 26, 32, 13);
  ctx.fillStyle = '#d95341';
  ctx.fillRect(x + 6, y + 26, 32, 4);
  // Para-brisa azulado
  ctx.fillStyle = '#253c4f';
  ctx.fillRect(x + 10, y + 30, 24, 5);
  ctx.fillStyle = '#7ec8e3';
  ctx.fillRect(x + 11, y + 31, 14, 2);
  // Rodas pretas laterais
  ctx.fillStyle = '#141414';
  ctx.fillRect(x - 2, y + 8, 4, 9);
  ctx.fillRect(x + 42, y + 8, 4, 9);
  ctx.fillRect(x - 1, y + 28, 4, 9);
  ctx.fillRect(x + 41, y + 28, 4, 9);
}

function drawWoodenCrate(ctx, x, y, hasOranges, fillRatio) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.fillRect(x + 2, y + 15, 20, 4);
  ctx.fillStyle = '#211308';
  ctx.fillRect(x, y, 20, 16);
  ctx.fillStyle = '#a87039';
  ctx.fillRect(x + 1, y + 1, 18, 14);
  ctx.fillStyle = '#7d4e22';
  ctx.fillRect(x + 1, y + 6, 18, 1);
  ctx.fillRect(x + 1, y + 11, 18, 1);
  ctx.fillStyle = '#d49a5c';
  ctx.fillRect(x + 1, y + 1, 18, 2);

  if (hasOranges) {
    const count = Math.max(1, Math.round(fillRatio * 4));
    for (let i = 0; i < count; i++) {
      const ox = x + 3 + i * 4;
      const oy = y + 1 - (i % 2);
      ctx.fillStyle = '#8c3400';
      ctx.fillRect(ox, oy, 5, 5);
      ctx.fillStyle = '#ff8c1a';
      ctx.fillRect(ox + 1, oy + 1, 3, 3);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(ox + 1, oy + 1, 1, 1);
    }
  }
}

// ----- Ponto de Água e Banco de Descanso -----
export function drawWaterStationProps(ctx, waterCooldown) {
  const x = SHADE_STATION.jugX;
  const y = SHADE_STATION.jugY;

  // Mesa rústica do galão
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.fillRect(x - 14, y + 6, 28, 5);
  ctx.fillStyle = '#211309';
  ctx.fillRect(x - 13, y - 5, 26, 12);
  ctx.fillStyle = '#9c6838';
  ctx.fillRect(x - 12, y - 4, 24, 6);
  ctx.fillStyle = '#c48d54';
  ctx.fillRect(x - 12, y - 4, 24, 2);
  ctx.fillStyle = '#6b4320';
  ctx.fillRect(x - 11, y + 2, 4, 5);
  ctx.fillRect(x + 7, y + 2, 4, 5);

  // Galão de água azul cristalino
  ctx.fillStyle = '#122738';
  ctx.fillRect(x - 8, y - 21, 15, 17);
  ctx.fillStyle = waterCooldown > 0 ? '#5b89a6' : '#3ba8f0';
  ctx.fillRect(x - 7, y - 20, 13, 15);
  ctx.fillStyle = '#92dcff';
  ctx.fillRect(x - 5, y - 18, 4, 10);
  // Nível de recarga visual no galão
  if (waterCooldown > 0) {
    ctx.fillStyle = '#24455c';
    ctx.fillRect(x - 7, y - 20, 13, 5);
  }
  // Tampa e torneira
  ctx.fillStyle = '#122738';
  ctx.fillRect(x - 4, y - 24, 7, 4);
  ctx.fillStyle = '#ebf8ff';
  ctx.fillRect(x - 3, y - 23, 5, 2);
  ctx.fillStyle = '#f5f5f5';
  ctx.fillRect(x + 7, y - 9, 4, 2);

  // Caneca de metal ao lado
  ctx.fillStyle = '#211309';
  ctx.fillRect(x + 8, y - 7, 6, 6);
  ctx.fillStyle = '#ede8d8';
  ctx.fillRect(x + 9, y - 6, 4, 4);

  // Banco de madeira para descanso ao lado direito da sombra
  const bx = x + 28;
  const by = y + 2;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillRect(bx - 1, by + 7, 26, 4);
  ctx.fillStyle = '#211309';
  ctx.fillRect(bx, by - 2, 24, 9);
  ctx.fillStyle = '#a8703b';
  ctx.fillRect(bx + 1, by - 1, 22, 4);
  ctx.fillStyle = '#cc9358';
  ctx.fillRect(bx + 1, by - 1, 22, 1);
  ctx.fillStyle = '#6b4320';
  ctx.fillRect(bx + 2, by + 3, 3, 4);
  ctx.fillRect(bx + 19, by + 3, 3, 4);
}

export function drawShadeAwning(ctx) {
  const rx = SHADE_STATION.x;
  const ry = SHADE_STATION.y;
  const rw = SHADE_STATION.w;

  // Postes da pérgola
  ctx.fillStyle = '#211308';
  ctx.fillRect(rx, ry, 6, 28);
  ctx.fillRect(rx + rw - 6, ry, 6, 28);
  ctx.fillStyle = '#8b5a2e';
  ctx.fillRect(rx + 1, ry + 1, 4, 26);
  ctx.fillRect(rx + rw - 5, ry + 1, 4, 26);

  // Toldo listrado de palha/lona com acabamento rústico
  ctx.save();
  ctx.globalAlpha = 0.90;
  ctx.fillStyle = '#221409';
  ctx.fillRect(rx - 3, ry - 14, rw + 6, 18);
  for (let sx = rx; sx < rx + rw; sx += 10) {
    ctx.fillStyle = ((sx - rx) / 10) % 2 === 0 ? '#dfb970' : '#be924b';
    ctx.fillRect(sx, ry - 13, 10, 16);
  }
  ctx.fillStyle = '#f2d99b';
  ctx.fillRect(rx, ry - 13, rw, 3);
  ctx.restore();

  ctx.fillStyle = '#241509';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ÁGUA & SOMBRA', rx + rw / 2, ry - 2);
}

// ----- Laranjeira Exuberante com Balanço Suave ao Vento -----
export function drawOrangeTree(ctx, t, animTime, breezeActive, player) {
  const windSway = Math.sin(animTime * (breezeActive ? 4.2 : 1.7) + t.swayOffset) * (breezeActive ? 1.8 : 0.6);
  const shakeX = t.shake > 0 ? Math.sin(animTime * 48) * t.shake * 2.5 : 0;
  const x = Math.round(t.x + shakeX + windSway);
  const y = t.y;

  // Sombra frondosa no chão
  ctx.fillStyle = 'rgba(18, 38, 14, 0.34)';
  ctx.beginPath();
  ctx.ellipse(t.x + 2, t.y + 8, 28, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Raízes e Tronco detalhado
  ctx.fillStyle = '#211309';
  ctx.fillRect(t.x - 7, t.y - 14, 14, 23);
  ctx.fillRect(t.x - 9, t.y + 5, 18, 4);
  ctx.fillStyle = '#784923';
  ctx.fillRect(t.x - 6, t.y - 13, 12, 21);
  ctx.fillStyle = '#9c6334';
  ctx.fillRect(t.x - 5, t.y - 13, 4, 19);
  ctx.fillStyle = '#573215';
  ctx.fillRect(t.x + 3, t.y - 13, 3, 19);

  // Copa em camadas pixel art exuberantes
  const cy = y - 22;
  ctx.fillStyle = '#152e10';
  fillPixelBlob(ctx, x, cy, 30, 24);
  ctx.fillStyle = '#27591b';
  fillPixelBlob(ctx, x, cy + 1, 28, 22);
  ctx.fillStyle = '#3d7f27';
  fillPixelBlob(ctx, x, cy - 1, 26, 20);
  ctx.fillStyle = '#58a636';
  fillPixelBlob(ctx, x - 4, cy - 7, 19, 13);

  // Brilhos de folhagem ao sol
  ctx.fillStyle = '#80cf50';
  ctx.fillRect(x - 14, cy - 13, 6, 4);
  ctx.fillRect(x - 3, cy - 16, 7, 4);
  ctx.fillRect(x + 8, cy - 11, 5, 3);
  ctx.fillRect(x - 18, cy - 4, 4, 3);

  // Frutos visíveis na copa
  for (let i = 0; i < t.slots.length; i++) {
    const s = t.slots[i];
    if (s.state === 'empty') continue;
    const pos = CANOPY_SLOTS[i];
    const fx = x + pos.dx;
    const fy = y + pos.dy;

    if (s.state === 'ripe') {
      ctx.fillStyle = '#6b2600';
      ctx.fillRect(fx - 3, fy - 3, 6, 6);
      ctx.fillStyle = '#ff8811';
      ctx.fillRect(fx - 2, fy - 2, 4, 4);
      ctx.fillStyle = pos.high ? '#fff5b5' : '#ffd166';
      ctx.fillRect(fx - 2, fy - 2, 2, 1);
      // Pequena folhinha verde no topo da laranja
      ctx.fillStyle = '#2b5e1e';
      ctx.fillRect(fx, fy - 4, 2, 1);
    } else if (s.state === 'green') {
      ctx.fillStyle = '#1b3810';
      ctx.fillRect(fx - 2, fy - 2, 5, 5);
      ctx.fillStyle = '#87d446';
      ctx.fillRect(fx - 1, fy - 1, 3, 3);
      ctx.fillStyle = '#ccf788';
      ctx.fillRect(fx - 1, fy - 1, 1, 1);
    }
  }

  // Escada apoiada na copa quando o catador está colhendo frutos do topo
  if (player.harvestUsingLadder && player.harvestTarget === t && player.harvestProgress > 0) {
    drawLeaningLadder(ctx, t.x + 11, t.y + 6);
  }
}

function fillPixelBlob(ctx, cx, cy, rx, ry) {
  ctx.fillRect(cx - rx + 6, cy - ry, (rx - 6) * 2, ry * 2);
  ctx.fillRect(cx - rx, cy - ry + 6, rx * 2, (ry - 6) * 2);
  ctx.fillRect(cx - rx + 3, cy - ry + 3, (rx - 3) * 2, (ry - 3) * 2);
}

// ----- Laranja Caída / Estragada -----
export function drawFallenOrange(ctx, x, y) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
  ctx.fillRect(x - 4, y + 1, 8, 3);
  ctx.fillStyle = '#381f0d';
  ctx.fillRect(x - 4, y - 3, 7, 5);
  ctx.fillStyle = '#b56322';
  ctx.fillRect(x - 3, y - 2, 5, 3);
  ctx.fillStyle = '#5c3314';
  ctx.fillRect(x - 1, y - 2, 2, 2);
}

// ----- Escada de Madeira (no chão, apoiada e carregada) -----
export function drawGroundLadder(ctx, lx, ly, highlight) {
  const x = Math.round(lx);
  const y = Math.round(ly);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillRect(x - 13, y + 3, 28, 6);
  ctx.fillStyle = highlight ? '#ffd166' : '#241509';
  ctx.fillRect(x - 14, y - 5, 28, 4);
  ctx.fillRect(x - 14, y + 1, 28, 4);
  ctx.fillStyle = '#bf864b';
  ctx.fillRect(x - 13, y - 4, 26, 2);
  ctx.fillRect(x - 13, y + 2, 26, 2);
  for (let dx = -10; dx <= 10; dx += 5) {
    ctx.fillStyle = '#241509';
    ctx.fillRect(x + dx, y - 3, 3, 6);
    ctx.fillStyle = '#e0ab6c';
    ctx.fillRect(x + dx + 1, y - 2, 1, 4);
  }
}

function drawLeaningLadder(ctx, lx, ly) {
  const x = Math.round(lx);
  const y = Math.round(ly);
  ctx.fillStyle = '#241509';
  ctx.fillRect(x - 5, y - 32, 3, 34);
  ctx.fillRect(x + 3, y - 32, 3, 34);
  ctx.fillStyle = '#bf864b';
  ctx.fillRect(x - 4, y - 31, 1, 32);
  ctx.fillRect(x + 4, y - 31, 1, 32);
  for (let dy = -28; dy <= -4; dy += 5) {
    ctx.fillStyle = '#241509';
    ctx.fillRect(x - 3, y + dy, 7, 2);
    ctx.fillStyle = '#e6b87a';
    ctx.fillRect(x - 2, y + dy, 5, 1);
  }
}

function drawCarriedLadder(ctx, x, py, dir) {
  const lx = dir === 'left' ? x - 14 : x + 7;
  const ly = py - 30;
  ctx.fillStyle = '#241509';
  ctx.fillRect(lx, ly, 2, 26);
  ctx.fillRect(lx + 5, ly, 2, 26);
  ctx.fillStyle = '#c48d52';
  ctx.fillRect(lx, ly + 1, 1, 24);
  ctx.fillRect(lx + 5, ly + 1, 1, 24);
  for (let dy = 3; dy <= 22; dy += 5) {
    ctx.fillStyle = '#241509';
    ctx.fillRect(lx + 1, ly + dy, 5, 2);
    ctx.fillStyle = '#e6b87a';
    ctx.fillRect(lx + 1, ly + dy, 4, 1);
  }
}

// ----- Personagem Humano 16-bit Pixel Art -----
export function drawPlayer(ctx, player, ladder, animTime) {
  const x = Math.round(player.x);
  const climbLift = player.harvestUsingLadder ? 5 : 0;
  const y = Math.round(player.y - climbLift);
  const heavyLoad = (player.basket.length >= 8 && ladder.carried) || player.fatigue > 75;
  const bob = player.moving ? Math.abs(Math.sin(player.walkPhase)) * (heavyLoad ? 1.1 : 1.8) : 0;
  const step = player.moving ? Math.sin(player.walkPhase) : 0;
  const stoop = heavyLoad ? 1 : 0;
  const py = Math.round(y - bob + stoop);

  const isSide = player.dir === 'left' || player.dir === 'right';
  const facing = player.dir === 'left' ? -1 : 1;
  const tired = player.fatigue > 75;
  const warm = player.fatigue > 55;
  const drinking = player.drinkingTimer > 0;
  const harvesting = player.harvestProgress > 0;
  const basketCount = player.basket.length;

  // Sombra oval no chão
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x, Math.round(player.y) + 6, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Balaio atrás quando olhando de frente ou de lado
  if (player.dir === 'down') {
    drawBasket(ctx, x - 6, py - 17, player.basket);
  } else if (player.dir === 'left') {
    drawBasket(ctx, x + 2, py - 16, player.basket);
  } else if (player.dir === 'right') {
    drawBasket(ctx, x - 13, py - 16, player.basket);
  }

  // Pernas e Botas articuladas
  if (!isSide) {
    const lFootY = Math.round(y + (step > 0.2 ? -2 : 0));
    const rFootY = Math.round(y + (step < -0.2 ? -2 : 0));
    ctx.fillStyle = '#19130e';
    ctx.fillRect(x - 5, py - 6, 4, 9 + (lFootY - y));
    ctx.fillStyle = '#2d4f7c';
    ctx.fillRect(x - 4, py - 6, 2, 6 + (lFootY - y));
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(x - 5, lFootY + 2, 4, 3);
    ctx.fillStyle = '#3b2212';
    ctx.fillRect(x - 5, lFootY + 4, 4, 1);

    ctx.fillStyle = '#19130e';
    ctx.fillRect(x + 1, py - 6, 4, 9 + (rFootY - y));
    ctx.fillStyle = '#386299';
    ctx.fillRect(x + 2, py - 6, 2, 6 + (rFootY - y));
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(x + 1, rFootY + 2, 4, 3);
    ctx.fillStyle = '#3b2212';
    ctx.fillRect(x + 1, rFootY + 4, 4, 1);
  } else {
    const stride = Math.round(step * 3.5);
    ctx.fillStyle = '#19130e';
    ctx.fillRect(x - 2 - stride, py - 6, 4, 10);
    ctx.fillStyle = '#244166';
    ctx.fillRect(x - 1 - stride, py - 6, 2, 7);
    ctx.fillStyle = '#57341d';
    ctx.fillRect(x - 2 - stride + (facing > 0 ? 0 : -1), y + 2, 5, 3);

    ctx.fillStyle = '#19130e';
    ctx.fillRect(x - 2 + stride, py - 6, 4, 10);
    ctx.fillStyle = '#386299';
    ctx.fillRect(x - 1 + stride, py - 6, 2, 7);
    ctx.fillStyle = '#75492b';
    ctx.fillRect(x - 2 + stride + (facing > 0 ? 0 : -1), y + 2, 5, 3);
  }

  // Braço traseiro (visão lateral)
  if (isSide) {
    const backSwing = Math.round(-step * 2.5);
    const lift = harvesting ? -6 : 0;
    ctx.fillStyle = '#19130e';
    ctx.fillRect(x + facing * 2 + backSwing, py - 15 + lift, 3, 8);
    ctx.fillStyle = '#d4cbb5';
    ctx.fillRect(x + facing * 2 + backSwing + 1, py - 14 + lift, 1, 3);
    ctx.fillStyle = '#d99c70';
    ctx.fillRect(x + facing * 2 + backSwing + 1, py - 11 + lift, 1, 3);
  }

  // Tronco humano (ombros, camisa creme, suspensório jeans e cinto)
  const torsoW = isSide ? 9 : 12;
  const torsoX = x - Math.floor(torsoW / 2);
  ctx.fillStyle = '#19130e';
  ctx.fillRect(torsoX - 1, py - 17, torsoW + 2, 12);
  ctx.fillStyle = '#f2e8d0';
  ctx.fillRect(torsoX, py - 16, torsoW, 7);
  ctx.fillStyle = '#d6c9ab';
  ctx.fillRect(torsoX + torsoW - 2, py - 16, 2, 7);
  ctx.fillStyle = '#386299';
  ctx.fillRect(torsoX, py - 10, torsoW, 4);
  if (!isSide) {
    ctx.fillStyle = '#2d4f7c';
    ctx.fillRect(torsoX + 2, py - 16, 2, 6);
    ctx.fillRect(torsoX + torsoW - 4, py - 16, 2, 6);
    ctx.fillStyle = '#e8bd4f';
    ctx.fillRect(torsoX + 2, py - 11, 1, 1);
    ctx.fillRect(torsoX + torsoW - 3, py - 11, 1, 1);
  } else {
    ctx.fillStyle = '#2d4f7c';
    ctx.fillRect(torsoX + 3, py - 16, 2, 6);
  }
  // Cinto de couro com fivela
  ctx.fillStyle = '#593319';
  ctx.fillRect(torsoX, py - 7, torsoW, 2);
  ctx.fillStyle = '#e8bd4f';
  ctx.fillRect(x - 1, py - 7, 2, 1);

  // Pescoço
  ctx.fillStyle = '#d99c70';
  ctx.fillRect(x - 2, py - 18, 4, 2);

  // Cabeça humana arredondada
  ctx.fillStyle = '#19130e';
  ctx.fillRect(x - 5, py - 27, 10, 10);
  ctx.fillRect(x - 6, py - 26, 12, 7);
  ctx.fillStyle = '#f2bc91';
  ctx.fillRect(x - 4, py - 26, 8, 7);
  ctx.fillRect(x - 3, py - 19, 6, 2);
  ctx.fillStyle = '#d99668';
  ctx.fillRect(x - 4, py - 26, 8, 1);
  ctx.fillRect(x - 3, py - 18, 6, 1);

  // Cabelo, orelhas e expressão facial
  ctx.fillStyle = '#4a2e1b';
  if (player.dir === 'up') {
    ctx.fillRect(x - 4, py - 26, 8, 7);
    ctx.fillStyle = '#362012';
    ctx.fillRect(x - 3, py - 20, 6, 1);
  } else if (player.dir === 'down') {
    ctx.fillRect(x - 4, py - 26, 1, 3);
    ctx.fillRect(x + 3, py - 26, 1, 3);
    ctx.fillStyle = '#e3a578';
    ctx.fillRect(x - 5, py - 23, 1, 2);
    ctx.fillRect(x + 4, py - 23, 1, 2);

    if (warm) {
      ctx.fillStyle = '#e37e68';
      ctx.fillRect(x - 3, py - 21, 1, 1);
      ctx.fillRect(x + 2, py - 21, 1, 1);
    }

    ctx.fillStyle = '#3b2212';
    ctx.fillRect(x - 3, py - 24, 2, 1);
    ctx.fillRect(x + 1, py - 24, 2, 1);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 3, py - 23, 2, 2);
    ctx.fillRect(x + 1, py - 23, 2, 2);
    ctx.fillStyle = '#1b1410';
    ctx.fillRect(x - 2, py - 23, 1, 2);
    ctx.fillRect(x + 1, py - 23, 1, 2);

    if (drinking || tired) {
      ctx.fillStyle = '#8c3b2b';
      ctx.fillRect(x - 1, py - 20, 2, 2);
    } else {
      ctx.fillStyle = '#9e5c42';
      ctx.fillRect(x - 1, py - 20, 2, 1);
    }
  } else {
    const hairX = facing > 0 ? x - 4 : x + 1;
    ctx.fillRect(hairX, py - 26, 3, 6);
    ctx.fillStyle = '#e3a578';
    ctx.fillRect(facing > 0 ? x - 2 : x + 1, py - 22, 1, 2);
    const eyeX = facing > 0 ? x + 1 : x - 3;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(eyeX, py - 23, 2, 2);
    ctx.fillStyle = '#1b1410';
    ctx.fillRect(facing > 0 ? eyeX + 1 : eyeX, py - 23, 1, 2);
    ctx.fillStyle = '#3b2212';
    ctx.fillRect(eyeX, py - 24, 2, 1);
    ctx.fillStyle = '#d99668';
    ctx.fillRect(facing > 0 ? x + 3 : x - 4, py - 21, 1, 1);
    if (tired || drinking) {
      ctx.fillStyle = '#8c3b2b';
      ctx.fillRect(facing > 0 ? x + 2 : x - 3, py - 20, 1, 1);
    }
  }

  // Chapéu de palha detalhado
  ctx.fillStyle = '#24160a';
  ctx.fillRect(x - 9, py - 28, 18, 3);
  ctx.fillRect(x - 7, py - 32, 14, 5);
  ctx.fillRect(x - 5, py - 33, 10, 2);
  ctx.fillStyle = '#e3b95e';
  ctx.fillRect(x - 8, py - 27, 16, 1);
  ctx.fillStyle = '#c4963e';
  ctx.fillRect(x - 8, py - 26, 16, 1);
  ctx.fillStyle = '#ecc56d';
  ctx.fillRect(x - 6, py - 31, 12, 4);
  ctx.fillStyle = '#fae19c';
  ctx.fillRect(x - 4, py - 32, 8, 2);
  ctx.fillStyle = '#cfa148';
  ctx.fillRect(x - 4, py - 30, 2, 1);
  ctx.fillRect(x + 2, py - 30, 2, 1);
  ctx.fillStyle = '#c43b2b';
  ctx.fillRect(x - 6, py - 28, 12, 1);
  ctx.fillStyle = '#8f2519';
  ctx.fillRect(x + 4, py - 28, 2, 2);

  // Braços da frente
  if (!isSide) {
    const lSwing = Math.round(step * 2.5);
    const rSwing = Math.round(-step * 2.5);
    const lLift = harvesting ? -8 : 0;
    const rLift = harvesting ? -8 : (drinking ? -6 : 0);

    ctx.fillStyle = '#19130e';
    ctx.fillRect(x - 8, py - 16 + lSwing + lLift, 3, 9);
    ctx.fillStyle = '#f2e8d0';
    ctx.fillRect(x - 7, py - 15 + lSwing + lLift, 1, 3);
    ctx.fillStyle = '#f2bc91';
    ctx.fillRect(x - 7, py - 12 + lSwing + lLift, 1, 4);

    ctx.fillStyle = '#19130e';
    ctx.fillRect(x + 5, py - 16 + rSwing + rLift, 3, 9);
    ctx.fillStyle = '#f2e8d0';
    ctx.fillRect(x + 6, py - 15 + rSwing + rLift, 1, 3);
    ctx.fillStyle = '#f2bc91';
    ctx.fillRect(x + 6, py - 12 + rSwing + rLift, 1, 4);

    if (drinking) {
      ctx.fillStyle = '#19130e';
      ctx.fillRect(x + 1, py - 21, 5, 4);
      ctx.fillStyle = '#e8f5ff';
      ctx.fillRect(x + 2, py - 20, 3, 2);
    }
  } else {
    const frontSwing = Math.round(step * 2.5);
    const lift = harvesting ? -8 : (drinking ? -6 : 0);
    const armX = x - 1 + frontSwing;
    ctx.fillStyle = '#19130e';
    ctx.fillRect(armX, py - 15 + lift, 3, 9);
    ctx.fillStyle = '#f2e8d0';
    ctx.fillRect(armX + 1, py - 14 + lift, 1, 3);
    ctx.fillStyle = '#f2bc91';
    ctx.fillRect(armX + 1, py - 11 + lift, 1, 4);

    if (drinking) {
      const cupX = facing > 0 ? x + 3 : x - 7;
      ctx.fillStyle = '#19130e';
      ctx.fillRect(cupX, py - 21, 5, 4);
      ctx.fillStyle = '#e8f5ff';
      ctx.fillRect(cupX + 1, py - 20, 3, 2);
    }
  }

  // Balaio nas costas quando olhando para cima
  if (player.dir === 'up') {
    drawBasket(ctx, x - 6, py - 16, player.basket);
  }

  // Escada carregada no ombro
  if (ladder.carried && !player.harvestUsingLadder) {
    drawCarriedLadder(ctx, x, py, player.dir);
  }

  // Gotas de suor animadas quando fadiga > 75%
  if (tired) {
    const dropOff = Math.floor(animTime * 6) % 3;
    ctx.fillStyle = '#7ee8fa';
    ctx.fillRect(x + 7, py - 27 + dropOff, 2, 3);
    if (dropOff !== 1) {
      ctx.fillRect(x - 8, py - 24 + (2 - dropOff), 1, 2);
    }
  }
}

function drawBasket(ctx, bx, by, basket) {
  ctx.fillStyle = '#241509';
  ctx.fillRect(bx, by, 12, 11);
  ctx.fillStyle = '#b98043';
  ctx.fillRect(bx + 1, by + 1, 10, 9);
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(bx + 1, by + 4, 10, 1);
  ctx.fillRect(bx + 1, by + 7, 10, 1);

  const count = basket.length;
  if (count <= 0) return;

  const fillRows = count >= 12 ? 3 : count >= 6 ? 2 : 1;
  const start = Math.max(0, basket.length - fillRows * 3);
  let k = start;
  for (let row = 0; row < fillRows; row++) {
    const cols = row === 2 ? 2 : 3;
    for (let col = 0; col < cols; col++) {
      const item = basket[k++] || 'ripe';
      const fx = bx + 1 + col * 3 + (row === 2 ? 2 : 0);
      const fy = by - row * 2;
      ctx.fillStyle = item === 'ripe' ? '#ff8c1a' : (item === 'green' ? '#84d444' : '#7d4a1e');
      ctx.fillRect(fx, fy, 3, 3);
      if (item === 'ripe') {
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(fx, fy, 1, 1);
      }
    }
  }
}

// ----- Carrinho de Mão / Carriola de Madeira (Fase 3 — até 24 laranjas) -----
export function drawCart(ctx, cart, highlight) {
  const x = Math.round(cart.x);
  const y = Math.round(cart.y);
  const facingLeft = cart.dir === 'left';

  // Sombra no chão
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Alças de madeira (do lado de quem empurra)
  const handleX = facingLeft ? x + 10 : x - 16;
  ctx.fillStyle = '#241509';
  ctx.fillRect(handleX, y - 5, 6, 2);
  ctx.fillRect(handleX, y + 1, 6, 2);
  ctx.fillStyle = '#c48d52';
  ctx.fillRect(handleX + 1, y - 4, 4, 1);
  ctx.fillRect(handleX + 1, y + 2, 4, 1);

  // Roda frontal (lado oposto às alças)
  const wheelX = facingLeft ? x - 14 : x + 11;
  ctx.fillStyle = '#141414';
  ctx.fillRect(wheelX, y - 2, 4, 8);
  ctx.fillStyle = '#6c757d';
  ctx.fillRect(wheelX + 1, y, 2, 4);

  // Perninhas de apoio
  ctx.fillStyle = '#241509';
  ctx.fillRect(x - 6, y + 4, 3, 4);
  ctx.fillRect(x + 3, y + 4, 3, 4);

  // Caçamba do carrinho de madeira (com destaque dourado se próximo)
  ctx.fillStyle = highlight ? '#ffd166' : '#241509';
  ctx.fillRect(x - 11, y - 10, 22, 15);
  ctx.fillStyle = '#9e6835';
  ctx.fillRect(x - 10, y - 9, 20, 13);
  ctx.fillStyle = '#bd8348';
  ctx.fillRect(x - 10, y - 9, 20, 3);
  ctx.fillStyle = '#754920';
  ctx.fillRect(x - 10, y - 3, 20, 1);
  ctx.fillRect(x - 10, y + 1, 20, 1);

  // Laranjas empilhadas dentro do carrinho (até 24)
  const count = cart.items.length;
  if (count > 0) {
    const layers = count >= 18 ? 3 : count >= 9 ? 2 : 1;
    const perRow = 5;
    let idx = Math.max(0, count - layers * perRow);
    for (let layer = 0; layer < layers; layer++) {
      const cols = layer === 2 ? 3 : perRow;
      for (let col = 0; col < cols; col++) {
        if (idx >= count) break;
        const kind = cart.items[idx++];
        const fx = x - 8 + col * 3.5 + (layer === 2 ? 3 : 0);
        const fy = y - 8 - layer * 2.5;
        ctx.fillStyle = '#5e2400';
        ctx.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 5, 5);
        ctx.fillStyle = kind === 'ripe' ? '#ff8c1a' : (kind === 'green' ? '#84d444' : '#7d4a1e');
        ctx.fillRect(Math.round(fx), Math.round(fy), 3, 3);
        if (kind === 'ripe') {
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(Math.round(fx), Math.round(fy), 1, 1);
        }
      }
    }
  }

  // Mini contador flutuante quando tem carga no carrinho
  if (count > 0) {
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    const label = `${count}/${CART_MAX}`;
    ctx.fillStyle = '#17110b';
    ctx.fillText(label, x + 1, y - 16);
    ctx.fillStyle = count >= CART_MAX ? '#ff9f43' : '#ffd166';
    ctx.fillText(label, x, y - 17);
  }
}

// ----- Frutas Voando em Arco (da árvore -> balaio ou balaio -> caixote) -----
export function drawFlyingFruits(ctx, flyingFruits) {
  for (const ff of flyingFruits) {
    const t = clamp(ff.t / ff.duration, 0, 1);
    const x = ff.sx + (ff.ex - ff.sx) * t;
    const arc = Math.sin(t * Math.PI) * ff.arcH;
    const y = ff.sy + (ff.ey - ff.sy) * t - arc;
    ctx.fillStyle = '#5e2400';
    ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
    ctx.fillStyle = ff.kind === 'ripe' ? '#ff8c1a' : (ff.kind === 'green' ? '#84d444' : '#8a5224');
    ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
    if (ff.kind === 'ripe') {
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 1, 1);
    }
  }
}

// ----- Ambiente Vivo (Nuvens, Borboletas, Folhas) -----
export function drawAmbientOverlays(ctx, ambient, animTime) {
  // Sombras suaves de nuvens deslizando no pomar
  ctx.fillStyle = 'rgba(20, 34, 18, 0.11)';
  for (const cl of ambient.clouds) {
    ctx.beginPath();
    ctx.ellipse(cl.x, cl.y, cl.w * 0.5, cl.h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Folhas ao vento
  for (const l of ambient.leaves) {
    ctx.fillStyle = l.color;
    ctx.fillRect(Math.round(l.x), Math.round(l.y), 3, 2);
  }

  // Borboletas com asas batendo
  for (const b of ambient.butterflies) {
    const flap = Math.sin(animTime * 18 + b.phase) > 0;
    const bx = Math.round(b.x);
    const by = Math.round(b.y);
    ctx.fillStyle = '#241a10';
    ctx.fillRect(bx, by, 1, 2);
    ctx.fillStyle = b.color;
    if (flap) {
      ctx.fillRect(bx - 2, by - 1, 2, 2);
      ctx.fillRect(bx + 1, by - 1, 2, 2);
    } else {
      ctx.fillRect(bx - 1, by, 1, 2);
      ctx.fillRect(bx + 1, by, 1, 2);
    }
  }
}

// ----- Barras de Progresso & Iluminação -----
export function drawProgressBars(ctx, player) {
  const bw = 30;
  const bh = 6;
  const bx = Math.round(player.x - bw / 2);
  const by = Math.round(player.y - (player.harvestUsingLadder ? 47 : 42));

  if (player.harvestProgress > 0) {
    ctx.fillStyle = '#17110b';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = '#33261a';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = player.harvestKind === 'ripe'
      ? '#ff9f1c'
      : (player.harvestKind === 'green' ? '#84d444' : '#e05246');
    ctx.fillRect(bx, by, Math.round(bw * clamp(player.harvestProgress, 0, 1)), bh);
  } else if (player.drinkingTimer > 0) {
    const prog = 1 - (player.drinkingTimer / WATER_DRINK_TIME);
    ctx.fillStyle = '#17110b';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = '#1e3547';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#5cd1ff';
    ctx.fillRect(bx, by, Math.round(bw * clamp(prog, 0, 1)), bh);
  }
}

export function drawLightingAndVignette(ctx, shiftProgress, fatigue, isPeakHeat, animTime) {
  // Iluminação do horário do dia
  if (shiftProgress < 0.22) {
    const a = (1 - shiftProgress / 0.22) * 0.12;
    ctx.fillStyle = `rgba(255, 224, 150, ${a.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  } else if (isPeakHeat) {
    // Leve brilho quente do sol a pino
    const shimmer = 0.05 + 0.02 * Math.sin(animTime * 3);
    ctx.fillStyle = `rgba(255, 210, 110, ${shimmer.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  } else if (shiftProgress > 0.72) {
    const a = ((shiftProgress - 0.72) / 0.28) * 0.22;
    ctx.fillStyle = `rgba(235, 110, 40, ${a.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Vinheta de cansaço (> 75% fadiga)
  if (fatigue > 75) {
    const intensity = clamp((fatigue - 75) / 25, 0, 1);
    const pulse = 0.85 + 0.15 * Math.sin(animTime * 4.5);
    const alpha = (0.18 + intensity * 0.30) * pulse;
    const grad = ctx.createRadialGradient(W / 2, H / 2, W * 0.24, W / 2, H / 2, W * 0.62);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, `rgba(115, 24, 14, ${alpha.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }
}
