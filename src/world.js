// =========================================================================
// CENÁRIO PRÉ-RENDERIZADO (640x400), VIDA AMBIENTE E COLISÕES
// =========================================================================

import { W, H, PLAY_BOUNDS, CRATE_STATION, SHADE_STATION } from './config.js';

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function dist(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// =========================================================================
// CONSTRUÇÃO DO FUNDO ESTÁTICO (OFFSCREEN CANVAS)
// =========================================================================
export function createBackgroundCanvas(hasShadeWater = true) {
  const bg = document.createElement('canvas');
  bg.width = W;
  bg.height = H;
  const c = bg.getContext('2d');
  c.imageSmoothingEnabled = false;

  const rand = seededRandom(20261205);

  // 1. Grama base com variações suaves e orgânicas
  const grassPalette = ['#639b36', '#6aa33b', '#5d9331', '#71ab40', '#679f39'];
  for (let ty = 0; ty < H; ty += 8) {
    for (let tx = 0; tx < W; tx += 8) {
      c.fillStyle = grassPalette[Math.floor(rand() * grassPalette.length)];
      c.fillRect(tx, ty, 8, 8);
    }
  }

  // Manchas suaves de relevo na grama
  for (let i = 0; i < 48; i++) {
    const rx = Math.floor(rand() * (W - 60)) + 30;
    const ry = Math.floor(rand() * (H - 60)) + 30;
    c.fillStyle = rand() < 0.5 ? 'rgba(130, 195, 72, 0.22)' : 'rgba(62, 108, 28, 0.20)';
    c.fillRect(rx, ry, 18 + Math.floor(rand() * 24), 10 + Math.floor(rand() * 14));
  }

  // Tufos de grama e flores silvestres
  for (let i = 0; i < 380; i++) {
    const gx = Math.floor(rand() * (W - 44)) + 22;
    const gy = Math.floor(rand() * (H - 44)) + 22;
    c.fillStyle = rand() < 0.55 ? '#487624' : '#89c452';
    c.fillRect(gx, gy, 2, 1);
    c.fillRect(gx + 1, gy - 1, 1, 2);
    if (rand() < 0.14) {
      const fcol = rand();
      c.fillStyle = fcol < 0.45 ? '#fff3b0' : (fcol < 0.8 ? '#ffffff' : '#ffd6e0');
      c.fillRect(gx + 1, gy - 2, 2, 2);
      c.fillStyle = '#f4a236';
      c.fillRect(gx + 1, gy - 2, 1, 1);
    }
  }

  // 2. Trilhas de terra batida com bordas irregulares e pedrinhas
  function drawDirtRect(x, y, w, h) {
    c.fillStyle = '#8b6840';
    c.fillRect(x - 3, y - 3, w + 6, h + 6);
    c.fillStyle = '#a87f50';
    c.fillRect(x - 1, y - 1, w + 2, h + 2);
    c.fillStyle = '#c99f6b';
    c.fillRect(x, y, w, h);

    for (let py = y; py < y + h; py += 4) {
      for (let px = x; px < x + w; px += 4) {
        const r = rand();
        if (r < 0.24) {
          c.fillStyle = '#b98d57';
          c.fillRect(px, py, 3, 2);
        } else if (r < 0.36) {
          c.fillStyle = '#d9b480';
          c.fillRect(px + 1, py + 1, 2, 2);
        } else if (r < 0.41) {
          c.fillStyle = '#7c5b37';
          c.fillRect(px, py, 2, 1);
        }
      }
    }
  }

  // Corredor esquerdo descendo da estação de descarga
  drawDirtRect(78, 92, 34, 174);
  // Pátio da estação de descarga
  drawDirtRect(34, 48, 128, 78);
  // Pátio do ponto de sombra e água no centro inferior (somente nas fases com sombra/água)
  if (hasShadeWater) {
    drawDirtRect(SHADE_STATION.x, SHADE_STATION.y + 6, SHADE_STATION.w, SHADE_STATION.h - 14);
  }
  // Trilhas horizontais atravessando as fileiras do pomar
  drawDirtRect(110, 140, 466, 22);
  drawDirtRect(78, 244, 498, 22);
  // Conexões verticais entre as árvores e até a sombra central
  drawDirtRect(306, 94, 24, 186);
  drawDirtRect(464, 94, 22, 172);

  // 3. Plataforma de tábuas da estação de descarga
  c.fillStyle = '#22150a';
  c.fillRect(34, 42, 112, 56);
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 === 0 ? '#9c6a3a' : '#8d5e31';
    c.fillRect(36, 44 + i * 7 + 1, 108, 6);
    c.fillStyle = '#b9854f';
    c.fillRect(36, 44 + i * 7 + 1, 108, 1);
  }
  // Faixa tracejada de área de entrega
  c.strokeStyle = 'rgba(255, 228, 138, 0.55)';
  c.lineWidth = 1;
  c.setLineDash([4, 3]);
  c.strokeRect(40.5, 101.5, 100, 24);
  c.setLineDash([]);

  // 4. Sombra base e piso de pedras do Ponto de Sombra & Água (Fases 2 e 3, centro inferior)
  if (hasShadeWater) {
    const sx = SHADE_STATION.x;
    const sy = SHADE_STATION.y;
    c.fillStyle = 'rgba(15, 34, 15, 0.40)';
    c.fillRect(sx - 4, sy - 2, SHADE_STATION.w + 8, SHADE_STATION.h + 4);
    // Lajotas sob o galão e o banco
    c.fillStyle = '#737970';
    c.fillRect(sx + 12, sy + 16, 84, 34);
    for (let lx = sx + 14; lx < sx + 92; lx += 16) {
      for (let ly = sy + 18; ly < sy + 46; ly += 15) {
        c.fillStyle = '#9aa195';
        c.fillRect(lx, ly, 14, 13);
        c.fillStyle = '#b4bbb0';
        c.fillRect(lx, ly, 14, 2);
      }
    }
  }

  // 5. Cercas de madeira rústicas ao redor do pomar
  drawWoodenFence(c);

  return bg;
}

