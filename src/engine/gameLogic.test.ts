/**
 * Pruebas unitarias de la lógica pura del simulador (`gameLogic.ts` y `competitors.ts`):
 * - Reparto de puntos de habilidad al crear personaje.
 * - Fases independientes de semanas con duración según alcance (Indie/Pequeño), motor, módulos y Velocidad.
 * - Calendario real (días, fecha, mes, año) y alquiler mensual.
 * - Barra diaria de ventas y liquidación semanal cada 7 días.
 * - Eventos históricos y lanzamientos de estudios competidores.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adjustSkillStat,
  advanceCalendarDay,
  advanceIdleDays,
  applyStageConfig,
  createDefaultStagePercents,
  createNewSaveGame,
  downloadEngine,
  finalizeGameRelease,
  formatCalendarDate,
  getRemainingSkillPoints,
  getStageTechSummary,
  rebalanceStagePercents,
  startNewProject,
  takeShortRest,
  tickRealTimeDevelopment,
} from './gameLogic';
import { evaluateDailyCompetitors } from './competitors';
import { INITIAL_SKILL_POINTS, SPECIALTIES } from '../types/game';
import type { EvaluateGameOutput } from './luaVm';

const baseSave = () =>
  createNewSaveGame({
    studioName: 'BitGaraje',
    developerName: 'Lucía',
    specialty: 'coder',
    appearance: {
      skin: 1,
      hairStyle: 0,
      hairColor: 1,
      shirtStyle: 0,
      shirtColor: 0,
      pantsColor: 0,
      accessory: 1,
    },
  });

const mockDailySales = () => ({ units: 10, revenue: 120, stillActive: true });

test('rebalanceStagePercents mantiene exactamente 100% dentro de cada fase', () => {
  const def = createDefaultStagePercents();
  const next = rebalanceStagePercents(def, 1, 'motor', 55);
  assert.equal(next.motor + next.jugabilidad + next.narrativa, 100);
  assert.equal(next.motor, 55);

  const next2 = rebalanceStagePercents(def, 2, 'diseno_mundo', 60);
  assert.equal(next2.diseno_mundo + next2.ia + next2.sonido, 100);
});

test('reparto de puntos de habilidad respeta el presupuesto inicial y mínimos por especialidad', () => {
  let skills = { ...SPECIALTIES.coder.skills };
  assert.equal(getRemainingSkillPoints('coder', skills), INITIAL_SKILL_POINTS);

  skills = adjustSkillStat('coder', skills, 'speed', 1);
  skills = adjustSkillStat('coder', skills, 'bugFixing', 1);
  assert.equal(getRemainingSkillPoints('coder', skills), INITIAL_SKILL_POINTS - 2);
  assert.equal(skills.speed, SPECIALTIES.coder.skills.speed + 1);

  // No permite bajar del mínimo base de la especialidad
  const clamped = adjustSkillStat('coder', skills, 'design', -1);
  assert.equal(clamped.design, SPECIALTIES.coder.skills.design);
});

test('startNewProject distingue entre Indie y Pequeño y no depende de semanas fijas', () => {
  const save = baseSave();
  const indie = startNewProject(save, {
    title: 'Estrella 64',
    scope: 'indie',
    platform: 'gobodore_64',
    genre: 'accion',
    theme: 'scifi',
  });
  assert.equal(indie.error, undefined);
  assert.equal(indie.nextState.activeProject?.scope, 'indie');
  assert.equal(indie.nextState.activeProject?.pendingStage, 1);

  const small = startNewProject(save, {
    title: 'Estrella XL',
    scope: 'small',
    platform: 'gobodore_64',
    genre: 'accion',
    theme: 'scifi',
  });
  assert.equal(small.error, undefined);
  assert.ok((small.nextState.cash ?? 0) < (indie.nextState.cash ?? 0));
});

test('Velocidad acelera las fases mientras que mayor complejidad (Pequeño + módulos) las alarga', () => {
  const indieFast = getStageTechSummary('nucleo_garaje', [], 'indie', 7);
  const indieSlow = getStageTechSummary('nucleo_garaje', [], 'indie', 1);
  const smallHeavy = getStageTechSummary(
    'questscript_93',
    ['save_disk', 'branching_dialog'],
    'small',
    1,
  );

  assert.ok(indieFast.estimatedDays < indieSlow.estimatedDays);
  assert.ok(smallHeavy.estimatedDays > indieSlow.estimatedDays);
});

test('calendario real avanza días, meses y años correctamente y cobra alquiler al cambiar de mes', () => {
  assert.equal(formatCalendarDate(1993, 3, 1, 1), 'Lun 01 Mar 1993');
  const endMar = advanceCalendarDay(1993, 3, 31, 31);
  assert.equal(endMar.month, 4);
  assert.equal(endMar.day, 1);
  assert.equal(endMar.isMonthEnd, true);

  const feb1996 = advanceCalendarDay(1996, 2, 28, 100);
  assert.equal(feb1996.month, 2);
  assert.equal(feb1996.day, 29);
  assert.equal(feb1996.isMonthEnd, false);
});

test('ventas acumulan barra diaria y pagan dinero semanalmente cada 7 días sin pago instantáneo', () => {
  let state = baseSave();
  const started = startNewProject(state, {
    title: 'Bit Diario',
    scope: 'indie',
    platform: 'gobodore_64',
    genre: 'accion',
    theme: 'scifi',
  }).nextState;

  const evalMock: EvaluateGameOutput = {
    averageScore: 8.2,
    reviews: [],
    hardwareWarning: null,
    synergyLabel: 'Sinergia brillante',
    dailyPotentialUnits: 12,
    maxMarketDays: 90,
    pricePerCopy: 12,
    fanGain: 300,
  };

  const relRes = finalizeGameRelease(started, evalMock);
  state = relRes.nextState;
  const cashAtLaunch = state.cash;
  assert.equal(relRes.released.revenue, 0);
  assert.equal(relRes.released.unitsSold, 0);
  assert.equal(relRes.released.salesCycleDay, 0);

  // Avanzamos 6 días: sube la barra diaria pero aún no liquida
  const sixDays = advanceIdleDays(state, 6, mockDailySales);
  assert.equal(sixDays.weeklyPayoutTotal, 0);
  assert.equal(sixDays.nextState.cash, cashAtLaunch);
  assert.equal(sixDays.nextState.releasedGames[0].salesCycleDay, 6);
  assert.equal(sixDays.nextState.releasedGames[0].pendingWeeklyRevenue, 720);

  // Día 7: liquida los 7 días acumulados y reinicia la barra semanal
  const daySeven = advanceIdleDays(sixDays.nextState, 1, mockDailySales);
  assert.equal(daySeven.weeklyPayoutTotal, 840);
  assert.equal(daySeven.nextState.cash, cashAtLaunch + 840);
  assert.equal(daySeven.nextState.releasedGames[0].salesCycleDay, 0);
  assert.equal(daySeven.nextState.releasedGames[0].weeklyStats.length, 1);
});

test('competencia dispara eventos históricos en su fecha real', () => {
  const res = evaluateDailyCompetitors({
    year: 1993,
    month: 12,
    day: 10,
    totalDays: 285,
    triggeredHistoricIds: [],
  });
  assert.ok(res.newReleases.some((r) => r.isHistoricHit && r.title === 'Asalto en Marte 3D'));
  assert.equal(res.boostedGenre, 'accion');
});

test('takeShortRest recupera energía y avanza 1 día real del calendario', () => {
  const save = { ...baseSave(), energy: 25 };
  const r1 = takeShortRest(save, mockDailySales);
  assert.equal(r1.nextState.energy, 63);
  assert.equal(r1.daysAdvanced, 1);
  assert.equal(r1.nextState.day, 2);
});

test('downloadEngine y desarrollo en tiempo real avanzan Fase 1 -> Fase 2 -> Fase 3 -> QA', () => {
  const save = downloadEngine(baseSave(), 'sidcore_64').nextState;
  const started = startNewProject(save, {
    title: 'Núcleo 93',
    scope: 'indie',
    platform: 'gobodore_64',
    genre: 'accion',
    theme: 'scifi',
    engineId: 'sidcore_64',
  }).nextState;

  let cur = applyStageConfig(started, 1, createDefaultStagePercents(), ['save_password']);
  assert.equal(cur.activeProject?.pendingStage, null);

  for (let i = 0; i < 60; i += 1) {
    if (cur.activeProject?.pendingStage === 2) break;
    cur = tickRealTimeDevelopment(cur, 0.5, 4, true, mockDailySales).nextState;
  }
  assert.equal(cur.activeProject?.phase, 'STAGE_2');
  assert.equal(cur.activeProject?.pendingStage, 2);
  assert.ok((cur.activeProject?.techPoints ?? 0) > 4);
  assert.ok((cur.activeProject?.designPoints ?? 0) > 4);
});

test('cuota de mercado entre PC y Gobodore es distinta por partida y evoluciona de forma realista', () => {
  const runA = createNewSaveGame({
    studioName: 'Estudio A',
    developerName: 'Ana',
    specialty: 'coder',
    appearance: baseSave().appearance,
    marketSeed: 10101,
  });
  const runB = createNewSaveGame({
    studioName: 'Estudio B',
    developerName: 'Luis',
    specialty: 'designer',
    appearance: baseSave().appearance,
    marketSeed: 9876543,
  });

  // Suma exacta de 100.0% y variación inicial entre semillas
  assert.equal(
    Number((runA.platformShares.pc_dos + runA.platformShares.gobodore_64).toFixed(1)),
    100.0,
  );
  assert.notEqual(runA.platformShares.pc_dos, runB.platformShares.pc_dos);

  // Simulamos ~12 meses (365 días): PC debe ganar peso realista y registrar historial mensual
  const simA = advanceIdleDays({ ...runA, cash: 50000 }, 365, mockDailySales).nextState;
  const simB = advanceIdleDays({ ...runB, cash: 50000 }, 365, mockDailySales).nextState;

  assert.ok(simA.platformShareHistory.length >= 12);
  assert.equal(
    Number((simA.platformShares.pc_dos + simA.platformShares.gobodore_64).toFixed(1)),
    100.0,
  );
  assert.ok(simA.platformShares.pc_dos > runA.platformShares.pc_dos);
  assert.notEqual(simA.platformShares.pc_dos, simB.platformShares.pc_dos);
});

