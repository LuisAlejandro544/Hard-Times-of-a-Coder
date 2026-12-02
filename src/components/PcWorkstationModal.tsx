/**
 * Interfaz de la Estación de Trabajo (PC MS-DOS 386 y Gobodore 64).
 * Gestiona:
 * - Creación de juegos con selección de alcance (Indie vs Pequeño), plataforma, género, tema, motor y canal de distribución.
 * - Navegador Red 93 exclusivo para descargar motores de desarrollo.
 * - Módulo "Crear web" marcado como Próximamente.
 * - Pestaña de Competencia (estudios rivales con logotipo SVG, lanzamientos e hitos históricos).
 * - Historial con barra diaria de ventas, estadísticas semanales y mercado/habilidades.
 */

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronRight,
  Cpu,
  Download,
  Gamepad2,
  Globe,
  History,
  Layers,
  Lock,
  Monitor,
  Package,
  Play,
  Sparkles,
  Trophy,
  Wrench,
  X,
} from 'lucide-react';
import { getProjectStartCost } from '../engine/gameLogic';
import { sharedRustEngine } from '../engine/rustEngine';
import {
  DISTRIBUTION_CHANNELS,
  ENGINES,
  GAME_SCOPES,
  GENRES,
  MONTH_NAMES,
  PLATFORMS,
  SKILL_META,
  TECH_FEATURES,
  THEMES,
  type DistributionChannelId,
  type EngineId,
  type GameScopeId,
  type GenreId,
  type PlatformId,
  type SaveGameState,
  type ThemeId,
} from '../types/game';
import { CompetitionPanel } from './CompetitionPanel';
import { ProjectPickerModal, type ProjectPickerCategory } from './ProjectPickerModal';

export type PcTab = 'HOME' | 'CREATE_GAME' | 'ENGINES' | 'COMPETITION' | 'HISTORY' | 'MARKET';

interface PcWorkstationModalProps {
  game: SaveGameState;
  initialTab?: PcTab;
  onStartProject: (payload: {
    title: string;
    scope: GameScopeId;
    platform: PlatformId;
    genre: GenreId;
    theme: ThemeId;
    engineId: EngineId;
    distributionChannel: DistributionChannelId;
  }) => string | null;
  onDownloadEngine: (engineId: EngineId) => string | null;
  onClose: () => void;
}

const SAMPLE_TITLES = [
  'Crónicas del Silicio',
  'Sector 64',
  'Sombra en el Núcleo',
  'Órbita Cero',
  'Factoría 93',
  'Asalto Pixel',
  'Expediente Vektor',
];

