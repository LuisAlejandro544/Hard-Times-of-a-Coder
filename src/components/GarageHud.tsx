/**
 * HUD perimetral del garaje (<=15% de huella visual).
 * Muestra retrato pixel art renderizado por Rust, fecha real completa (día, fecha, mes, año y hora),
 * fondos, energía, barra diaria de ventas activas hacia la liquidación semanal,
 * botones rápidos (Estudio/Competencia, Audio, Ajustes, Pausa), aviso `[E]` y cruceta táctil.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Briefcase,
  Maximize2,
  Minimize2,
  Pause,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatCalendarDate, formatTimeOfDay } from '../engine/gameLogic';
import {
  clampTouchKnobOffset,
  resolveTouchPadDirections,
  type TouchPadDirections,
} from '../engine/mobileViewport';
import { sharedRustEngine } from '../engine/rustEngine';
import type { GameSettings, SaveGameState, StationId } from '../types/game';

interface GarageHudProps {
  game: SaveGameState;
  settings: GameSettings;
  nearbyStation: StationId | -1;
  hasOpenModal: boolean;
  isTouchDevice: boolean;
  isPhone?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onInteract: (station: StationId) => void;
  onTouchDir: (dir: 'up' | 'down' | 'left' | 'right', pressed: boolean) => void;
  onOpenPortfolio: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

const STATION_PROMPTS: Record<StationId, string> = {
  0: 'Usar PC y Gobodore 64',
  1: 'Descansar en el Sofá (+Energía)',
  2: 'Tomar Café (+22 Energía · -$8)',
  3: 'Revisar Pizarra del Estudio',
};

const STATION_SHORT_PROMPTS: Record<StationId, string> = {
  0: 'Usar PC',
  1: 'Sofá',
  2: 'Café -$8',
  3: 'Pizarra',
};

export const GarageHud: React.FC<GarageHudProps> = ({
  game,
  settings,
  nearbyStation,
  hasOpenModal,
  isTouchDevice,
  isPhone = false,
  isFullscreen = false,
  onToggleFullscreen,
  onInteract,
  onTouchDir,
  onOpenPortfolio,
  onOpenSettings,
  onToggleMute,
  onPause,
}) => {
  const portraitRef = useRef<HTMLCanvasElement | null>(null);
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const lastDirsRef = useRef<TouchPadDirections>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const [padDirs, setPadDirs] = useState<TouchPadDirections>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = portraitRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    sharedRustEngine.setAppearance(game.appearance);
    sharedRustEngine.blitCharacterPreview(ctx, 0, 0, false);
  }, [game.appearance]);

  const applyTouchDirections = useCallback(
    (next: TouchPadDirections) => {
      const prev = lastDirsRef.current;
      if (prev.up !== next.up) onTouchDir('up', next.up);
      if (prev.down !== next.down) onTouchDir('down', next.down);
      if (prev.left !== next.left) onTouchDir('left', next.left);
      if (prev.right !== next.right) onTouchDir('right', next.right);
      lastDirsRef.current = next;
      setPadDirs(next);
    },
    [onTouchDir],
  );

  const releaseTouchPad = useCallback(() => {
    activePointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    applyTouchDirections({ up: false, down: false, left: false, right: false });
  }, [applyTouchDirections]);

  // Libera direcciones si aparece un modal mientras el pulgar está presionado
  useEffect(() => {
    if (hasOpenModal) {
      releaseTouchPad();
    }
  }, [hasOpenModal, releaseTouchPad]);

  const updateTouchPadFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = padRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const maxRadius = Math.max(18, rect.width * 0.28);
      setKnobOffset(clampTouchKnobOffset(dx, dy, maxRadius));
      applyTouchDirections(resolveTouchPadDirections(dx, dy, 8));
    },
    [applyTouchDirections],
  );

  const showTouchPad =
    !hasOpenModal &&
    (settings.touchControls === 'always' || (settings.touchControls === 'auto' && isTouchDevice));

  const energyTone =
    game.energy <= 25 ? 'bg-red-500' : game.energy <= 55 ? 'bg-amber-500' : 'bg-teal-500';
  const energyStateLabel =
    game.energy <= 25 ? 'Agotado' : game.energy <= 55 ? 'Cansado' : 'Óptimo';

  const promptLabel =
    nearbyStation !== -1
      ? nearbyStation === 0 && game.activeProject
        ? `Continuar "${game.activeProject.title}"`
        : STATION_PROMPTS[nearbyStation]
      : '';

  const activeSellingGame = game.releasedGames.find((g) => g.activeOnMarket);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-4">
      {/* Barra superior compacta y responsiva */}
      <div className="flex items-start justify-between gap-2">
        {/* Esquina superior izquierda: Estudio, Fecha real, Fondos, Energía y barra semanal de ventas */}
        <div className="flex min-w-0 flex-col gap-1">
          <div className="pointer-events-auto retro-panel flex min-w-0 max-w-full items-center gap-2 px-2 py-1 sm:gap-3 sm:px-3 sm:py-2 [@media(max-height:460px)]:px-2 [@media(max-height:460px)]:py-1">
            <div className="h-8 w-8 shrink-0 overflow-hidden border-2 border-slate-600 bg-[#1a1e2a] sm:h-11 sm:w-11 [@media(max-height:460px)]:h-8 [@media(max-height:460px)]:w-8">
              <canvas ref={portraitRef} width={96} height={96} className="pixelated h-full w-full" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-300 sm:gap-1.5 sm:text-xs">
                <span className="font-pixel max-w-[92px] truncate text-xs font-bold text-white sm:max-w-[160px] sm:text-sm">
                  {game.studioName}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  data-testid="hud-calendar"
                  className="font-mono-num whitespace-nowrap text-[10px] text-teal-300 sm:text-xs"
                >
                  {formatCalendarDate(game.year, game.month, game.day, game.totalDays)} ·{' '}
                  {formatTimeOfDay(game.dayMinutes)}
                </span>
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 sm:mt-1 sm:gap-x-3">
                <div className="whitespace-nowrap">
                  <span className="hidden text-[10px] uppercase tracking-wider text-slate-400 sm:inline">
                    Fondos{' '}
                  </span>
                  <span
                    data-testid="hud-cash"
                    className={`font-mono-num text-xs font-bold sm:text-sm ${
                      game.cash < 300 ? 'text-red-400' : 'text-amber-300'
                    }`}
                  >
                    ${game.cash.toLocaleString('es-ES')}
                  </span>
                </div>

                <div className="flex items-center gap-1 whitespace-nowrap sm:gap-1.5">
                  <span className="hidden text-[10px] uppercase tracking-wider text-slate-400 sm:inline">
                    Energía
                  </span>
                  <div className="h-1.5 w-11 border border-slate-700 bg-[#0e1017] sm:h-2.5 sm:w-20">
                    <div
                      className={`h-full transition-[width] duration-200 ${energyTone}`}
                      style={{ width: `${Math.max(0, Math.min(100, game.energy))}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-[10px] text-slate-200 sm:text-xs">
                    {Math.round(game.energy)}%
                    <span className="hidden md:inline"> · {energyStateLabel}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Barra diaria de ventas activas cuando hay algún juego en tiendas */}
          {activeSellingGame && (
            <div
              data-testid="hud-sales-bar"
              className="pointer-events-auto retro-panel flex items-center justify-between gap-2 px-2.5 py-1 text-[10px] sm:gap-3 sm:px-3 sm:py-1.5 sm:text-[11px]"
            >
              <div className="min-w-0">
                <span className="truncate font-semibold text-white">{activeSellingGame.title}</span>
                <span className="ml-1.5 font-mono-num text-slate-400">
                  Día {activeSellingGame.salesCycleDay}/7
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <div className="h-1.5 w-12 border border-slate-700 bg-[#0e1017] sm:h-2 sm:w-16">
                  <div
                    className="h-full bg-amber-400 transition-[width] duration-200"
                    style={{ width: `${Math.round((activeSellingGame.salesCycleDay / 7) * 100)}%` }}
                  />
                </div>
                <span className="font-mono-num font-bold text-amber-300">
                  +${activeSellingGame.pendingWeeklyRevenue.toLocaleString('es-ES')}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Esquina superior derecha: Controles compactos */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPortfolio();
            }}
            aria-label="Abrir historial de juegos y estudio"
            title="Historial del estudio"
            className="retro-btn-secondary flex h-8 items-center gap-1 px-2 text-xs font-semibold whitespace-nowrap sm:h-10 sm:gap-1.5 sm:px-3"
          >
            <Briefcase className="h-3.5 w-3.5 text-amber-400 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="hidden md:inline">Estudio</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={settings.muted ? 'Activar audio' : 'Silenciar audio'}
            title="Audio [M]"
            className="retro-btn-secondary flex h-8 w-8 items-center justify-center sm:h-10 sm:w-10"
          >
            {settings.muted ? (
              <VolumeX className="h-3.5 w-3.5 text-slate-400 sm:h-4 sm:w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-teal-400 sm:h-4 sm:w-4" aria-hidden="true" />
            )}
          </button>

          {isPhone && onToggleFullscreen && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-fullscreen-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleFullscreen();
              }}
              aria-label={
                isFullscreen
                  ? 'Salir de pantalla completa'
                  : 'Pantalla completa y modo horizontal'
              }
              title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa horizontal'}
              className="retro-btn-secondary flex h-8 w-8 items-center justify-center sm:h-10 sm:w-10"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5 text-amber-300 sm:h-4 sm:w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 text-teal-400 sm:h-4 sm:w-4" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            aria-label="Configuraciones"
            title="Configuraciones"
            className="retro-btn-secondary flex h-8 w-8 items-center justify-center sm:h-10 sm:w-10"
          >
            <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pausar juego"
            title="Pausa [Esc]"
            className="retro-btn-secondary flex h-8 w-8 items-center justify-center sm:h-10 sm:w-10"
          >
            <Pause className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Zona inferior: en escritorio muestra aviso centrado; en táctil muestra control continuo + botón compacto */}
      <div className="flex flex-col gap-2">
        {!hasOpenModal && nearbyStation !== -1 && !showTouchPad && (
          <div className="pointer-events-auto mx-auto">
            <button
              type="button"
              data-testid="interact-prompt"
              onClick={() => onInteract(nearbyStation)}
              className="retro-btn-primary flex items-center gap-3 px-5 py-3 text-sm font-bold whitespace-nowrap"
            >
              <span className="border border-amber-900 bg-amber-200 px-1.5 py-0.5 font-mono-num text-xs text-amber-950">
                E
              </span>
              <span>{promptLabel}</span>
            </button>
          </div>
        )}

        {showTouchPad && (
          <div className="flex items-end justify-between gap-3">
            {/* Control direccional ergonómico de 8 direcciones con seguimiento táctil continuo */}
            <div
              ref={padRef}
              role="application"
              aria-label="Cruceta de movimiento táctil"
              data-testid="mobile-touch-dpad"
              onPointerDown={(e) => {
                e.preventDefault();
                activePointerIdRef.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateTouchPadFromPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (activePointerIdRef.current !== e.pointerId) return;
                updateTouchPadFromPointer(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                if (activePointerIdRef.current !== e.pointerId) return;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                releaseTouchPad();
              }}
              onPointerCancel={releaseTouchPad}
              className="pointer-events-auto relative flex h-28 w-28 touch-none select-none items-center justify-center rounded-full border-2 border-slate-600/80 bg-[#12151e]/80 shadow-lg [@media(max-height:460px)]:h-24 [@media(max-height:460px)]:w-24"
            >
              {/* Brazos direccionales visuales */}
              <ArrowUp
                className={`absolute top-2 left-1/2 h-4 w-4 -translate-x-1/2 transition-colors ${
                  padDirs.up ? 'text-amber-400' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              <ArrowDown
                className={`absolute bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 transition-colors ${
                  padDirs.down ? 'text-amber-400' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              <ArrowLeft
                className={`absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 transition-colors ${
                  padDirs.left ? 'text-amber-400' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              <ArrowRight
                className={`absolute top-1/2 right-2 h-4 w-4 -translate-y-1/2 transition-colors ${
                  padDirs.right ? 'text-amber-400' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />

              {/* Perilla central flotante que sigue el pulgar */}
              <div
                className={`pointer-events-none h-10 w-10 rounded-full border-2 transition-colors [@media(max-height:460px)]:h-9 [@media(max-height:460px)]:w-9 ${
                  padDirs.up || padDirs.down || padDirs.left || padDirs.right
                    ? 'border-amber-400 bg-amber-500/35'
                    : 'border-slate-500 bg-[#222738]/90'
                }`}
                style={{
                  transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
                }}
              />
            </div>

            {/* Botón de acción táctil compacto derecha */}
            <button
              type="button"
              data-testid={nearbyStation !== -1 ? 'interact-prompt' : undefined}
              disabled={nearbyStation === -1}
              onClick={() => nearbyStation !== -1 && onInteract(nearbyStation)}
              className={`pointer-events-auto flex items-center justify-center gap-1.5 font-bold whitespace-nowrap transition-opacity ${
                nearbyStation !== -1
                  ? 'retro-btn-primary min-h-11 px-3.5 py-2 text-xs sm:min-h-12 sm:px-4 sm:text-sm'
                  : 'h-10 border-2 border-slate-700/80 bg-[#12151e]/75 px-3 text-[11px] text-slate-400 opacity-60'
              }`}
            >
              <span
                className={`px-1.5 py-0.5 font-mono-num text-[10px] ${
                  nearbyStation !== -1
                    ? 'border border-amber-900 bg-amber-200 text-amber-950'
                    : 'border border-slate-700 bg-slate-800 text-slate-400'
                }`}
              >
                E
              </span>
              <span>
                {nearbyStation !== -1
                  ? nearbyStation === 0 && game.activeProject
                    ? 'Continuar PC'
                    : STATION_SHORT_PROMPTS[nearbyStation]
                  : 'Acércate'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

