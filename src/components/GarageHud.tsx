/**
 * HUD perimetral del garaje (<=15% de huella visual).
 * Muestra retrato pixel art renderizado por Rust, fecha real completa (día, fecha, mes, año y hora),
 * fondos, energía, barra diaria de ventas activas hacia la liquidación semanal,
 * botones rápidos (Estudio/Competencia, Audio, Ajustes, Pausa), aviso `[E]` y cruceta táctil.
 */

import React, { useEffect, useRef } from 'react';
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

  useEffect(() => {
    const canvas = portraitRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    sharedRustEngine.setAppearance(game.appearance);
    sharedRustEngine.blitCharacterPreview(ctx, 0, 0, false);
  }, [game.appearance]);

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
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Barra superior compacta y responsiva */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Esquina superior izquierda: Estudio, Fecha real, Fondos, Energía y barra semanal de ventas */}
        <div className="flex flex-col gap-1.5">
          <div className="pointer-events-auto retro-panel flex min-w-0 max-w-full items-center gap-2.5 px-2.5 py-1.5 sm:gap-3 sm:px-3 sm:py-2">
            <div className="h-10 w-10 shrink-0 overflow-hidden border-2 border-slate-600 bg-[#1a1e2a] sm:h-11 sm:w-11">
              <canvas ref={portraitRef} width={96} height={96} className="pixelated h-full w-full" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-300">
                <span className="font-pixel max-w-[110px] truncate text-sm font-bold text-white sm:max-w-[160px]">
                  {game.studioName}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  data-testid="hud-calendar"
                  className="font-mono-num whitespace-nowrap text-[11px] text-teal-300 sm:text-xs"
                >
                  {formatCalendarDate(game.year, game.month, game.day, game.totalDays)} ·{' '}
                  {formatTimeOfDay(game.dayMinutes)}
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                <div className="whitespace-nowrap">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">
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

                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">
                    Energía
                  </span>
                  <div className="h-2 w-14 border border-slate-700 bg-[#0e1017] sm:h-2.5 sm:w-20">
                    <div
                      className={`h-full transition-[width] duration-200 ${energyTone}`}
                      style={{ width: `${Math.max(0, Math.min(100, game.energy))}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-[11px] text-slate-200 sm:text-xs">
                    {Math.round(game.energy)}% · {energyStateLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Barra diaria de ventas activas cuando hay algún juego en tiendas */}
          {activeSellingGame && (
            <div
              data-testid="hud-sales-bar"
              className="pointer-events-auto retro-panel flex items-center justify-between gap-3 px-3 py-1.5 text-[11px]"
            >
              <div className="min-w-0">
                <span className="font-semibold text-white">{activeSellingGame.title}</span>
                <span className="ml-2 font-mono-num text-slate-400">
                  Día {activeSellingGame.salesCycleDay}/7
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-16 border border-slate-700 bg-[#0e1017]">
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
            className="retro-btn-secondary flex h-9 items-center gap-1.5 px-2.5 text-xs font-semibold whitespace-nowrap sm:h-10 sm:px-3"
          >
            <Briefcase className="h-4 w-4 text-amber-400" aria-hidden="true" />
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
            className="retro-btn-secondary flex h-9 w-9 items-center justify-center sm:h-10 sm:w-10"
          >
            {settings.muted ? (
              <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-teal-400" aria-hidden="true" />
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
              className="retro-btn-secondary flex h-9 w-9 items-center justify-center sm:h-10 sm:w-10"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4 text-amber-300" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4 text-teal-400" aria-hidden="true" />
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
            className="retro-btn-secondary flex h-9 w-9 items-center justify-center sm:h-10 sm:w-10"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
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
            className="retro-btn-secondary flex h-9 w-9 items-center justify-center sm:h-10 sm:w-10"
          >
            <Pause className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Zona inferior: en escritorio muestra aviso centrado; en táctil muestra cruceta + botón de acción */}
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
            {/* Cruceta táctil izquierda */}
            <div className="pointer-events-auto grid grid-cols-3 gap-1 border-2 border-slate-700 bg-[#12151e]/90 p-1.5">
              <div />
              <button
                type="button"
                aria-label="Mover arriba"
                onPointerDown={() => onTouchDir('up', true)}
                onPointerUp={() => onTouchDir('up', false)}
                onPointerLeave={() => onTouchDir('up', false)}
                className="retro-btn-secondary flex h-11 w-11 items-center justify-center [@media(max-height:440px)]:h-9 [@media(max-height:440px)]:w-9"
              >
                <ArrowUp className="h-5 w-5" aria-hidden="true" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Mover izquierda"
                onPointerDown={() => onTouchDir('left', true)}
                onPointerUp={() => onTouchDir('left', false)}
                onPointerLeave={() => onTouchDir('left', false)}
                className="retro-btn-secondary flex h-11 w-11 items-center justify-center [@media(max-height:440px)]:h-9 [@media(max-height:440px)]:w-9"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Mover abajo"
                onPointerDown={() => onTouchDir('down', true)}
                onPointerUp={() => onTouchDir('down', false)}
                onPointerLeave={() => onTouchDir('down', false)}
                className="retro-btn-secondary flex h-11 w-11 items-center justify-center [@media(max-height:440px)]:h-9 [@media(max-height:440px)]:w-9"
              >
                <ArrowDown className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Mover derecha"
                onPointerDown={() => onTouchDir('right', true)}
                onPointerUp={() => onTouchDir('right', false)}
                onPointerLeave={() => onTouchDir('right', false)}
                className="retro-btn-secondary flex h-11 w-11 items-center justify-center [@media(max-height:440px)]:h-9 [@media(max-height:440px)]:w-9"
              >
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Botón de acción táctil derecha */}
            <button
              type="button"
              data-testid={nearbyStation !== -1 ? 'interact-prompt' : undefined}
              disabled={nearbyStation === -1}
              onClick={() => nearbyStation !== -1 && onInteract(nearbyStation)}
              className={`pointer-events-auto flex min-h-12 items-center justify-center px-4 py-3 text-sm font-bold whitespace-nowrap ${
                nearbyStation !== -1
                  ? 'retro-btn-primary'
                  : 'border-2 border-slate-700 bg-[#12151e]/85 text-slate-500'
              }`}
            >
              {nearbyStation !== -1
                ? nearbyStation === 0 && game.activeProject
                  ? 'Continuar PC'
                  : STATION_SHORT_PROMPTS[nearbyStation]
                : 'Acércate a un objeto'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
