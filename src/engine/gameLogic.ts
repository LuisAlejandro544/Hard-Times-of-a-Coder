/**
 * Lógica pura del ciclo en tiempo real de Hard Times of a Coder:
 * - Reparto de puntos de habilidad al crear personaje (Diseño, Tecnología, Programación, Velocidad, Arreglo de bugs, Arte, Marketing).
 * - Fases de desarrollo desacopladas de semanas fijas: duración dinámica según complejidad (alcance Indie/Pequeño, motor y módulos) y Velocidad.
 * - Reloj y calendario real en tiempo real (día de la semana, día del mes, mes y año).
 * - Cuota de mercado dinámica y variable en cada partida entre PC (MS-DOS 386) y Gobodore 64.
 * - Barra diaria de ventas y liquidación semanal cada 7 días, más eventos de competidores e hitos históricos.
 */

import {
  DISTRIBUTION_CHANNELS,
  ENGINES,
  GAME_SCOPES,
  INITIAL_SKILL_POINTS,
  MAX_SKILL_LEVEL,
  MONTH_NAMES,
  PLATFORMS,
  SPECIALTIES,
  STAGE_GROUPS,
  TECH_FEATURES,
  WEEKDAY_NAMES,
  type ActiveProject,
  type AllocationLevel,
  type CharacterAppearance,
  type CompetitorRelease,
  type DevelopmentAllocation,
  type DistributionChannelId,
  type EngineId,
  type GameScopeId,
  type GenreId,
  type IndustryNewsItem,
  type PlatformId,
  type ReleasedGame,
  type SaveGameState,
  type SkillKey,
  type SpecialtyId,
  type StagePercents,
  type StudioSkills,
  type TechFeatureId,
  type ThemeId,
} from '../types/game';
import { createInitialCompetitorFeed, evaluateDailyCompetitors } from './competitors';
import type { DailySalesOutput, EvaluateGameOutput } from './luaVm';
import {
  advanceMonthlyPlatformMarket,
  applyReleasePlatformShock,
  createInitialPlatformMarket,
  generateMarketSeed,
} from './marketShare';

export const MONTHLY_GARAGE_RENT = 340;
/** Duración en segundos reales de 1 día del calendario a velocidad 1x */
export const REAL_SECONDS_PER_DAY = 3.2;
/** Minutos laborales mostrados dentro de cada día (09:00 -> 21:00 = 720 min) */
export const MINUTES_PER_GAME_DAY = 720;
/** Días base de cada fase antes de aplicar alcance, motor, módulos y Velocidad */
export const BASE_STAGE_DAYS = 4.2;

export function createDefaultStagePercents(): StagePercents {
  return {
    motor: 35,
    jugabilidad: 45,
    narrativa: 20,
    diseno_mundo: 40,
    ia: 30,
    sonido: 30,
    graficos: 40,
    interfaz: 25,
    optimizacion: 35,
  };
}

export function percentToLevel(pct: number): AllocationLevel {
  if (pct < 25) return 0; // Menos
  if (pct <= 40) return 1; // Medio
  return 2; // Más
}

export function percentsToAllocation(p: StagePercents): DevelopmentAllocation {
  return {
    motor: percentToLevel(p.motor),
    jugabilidad: percentToLevel(p.jugabilidad),
    narrativa: percentToLevel(p.narrativa),
    diseno_mundo: percentToLevel(p.diseno_mundo),
    ia: percentToLevel(p.ia),
    sonido: percentToLevel(p.sonido),
    graficos: percentToLevel(p.graficos),
    interfaz: percentToLevel(p.interfaz),
    optimizacion: percentToLevel(p.optimizacion),
  };
}

export function getRemainingSkillPoints(specialty: SpecialtyId, skills: StudioSkills): number {
  const base = SPECIALTIES[specialty].skills;
  const spent = (Object.keys(base) as SkillKey[]).reduce(
    (acc, k) => acc + Math.max(0, skills[k] - base[k]),
    0,
  );
  return Math.max(0, INITIAL_SKILL_POINTS - spent);
}

export function adjustSkillStat(
  specialty: SpecialtyId,
  current: StudioSkills,
  key: SkillKey,
  delta: 1 | -1,
): StudioSkills {
  const base = SPECIALTIES[specialty].skills[key];
  const remaining = getRemainingSkillPoints(specialty, current);
  if (delta > 0) {
    if (remaining <= 0 || current[key] >= MAX_SKILL_LEVEL) return current;
    return { ...current, [key]: current[key] + 1 };
  }
  if (current[key] <= base) return current;
  return { ...current, [key]: current[key] - 1 };
}

/**
 * Ajusta el porcentaje de un pilar dentro de su fase (1, 2 o 3) manteniendo
 * exactamente 100% de suma entre los 3 pilares de esa fase.
 */