function drawWoodenFence(c) {
  const drawHorizRail = (y) => {
    c.fillStyle = '#24150a';
    c.fillRect(10, y, W - 20, 8);
    c.fillStyle = '#9e6b39';
    c.fillRect(12, y + 1, W - 24, 5);
    c.fillStyle = '#c18b52';
    c.fillRect(12, y + 1, W - 24, 1);
  };
  drawHorizRail(10);
  drawHorizRail(20);
  drawHorizRail(H - 20);
  drawHorizRail(H - 10);

  const drawVertRail = (x) => {
    c.fillStyle = '#24150a';
    c.fillRect(x, 10, 7, H - 20);
    c.fillStyle = '#8b5b2e';
    c.fillRect(x + 1, 12, 5, H - 24);
    c.fillStyle = '#b27d47';
    c.fillRect(x + 1, 12, 1, H - 24);
  };
  drawVertRail(10);
  drawVertRail(W - 17);

  const drawPost = (x, y) => {
    c.fillStyle = 'rgba(0, 0, 0, 0.28)';
    c.fillRect(x + 2, y + 14, 9, 5);
    c.fillStyle = '#211309';
    c.fillRect(x, y, 9, 16);
    c.fillStyle = '#7e4f26';
    c.fillRect(x + 1, y + 1, 7, 14);
    c.fillStyle = '#ba834a';
    c.fillRect(x + 1, y + 1, 7, 3);
    c.fillStyle = '#d8a568';
    c.fillRect(x + 2, y + 1, 5, 1);
  };

  for (let x = 10; x <= W - 18; x += 34) {
    drawPost(x, 6);
    drawPost(x, H - 23);
  }
  for (let y = 38; y <= H - 40; y += 34) {
    drawPost(10, y);
    drawPost(W - 19, y);
  }
}

