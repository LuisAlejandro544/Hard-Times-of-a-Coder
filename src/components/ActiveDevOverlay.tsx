/**
 * Panel compacto de desarrollo en tiempo real frente a la PC.
 * Muestra la fecha real completa, progreso de la fase actual en días (sin semanas fijas),
 * el alcance (Indie/Pequeño), motor y módulos, Puntos de Tecnología y Diseño en vivo,
 * bugs, velocidad del jugador, descanso rápido y control de simulación (Pausa / 1x / 2x / 4x).
 */

import React from 'react';
import { BedDouble, Bug, Clock, Cpu, Flame, Layers, Rocket, UserCheck, Zap } from 'lucide-react';
import { formatCalendarDate, formatTimeOfDay } from '../engine/gameLogic';
import { ENGINES, GAME_SCOPES, GENRES, PLATFORMS, type ActiveProject } from '../types/game';

interface ActiveDevOverlayProps {
  project: ActiveProject;
  year: number;
  month: number;
  day: number;
  totalDays: number;
  dayMinutes: number;
  speedSkill: number;
  energy: number;
  simSpeed: number;
  onChangeSpeed: (speed: number) => void;
  onToggleCrunch: () => void;
  onRest: () => void;
  onStandUp: () => void;
  onPublish: () => void;
}

const PHASE_LABELS: Record<ActiveProject['phase'], string> = {
  STAGE_1: 'Fase 1/3 · Núcleo y Código',
  STAGE_2: 'Fase 2/3 · Mundo y Sistemas',
  STAGE_3: 'Fase 3/3 · Visual y Pulido',
  QA: 'Depuración QA · Arreglando errores',
  READY: 'Compilación final lista para publicar',
};

