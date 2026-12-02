/**
 * Sub-modal modular de selección para el editor de proyectos en la PC.
 * Permite elegir de forma dedicada y sin saturar la pantalla:
 * - Alcance del proyecto (Indie vs Pequeño)
 * - Plataforma objetivo (Gobodore 64 vs PC-DOS 386) con cuota de mercado en vivo
 * - Género del videojuego
 * - Temática narrativa/estética
 * - Motor de desarrollo instalado (con enlace directo al navegador Red 93)
 * - Canal de distribución de la época
 */

import React, { useEffect } from 'react';
import {
  Check,
  Cpu,
  Download,
  Gamepad2,
  Layers,
  Lock,
  Monitor,
  Package,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { getProjectStartCost } from '../engine/gameLogic';
import {
  DISTRIBUTION_CHANNELS,
  ENGINES,
  GAME_SCOPES,
  GENRES,
  PLATFORMS,
  THEMES,
  type DistributionChannelId,
  type EngineId,
  type GameScopeId,
  type GenreId,
  type PlatformId,
  type SaveGameState,
  type ThemeId,
} from '../types/game';

export type ProjectPickerCategory =
  | 'scope'
  | 'platform'
  | 'genre'
  | 'theme'
  | 'engine'
  | 'channel';

interface ProjectPickerModalProps {
  category: ProjectPickerCategory;
  game: SaveGameState;
  scope: GameScopeId;
  platform: PlatformId;
  genre: GenreId;
  theme: ThemeId;
  engineId: EngineId;
  distributionChannel: DistributionChannelId;
  onSelectScope: (scope: GameScopeId) => void;
  onSelectPlatform: (platform: PlatformId) => void;
  onSelectGenre: (genre: GenreId) => void;
  onSelectTheme: (theme: ThemeId) => void;
  onSelectEngine: (engineId: EngineId) => void;
  onOpenEngineBrowser: () => void;
  onClose: () => void;
}

const PICKER_META: Record<
  ProjectPickerCategory,
  { title: string; subtitle: string; icon: React.ReactNode }
> = {
  scope: {
    title: 'Seleccionar Alcance',
    subtitle: 'Define la escala, presupuesto base y techo comercial del proyecto.',
    icon: <Layers className="h-4 w-4 text-amber-400" aria-hidden="true" />,
  },
  platform: {
    title: 'Seleccionar Plataforma',
    subtitle: 'Elige el hardware objetivo según su cuota de mercado actual y coste.',
    icon: <Monitor className="h-4 w-4 text-teal-400" aria-hidden="true" />,
  },
  genre: {
    title: 'Seleccionar Género',
    subtitle: 'Cada género prioriza distintos pilares de Diseño y Tecnología.',
    icon: <Gamepad2 className="h-4 w-4 text-amber-400" aria-hidden="true" />,
  },
  theme: {
    title: 'Seleccionar Temática',
    subtitle: 'Combina la temática con el género adecuado para lograr sinergia.',
    icon: <Sparkles className="h-4 w-4 text-teal-400" aria-hidden="true" />,
  },
  engine: {
    title: 'Seleccionar Motor',
    subtitle: 'Los motores instalados determinan qué módulos puedes integrar.',
    icon: <Wrench className="h-4 w-4 text-amber-400" aria-hidden="true" />,
  },
  channel: {
    title: 'Canal de Distribución',
    subtitle: 'Arquitectura extensible de publicación para esta época.',
    icon: <Package className="h-4 w-4 text-teal-400" aria-hidden="true" />,
  },
};

export const ProjectPickerModal: React.FC<ProjectPickerModalProps> = ({
  category,
  game,
  scope,
  platform,
  genre,
  theme,
  engineId,
  distributionChannel,
  onSelectScope,
  onSelectPlatform,
  onSelectGenre,
  onSelectTheme,
  onSelectEngine,
  onOpenEngineBrowser,
  onClose,
}) => {
  const ownedEngines = game.ownedEngines ?? ['nucleo_garaje'];
  const meta = PICKER_META[category];

  // Captura Escape para cerrar solo este sub-modal sin cerrar la estación de trabajo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-picker-title"
      data-testid={`picker-modal-${category}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2.5 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="retro-panel flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden text-[#eef1f7]">
        {/* Cabecera compacta */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-slate-700 bg-[#171b27] px-3.5 py-2.5 sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {meta.icon}
            <div className="min-w-0">
              <h3
                id="project-picker-title"
                className="font-pixel truncate text-base font-bold text-white sm:text-xl"
              >
                {meta.title}
              </h3>
              <p className="truncate text-[11px] text-slate-400 sm:text-xs">{meta.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            data-testid="picker-close-btn"
            onClick={onClose}
            aria-label="Cerrar selector"
            className="retro-btn-secondary shrink-0 p-1.5 sm:p-2"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Lista de opciones del sub-modal */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5">
          {category === 'scope' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(Object.keys(GAME_SCOPES) as GameScopeId[]).map((sid) => {
                const sc = GAME_SCOPES[sid];
                const selected = scope === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    data-testid={`select-scope-${sid}`}
                    onClick={() => {
                      onSelectScope(sid);
                      onClose();
                    }}
                    className={`flex flex-col justify-between p-3.5 text-left transition-colors ${
                      selected
                        ? 'border-2 border-amber-400 bg-amber-500/15'
                        : 'border-2 border-slate-700 bg-[#12151e] hover:border-slate-500'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel text-base font-bold text-white">{sc.name}</span>
                        {selected && <Check className="h-4 w-4 shrink-0 text-amber-400" />}
                      </div>
                      <p className="mt-1 font-mono-num text-[11px] font-bold text-teal-300">
                        Coste {Math.round(sc.costMultiplier * 100)}% · Potencial{' '}
                        {Math.round(sc.salesCeilingMultiplier * 100)}%
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{sc.tagline}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {category === 'platform' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(Object.keys(PLATFORMS) as PlatformId[]).map((pid) => {
                const p = PLATFORMS[pid];
                const selected = platform === pid;
                const platCost = getProjectStartCost(pid, scope);
                const liveShare = game.platformShares?.[pid] ?? p.marketShare;
                const delta = game.platformShareDelta?.[pid] ?? 0;
                return (
                  <button
                    key={pid}
                    type="button"
                    data-testid={`select-platform-${pid}`}
                    onClick={() => {
                      onSelectPlatform(pid);
                      onClose();
                    }}
                    className={`p-3.5 text-left transition-colors ${
                      selected
                        ? 'border-2 border-amber-400 bg-amber-500/15'
                        : 'border-2 border-slate-700 bg-[#12151e] hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-pixel text-base font-bold text-white">{p.name}</span>
                      <span className="font-mono-num text-xs font-bold text-amber-300">
                        Coste ${platCost}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-teal-300">{p.cpuRam}</span>
                      <span className="font-mono-num font-semibold text-slate-200">
                        Cuota {liveShare.toFixed(1)}%
                        {delta !== 0 && (
                          <span className={`ml-1 ${delta > 0 ? 'text-teal-300' : 'text-red-300'}`}>
                            ({delta > 0 ? '+' : ''}
                            {delta.toFixed(1)}%)
                          </span>
                        )}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">{p.description}</p>
                  </button>
                );
              })}
            </div>
          )}

          {category === 'genre' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(Object.keys(GENRES) as GenreId[]).map((gid) => {
                const g = GENRES[gid];
                const selected = genre === gid;
                return (
                  <button
                    key={gid}
                    type="button"
                    data-testid={`select-genre-${gid}`}
                    onClick={() => {
                      onSelectGenre(gid);
                      onClose();
                    }}
                    className={`p-3 text-left transition-colors ${
                      selected
                        ? 'border-2 border-amber-400 bg-amber-500/15'
                        : 'border-2 border-slate-700 bg-[#12151e] hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-pixel text-base font-bold text-white">{g.name}</span>
                      {selected && <Check className="h-4 w-4 shrink-0 text-amber-400" />}
                    </div>
                    <p className="mt-1 text-xs leading-snug text-slate-300">{g.summary}</p>
                  </button>
                );
              })}
            </div>
          )}

          {category === 'theme' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(Object.keys(THEMES) as ThemeId[]).map((tid) => {
                const t = THEMES[tid];
                const selected = theme === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    data-testid={`select-theme-${tid}`}
                    onClick={() => {
                      onSelectTheme(tid);
                      onClose();
                    }}
                    className={`flex items-center justify-between gap-2 px-3 py-3 text-left text-xs font-bold transition-colors sm:text-sm ${
                      selected
                        ? 'border-2 border-teal-400 bg-teal-500/20 text-teal-100'
                        : 'border-2 border-slate-700 bg-[#12151e] text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <span>{t.name}</span>
                    {selected && <Check className="h-4 w-4 shrink-0 text-teal-300" />}
                  </button>
                );
              })}
            </div>
          )}

          {category === 'engine' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {ownedEngines.map((eid) => {
                  const eng = ENGINES[eid];
                  if (!eng) return null;
                  const selected = engineId === eid;
                  return (
                    <button
                      key={eid}
                      type="button"
                      data-testid={`select-engine-${eid}`}
                      onClick={() => {
                        onSelectEngine(eid);
                        onClose();
                      }}
                      className={`p-3 text-left transition-colors ${
                        selected
                          ? 'border-2 border-teal-400 bg-teal-500/15'
                          : 'border-2 border-slate-700 bg-[#12151e] hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel text-sm font-bold text-white">{eng.name}</span>
                        <span className="font-mono-num text-[11px] text-teal-300">
                          {eng.supportedTechs.length} mód. · {Math.round(eng.speedMultiplier * 100)}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-slate-300">{eng.tagline}</p>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEngineBrowser();
                }}
                className="retro-btn-secondary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-teal-300"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Ir a Red 93 para descargar otros motores ({ownedEngines.length}/5)
              </button>
            </div>
          )}

          {category === 'channel' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {(Object.keys(DISTRIBUTION_CHANNELS) as DistributionChannelId[]).map((cid) => {
                const ch = DISTRIBUTION_CHANNELS[cid];
                const selected = distributionChannel === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    disabled={!ch.unlocked}
                    onClick={() => {
                      if (ch.unlocked) onClose();
                    }}
                    className={`p-3 text-left text-xs ${
                      !ch.unlocked
                        ? 'cursor-not-allowed border-2 border-slate-800 bg-[#0d0f16] opacity-65'
                        : selected
                          ? 'border-2 border-teal-400 bg-teal-500/15'
                          : 'border-2 border-slate-700 bg-[#12151e]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-white">{ch.name}</span>
                      {!ch.unlocked ? (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      ) : (
                        <Check className="h-3.5 w-3.5 shrink-0 text-teal-300" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-1.5 text-[11px] leading-snug text-slate-300">
                      {ch.description}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Pie compacto del sub-modal */}
        <div className="flex items-center justify-between border-t-2 border-slate-700 bg-[#171b27] px-3.5 py-2 sm:px-5 sm:py-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <Cpu className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
            Toca una opción para aplicarla
          </span>
          <button
            type="button"
            onClick={onClose}
            className="retro-btn-secondary px-3 py-1 text-xs font-semibold"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
