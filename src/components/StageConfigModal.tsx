/**
 * Modal de asignación de porcentajes por fase (Fase 1, Fase 2 y Fase 3)
 * y selección de tecnologías compatibles con el motor descargado.
 * Las fases ya no dependen de semanas fijas: la duración en días depende del
 * alcance (Indie vs Pequeño), complejidad del motor, módulos añadidos y la Velocidad del jugador.
 */

import React, { useMemo, useState } from 'react';
import { AlertTriangle, Clock, Cpu, Layers, Lock, Play } from 'lucide-react';
import { getStageTechSummary, percentToLevel, rebalanceStagePercents } from '../engine/gameLogic';
import {
  ENGINES,
  GAME_SCOPES,
  GENRES,
  PLATFORMS,
  STAGE_GROUPS,
  TECH_FEATURES,
  type ActiveProject,
  type StagePercents,
  type TechFeatureId,
} from '../types/game';

interface StageConfigModalProps {
  project: ActiveProject;
  stageNumber: 1 | 2 | 3;
  speedSkill: number;
  cash: number;
  onConfirmStage: (percents: StagePercents, stageTechs: TechFeatureId[]) => void;
}

const LEVEL_BADGE: Record<0 | 1 | 2, { label: string; cls: string }> = {
  0: { label: 'Menos', cls: 'text-slate-300 border-slate-600 bg-slate-800/80' },
  1: { label: 'Medio', cls: 'text-teal-300 border-teal-600/70 bg-teal-950/60' },
  2: { label: 'Más', cls: 'text-amber-300 border-amber-500/80 bg-amber-950/60' },
};

