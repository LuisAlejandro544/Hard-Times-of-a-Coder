/**
 * Pruebas unitarias directas sobre la máquina virtual Lua en WebAssembly (`TycoonLuaVm`).
 * Verifica determinismo, notas 1-10, restricciones de 64 KB, cálculo de permanencia
 * proporcional a la puntuación y simulación diaria de ventas.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TycoonLuaVm } from './luaVm';
import { SPECIALTIES } from '../types/game';

const baseSkills = () => ({ ...SPECIALTIES.coder.skills });

test('Lua WASM evalúa con notas altas un RPG de Fantasía bien equilibrado y sin bugs', async () => {
  const vm = new TycoonLuaVm();
  await vm.init();

  const res = vm.evaluateGame({
    genre: 'rpg',
    theme: 'fantasia',
    platform: 'pc_dos',
    scope: 'small',
    allocation: {
      motor: 1,
      jugabilidad: 2,
      narrativa: 2,
      diseno_mundo: 2,
      ia: 1,
      sonido: 1,
      graficos: 1,
      interfaz: 2,
      optimizacion: 0,
    },
    bugs: 0,
    skills: { ...baseSkills(), tech: 4, design: 4, art: 3, coding: 4 },
    fans: 500,
    repeatedCombo: false,
    crunchUsed: false,
  });

  assert.equal(res.reviews.length, 4);
  assert.ok(res.averageScore >= 8.0 && res.averageScore <= 10.0, `Nota esperada >= 8.0, fue ${res.averageScore}`);
  assert.equal(res.synergyLabel, 'Sinergia brillante');
  assert.ok(res.maxMarketDays >= 90);
  vm.close();
});

test('Lua WASM castiga la incompatibilidad y desbordamiento de 64 KB en Gobodore 64', async () => {
  const vm = new TycoonLuaVm();
  await vm.init();

  const badRes = vm.evaluateGame({
    genre: 'simulacion',
    theme: 'fantasia',
    platform: 'gobodore_64',
    scope: 'indie',
    allocation: {
      motor: 0,
      jugabilidad: 0,
      narrativa: 2,
      diseno_mundo: 2,
      ia: 0,
      sonido: 0,
      graficos: 2,
      interfaz: 0,
      optimizacion: 0,
    },
    bugs: 8,
    skills: baseSkills(),
    fans: 100,
    repeatedCombo: true,
    crunchUsed: true,
  });

  assert.ok(badRes.averageScore <= 3.5, `Nota esperada <= 3.5, fue ${badRes.averageScore}`);
  assert.ok(badRes.hardwareWarning && badRes.hardwareWarning.includes('64 KB'));
  assert.equal(badRes.synergyLabel, 'Mezcla incoherente');

  const repeatRes = vm.evaluateGame({
    genre: 'simulacion',
    theme: 'fantasia',
    platform: 'gobodore_64',
    scope: 'indie',
    allocation: {
      motor: 0,
      jugabilidad: 0,
      narrativa: 2,
      diseno_mundo: 2,
      ia: 0,
      sonido: 0,
      graficos: 2,
      interfaz: 0,
      optimizacion: 0,
    },
    bugs: 8,
    skills: baseSkills(),
    fans: 100,
    repeatedCombo: true,
    crunchUsed: true,
  });

  assert.equal(badRes.averageScore, repeatRes.averageScore);
  vm.close();
});

test('Lua WASM mantiene juegos bien puntuados más días en tiendas y simula ventas diarias', async () => {
  const vm = new TycoonLuaVm();
  await vm.init();

  const day1High = vm.simulateSalesDay(9.0, 1, 126, 25, 18, 1.0, 1.0);
  const day40High = vm.simulateSalesDay(9.0, 40, 126, 25, 18, 1.0, 1.0);
  const day40Low = vm.simulateSalesDay(3.2, 40, 24, 5, 18, 1.0, 1.0);

  assert.ok(day1High.units > 0 && day1High.revenue > 0);
  assert.equal(day40High.stillActive, true);
  assert.ok(day40High.units > 0);
  assert.equal(day40Low.stillActive, false);
  assert.equal(day40Low.units, 0);

  vm.close();
});

test('Lua WASM escala el potencial diario cuando cambia la cuota dinámica de plataforma', async () => {
  const vm = new TycoonLuaVm();
  await vm.init();

  const common = {
    genre: 'estrategia' as const,
    theme: 'scifi' as const,
    platform: 'pc_dos' as const,
    scope: 'small' as const,
    allocation: {
      motor: 1 as const,
      jugabilidad: 2 as const,
      narrativa: 0 as const,
      diseno_mundo: 1 as const,
      ia: 2 as const,
      sonido: 0 as const,
      graficos: 1 as const,
      interfaz: 2 as const,
      optimizacion: 1 as const,
    },
    bugs: 0,
    skills: { ...baseSkills(), tech: 4, design: 4, marketing: 4 },
    fans: 900,
    repeatedCombo: false,
    crunchUsed: false,
  };

  const lowShare = vm.evaluateGame({ ...common, platformSharePct: 30.0 });
  const highShare = vm.evaluateGame({ ...common, platformSharePct: 68.0 });

  assert.equal(lowShare.averageScore, highShare.averageScore);
  assert.ok(
    highShare.dailyPotentialUnits > lowShare.dailyPotentialUnits,
    `Esperado mayor potencial con 68% (${highShare.dailyPotentialUnits}) que con 30% (${lowShare.dailyPotentialUnits})`,
  );

  vm.close();
});