// =========================================================================
// ELEMENTOS AMBIENTAIS DINÂMICOS (NUVENS, BORBOLETAS, FOLHAS AO VENTO)
// =========================================================================
export function createAmbientLife() {
  const clouds = [
    { x: 60,  y: 70,  w: 130, h: 48, speed: 6.5 },
    { x: 340, y: 190, w: 165, h: 58, speed: 5.2 },
    { x: 520, y: 310, w: 120, h: 44, speed: 7.4 }
  ];

  const butterflies = [
    { x: 260, y: 140, phase: 0.4, color: '#ffe066', vx: 14, vy: 6 },
    { x: 460, y: 250, phase: 2.1, color: '#ffffff', vx: -12, vy: 8 },
    { x: 330, y: 310, phase: 4.0, color: '#ffb703', vx: 10, vy: -7 }
  ];

  const leaves = [];
  for (let i = 0; i < 10; i++) {
    leaves.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: 10 + Math.random() * 14,
      vy: 4 + Math.random() * 7,
      phase: Math.random() * Math.PI * 2,
      color: i % 3 === 0 ? '#7cc94d' : (i % 3 === 1 ? '#58a636' : '#f4d35e')
    });
  }

  return { clouds, butterflies, leaves };
}

export function updateAmbientLife(ambient, dt, breezeActive) {
  const windMult = breezeActive ? 2.6 : 1.0;

  for (const cl of ambient.clouds) {
    cl.x += cl.speed * windMult * dt;
    if (cl.x - cl.w > W + 40) {
      cl.x = -cl.w - 30;
      cl.y = 40 + Math.random() * (H - 100);
    }
  }

  for (const b of ambient.butterflies) {
    b.phase += dt * 7;
    b.x += (b.vx + Math.sin(b.phase * 0.4) * 10) * dt;
    b.y += (b.vy + Math.cos(b.phase * 0.6) * 10) * dt;
    if (b.x < 40) b.vx = Math.abs(b.vx);
    if (b.x > W - 40) b.vx = -Math.abs(b.vx);
    if (b.y < 40) b.vy = Math.abs(b.vy);
    if (b.y > H - 40) b.vy = -Math.abs(b.vy);
  }

  for (const l of ambient.leaves) {
    l.phase += dt * 4;
    l.x += l.vx * windMult * dt;
    l.y += (l.vy + Math.sin(l.phase) * 6) * dt;
    if (l.x > W + 10) {
      l.x = -8;
      l.y = Math.random() * H;
    }
    if (l.y > H + 10) {
      l.y = -8;
      l.x = Math.random() * W;
    }
  }
}

// =========================================================================
// COLISÕES E ZONA DE SOMBRA
// =========================================================================
export function isBlocked(nx, ny, trees, hasShadeWater = true) {
  if (nx < PLAY_BOUNDS.left || nx > PLAY_BOUNDS.right || ny < PLAY_BOUNDS.top || ny > PLAY_BOUNDS.bottom) {
    return true;
  }
  const pr = 7;

  // Plataforma e caminhonete da estação de caixotes
  const cs = CRATE_STATION.solid;
  if (nx + pr > cs.x && nx - pr < cs.x + cs.w && ny + pr > cs.y && ny - pr < cs.y + cs.h) {
    return true;
  }

  // Mesa do galão de água (apenas quando existe na fase)
  if (hasShadeWater) {
    const ws = SHADE_STATION.solid;
    if (nx + pr > ws.x && nx - pr < ws.x + ws.w && ny + pr > ws.y && ny - pr < ws.y + ws.h) {
      return true;
    }
  }

  // Troncos das laranjeiras
  for (const t of trees) {
    if (Math.abs(nx - t.x) < 12 && Math.abs(ny - (t.y + 3)) < 10) {
      return true;
    }
  }
  return false;
}

export function isInShade(x, y, hasShadeWater = true) {
  if (!hasShadeWater) return false;
  const r = SHADE_STATION.shadeRect;
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