export const ActiveDevOverlay: React.FC<ActiveDevOverlayProps> = ({
  project,
  year,
  month,
  day,
  totalDays,
  dayMinutes,
  speedSkill,
  energy,
  simSpeed,
  onChangeSpeed,
  onToggleCrunch,
  onRest,
  onStandUp,
  onPublish,
}) => {
  const isReady = project.phase === 'READY';
  const engine = ENGINES[project.engineId] ?? ENGINES.nucleo_garaje;
  const scopeDef = GAME_SCOPES[project.scope] ?? GAME_SCOPES.indie;
  const progressValue =
    project.phase === 'QA'
      ? Math.max(10, Math.round(project.qaProgress))
      : project.phase === 'READY'
        ? 100
        : Math.round(project.stageProgress);

  return (
    <div
      data-testid="active-dev-overlay"
      className="pointer-events-auto fixed right-2 bottom-2 left-2 z-30 sm:right-3 sm:bottom-3 sm:left-auto sm:w-[345px] md:right-4 md:bottom-4 md:w-[420px]"
    >
      <div className="retro-panel p-2.5 text-[#eef1f7] sm:p-3.5 md:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="block truncate text-[10px] font-semibold text-teal-300 sm:text-[11px]">
              {scopeDef.name} · {PLATFORMS[project.platform].name} · {GENRES[project.genre].name} ·{' '}
              {engine.name}
            </span>
            <h3 className="font-pixel truncate text-sm font-bold text-white sm:text-lg">
              {project.title}
            </h3>
            <p className="truncate text-[11px] text-amber-300 sm:text-xs">
              {PHASE_LABELS[project.phase]}
              {project.selectedTechs.length > 0 && (
                <span className="text-slate-300">
                  {' '}
                  · {project.selectedTechs.length} mód.
                </span>
              )}
            </p>
          </div>

          <div className="shrink-0 text-right font-mono-num text-[11px] sm:text-xs">
            <span className="hidden items-center gap-1 text-slate-300 md:inline-flex">
              <Clock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              {formatCalendarDate(year, month, day, totalDays)} · {formatTimeOfDay(dayMinutes)}
            </span>
            <div className="flex items-center justify-end gap-2 md:mt-1 md:gap-3">
              <span className="inline-flex items-center gap-0.5 text-[10px] text-teal-300 sm:gap-1 sm:text-[11px]">
                <Zap className="h-3 w-3" aria-hidden="true" />
                Vel {speedSkill}
              </span>
              <span
                data-testid="dev-bugs-count"
                className={`flex items-center gap-1 font-bold ${
                  project.bugs > 3
                    ? 'text-red-400'
                    : project.bugs === 0
                      ? 'text-teal-300'
                      : 'text-amber-300'
                }`}
              >
                <Bug className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                {project.bugs} bugs
              </span>
            </div>
          </div>
        </div>

        {/* Contadores en vivo de Puntos de Diseño y Tecnología */}
        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:mt-3 sm:gap-2">
          <div className="retro-inset flex items-center justify-between px-2.5 py-1 sm:px-3 sm:py-2">
            <span className="flex items-center gap-1 text-[11px] text-slate-300 sm:gap-1.5 sm:text-xs">
              <Layers className="h-3 w-3 text-amber-400 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              Diseño
            </span>
            <span
              data-testid="dev-design-pts"
              className="font-mono-num text-xs font-bold text-amber-300 sm:text-sm"
            >
              +{Math.floor(project.designPoints)}
            </span>
          </div>
          <div className="retro-inset flex items-center justify-between px-2.5 py-1 sm:px-3 sm:py-2">
            <span className="flex items-center gap-1 text-[11px] text-slate-300 sm:gap-1.5 sm:text-xs">
              <Cpu className="h-3 w-3 text-teal-400 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              Tecnología
            </span>
            <span
              data-testid="dev-tech-pts"
              className="font-mono-num text-xs font-bold text-teal-300 sm:text-sm"
            >
              +{Math.floor(project.techPoints)}
            </span>
          </div>
        </div>

        {/* Barra de progreso por complejidad y días */}
        <div className="mt-2 sm:mt-3">
          <div className="flex justify-between text-[10px] text-slate-400 sm:text-[11px]">
            <span className="truncate">
              {project.phase === 'QA'
                ? `Corrigiendo bugs (Arreglados: ${project.fixedBugs})`
                : isReady
                  ? `Completado en ${project.daysSpent.toFixed(1)} días`
                  : `Progreso (${project.stageDaysElapsed.toFixed(1)} / ${project.stageEstimatedDays.toFixed(1)} d)`}
            </span>
            <span className="font-mono-num ml-2 shrink-0 text-slate-200">{progressValue}%</span>
          </div>
          <div className="retro-inset mt-1 h-2.5 w-full p-0.5 sm:h-3.5">
            <div
              className={`h-full transition-[width] duration-100 ${
                isReady ? 'bg-teal-400' : project.phase === 'QA' ? 'bg-amber-400' : 'bg-amber-500'
              }`}
              style={{ width: `${progressValue}%` }}
            />
          </div>
        </div>

        {energy <= 20 && !isReady && (
          <p className="mt-1.5 text-[10px] font-medium text-red-300 sm:mt-2 sm:text-[11px]">
            Energía crítica: el ritmo cae y aparecen más bugs. Pulsa Descansar.
          </p>
        )}

        {/* Controles de velocidad en tiempo real y acciones */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 sm:mt-4 sm:gap-2">
          {!isReady ? (
            <div className="flex items-center gap-0.5 border border-slate-700 bg-[#0c0e14] p-0.5 sm:gap-1 sm:p-1">
              {[
                { v: 0, label: 'Pausa' },
                { v: 1, label: '1x' },
                { v: 2, label: '2x' },
                { v: 4, label: '4x' },
              ].map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  data-testid={`btn-speed-${opt.v}`}
                  onClick={() => onChangeSpeed(opt.v)}
                  className={`px-2 py-1 text-[11px] font-bold whitespace-nowrap sm:px-2.5 sm:text-xs ${
                    simSpeed === opt.v
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              data-testid="btn-publicar-juego"
              onClick={onPublish}
              className="retro-btn-primary flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold whitespace-nowrap sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <Rocket className="h-4 w-4" aria-hidden="true" />
              Publicar juego ahora
            </button>
          )}

          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {!isReady && (
              <button
                type="button"
                data-testid="btn-descansar-pc"
                disabled={energy >= 100}
                onClick={onRest}
                className="retro-btn-secondary flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-teal-300 whitespace-nowrap disabled:opacity-45 sm:px-2.5 sm:py-1.5 sm:text-xs"
                title="Recuperar +38% de energía (avanza 1 día)"
              >
                <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
                Descansar
              </button>
            )}

            {!isReady && (
              <button
                type="button"
                onClick={onToggleCrunch}
                className={`flex items-center gap-1 px-2 py-1 text-[11px] font-semibold whitespace-nowrap sm:px-2.5 sm:py-1.5 sm:text-xs ${
                  project.crunchEnabled
                    ? 'border-2 border-red-400 bg-red-600 text-white'
                    : 'retro-btn-secondary'
                }`}
                title="Aumenta velocidad a costa de energía y bugs"
              >
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                Crunch
              </button>
            )}

            {project.phase === 'QA' && project.bugs > 0 && (
              <button
                type="button"
                onClick={onPublish}
                className="retro-btn-secondary px-2 py-1 text-[11px] font-semibold text-amber-300 whitespace-nowrap sm:px-2.5 sm:py-1.5 sm:text-xs"
              >
                Lanzar ({project.bugs})
              </button>
            )}

            <button
              type="button"
              onClick={onStandUp}
              className="retro-btn-secondary flex items-center gap-1 px-2 py-1 text-[11px] font-semibold whitespace-nowrap sm:gap-1.5 sm:px-2.5 sm:py-1.5 sm:text-xs"
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Levantarse
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