export const StageConfigModal: React.FC<StageConfigModalProps> = ({
  project,
  stageNumber,
  speedSkill,
  cash,
  onConfirmStage,
}) => {
  const [draft, setDraft] = useState<StagePercents>(() => ({ ...project.percents }));
  const [selectedTechs, setSelectedTechs] = useState<TechFeatureId[]>([]);
  const stageMeta = STAGE_GROUPS[stageNumber - 1];
  const engine = ENGINES[project.engineId] ?? ENGINES.nucleo_garaje;
  const scopeDef = GAME_SCOPES[project.scope] ?? GAME_SCOPES.indie;

  const stageFeatures = useMemo(
    () => Object.values(TECH_FEATURES).filter((f) => f.stage === stageNumber),
    [stageNumber],
  );

  const techSummary = useMemo(
    () => getStageTechSummary(project.engineId, selectedTechs, project.scope, speedSkill),
    [project.engineId, selectedTechs, project.scope, speedSkill],
  );

  const insufficientFunds = cash - techSummary.cost < -400;

  const totalStagePct = useMemo(
    () => stageMeta.items.reduce((sum, item) => sum + draft[item.key], 0),
    [draft, stageMeta],
  );

  const hardwareWarning = useMemo(() => {
    const hasLz77 =
      project.selectedTechs.includes('lz77_compress') || selectedTechs.includes('lz77_compress');
    if (
      stageNumber === 3 &&
      project.platform === 'gobodore_64' &&
      draft.graficos >= 45 &&
      project.percents.diseno_mundo >= 45 &&
      draft.optimizacion < 25 &&
      !hasLz77
    ) {
      return 'Cuidado con los 64 KB de Gobodore 64: con Mundo y Gráficos altos, dejar Optimización por debajo del 25% sin compresión LZ77 causará desbordamiento.';
    }
    return null;
  }, [
    stageNumber,
    project.platform,
    project.percents.diseno_mundo,
    project.selectedTechs,
    selectedTechs,
    draft.graficos,
    draft.optimizacion,
  ]);

  const handleSetPercent = (key: keyof StagePercents, val: number) => {
    setDraft((prev) => rebalanceStagePercents(prev, stageNumber, key, val));
  };

  const toggleFeature = (id: TechFeatureId) => {
    setSelectedTechs((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stage-config-title"
      data-testid={`stage-config-modal-${stageNumber}`}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-5"
    >
      <div className="retro-panel flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden text-[#eef1f7]">
        {/* Cabecera */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-700 bg-[#171b27] px-3.5 py-2.5 sm:gap-3 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-amber-400 sm:text-xs">
              {project.title} · {scopeDef.name} · {PLATFORMS[project.platform].name} ·{' '}
              {GENRES[project.genre].name} · <span className="text-teal-300">{engine.name}</span>
            </p>
            <h2
              id="stage-config-title"
              className="font-pixel text-lg font-bold text-white sm:text-2xl"
            >
              {stageMeta.stageTitle}
            </h2>
          </div>

          <div className="retro-inset shrink-0 px-2.5 py-1 text-right sm:px-3.5 sm:py-2">
            <span className="block text-[9px] uppercase text-slate-400 sm:text-[10px]">
              Reparto de fase
            </span>
            <span className="font-mono-num text-xs font-bold text-teal-300 sm:text-base">
              {totalStagePct}% / 100%
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-3.5 overflow-y-auto p-3 sm:space-y-5 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 sm:text-xs">
            <p>{stageMeta.stageDesc}</p>
            <div className="flex items-center gap-3 font-mono-num sm:gap-4">
              <span className="flex items-center gap-1 text-teal-300">
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                Tec: {Math.round(project.techPoints)}
              </span>
              <span className="flex items-center gap-1 text-amber-300">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                Dis: {Math.round(project.designPoints)}
              </span>
            </div>
          </div>

          {/* Sliders de los 3 pilares de la fase actual */}
          <div className="space-y-2.5 sm:space-y-3">
            {stageMeta.items.map((item) => {
              const pct = draft[item.key];
              const lvl = percentToLevel(pct);
              const badge = LEVEL_BADGE[lvl];
              const focusLabel =
                item.pointFocus === 'tech'
                  ? '+Tecnología'
                  : item.pointFocus === 'design'
                    ? '+Diseño'
                    : '+Tec y +Diseño';

              return (
                <div key={item.key} className="retro-inset p-2.5 sm:p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white sm:text-sm">
                          {item.label}
                        </span>
                        <span className={`border px-1.5 py-0.5 text-[10px] font-semibold sm:px-2 sm:text-[11px] ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400 sm:text-xs">
                        {item.hint} · <span className="text-slate-300">{focusLabel}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => handleSetPercent(item.key, 15)}
                        className="retro-btn-secondary px-2 py-1 text-[10px] font-semibold sm:text-[11px]"
                      >
                        Menos
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetPercent(item.key, 35)}
                        className="retro-btn-secondary px-2 py-1 text-[10px] font-semibold sm:text-[11px]"
                      >
                        Medio
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetPercent(item.key, 50)}
                        className="retro-btn-secondary px-2 py-1 text-[10px] font-semibold sm:text-[11px]"
                      >
                        Más
                      </button>
                      <span className="font-mono-num ml-1 w-10 text-right text-sm font-bold text-amber-300 sm:w-11 sm:text-base">
                        {pct}%
                      </span>
                    </div>
                  </div>

                  <input
                    type="range"
                    aria-label={`Porcentaje de ${item.label}`}
                    min={10}
                    max={80}
                    step={5}
                    value={pct}
                    onChange={(e) => handleSetPercent(item.key, Number(e.target.value))}
                    className="mt-2 h-2 w-full cursor-pointer accent-amber-500 sm:mt-2.5"
                  />
                </div>
              );
            })}
          </div>

          {/* Módulos de tecnología de la época compatibles con el motor */}
          <div className="space-y-2 border-t border-slate-700/80 pt-3 sm:space-y-2.5 sm:pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-teal-300 sm:text-xs">
                Tecnologías de {engine.name} para esta fase
              </h3>
              <span className="font-mono-num text-[10px] text-slate-400 sm:text-[11px]">
                Complejidad suma días · Velocidad ({speedSkill}) acelera
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-2.5">
              {stageFeatures.map((feat) => {
                const supported = engine.supportedTechs.includes(feat.id);
                const active = selectedTechs.includes(feat.id);

                return (
                  <button
                    key={feat.id}
                    type="button"
                    disabled={!supported}
                    data-testid={`toggle-tech-${feat.id}`}
                    onClick={() => supported && toggleFeature(feat.id)}
                    className={`flex flex-col justify-between p-2.5 text-left transition-colors sm:p-3 ${
                      !supported
                        ? 'cursor-not-allowed border-2 border-slate-800 bg-[#0d0f16] opacity-55'
                        : active
                          ? 'border-2 border-teal-400 bg-teal-500/15'
                          : 'border-2 border-slate-700 bg-[#12151e] hover:border-slate-500'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{feat.name}</span>
                        {supported ? (
                          <span className="font-mono-num text-xs font-bold text-amber-300">
                            {feat.cost === 0 ? 'Gratis' : `-$${feat.cost}`}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            Requiere otro motor
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-slate-400">
                        {feat.description}
                      </p>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-3 font-mono-num text-[10px]">
                      <span className="text-slate-300">+{feat.timeOverheadPct}% complejidad</span>
                      <span className="text-teal-300">+{feat.techBonus} Tec</span>
                      <span className="text-amber-300">+{feat.designBonus} Dis</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {hardwareWarning && (
            <div className="flex items-start gap-2.5 border-2 border-amber-500/70 bg-amber-950/40 p-2.5 text-xs text-amber-200 sm:p-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <p>{hardwareWarning}</p>
            </div>
          )}

          {insufficientFunds && (
            <p role="alert" className="text-xs font-semibold text-red-400">
              Fondos insuficientes para pagar estas tecnologías (${techSummary.cost}). Desmarca
              alguna opción o elige tecnologías gratuitas.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-slate-700 bg-[#171b27] px-3.5 py-2.5 sm:gap-3 sm:px-5 sm:py-3.5">
          <div className="flex flex-wrap items-center gap-3 font-mono-num text-[11px] text-slate-300 sm:gap-4 sm:text-xs">
            <span>
              Coste extra:{' '}
              <strong className="text-amber-300">
                {techSummary.cost === 0 ? 'Gratis ($0)' : `-$${techSummary.cost}`}
              </strong>
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
              Duración estimada:{' '}
              <strong data-testid="stage-estimated-days" className="text-teal-300">
                {techSummary.estimatedDays} días
              </strong>
            </span>
          </div>

          <button
            type="button"
            disabled={insufficientFunds}
            data-testid={`btn-confirmar-etapa-${stageNumber}`}
            onClick={() => onConfirmStage(draft, selectedTechs)}
            className="retro-btn-primary flex w-full items-center justify-center gap-2 px-4 py-2 text-xs font-bold whitespace-nowrap disabled:opacity-50 sm:w-auto sm:px-6 sm:py-2.5 sm:text-sm"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Iniciar Fase {stageNumber} en tiempo real
          </button>
        </div>
      </div>
    </div>
  );
};

