/**
 * Motor dinámico y realista de cuotas de mercado entre PC (MS-DOS 386) y Gobodore 64.
 * Características:
 * - Cada partida genera una semilla propia (`marketSeed`) para que las cuotas iniciales
 *   y su evolución mensual nunca sean idénticas entre partidas.
 * - Modela la transición realista de los años 90: Gobodore 64 arranca fuerte en hogares (1993),
 *   mientras PC-DOS 386 gana terreno progresivamente con ciclos económicos, picos estacionales
 *   e impacto directo de los lanzamientos exitosos (tanto de la competencia como del jugador).
 * - Mantiene siempre suma exacta de 100.0% dentro de límites realistas [10.0%, 90.0%].
 */

import type {
  IndustryNewsItem,
  PlatformId,
  PlatformShareSnapshot,
} from '../types/game';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function roundTenth(v: number): number {
  return Math.round(v * 10) / 10;
}

/** PRNG determinista basado en mezcla entera de 32 bits (Murmur-style) */
export function seededUnit(seed: number, salt: number): number {
  let h = (seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}

export function generateMarketSeed(): number {
  return ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 19930301;
}

export function normalizePlatformShares(pcRaw: number): Record<PlatformId, number> {
  const pc = roundTenth(clamp(pcRaw, 10.0, 90.0));
  const gob = roundTenth(100.0 - pc);
  return {
    pc_dos: pc,
    gobodore_64: gob,
  };
}

export function createInitialPlatformMarket(seed: number): {
  platformShares: Record<PlatformId, number>;
  platformShareDelta: Record<PlatformId, number>;
  platformShareHistory: PlatformShareSnapshot[];
} {
  // En marzo de 1993 Gobodore 64 lidera en hogares (~53.5% - 63.5%), pero cada partida varía
  const pcStart = 36.5 + seededUnit(seed, 101) * 10.0;
  const platformShares = normalizePlatformShares(pcStart);
  return {
    platformShares,
    platformShareDelta: { pc_dos: 0, gobodore_64: 0 },
    platformShareHistory: [
      {
        year: 1993,
        month: 3,
        pc_dos: platformShares.pc_dos,
        gobodore_64: platformShares.gobodore_64,
      },
    ],
  };
}

/**
 * Evoluciona la cuota de mercado al cambiar de mes combinando:
 * 1. Tendencia estructural realista de adopción de PC en los años 90.
 * 2. Personalidad cíclica única de la semilla de partida (ondas + volatilidad mensual).
 * 3. Eventos informativos cuando cambia el líder de mercado.
 */
export function advanceMonthlyPlatformMarket(params: {
  marketSeed: number;
  currentShares: Record<PlatformId, number>;
  year: number;
  month: number;
  day: number;
  history: PlatformShareSnapshot[];
}): {
  platformShares: Record<PlatformId, number>;
  platformShareDelta: Record<PlatformId, number>;
  platformShareHistory: PlatformShareSnapshot[];
  marketNews: IndustryNewsItem | null;
} {
  const monthsSinceStart = Math.max(0, (params.year - 1993) * 12 + (params.month - 3));
  const runBias = (seededUnit(params.marketSeed, 7) - 0.5) * 9.5; // +/- 4.75% personalidad de partida
  const cyclePeriod = 7 + Math.floor(seededUnit(params.marketSeed, 13) * 6);
  const cyclicalWave = Math.sin((monthsSinceStart / cyclePeriod) * Math.PI * 2) * 3.4;

  // Curva logística realista de adopción de PC desde ~43% en 1993 hacia ~80% hacia 1997
  const structuralPc = 42.0 + 40.0 * (1 - Math.exp(-monthsSinceStart / 26.0));
  const targetPc = clamp(structuralPc + runBias + cyclicalWave, 14.0, 88.0);

  // Impulso estacional (campaña navideña oct-dic favorece ligeramente al PC en 1993+ y regalos)
  const holidayBias = params.month === 11 || params.month === 12 ? 0.45 : 0;
  const randomShock = (seededUnit(params.marketSeed, monthsSinceStart * 17 + params.month) - 0.48) * 1.9;

  // Inercia realista: el mercado no salta 10% en un día, converge suavemente hacia el equilibrio
  const pull = (targetPc - params.currentShares.pc_dos) * 0.16;
  const nextPcRaw = params.currentShares.pc_dos + pull + holidayBias + randomShock;
  const nextShares = normalizePlatformShares(nextPcRaw);

  const deltaPc = roundTenth(nextShares.pc_dos - params.currentShares.pc_dos);
  const deltaGob = roundTenth(-deltaPc);

  // Detectar cruce histórico de liderazgo (>50%)
  let marketNews: IndustryNewsItem | null = null;
  if (params.currentShares.pc_dos <= 50.0 && nextShares.pc_dos > 50.0) {
    marketNews = {
      id: `market_lead_pc_${params.year}_${params.month}`,
      year: params.year,
      month: params.month,
      day: params.day,
      title: '¡Sorpasso en tiendas! PC-DOS 386 supera a Gobodore 64',
      body: `Con un ${nextShares.pc_dos.toFixed(1)}% de cuota de mercado, los compatibles PC pasan a liderar la venta de software frente al Gobodore 64 (${nextShares.gobodore_64.toFixed(1)}%).`,
      kind: 'market',
    };
  } else if (params.currentShares.gobodore_64 <= 50.0 && nextShares.gobodore_64 > 50.0) {
    marketNews = {
      id: `market_lead_gob_${params.year}_${params.month}`,
      year: params.year,
      month: params.month,
      day: params.day,
      title: 'Gobodore 64 recupera el liderato doméstico',
      body: `Gracias a sus precios accesibles y lanzamientos recientes, Gobodore 64 vuelve a superar el 50% (${nextShares.gobodore_64.toFixed(1)}%).`,
      kind: 'market',
    };
  }

  const nextHistory = [
    ...params.history,
    {
      year: params.year,
      month: params.month,
      pc_dos: nextShares.pc_dos,
      gobodore_64: nextShares.gobodore_64,
    },
  ].slice(-36);

  return {
    platformShares: nextShares,
    platformShareDelta: {
      pc_dos: deltaPc,
      gobodore_64: deltaGob,
    },
    platformShareHistory: nextHistory,
    marketNews,
  };
}

/**
 * Aplica el empuje realista de un lanzamiento relevante (competidor, hito histórico o éxito del jugador)
 * sobre la cuota actual de su plataforma.
 */
export function applyReleasePlatformShock(params: {
  currentShares: Record<PlatformId, number>;
  currentDelta: Record<PlatformId, number>;
  platform: PlatformId;
  score: number;
  isHistoricHit?: boolean;
  isPlayerHit?: boolean;
}): {
  platformShares: Record<PlatformId, number>;
  platformShareDelta: Record<PlatformId, number>;
} {
  let boost = 0;
  if (params.isHistoricHit) {
    boost = 1.6 + Math.max(0, params.score - 8.5) * 0.8;
  } else if (params.isPlayerHit && params.score >= 7.5) {
    boost = 0.35 + (params.score - 7.5) * 0.35;
  } else if (params.score >= 7.8) {
    boost = 0.25 + (params.score - 7.8) * 0.25;
  }

  if (boost <= 0) {
    return {
      platformShares: params.currentShares,
      platformShareDelta: params.currentDelta,
    };
  }

  const signedPcShift = params.platform === 'pc_dos' ? boost : -boost;
  const nextShares = normalizePlatformShares(params.currentShares.pc_dos + signedPcShift);
  const actualPcShift = roundTenth(nextShares.pc_dos - params.currentShares.pc_dos);

  return {
    platformShares: nextShares,
    platformShareDelta: {
      pc_dos: roundTenth((params.currentDelta.pc_dos ?? 0) + actualPcShift),
      gobodore_64: roundTenth((params.currentDelta.gobodore_64 ?? 0) - actualPcShift),
    },
  };
}
