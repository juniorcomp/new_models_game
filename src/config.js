// =========================================================================
// CONFIGURAÇÃO GERAL, ECONOMIA E LAYOUT DO POMAR (640x400)
// =========================================================================

export const W = 640;
export const H = 400;

export const SHIFT_REAL_SECONDS = 150; // 2 min 30 s reais para 07:00 -> 17:00
export const SHIFT_START_HOUR = 7;
export const SHIFT_END_HOUR = 17;

export const CRATE_GOAL = 8;
export const BASKET_MAX = 12;
export const CART_MAX = 24;             // 2 balaios completos no carrinho (Fase 3)
export const ORANGES_PER_CRATE = 12;
export const TREE_REGROW_RATE = 1.20;   // +20% mais rápido para reaparecer/amadurecer na copa

// Definição das 3 fases progressivas (condições de trabalho x exigência)
export const PHASES = [
  {
    id: 1,
    name: 'Fase 1 — Sol Aberto',
    shortLabel: 'Fase 1/3',
    goal: 6,
    requiredOranges: 72,
    hasShadeWater: false,
    hasCart: false,
    heatMult: 1.0,
    summary: 'Sem sombra nem água no pomar. Sinta o impacto do calor contínuo sobre o ritmo.',
    perks: 'Recursos: Balaio (12) + Escada • Sem sombra/água',
    badge: 'Requisito: 72 laranjas (6 cx)'
  },
  {
    id: 2,
    name: 'Fase 2 — Sombra & Água',
    shortLabel: 'Fase 2/3',
    goal: 8,
    requiredOranges: 96,
    hasShadeWater: true,
    hasCart: false,
    heatMult: 1.05,
    summary: 'Agora há ponto de sombra e galão de água, mas a meta de produção subiu.',
    perks: 'Recursos: + Sombra & Água para hidratação',
    badge: 'Requisito: 96 laranjas (8 cx)'
  },
  {
    id: 3,
    name: 'Fase 3 — Carrinho de Carga',
    shortLabel: 'Fase 3/3',
    goal: 12,
    requiredOranges: 144,
    hasShadeWater: true,
    hasCart: true,
    heatMult: 1.12,
    summary: 'Carrinho de mão (2 balaios = 24 laranjas) agiliza o transporte, mas a cobrança é alta!',
    perks: 'Recursos: + Carrinho de mão (24 laranjas)',
    badge: 'Requisito: 144 laranjas (12 cx)'
  }
];

export const CART_START = { x: 132, y: 128 };
export const CART_PUSH_SPEED_MULT = 0.86; // empurrar carrinho é bem mais eficiente que carregar tudo nas costas

export const VALUE_PER_RIPE = 1.50;     // 12 * R$ 1,50 = R$ 18,00 por caixote fechado
export const PENALTY_GREEN = 2.00;      // Desconto por laranja verde
export const PENALTY_ROTTEN = 3.00;     // Desconto por laranja caída/estragada

export const BASE_SPEED = 104;          // px/s sem escada e balaio vazio (bem ágil em 640x400)
export const MIN_SPEED_FACTOR = 0.54;   // velocidade com balaio cheio (12/12)
export const LADDER_SPEED_MULT = 0.78;  // peso ao carregar a escada
export const BASE_HARVEST_TIME = 0.42;  // segundos por laranja (sem fadiga alta)
export const TIRED_HARVEST_MULT = 1.68; // lentidão quando fadiga > 75%

export const WATER_COOLDOWN = 8.0;      // segundos de recarga da água
export const WATER_DRINK_TIME = 0.80;   // duração da animação de beber água
export const WATER_RECOVERY = 44;       // recuperação de fadiga ao beber

export const PLAY_BOUNDS = { left: 28, right: 612, top: 34, bottom: 370 };

// Estação de Descarga (Canto superior esquerdo — com caminhonete rural e plataforma)
export const CRATE_STATION = {
  x: 34, y: 40, w: 118, h: 86,
  interactX: 102, interactY: 116, interactR: 52,
  solid: { x: 34, y: 42, w: 112, h: 56 }
};

// Ponto de Sombra e Água (Parte central inferior — pérgola, banco e galão)
export const SHADE_STATION = {
  x: 264, y: 274, w: 112, h: 92,
  shadeRect: { x: 260, y: 270, w: 120, h: 98 },
  jugX: 300, jugY: 306,
  interactX: 308, interactY: 328, interactR: 44,
  solid: { x: 280, y: 290, w: 38, h: 24 }
};

// Posição inicial da escada (encostada perto da estação de caixotes)
export const LADDER_START = { x: 162, y: 84 };

// 9 Laranjeiras bem distribuídas pelo pomar (deixando o centro inferior livre para Água & Sombra)
export const TREE_LAYOUT = [
  { x: 230, y: 92  }, { x: 386, y: 84  }, { x: 542, y: 94  },
  { x: 176, y: 196 }, { x: 358, y: 184 }, { x: 540, y: 196 },
  { x: 118, y: 312 }, { x: 452, y: 314 }, { x: 556, y: 318 }
];

// Slots relativos na copa de cada laranjeira
// high: true -> frutos no topo da copa que exigem a escada para alcançar
export const CANOPY_SLOTS = [
  { dx: -18, dy: -31, high: true  },
  { dx: -5,  dy: -37, high: true  },
  { dx: 11,  dy: -34, high: true  },
  { dx: 0,   dy: -28, high: true  },
  { dx: 22,  dy: -23, high: false },
  { dx: -23, dy: -16, high: false },
  { dx: -10, dy: -20, high: false },
  { dx: 6,   dy: -19, high: false },
  { dx: 18,  dy: -12, high: false },
  { dx: -14, dy: -8,  high: false },
  { dx: 2,   dy: -7,  high: false },
  { dx: 14,  dy: -25, high: false }
];