export const PcWorkstationModal: React.FC<PcWorkstationModalProps> = ({
  game,
  initialTab = 'HOME',
  onStartProject,
  onDownloadEngine,
  onClose,
}) => {
  const ownedEngines = game.ownedEngines ?? ['nucleo_garaje'];
  const [tab, setTab] = useState<PcTab>(initialTab);
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState<GameScopeId>('indie');
  const [platform, setPlatform] = useState<PlatformId>('gobodore_64');
  const [genre, setGenre] = useState<GenreId>('accion');
  const [theme, setTheme] = useState<ThemeId>('scifi');
  const [engineId, setEngineId] = useState<EngineId>(ownedEngines[0] ?? 'nucleo_garaje');
  const [distributionChannel] = useState<DistributionChannelId>('disquete_tienda');
  const [activePicker, setActivePicker] = useState<ProjectPickerCategory | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [browserMsg, setBrowserMsg] = useState<string | null>(null);
  const [expandedGameId, setExpandedGameId] = useState<string | null>(null);

  const boxArts = useMemo(() => {
    const map: Record<string, string> = {};
    for (const g of game.releasedGames) {
      map[g.id] = sharedRustEngine.renderBoxArtDataUrl(
        GENRES[g.genre].numericId,
        THEMES[g.theme].numericId,
        PLATFORMS[g.platform].numericId,
        g.averageScore,
      );
    }
    return map;
  }, [game.releasedGames]);

  const startCost = getProjectStartCost(platform, scope);

  const handleLaunchDev = () => {
    const err = onStartProject({
      title,
      scope,
      platform,
      genre,
      theme,
      engineId,
      distributionChannel,
    });
    if (err) {
      setFormError(err);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pc-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-5"
    >
      <div className="retro-panel flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden text-[#eef1f7]">
        {/* Cabecera compacta estilo sistema operativo 1993 */}
        <div className="flex flex-col gap-2 border-b-2 border-slate-700 bg-[#171b27] px-3 py-2 sm:px-5 sm:py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <Cpu className="h-4 w-4 shrink-0 text-teal-400 sm:h-5 sm:w-5" aria-hidden="true" />
              <div className="min-w-0">
                <h2
                  id="pc-modal-title"
                  className="font-pixel truncate text-sm font-bold text-white sm:text-xl"
                >
                  Estación · {game.studioName}
                </h2>
                <p className="text-[11px] text-slate-400 sm:text-xs">
                  Fondos:{' '}
                  <span className="font-mono-num font-semibold text-amber-300">
                    ${game.cash.toLocaleString('es-ES')}
                  </span>{' '}
                  · Fans:{' '}
                  <span className="font-mono-num font-semibold text-teal-300">
                    {game.fans.toLocaleString('es-ES')}
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Salir de la PC"
              className="retro-btn-secondary shrink-0 p-1.5 sm:p-2 lg:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <nav
              aria-label="Secciones de la PC"
              className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto pb-0.5 sm:gap-1.5"
            >
              <button
                type="button"
                onClick={() => setTab('HOME')}
                className={`px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap sm:px-3 sm:py-1.5 sm:text-xs ${
                  tab === 'HOME' || tab === 'CREATE_GAME'
                    ? 'retro-btn-primary'
                    : 'retro-btn-secondary'
                }`}
              >
                Desarrollo
              </button>
              <button
                type="button"
                data-testid="tab-navegar-motores"
                onClick={() => {
                  setBrowserMsg(null);
                  setTab('ENGINES');
                }}
                className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
                  tab === 'ENGINES' ? 'retro-btn-primary' : 'retro-btn-secondary'
                }`}
              >
                <Download className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                Motores ({ownedEngines.length})
              </button>
              <button
                type="button"
                data-testid="tab-competencia"
                onClick={() => setTab('COMPETITION')}
                className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
                  tab === 'COMPETITION' ? 'retro-btn-primary' : 'retro-btn-secondary'
                }`}
              >
                <Trophy className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                Competencia
              </button>
              <button
                type="button"
                data-testid="tab-historial"
                onClick={() => setTab('HISTORY')}
                className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
                  tab === 'HISTORY' ? 'retro-btn-primary' : 'retro-btn-secondary'
                }`}
              >
                <History className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                Historial ({game.releasedGames.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('MARKET')}
                className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
                  tab === 'MARKET' ? 'retro-btn-primary' : 'retro-btn-secondary'
                }`}
              >
                <BarChart3 className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                Mercado
              </button>
            </nav>

            <button
              type="button"
              onClick={onClose}
              aria-label="Salir de la PC"
              className="retro-btn-secondary hidden shrink-0 p-2 lg:inline-flex"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-5">
          {/* VISTA INICIAL: CREAR JUEGO vs CREAR WEB (PRÓXIMAMENTE) */}
          {tab === 'HOME' && (
            <div className="space-y-4 sm:space-y-5">
              <div>
                <h3 className="font-pixel text-lg font-bold text-amber-400 sm:text-2xl">
                  ¿Qué deseas producir hoy?
                </h3>
                <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">
                  Elige una línea de producción en tu estación PC-DOS / Gobodore 64.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
                <button
                  type="button"
                  data-testid="btn-crear-juego"
                  onClick={() => {
                    setFormError(null);
                    setTab('CREATE_GAME');
                  }}
                  className="retro-inset group flex flex-col justify-between border-2 border-amber-500/70 p-3.5 text-left transition-colors hover:border-amber-400 hover:bg-[#1a1f2d] sm:p-5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <Gamepad2 className="h-8 w-8 text-amber-400" aria-hidden="true" />
                      <span className="text-xs font-semibold text-amber-300">
                        Disponible ahora
                      </span>
                    </div>
                    <h4 className="font-pixel mt-4 text-xl font-bold text-white">
                      Crear juego
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      Elige alcance (Indie o Pequeño), plataforma, género, tema y motor. La duración
                      dependerá de la complejidad del proyecto y tu Velocidad.
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-amber-400 transition-transform group-hover:translate-x-0.5">
                    Configurar concepto →
                  </span>
                </button>

                <button
                  type="button"
                  disabled
                  data-testid="btn-crear-web"
                  aria-disabled="true"
                  className="retro-inset flex cursor-not-allowed flex-col justify-between border-2 border-slate-700/80 p-5 text-left opacity-75"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <Globe className="h-8 w-8 text-slate-400" aria-hidden="true" />
                      <span className="inline-flex items-center gap-1.5 border border-teal-500/40 bg-teal-950/60 px-2.5 py-0.5 text-xs font-semibold text-teal-300">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        Próximamente
                      </span>
                    </div>
                    <h4 className="font-pixel mt-4 text-xl font-bold text-slate-200">
                      Crear web
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      La World Wide Web y los primeros navegadores gráficos están naciendo en 1993.
                      El módulo de portales HTML estará disponible próximamente.
                    </p>
                  </div>
                  <span className="mt-5 text-xs font-medium text-slate-500">
                    Módulo en desarrollo · Próximamente
                  </span>
                </button>
              </div>

              <button
                type="button"
                data-testid="btn-navegar-motores"
                onClick={() => {
                  setBrowserMsg(null);
                  setTab('ENGINES');
                }}
                className="retro-inset group flex w-full flex-wrap items-center justify-between gap-4 border-2 border-teal-500/60 p-4 text-left transition-colors hover:border-teal-400 hover:bg-[#17212b]"
              >
                <div className="flex items-center gap-3.5">
                  <Download className="h-7 w-7 shrink-0 text-teal-400" aria-hidden="true" />
                  <div>
                    <h4 className="font-pixel text-lg font-bold text-white">
                      Navegar en Red 93 · Descargar Motores
                    </h4>
                    <p className="text-xs text-slate-300">
                      Por ahora la navegación sirve para descargar nuevos motores con soporte para
                      audio de época, guardado en disquete y compresión.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-teal-300 whitespace-nowrap transition-transform group-hover:translate-x-0.5">
                  Abrir catálogo ({ownedEngines.length}/5) →
                </span>
              </button>

              <div className="retro-inset p-4 text-sm text-slate-300">
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                  Panorama del sector ({game.year})
                </p>
                <p className="mt-1">{game.lastNews}</p>
              </div>
            </div>
          )}

          {/* NAVEGADOR BBS 1993: DESCARGA DE MOTORES */}
          {tab === 'ENGINES' && (
            <div data-testid="engines-browser" className="space-y-4">
              <div className="retro-inset flex flex-wrap items-center justify-between gap-2 border-2 border-teal-700/60 bg-[#0d111a] px-3.5 py-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-teal-400">RED 93 //</span>
                  <span className="font-mono-num text-slate-300">
                    bbs://silicio.93/repositorio-motores
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Módem 14.4k · Solo descarga de motores
                </span>
              </div>

              <p className="text-xs leading-relaxed text-slate-300">
                Elige bien qué motor descargar según la plataforma y el género de tu juego. Los
                motores más completos incluyen módulos de sonido, guardado y gráficos avanzados,
                pero añaden más complejidad y días de desarrollo por fase.
              </p>

              {browserMsg && (
                <p
                  role="status"
                  className="border border-teal-500/60 bg-teal-950/40 px-3 py-2 text-xs font-semibold text-teal-200"
                >
                  {browserMsg}
                </p>
              )}

              <div className="space-y-3">
                {(Object.keys(ENGINES) as EngineId[]).map((eid) => {
                  const eng = ENGINES[eid];
                  const isOwned = ownedEngines.includes(eid);
                  const speedPct = Math.round(eng.speedMultiplier * 100);
                  return (
                    <div
                      key={eid}
                      className={`retro-inset p-4 ${
                        isOwned ? 'border-teal-500/70' : 'border-slate-700'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="max-w-xl">
                          <div className="flex flex-wrap items-center gap-2">
                            <Wrench className="h-4 w-4 text-amber-400" aria-hidden="true" />
                            <h4 className="font-pixel text-lg font-bold text-white">{eng.name}</h4>
                            <span className="font-mono-num border border-slate-700 bg-[#0e1017] px-2 py-0.5 text-[11px] text-slate-300">
                              {eng.sizeKb}
                            </span>
                            <span className="font-mono-num border border-slate-700 bg-[#0e1017] px-2 py-0.5 text-[11px] text-teal-300">
                              Ritmo {speedPct}%
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-300">{eng.tagline}</p>
                          <p className="mt-1 text-[11px] text-amber-300/90">
                            Ideal:{' '}
                            {eng.idealPlatforms.map((p) => PLATFORMS[p].name).join(' / ')} ·{' '}
                            {eng.idealGenres.map((g) => GENRES[g].name).join(', ')}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400">{eng.warningNote}</p>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-2">
                          <span className="font-mono-num text-sm font-bold text-amber-300">
                            {eng.downloadCost === 0 ? 'GRATIS' : `$${eng.downloadCost}`}
                          </span>
                          {isOwned ? (
                            <span
                              data-testid={`engine-owned-${eid}`}
                              className="inline-flex items-center gap-1.5 border border-teal-500/70 bg-teal-950/60 px-3 py-1.5 text-xs font-bold text-teal-300"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Instalado
                            </span>
                          ) : (
                            <button
                              type="button"
                              data-testid={`btn-download-engine-${eid}`}
                              onClick={() => {
                                const err = onDownloadEngine(eid);
                                if (err) {
                                  setBrowserMsg(err);
                                } else {
                                  setEngineId(eid);
                                  setBrowserMsg(
                                    `${eng.name} descargado e instalado en el disco duro.`,
                                  );
                                }
                              }}
                              className="retro-btn-primary flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold whitespace-nowrap"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              {eng.downloadCost === 0
                                ? 'Descargar gratis'
                                : `Descargar (-$${eng.downloadCost})`}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-800 pt-2.5">
                        {eng.supportedTechs.map((tid) => (
                          <span
                            key={tid}
                            className="border border-slate-700 bg-[#0e1017] px-2 py-0.5 text-[10px] text-slate-300"
                          >
                            {TECH_FEATURES[tid].name}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* COMPETENCIA Y NOTICIAS HISTÓRICAS */}
          {tab === 'COMPETITION' && <CompetitionPanel game={game} />}

          {/* CONCEPTO INICIAL DEL JUEGO POR SELECTORES MODULARES */}
          {tab === 'CREATE_GAME' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold text-amber-400 sm:text-xs">
                    Nuevo proyecto · Editor modular
                  </p>
                  <h3 className="font-pixel text-lg font-bold text-white sm:text-2xl">
                    Configurar videojuego
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('HOME')}
                  className="retro-btn-secondary px-3 py-1.5 text-xs font-semibold"
                >
                  Volver
                </button>
              </div>

              <div>
                <label
                  htmlFor="game-title-input"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Título del videojuego
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    id="game-title-input"
                    type="text"
                    maxLength={28}
                    placeholder="Ej: Odisea en 64KB"
                    value={title}
                    onChange={(e) => {
                      setFormError(null);
                      setTitle(e.target.value);
                    }}
                    className="flex-1 border-2 border-slate-700 bg-[#0e1017] px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const pick =
                        SAMPLE_TITLES[Math.floor(Math.random() * SAMPLE_TITLES.length)];
                      setTitle(pick);
                      setFormError(null);
                    }}
                    className="retro-btn-secondary flex items-center gap-1.5 px-3 py-2 text-xs font-semibold whitespace-nowrap"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    Sugerir
                  </button>
                </div>
              </div>

              {/* Tarjetas de selección que abren su sub-modal dedicado */}
              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Pulsa cada bloque para elegir en su ventana dedicada
                </span>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 sm:gap-3">
                  {/* Alcance */}
                  <button
                    type="button"
                    data-testid="picker-scope"
                    onClick={() => setActivePicker('scope')}
                    className="retro-inset group flex items-center justify-between gap-2 border-2 border-amber-500/60 p-3 text-left transition-colors hover:border-amber-400 hover:bg-[#1a1f2d]"
                  >
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                        <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                        Alcance
                      </span>
                      <p className="font-pixel truncate text-base font-bold text-white">
                        {GAME_SCOPES[scope].name}
                      </p>
                      <p className="font-mono-num truncate text-[11px] text-teal-300">
                        Coste {Math.round(GAME_SCOPES[scope].costMultiplier * 100)}% · Pot.{' '}
                        {Math.round(GAME_SCOPES[scope].salesCeilingMultiplier * 100)}%
                      </p>
                    </div>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-amber-300"
                      aria-hidden="true"
                    />
                  </button>

                  {/* Plataforma */}
                  <button
                    type="button"
                    data-testid="picker-platform"
                    onClick={() => setActivePicker('platform')}
                    className="retro-inset group flex items-center justify-between gap-2 border-2 border-teal-500/60 p-3 text-left transition-colors hover:border-teal-400 hover:bg-[#17212b]"
                  >
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-teal-300">
                        <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                        Plataforma
                      </span>
                      <p className="font-pixel truncate text-base font-bold text-white">
                        {PLATFORMS[platform].name}
                      </p>
                      <p className="font-mono-num truncate text-[11px] text-amber-300">
                        Cuota{' '}
                        {(
                          game.platformShares?.[platform] ?? PLATFORMS[platform].marketShare
                        ).toFixed(1)}
                        % · ${startCost}
                      </p>
                    </div>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-300"
                      aria-hidden="true"
                    />
                  </button>

                  {/* Género */}
                  <button
                    type="button"
                    data-testid="picker-genre"
                    onClick={() => setActivePicker('genre')}
                    className="retro-inset group flex items-center justify-between gap-2 border-2 border-amber-500/60 p-3 text-left transition-colors hover:border-amber-400 hover:bg-[#1a1f2d]"
                  >
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                        <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Género
                      </span>
                      <p className="font-pixel truncate text-base font-bold text-white">
                        {GENRES[genre].name}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        {GENRES[genre].summary}
                      </p>
                    </div>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-amber-300"
                      aria-hidden="true"
                    />
                  </button>

                  {/* Temática */}
                  <button
                    type="button"
                    data-testid="picker-theme"
                    onClick={() => setActivePicker('theme')}
                    className="retro-inset group flex items-center justify-between gap-2 border-2 border-teal-500/60 p-3 text-left transition-colors hover:border-teal-400 hover:bg-[#17212b]"
                  >
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-teal-300">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Temática
                      </span>
                      <p className="font-pixel truncate text-base font-bold text-white">
                        {THEMES[theme].name}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        Ambientación del juego
                      </p>
                    </div>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-300"
                      aria-hidden="true"
                    />
                  </button>

                  {/* Motor */}
                  <button
                    type="button"
                    data-testid="picker-engine"
                    onClick={() => setActivePicker('engine')}
                    className="retro-inset group flex items-center justify-between gap-2 border-2 border-slate-600 p-3 text-left transition-colors hover:border-teal-400 hover:bg-[#17212b]"
                  >
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-teal-300">
                        <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                        Motor
                      </span>
                      <p className="font-pixel truncate text-base font-bold text-white">
                        {(ENGINES[engineId] ?? ENGINES.nucleo_garaje).name}
                      </p>
                      <p className="font-mono-num truncate text-[11px] text-slate-300">
                        {(ENGINES[engineId] ?? ENGINES.nucleo_garaje).supportedTechs.length} módulos ·
                        Ritmo{' '}
                        {Math.round(
                          (ENGINES[engineId] ?? ENGINES.nucleo_garaje).speedMultiplier * 100,
                        )}
                        %
                      </p>
                    </div>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-300"
                      aria-hidden="true"
                    />
                  </button>

                  {/* Canal de distribución */}
                  <button
                    type="button"
                    data-testid="picker-channel"
                    onClick={() => setActivePicker('channel')}
                    className="retro-inset group flex items-center justify-between gap-2 border-2 border-slate-600 p-3 text-left transition-colors hover:border-slate-400 hover:bg-[#1a1f2d]"
                  >
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                        <Package className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                        Distribución
                      </span>
                      <p className="font-pixel truncate text-base font-bold text-white">
                        {DISTRIBUTION_CHANNELS[distributionChannel].name}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        Formato físico de lanzamiento
                      </p>
                    </div>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-semibold text-red-400">
                  {formError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/80 pt-3">
                <p className="text-[11px] text-slate-400 sm:text-xs">
                  Las 3 fases dependen de la complejidad del proyecto y tu Velocidad.
                </p>
                <button
                  type="button"
                  data-testid="btn-confirmar-desarrollo"
                  onClick={handleLaunchDev}
                  className="retro-btn-primary flex w-full items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold whitespace-nowrap sm:w-auto"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Comenzar Fase 1 (-${startCost})
                </button>
              </div>
            </div>
          )}

          {/* HISTORIAL DE LANZAMIENTOS CON BARRA DIARIA Y ESTADÍSTICAS SEMANALES */}
          {tab === 'HISTORY' && (
            <div className="space-y-4">
              <h3 className="font-pixel text-xl font-bold text-amber-400">
                Catálogo publicado y Estadísticas de Venta
              </h3>
              {game.releasedGames.length === 0 ? (
                <div className="retro-inset p-8 text-center text-sm text-slate-400">
                  Aún no has publicado ningún videojuego. Vuelve a Desarrollo y crea tu primer
                  título en el garaje.
                </div>
              ) : (
                <div className="space-y-3">
                  {game.releasedGames.map((g) => {
                    const expanded = expandedGameId === g.id;
                    const maxWeekRev = Math.max(
                      1,
                      ...g.weeklyStats.map((w) => w.revenue),
                    );
                    const scopeDef = GAME_SCOPES[g.scope] ?? GAME_SCOPES.indie;
                    return (
                      <div key={g.id} className="retro-inset p-4">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            {boxArts[g.id] && (
                              <img
                                src={boxArts[g.id]}
                                alt={`Carátula de ${g.title}`}
                                className="pixelated h-20 w-16 shrink-0 border border-slate-700"
                              />
                            )}
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-pixel text-lg font-bold text-white">
                                  {g.title}
                                </h4>
                                <span
                                  className={`border px-2 py-0.5 text-[10px] font-bold ${
                                    g.activeOnMarket
                                      ? 'border-teal-500/70 bg-teal-950/60 text-teal-300'
                                      : 'border-slate-600 bg-slate-800 text-slate-400'
                                  }`}
                                >
                                  {g.activeOnMarket
                                    ? `En tiendas (${g.daysOnMarket}/${g.maxMarketDays} d)`
                                    : 'Retirado de tiendas'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400">
                                {scopeDef.name} · {PLATFORMS[g.platform].name} ·{' '}
                                {GENRES[g.genre].name} · {THEMES[g.theme].name} ·{' '}
                                {String(g.releaseDay).padStart(2, '0')}{' '}
                                {MONTH_NAMES[(g.releaseMonth - 1) % 12]} {g.releaseYear}
                              </p>
                              <p className="mt-1.5 font-mono-num text-xs text-slate-300">
                                Diseño: <strong className="text-amber-300">{g.designPoints ?? 0}</strong> ·
                                Tecnología: <strong className="text-teal-300">{g.techPoints ?? 0}</strong> ·
                                Cobrado: <strong>{g.unitsSold.toLocaleString('es-ES')} uds</strong> ·{' '}
                                <strong className="text-amber-300">
                                  ${g.revenue.toLocaleString('es-ES')}
                                </strong>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <span className="block text-[10px] uppercase text-slate-400">
                                Nota media
                              </span>
                              <span
                                className={`font-mono-num text-2xl font-bold ${
                                  g.averageScore >= 7.5
                                    ? 'text-teal-300'
                                    : g.averageScore >= 5
                                      ? 'text-amber-300'
                                      : 'text-red-400'
                                }`}
                              >
                                {g.averageScore.toFixed(1)}/10
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setExpandedGameId(expanded ? null : g.id)}
                              className="retro-btn-secondary px-3 py-1.5 text-xs font-semibold"
                            >
                              {expanded ? 'Ocultar' : 'Estadísticas'}
                            </button>
                          </div>
                        </div>

                        {/* Barra diaria hacia la liquidación semanal */}
                        {g.activeOnMarket && (
                          <div className="mt-3 border-t border-slate-800 pt-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="text-slate-300">
                                Ciclo semanal de ventas:{' '}
                                <strong className="font-mono-num text-teal-300">
                                  Día {g.salesCycleDay} / 7
                                </strong>{' '}
                                (último día: {g.lastDailyUnits} copias)
                              </span>
                              <span className="font-mono-num text-amber-300">
                                Acumulado para cobrar: {g.pendingWeeklyUnits} uds (+$
                                {g.pendingWeeklyRevenue.toLocaleString('es-ES')})
                              </span>
                            </div>
                            <div className="mt-1.5 h-2.5 w-full border border-slate-700 bg-[#0c0e14]">
                              <div
                                className="h-full bg-amber-400 transition-[width] duration-200"
                                style={{ width: `${Math.round((g.salesCycleDay / 7) * 100)}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {expanded && (
                          <div className="mt-4 space-y-4 border-t border-slate-800 pt-3">
                            {g.weeklyStats.length > 0 && (
                              <div>
                                <p className="mb-2 text-xs font-bold text-teal-300">
                                  Estadísticas de ingresos semanales
                                </p>
                                <div className="flex h-20 items-end gap-1.5 border border-slate-800 bg-[#0c0e14] p-2">
                                  {g.weeklyStats.map((wk) => (
                                    <div
                                      key={wk.weekNumber}
                                      className="flex flex-1 flex-col items-center justify-end gap-1"
                                      title={`Sem ${wk.weekNumber}: ${wk.units} uds · $${wk.revenue}`}
                                    >
                                      <div
                                        className="w-full bg-teal-400"
                                        style={{
                                          height: `${Math.max(10, Math.round((wk.revenue / maxWeekRev) * 48))}px`,
                                        }}
                                      />
                                      <span className="font-mono-num text-[9px] text-slate-400">
                                        S{wk.weekNumber}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {g.reviews.map((rev) => (
                                <div key={rev.magazine} className="bg-[#0e1017] p-3 text-xs">
                                  <div className="flex items-center justify-between font-bold">
                                    <span className="text-amber-300">{rev.magazine}</span>
                                    <span className="font-mono-num text-white">
                                      {rev.score.toFixed(1)}/10
                                    </span>
                                  </div>
                                  <p className="mt-1 text-slate-300">{rev.verdict}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* MERCADO Y HABILIDADES */}
          {tab === 'MARKET' && (
            <div className="space-y-5">
              <h3 className="font-pixel text-xl font-bold text-amber-400">
                Mercado ({game.year}) y Habilidades de {game.developerName}
              </h3>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {SKILL_META.map((sk) => (
                  <div key={sk.key} className="retro-inset p-3.5">
                    <p className="text-xs text-slate-400">{sk.label}</p>
                    <p className="font-mono-num mt-1 text-xl font-bold text-teal-300">
                      Niv. {game.skills[sk.key]}
                    </p>
                  </div>
                ))}
              </div>

              <div data-testid="market-share-panel" className="retro-inset space-y-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-white">
                    Cuota de mercado dinámica · PC vs Gobodore 64
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    Evolución orgánica única en esta partida
                  </span>
                </div>

                {/* Barra comparativa directa 100% */}
                {(() => {
                  const pcShare = game.platformShares?.pc_dos ?? PLATFORMS.pc_dos.marketShare;
                  const gobShare =
                    game.platformShares?.gobodore_64 ?? PLATFORMS.gobodore_64.marketShare;
                  const pcDelta = game.platformShareDelta?.pc_dos ?? 0;
                  const gobDelta = game.platformShareDelta?.gobodore_64 ?? 0;
                  const history = game.platformShareHistory ?? [
                    { year: game.year, month: game.month, pc_dos: pcShare, gobodore_64: gobShare },
                  ];

                  return (
                    <>
                      <div className="space-y-2">
                        <div className="flex h-5 w-full overflow-hidden border border-slate-700 bg-[#0c0e14]">
                          <div
                            className="flex items-center justify-start bg-teal-500 px-2 font-mono-num text-[10px] font-bold text-slate-950 transition-[width] duration-300"
                            style={{ width: `${pcShare}%` }}
                          >
                            {pcShare >= 18 ? `PC ${pcShare.toFixed(1)}%` : ''}
                          </div>
                          <div
                            className="flex items-center justify-end bg-amber-500 px-2 font-mono-num text-[10px] font-bold text-slate-950 transition-[width] duration-300"
                            style={{ width: `${gobShare}%` }}
                          >
                            {gobShare >= 18 ? `G64 ${gobShare.toFixed(1)}%` : ''}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="border border-slate-800 bg-[#0d1018] p-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-teal-300">
                                {PLATFORMS.pc_dos.name}
                              </span>
                              <span
                                data-testid="market-share-pc"
                                className="font-mono-num font-bold text-white"
                              >
                                {pcShare.toFixed(1)}%
                              </span>
                            </div>
                            <p className="mt-1 font-mono-num text-[11px] text-slate-400">
                              Tendencia reciente:{' '}
                              <span
                                className={
                                  pcDelta > 0
                                    ? 'text-teal-300'
                                    : pcDelta < 0
                                      ? 'text-red-300'
                                      : 'text-slate-300'
                                }
                              >
                                {pcDelta > 0 ? `+${pcDelta.toFixed(1)}%` : `${pcDelta.toFixed(1)}%`}
                              </span>
                            </p>
                          </div>

                          <div className="border border-slate-800 bg-[#0d1018] p-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-amber-300">
                                {PLATFORMS.gobodore_64.name}
                              </span>
                              <span
                                data-testid="market-share-gob"
                                className="font-mono-num font-bold text-white"
                              >
                                {gobShare.toFixed(1)}%
                              </span>
                            </div>
                            <p className="mt-1 font-mono-num text-[11px] text-slate-400">
                              Tendencia reciente:{' '}
                              <span
                                className={
                                  gobDelta > 0
                                    ? 'text-teal-300'
                                    : gobDelta < 0
                                      ? 'text-red-300'
                                      : 'text-slate-300'
                                }
                              >
                                {gobDelta > 0
                                  ? `+${gobDelta.toFixed(1)}%`
                                  : `${gobDelta.toFixed(1)}%`}
                              </span>
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Gráfica histórica mensual en SVG */}
                      {history.length >= 1 && (
                        <div className="border border-slate-800 bg-[#0b0e15] p-3">
                          <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
                            <span>
                              Evolución histórica mensual (
                              {history.length === 1 ? '1 mes' : `${history.length} meses`})
                            </span>
                            <span className="flex items-center gap-3">
                              <span className="text-teal-300">● PC-DOS</span>
                              <span className="text-amber-300">● Gobodore 64</span>
                            </span>
                          </div>
                          <svg
                            viewBox="0 0 320 88"
                            className="h-24 w-full"
                            aria-label="Evolución de cuota de mercado entre PC y Gobodore 64"
                          >
                            <line x1="26" y1="42" x2="316" y2="42" stroke="#1e293b" strokeDasharray="3 3" />
                            <line x1="26" y1="14" x2="316" y2="14" stroke="#1e293b" strokeWidth="0.7" />
                            <line x1="26" y1="70" x2="316" y2="70" stroke="#1e293b" strokeWidth="0.7" />
                            <text x="2" y="17" fill="#64748b" fontSize="8" fontFamily="monospace">
                              100%
                            </text>
                            <text x="6" y="45" fill="#64748b" fontSize="8" fontFamily="monospace">
                              50%
                            </text>
                            <text x="10" y="73" fill="#64748b" fontSize="8" fontFamily="monospace">
                              0%
                            </text>
                            {history.length === 1 ? (
                              <>
                                <circle
                                  cx="171"
                                  cy={70 - (history[0].pc_dos / 100) * 56}
                                  r="3.8"
                                  fill="#14b8a6"
                                />
                                <circle
                                  cx="171"
                                  cy={70 - (history[0].gobodore_64 / 100) * 56}
                                  r="3.8"
                                  fill="#f59e0b"
                                />
                              </>
                            ) : (
                              <>
                                <polyline
                                  fill="none"
                                  stroke="#14b8a6"
                                  strokeWidth="2.2"
                                  points={history
                                    .map((pt, idx) => {
                                      const x = (idx / (history.length - 1)) * 282 + 30;
                                      const y = 70 - (pt.pc_dos / 100) * 56;
                                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                                    })
                                    .join(' ')}
                                />
                                <polyline
                                  fill="none"
                                  stroke="#f59e0b"
                                  strokeWidth="2.2"
                                  points={history
                                    .map((pt, idx) => {
                                      const x = (idx / (history.length - 1)) * 282 + 30;
                                      const y = 70 - (pt.gobodore_64 / 100) * 56;
                                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                                    })
                                    .join(' ')}
                                />
                              </>
                            )}
                            <text x="28" y="84" fill="#64748b" fontSize="8" fontFamily="monospace">
                              {`${String(history[0].month).padStart(2, '0')}/${history[0].year}`}
                            </text>
                            {history.length > 1 && (
                              <text
                                x="316"
                                y="84"
                                textAnchor="end"
                                fill="#64748b"
                                fontSize="8"
                                fontFamily="monospace"
                              >
                                {`${String(history[history.length - 1].month).padStart(2, '0')}/${history[history.length - 1].year}`}
                              </text>
                            )}
                          </svg>
                        </div>
                      )}
                    </>
                  );
                })()}

                <div className="border-t border-slate-800 pt-2 text-xs text-slate-400">
                  Coste fijo mensual del garaje (alquiler + electricidad):{' '}
                  <strong className="font-mono-num text-red-300">$340/mes</strong>. Si tus fondos
                  caen por debajo de <strong className="font-mono-num">-$500</strong>, el estudio
                  quebrará.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {activePicker && (
        <ProjectPickerModal
          category={activePicker}
          game={game}
          scope={scope}
          platform={platform}
          genre={genre}
          theme={theme}
          engineId={engineId}
          distributionChannel={distributionChannel}
          onSelectScope={setScope}
          onSelectPlatform={setPlatform}
          onSelectGenre={setGenre}
          onSelectTheme={setTheme}
          onSelectEngine={setEngineId}
          onOpenEngineBrowser={() => {
            setBrowserMsg(null);
            setTab('ENGINES');
          }}
          onClose={() => setActivePicker(null)}
        />
      )}
    </div>
  );
};