export function rebalanceStagePercents(
  current: StagePercents,
  stageNumber: 1 | 2 | 3,
  targetKey: keyof StagePercents,
  nextValue: number,
): StagePercents {
  const keys = STAGE_GROUPS[stageNumber - 1].items.map((it) => it.key);
  const clamped = Math.max(10, Math.min(80, Math.round(nextValue / 5) * 5));
  const others = keys.filter((k) => k !== targetKey);
  const remaining = 100 - clamped;

  const prevOtherSum = others.reduce((acc, k) => acc + current[k], 0);
  const next = { ...current, [targetKey]: clamped };

  if (prevOtherSum <= 0) {
    next[others[0]] = Math.floor(remaining / 2 / 5) * 5;
    next[others[1]] = remaining - next[others[0]];
  } else {
    let first = Math.round(((current[others[0]] / prevOtherSum) * remaining) / 5) * 5;
    first = Math.max(10, Math.min(remaining - 10, first));
    const second = remaining - first;
    next[others[0]] = first;
    next[others[1]] = second;
  }

  return next;
}

export function getDaysInMonth(year: number, month: number): number {
  if (month === 2) {
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return isLeap ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  return 31;
}

export function advanceCalendarDay(
  year: number,
  month: number,
  day: number,
  totalDays: number,
): { year: number; month: number; day: number; totalDays: number; isMonthEnd: boolean } {
  const maxDays = getDaysInMonth(year, month);
  if (day < maxDays) {
    return {
      year,
      month,
      day: day + 1,
      totalDays: totalDays + 1,
      isMonthEnd: false,
    };
  }
  if (month < 12) {
    return {
      year,
      month: month + 1,
      day: 1,
      totalDays: totalDays + 1,
      isMonthEnd: true,
    };
  }
  return {
    year: year + 1,
    month: 1,
    day: 1,
    totalDays: totalDays + 1,
    isMonthEnd: true,
  };
}

export function formatCalendarDate(
  year: number,
  month: number,
  day: number,
  totalDays: number,
): string {
  const weekday = WEEKDAY_NAMES[(Math.max(1, totalDays) - 1) % 7] ?? 'Lun';
  const mName = MONTH_NAMES[(month - 1) % 12] ?? 'Ene';
  const dd = String(day).padStart(2, '0');
  return `${weekday} ${dd} ${mName} ${year}`;
}

export function formatTimeOfDay(dayMinutes: number): string {
  const clamped = Math.max(0, Math.min(MINUTES_PER_GAME_DAY - 1, Math.floor(dayMinutes)));
  const totalMin = 9 * 60 + clamped; // 09:00 -> 20:59
  const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
  const mm = String(totalMin % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function createNewSaveGame(params: {
  studioName: string;
  developerName: string;
  specialty: SpecialtyId;
  skills?: StudioSkills;
  appearance: CharacterAppearance;
  marketSeed?: number;
}): SaveGameState {
  const spec = SPECIALTIES[params.specialty];
  const skills: StudioSkills = params.skills ? { ...params.skills } : { ...spec.skills };
  const marketSeed = params.marketSeed ?? generateMarketSeed();
  const initialMarket = createInitialPlatformMarket(marketSeed);
  const initialComp = createInitialCompetitorFeed(initialMarket.platformShares);

  return {
    version: 5,
    studioName: params.studioName.trim() || 'Estudio Garaje',
    developerName: params.developerName.trim() || 'Alex',
    specialty: params.specialty,
    appearance: { ...params.appearance },
    cash: 2400,
    fans: 120,
    energy: 100,
    year: 1993,
    month: 3,
    day: 1,
    dayMinutes: 0,
    totalDays: 1,
    ownedEngines: ['nucleo_garaje'],
    skills,
    activeProject: null,
    releasedGames: [],
    competitorReleases: initialComp.releases,
    newsFeed: initialComp.news,
    triggeredHistoricIds: [],
    trendingGenre: null,
    trendingDaysLeft: 0,
    marketSeed,
    platformShares: initialMarket.platformShares,
    platformShareDelta: initialMarket.platformShareDelta,
    platformShareHistory: initialMarket.platformShareHistory,
    lastNews: initialComp.news[0].body,
    playerX: 174,
    playerY: 148,
    playerDir: 1,
  };
}

/**
 * Descarga un motor de desarrollo desde la Red 93 en la PC del estudio.
 */
export function downloadEngine(
  state: SaveGameState,
  engineId: EngineId,
): { nextState: SaveGameState; error?: string } {
  const eng = ENGINES[engineId];
  if (!eng) {
    return { nextState: state, error: 'Motor no reconocido.' };
  }
  const owned = state.ownedEngines ?? ['nucleo_garaje'];
  if (owned.includes(engineId)) {
    return { nextState: state, error: 'Ya tienes este motor descargado en tu disco.' };
  }
  if (state.cash < eng.downloadCost) {
    return {
      nextState: state,
      error: `Necesitas $${eng.downloadCost} para descargar ${eng.name}.`,
    };
  }
  return {
    nextState: {
      ...state,
      cash: state.cash - eng.downloadCost,
      ownedEngines: [...owned, engineId],
    },
  };
}

/**
 * Calcula la complejidad, coste y días reales estimados de una fase
 * en función del alcance (Indie/Pequeño), motor, tecnologías y la estadística `Velocidad`.
 */
export function getStageTechSummary(
  engineId: EngineId,
  stageTechIds: TechFeatureId[],
  scope: GameScopeId = 'indie',
  speedSkill = 2,
): {
  cost: number;
  timeFactor: number;
  estimatedDays: number;
  techBonus: number;
  designBonus: number;
} {
  const eng = ENGINES[engineId] ?? ENGINES.nucleo_garaje;
  const scopeDef = GAME_SCOPES[scope] ?? GAME_SCOPES.indie;
  let cost = 0;
  let overhead = 0;
  let techBonus = 0;
  let designBonus = 0;

  for (const tid of stageTechIds) {
    if (!eng.supportedTechs.includes(tid)) continue;
    const feat = TECH_FEATURES[tid];
    if (!feat) continue;
    cost += feat.cost;
    overhead += feat.timeOverheadPct / 100;
    techBonus += feat.techBonus;
    designBonus += feat.designBonus;
  }

  const timeFactor = Number(((1 + overhead) / eng.speedMultiplier).toFixed(2));
  const speedMultiplier = 1 + Math.max(0, speedSkill - 1) * 0.11;
  const estimatedDays = Number(
    Math.max(1.6, (BASE_STAGE_DAYS * scopeDef.complexityMultiplier * timeFactor) / speedMultiplier).toFixed(1),
  );

  return {
    cost,
    timeFactor,
    estimatedDays,
    techBonus,
    designBonus,
  };
}

export function getProjectStartCost(platform: PlatformId, scope: GameScopeId): number {
  const base = PLATFORMS[platform].devCost;
  const mult = GAME_SCOPES[scope]?.costMultiplier ?? 1;
  return Math.round(base * mult);
}

/**
 * Inicia un proyecto con concepto, alcance (Indie/Pequeño), plataforma, género, tema y motor.
 * Deja pendiente la configuración de la Fase 1 (`pendingStage: 1`).
 */
export function startNewProject(
  state: SaveGameState,
  params: {
    title: string;
    scope?: GameScopeId;
    platform: PlatformId;
    genre: GenreId;
    theme: ThemeId;
    engineId?: EngineId;
    distributionChannel?: DistributionChannelId;
  },
): { nextState: SaveGameState; error?: string } {
  const title = params.title.trim();
  if (!title) {
    return { nextState: state, error: 'Escribe un título para tu juego.' };
  }
  const scope: GameScopeId = params.scope ?? 'indie';
  const engineId: EngineId = params.engineId ?? 'nucleo_garaje';
  const distributionChannel: DistributionChannelId = params.distributionChannel ?? 'disquete_tienda';
  const owned = state.ownedEngines ?? ['nucleo_garaje'];
  if (!owned.includes(engineId)) {
    return {
      nextState: state,
      error: 'Debes descargar este motor en el navegador de la PC antes de usarlo.',
    };
  }

  const cost = getProjectStartCost(params.platform, scope);
  if (state.cash - cost < -400) {
    return {
      nextState: state,
      error: 'Fondos insuficientes para licencias y producción inicial de este alcance.',
    };
  }

  const percents = createDefaultStagePercents();
  const baseSummary = getStageTechSummary(engineId, [], scope, state.skills.speed);
  const project: ActiveProject = {
    id: `proj_${Date.now()}_${state.totalDays}`,
    title,
    scope,
    platform: params.platform,
    genre: params.genre,
    theme: params.theme,
    engineId,
    distributionChannel,
    selectedTechs: [],
    stageTimeFactor: baseSummary.timeFactor,
    stageEstimatedDays: baseSummary.estimatedDays,
    stageDaysElapsed: 0,
    stageTechBonus: 0,
    stageDesignBonus: 0,
    percents,
    allocation: percentsToAllocation(percents),
    phase: 'STAGE_1',
    pendingStage: 1,
    stageProgress: 0,
    bugs: 0,
    fixedBugs: 0,
    qaProgress: 0,
    crunchEnabled: false,
    techPoints: 0,
    designPoints: 0,
    daysSpent: 0,
    devCostPaid: cost,
    techCostPaid: 0,
  };

  return {
    nextState: {
      ...state,
      cash: state.cash - cost,
      activeProject: project,
    },
  };
}

/**
 * Confirma porcentajes y módulos de la fase actual (1, 2 o 3).
 * Recalcula los días estimados de la fase según complejidad del motor, módulos y Velocidad.
 */
export function applyStageConfig(
  state: SaveGameState,
  stageNumber: 1 | 2 | 3,
  updatedPercents: StagePercents,
  stageTechIds: TechFeatureId[] = [],
): SaveGameState {
  const proj = state.activeProject;
  if (!proj) return state;

  const eng = ENGINES[proj.engineId] ?? ENGINES.nucleo_garaje;
  const validStageTechs = stageTechIds.filter((tid) => {
    const def = TECH_FEATURES[tid];
    return Boolean(def && def.stage === stageNumber && eng.supportedTechs.includes(tid));
  });

  const summary = getStageTechSummary(
    proj.engineId,
    validStageTechs,
    proj.scope,
    state.skills.speed,
  );
  const nextPhase =
    stageNumber === 1 ? 'STAGE_1' : stageNumber === 2 ? 'STAGE_2' : 'STAGE_3';
  const mergedTechs = Array.from(new Set([...proj.selectedTechs, ...validStageTechs]));

  return {
    ...state,
    cash: state.cash - summary.cost,
    activeProject: {
      ...proj,
      phase: nextPhase,
      pendingStage: null,
      percents: { ...updatedPercents },
      allocation: percentsToAllocation(updatedPercents),
      selectedTechs: mergedTechs,
      stageTimeFactor: summary.timeFactor,
      stageEstimatedDays: summary.estimatedDays,
      stageDaysElapsed: 0,
      stageTechBonus: summary.techBonus,
      stageDesignBonus: summary.designBonus,
      techCostPaid: proj.techCostPaid + summary.cost,
      stageProgress: 0,
    },
  };
}

export type DailySalesSimulatorFn = (
  score: number,
  daysOnMarket: number,
  maxMarketDays: number,
  dailyPotentialUnits: number,
  pricePerCopy: number,
  revenueShare: number,
  trendMult: number,
  marketMult?: number,
) => DailySalesOutput;

export interface DailyMarketAdvanceResult {
  nextState: SaveGameState;
  rentPaid: number;
  weeklyPayoutTotal: number;
  weeklyPayoutUnits: number;
  newCompetitorReleases: CompetitorRelease[];
  newNewsItems: IndustryNewsItem[];
  gameOver: boolean;
}

/**
 * Procesa el cierre de 1 día del calendario:
 * - Avanza día/mes/año y cobra el alquiler mensual cuando cambia el mes.
 * - Sube la barra diaria de ventas (`salesCycleDay` 1..7) de cada juego activo en el mercado.
 * - Cada 7 días liquida el dinero y unidades acumuladas al estudio y guarda la estadística semanal.
 * - Evalúa lanzamientos competidores e hitos históricos de esa fecha.
 */
export function processSingleDayRollover(
  state: SaveGameState,
  simulateDailySalesFn: DailySalesSimulatorFn,
): DailyMarketAdvanceResult {
  const cal = advanceCalendarDay(state.year, state.month, state.day, state.totalDays);
  const rentPaid = cal.isMonthEnd ? MONTHLY_GARAGE_RENT : 0;

  let trendingGenre = state.trendingGenre;
  let trendingDaysLeft = Math.max(0, (state.trendingDaysLeft ?? 0) - 1);
  if (trendingDaysLeft === 0) {
    trendingGenre = null;
  }

  // Competencia y noticias históricas del nuevo día
  const compResult = evaluateDailyCompetitors({
    year: cal.year,
    month: cal.month,
    day: cal.day,
    totalDays: cal.totalDays,
    triggeredHistoricIds: state.triggeredHistoricIds ?? [],
  });

  if (compResult.boostedGenre) {
    trendingGenre = compResult.boostedGenre;
    trendingDaysLeft = 90;
  }

  // Cuota de mercado dinámica: cambio mensual realista + impacto de estrenos competidores
  let nextPlatformShares = state.platformShares ?? { pc_dos: 42, gobodore_64: 58 };
  let nextPlatformDelta = state.platformShareDelta ?? { pc_dos: 0, gobodore_64: 0 };
  let nextShareHistory = state.platformShareHistory ?? [
    {
      year: state.year,
      month: state.month,
      pc_dos: nextPlatformShares.pc_dos,
      gobodore_64: nextPlatformShares.gobodore_64,
    },
  ];
  const marketNewsList: IndustryNewsItem[] = [];

  if (cal.isMonthEnd) {
    const monthly = advanceMonthlyPlatformMarket({
      marketSeed: state.marketSeed ?? 19930301,
      currentShares: nextPlatformShares,
      year: cal.year,
      month: cal.month,
      day: cal.day,
      history: nextShareHistory,
    });
    nextPlatformShares = monthly.platformShares;
    nextPlatformDelta = monthly.platformShareDelta;
    nextShareHistory = monthly.platformShareHistory;
    if (monthly.marketNews) {
      marketNewsList.push(monthly.marketNews);
    }
  }

  for (const rel of compResult.newReleases) {
    const shock = applyReleasePlatformShock({
      currentShares: nextPlatformShares,
      currentDelta: nextPlatformDelta,
      platform: rel.platform,
      score: rel.score,
      isHistoricHit: rel.isHistoricHit,
    });
    nextPlatformShares = shock.platformShares;
    nextPlatformDelta = shock.platformShareDelta;
  }

  let weeklyPayoutTotal = 0;
  let weeklyPayoutUnits = 0;
  const payoutNews: IndustryNewsItem[] = [];

  const updatedReleased: ReleasedGame[] = state.releasedGames.map((g) => {
    if (!g.activeOnMarket) return g;

    const nextMarketDay = g.daysOnMarket + 1;
    const platPrice = PLATFORMS[g.platform].pricePerCopy;
    const channel = DISTRIBUTION_CHANNELS[g.distributionChannel] ?? DISTRIBUTION_CHANNELS.disquete_tienda;
    const trendMult = trendingGenre === g.genre ? 1.18 : 1.0;
    const baseShare = PLATFORMS[g.platform].marketShare;
    const liveShare = nextPlatformShares[g.platform] ?? baseShare;
    const marketMult = Math.max(0.55, Math.min(1.65, liveShare / Math.max(1, baseShare)));

    const sim = simulateDailySalesFn(
      g.averageScore,
      nextMarketDay,
      g.maxMarketDays,
      g.dailyPotentialUnits,
      platPrice,
      channel.revenueShare,
      trendMult,
      marketMult,
    );

    const nextCycleDay = g.salesCycleDay + 1;
    const nextPendingUnits = g.pendingWeeklyUnits + sim.units;
    const nextPendingRev = g.pendingWeeklyRevenue + sim.revenue;

    // Liquidación semanal al completar la barra de 7 días o al salir de tiendas
    if (nextCycleDay >= 7 || !sim.stillActive) {
      weeklyPayoutTotal += nextPendingRev;
      weeklyPayoutUnits += nextPendingUnits;
      const nextWeekNum = g.weeklyStats.length + 1;
      const nextStats =
        nextPendingUnits > 0 || nextPendingRev > 0
          ? [...g.weeklyStats, { weekNumber: nextWeekNum, units: nextPendingUnits, revenue: nextPendingRev }]
          : g.weeklyStats;

      if (nextPendingRev > 0) {
        payoutNews.push({
          id: `payout_${g.id}_${nextWeekNum}_${cal.totalDays}`,
          year: cal.year,
          month: cal.month,
          day: cal.day,
          title: `Liquidación semanal · ${g.title}`,
          body: `Se vendieron ${nextPendingUnits.toLocaleString('es-ES')} copias esta semana (+$${nextPendingRev.toLocaleString('es-ES')}).`,
          kind: 'payout',
        });
      }

      return {
        ...g,
        daysOnMarket: nextMarketDay,
        lastDailyUnits: sim.units,
        salesCycleDay: 0,
        pendingWeeklyUnits: 0,
        pendingWeeklyRevenue: 0,
        unitsSold: g.unitsSold + nextPendingUnits,
        revenue: g.revenue + nextPendingRev,
        activeOnMarket: sim.stillActive,
        weeklyStats: nextStats,
      };
    }

    return {
      ...g,
      daysOnMarket: nextMarketDay,
      lastDailyUnits: sim.units,
      salesCycleDay: nextCycleDay,
      pendingWeeklyUnits: nextPendingUnits,
      pendingWeeklyRevenue: nextPendingRev,
      activeOnMarket: sim.stillActive,
    };
  });

  const nextCash = state.cash + weeklyPayoutTotal - rentPaid;
  const combinedNews = [
    ...compResult.newNews,
    ...marketNewsList,
    ...payoutNews,
    ...(state.newsFeed ?? []),
  ].slice(0, 30);

  const nextLastNews =
    compResult.newNews[0]?.body ??
    marketNewsList[0]?.body ??
    (cal.isMonthEnd
      ? `Inicio de ${MONTH_NAMES[(cal.month - 1) % 12]} ${cal.year}: alquiler de $${MONTHLY_GARAGE_RENT} liquidado.`
      : state.lastNews);

  return {
    nextState: {
      ...state,
      cash: nextCash,
      year: cal.year,
      month: cal.month,
      day: cal.day,
      totalDays: cal.totalDays,
      releasedGames: updatedReleased,
      competitorReleases: [...compResult.newReleases, ...(state.competitorReleases ?? [])].slice(0, 40),
      newsFeed: combinedNews,
      triggeredHistoricIds: [
        ...(state.triggeredHistoricIds ?? []),
        ...compResult.newlyTriggeredIds,
      ],
      trendingGenre,
      trendingDaysLeft,
      marketSeed: state.marketSeed ?? 19930301,
      platformShares: nextPlatformShares,
      platformShareDelta: nextPlatformDelta,
      platformShareHistory: nextShareHistory,
      lastNews: nextLastNews,
    },
    rentPaid,
    weeklyPayoutTotal,
    weeklyPayoutUnits,
    newCompetitorReleases: compResult.newReleases,
    newNewsItems: [...compResult.newNews, ...marketNewsList, ...payoutNews],
    gameOver: nextCash < -500,
  };
}

export interface RealTimeTickResult {
  nextState: SaveGameState;
  daysAdvanced: number;
  rentPaid: number;
  weeklyPayoutTotal: number;
  weeklyPayoutUnits: number;
  techDelta: number;
  designDelta: number;
  bugDelta: number;
  bugFixedDelta: number;
  stageJustFinished: boolean;
  newCompetitorReleases: CompetitorRelease[];
  gameOver: boolean;
}

/**
 * Avanza la simulación continua en tiempo real:
 * - El calendario real (días, fecha, mes, año), ventas diarias y competencia avanzan continuamente.
 * - Si el jugador está trabajando en la PC (`isWorkingAtPc`) con una fase activa (`pendingStage === null`),
 *   avanza el progreso de la fase según complejidad y `Velocidad`, genera Puntos de Diseño/Tecnología y depura bugs en QA.
 */
export function tickRealTimeDevelopment(
  state: SaveGameState,
  dtSeconds: number,
  speedMultiplier: number,
  isWorkingAtPc: boolean,
  simulateDailySalesFn: DailySalesSimulatorFn,
): RealTimeTickResult {
  if (speedMultiplier <= 0 || dtSeconds <= 0) {
    return {
      nextState: state,
      daysAdvanced: 0,
      rentPaid: 0,
      weeklyPayoutTotal: 0,
      weeklyPayoutUnits: 0,
      techDelta: 0,
      designDelta: 0,
      bugDelta: 0,
      bugFixedDelta: 0,
      stageJustFinished: false,
      newCompetitorReleases: [],
      gameOver: false,
    };
  }

  const gameDaysDelta = (dtSeconds * speedMultiplier) / REAL_SECONDS_PER_DAY;
  let workingState = state;
  let nextEnergy = state.energy;
  let techDelta = 0;
  let designDelta = 0;
  let bugDelta = 0;
  let bugFixedDelta = 0;
  let stageJustFinished = false;

  // 1. Progreso del proyecto activo (solo cuando el jugador está sentado en la PC con fase activa)
  const proj = state.activeProject;
  if (isWorkingAtPc && proj && proj.pendingStage === null && proj.phase !== 'READY') {
    const crunch = proj.crunchEnabled;
    const exhaustedFactor = state.energy < 20 ? 0.55 : 1.0;
    const workRate = (crunch ? 1.32 : 1.0) * exhaustedFactor;
    const effectiveDays = gameDaysDelta * workRate;

    const nextProj: ActiveProject = { ...proj };
    nextProj.daysSpent = Number((nextProj.daysSpent + gameDaysDelta).toFixed(2));
    nextEnergy = Math.max(0, state.energy - (crunch ? 5.2 : 2.6) * gameDaysDelta);

    if (nextProj.phase === 'QA') {
      const qaSpeed =
        28 +
        state.skills.bugFixing * 14 +
        state.skills.coding * 5 +
        nextProj.allocation.optimizacion * 10;
      const curQa = nextProj.qaProgress + qaSpeed * effectiveDays;
      const fixedNow = Math.min(nextProj.bugs, Math.floor(curQa / 100));
      nextProj.qaProgress = curQa % 100;
      nextProj.bugs -= fixedNow;
      nextProj.fixedBugs += fixedNow;
      bugFixedDelta = fixedNow;

      if (nextProj.bugs <= 0) {
        nextProj.bugs = 0;
        nextProj.phase = 'READY';
        stageJustFinished = true;
      }
    } else {
      const prevProg = nextProj.stageProgress;
      const estDays = Math.max(1.4, nextProj.stageEstimatedDays || BASE_STAGE_DAYS);
      const deltaProg = (effectiveDays / estDays) * 100;
      const newProg = Math.min(100, prevProg + deltaProg);
      nextProj.stageProgress = newProg;
      nextProj.stageDaysElapsed = Number(((newProg / 100) * estDays).toFixed(2));

      const p = nextProj.percents;
      let techWeight = 0.5;
      let designWeight = 0.5;
      if (nextProj.phase === 'STAGE_1') {
        techWeight = (p.motor * 1.15 + p.jugabilidad * 0.25) / 100;
        designWeight = (p.jugabilidad * 0.85 + p.narrativa * 1.1) / 100;
      } else if (nextProj.phase === 'STAGE_2') {
        techWeight = (p.ia * 1.1 + p.sonido * 0.45) / 100;
        designWeight = (p.diseno_mundo * 1.1 + p.sonido * 0.65) / 100;
      } else {
        techWeight = (p.optimizacion * 1.15 + p.graficos * 0.25) / 100;
        designWeight = (p.graficos * 0.85 + p.interfaz * 1.0) / 100;
      }

      const scopePtsMult = GAME_SCOPES[nextProj.scope]?.pointsMultiplier ?? 1;
      const techSkillMult = 1 + state.skills.tech * 0.13 + state.skills.coding * 0.05;
      const designSkillMult = 1 + state.skills.design * 0.13 + state.skills.art * 0.06;

      const stageFrac = (newProg - prevProg) / 100;
      const prevTech = Math.floor(nextProj.techPoints);
      const prevDesign = Math.floor(nextProj.designPoints);
      nextProj.techPoints +=
        stageFrac *
        ((10 + techWeight * 14) * techSkillMult * scopePtsMult + (nextProj.stageTechBonus || 0));
      nextProj.designPoints +=
        stageFrac *
        ((10 + designWeight * 14) * designSkillMult * scopePtsMult +
          (nextProj.stageDesignBonus || 0));
      techDelta = Math.floor(nextProj.techPoints) - prevTech;
      designDelta = Math.floor(nextProj.designPoints) - prevDesign;

      const scopeBugMult = GAME_SCOPES[nextProj.scope]?.bugRateMultiplier ?? 1;
      const thresholds = [25, 55, 85];
      for (const th of thresholds) {
        if (prevProg < th && newProg >= th) {
          const optMitigation = nextProj.allocation.optimizacion === 2 ? 0 : 1;
          const crunchBug = crunch ? 1 : 0;
          const tiredBug = state.energy < 25 ? 1 : 0;
          const codingSave = state.skills.coding >= 4 ? 1 : 0;
          const rawAdded = Math.max(0, optMitigation + crunchBug + tiredBug - codingSave);
          const added = Math.round(rawAdded * scopeBugMult);
          nextProj.bugs += added;
          bugDelta += added;
        }
      }

      if (newProg >= 100) {
        stageJustFinished = true;
        if (nextProj.phase === 'STAGE_1') {
          nextProj.phase = 'STAGE_2';
          nextProj.pendingStage = 2;
          nextProj.stageProgress = 0;
        } else if (nextProj.phase === 'STAGE_2') {
          nextProj.phase = 'STAGE_3';
          nextProj.pendingStage = 3;
          nextProj.stageProgress = 0;
        } else {
          nextProj.phase = nextProj.bugs > 0 ? 'QA' : 'READY';
          nextProj.pendingStage = null;
          nextProj.stageProgress = 0;
        }
      }
    }

    workingState = {
      ...workingState,
      energy: nextEnergy,
      activeProject: nextProj,
    };
  }

  // 2. Reloj de día en tiempo real y cierre de días completos
  let nextDayMinutes = workingState.dayMinutes + gameDaysDelta * MINUTES_PER_GAME_DAY;
  let daysAdvanced = 0;
  let rentPaid = 0;
  let weeklyPayoutTotal = 0;
  let weeklyPayoutUnits = 0;
  const newCompetitorReleases: CompetitorRelease[] = [];
  let gameOver = false;

  while (nextDayMinutes >= MINUTES_PER_GAME_DAY) {
    nextDayMinutes -= MINUTES_PER_GAME_DAY;
    daysAdvanced += 1;
    const dayRes = processSingleDayRollover(workingState, simulateDailySalesFn);
    workingState = dayRes.nextState;
    rentPaid += dayRes.rentPaid;
    weeklyPayoutTotal += dayRes.weeklyPayoutTotal;
    weeklyPayoutUnits += dayRes.weeklyPayoutUnits;
    newCompetitorReleases.push(...dayRes.newCompetitorReleases);
    if (dayRes.gameOver) {
      gameOver = true;
    }
  }

  return {
    nextState: {
      ...workingState,
      dayMinutes: nextDayMinutes,
    },
    daysAdvanced,
    rentPaid,
    weeklyPayoutTotal,
    weeklyPayoutUnits,
    techDelta,
    designDelta,
    bugDelta,
    bugFixedDelta,
    stageJustFinished,
    newCompetitorReleases,
    gameOver,
  };
}

/**
 * Descanso corto o siesta rápida (desde la PC o el Sofá):
 * Recupera +38% de energía y avanza 1 día real del calendario (procesando barra diaria/competencia).
 */
export function takeShortRest(
  state: SaveGameState,
  simulateDailySalesFn: DailySalesSimulatorFn,
): {
  nextState: SaveGameState;
  daysAdvanced: number;
  rentPaid: number;
  weeklyPayoutTotal: number;
  weeklyPayoutUnits: number;
  gameOver: boolean;
  error?: string;
} {
  if (state.energy >= 100) {
    return {
      nextState: state,
      daysAdvanced: 0,
      rentPaid: 0,
      weeklyPayoutTotal: 0,
      weeklyPayoutUnits: 0,
      gameOver: false,
      error: 'Tu energía ya está al 100%.',
    };
  }

  const dayRes = processSingleDayRollover(state, simulateDailySalesFn);
  return {
    nextState: {
      ...dayRes.nextState,
      energy: Math.min(100, state.energy + 38),
      dayMinutes: 0,
    },
    daysAdvanced: 1,
    rentPaid: dayRes.rentPaid,
    weeklyPayoutTotal: dayRes.weeklyPayoutTotal,
    weeklyPayoutUnits: dayRes.weeklyPayoutUnits,
    gameOver: dayRes.gameOver,
  };
}

/**
 * Descanso largo en el sofá (3 días para recuperar +75% energía y avanzar ventas/competencia).
 */
export function advanceIdleDays(
  state: SaveGameState,
  daysCount: number,
  simulateDailySalesFn: DailySalesSimulatorFn,
): {
  nextState: SaveGameState;
  rentPaid: number;
  weeklyPayoutTotal: number;
  weeklyPayoutUnits: number;
  gameOver: boolean;
} {
  let cur = state;
  let rentPaid = 0;
  let weeklyPayoutTotal = 0;
  let weeklyPayoutUnits = 0;
  let gameOver = false;

  for (let i = 0; i < daysCount; i += 1) {
    const res = processSingleDayRollover(cur, simulateDailySalesFn);
    cur = res.nextState;
    rentPaid += res.rentPaid;
    weeklyPayoutTotal += res.weeklyPayoutTotal;
    weeklyPayoutUnits += res.weeklyPayoutUnits;
    if (res.gameOver) gameOver = true;
  }

  return {
    nextState: {
      ...cur,
      energy: Math.min(100, state.energy + 75),
      dayMinutes: 0,
    },
    rentPaid,
    weeklyPayoutTotal,
    weeklyPayoutUnits,
    gameOver,
  };
}

export function finalizeGameRelease(
  state: SaveGameState,
  evaluation: EvaluateGameOutput,
): { nextState: SaveGameState; released: ReleasedGame } {
  const project = state.activeProject;
  if (!project) {
    throw new Error('No hay proyecto activo para lanzar.');
  }

  const finalTech = Math.round(project.techPoints);
  const finalDesign = Math.round(project.designPoints);

  // El juego sale al mercado sin dinero instantáneo: se cobra cada 7 días conforme sube la barra diaria.
  const released: ReleasedGame = {
    id: project.id,
    title: project.title,
    scope: project.scope,
    platform: project.platform,
    genre: project.genre,
    theme: project.theme,
    engineId: project.engineId,
    distributionChannel: project.distributionChannel,
    selectedTechs: [...project.selectedTechs],
    allocation: { ...project.allocation },
    percents: { ...project.percents },
    releaseYear: state.year,
    releaseMonth: state.month,
    releaseDay: state.day,
    averageScore: evaluation.averageScore,
    reviews: evaluation.reviews,
    hardwareWarning: evaluation.hardwareWarning,
    synergyLabel: evaluation.synergyLabel,
    techPoints: finalTech,
    designPoints: finalDesign,
    unitsSold: 0,
    revenue: 0,
    devCost: project.devCostPaid + project.techCostPaid,
    bugsLeft: project.bugs,
    daysOnMarket: 0,
    maxMarketDays: evaluation.maxMarketDays,
    dailyPotentialUnits: evaluation.dailyPotentialUnits,
    lastDailyUnits: 0,
    salesCycleDay: 0,
    pendingWeeklyUnits: 0,
    pendingWeeklyRevenue: 0,
    activeOnMarket: true,
    weeklyStats: [],
  };

  const nextSkills: StudioSkills = {
    design: Math.min(
      MAX_SKILL_LEVEL,
      state.skills.design +
        (project.allocation.jugabilidad === 2 || project.allocation.diseno_mundo === 2 ? 1 : 0),
    ),
    tech: Math.min(
      MAX_SKILL_LEVEL,
      state.skills.tech + (project.allocation.motor === 2 ? 1 : 0),
    ),
    coding: Math.min(
      MAX_SKILL_LEVEL,
      state.skills.coding + (project.allocation.optimizacion === 2 ? 1 : 0),
    ),
    speed: Math.min(
      MAX_SKILL_LEVEL,
      state.skills.speed + (project.scope === 'small' ? 1 : 0),
    ),
    bugFixing: Math.min(
      MAX_SKILL_LEVEL,
      state.skills.bugFixing + (project.fixedBugs >= 2 ? 1 : 0),
    ),
    art: Math.min(
      MAX_SKILL_LEVEL,
      state.skills.art + (project.allocation.graficos === 2 || project.allocation.sonido === 2 ? 1 : 0),
    ),
    marketing: Math.min(
      MAX_SKILL_LEVEL,
      state.skills.marketing + (evaluation.averageScore >= 7.5 ? 1 : 0),
    ),
  };

  const shock = applyReleasePlatformShock({
    currentShares: state.platformShares ?? { pc_dos: 42, gobodore_64: 58 },
    currentDelta: state.platformShareDelta ?? { pc_dos: 0, gobodore_64: 0 },
    platform: project.platform,
    score: evaluation.averageScore,
    isPlayerHit: true,
  });

  return {
    released,
    nextState: {
      ...state,
      fans: Math.max(0, state.fans + evaluation.fanGain),
      skills: nextSkills,
      platformShares: shock.platformShares,
      platformShareDelta: shock.platformShareDelta,
      activeProject: null,
      releasedGames: [released, ...state.releasedGames],
    },
  };
}
