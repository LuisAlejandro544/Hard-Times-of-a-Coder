/**
 * Menú principal del juego sobre una vista en vivo del garaje renderizada
 * por el motor pixel art en Rust WebAssembly.
 * Ofrece exactamente las acciones principales: "Continuar partida",
 * "Nueva partida" y "Configuraciones".
 */

import React from 'react';
import { FolderOpen, Play, Settings } from 'lucide-react';
import { formatCalendarDate } from '../engine/gameLogic';
import type { SaveGameState } from '../types/game';

interface TitleScreenProps {
  savedGame: SaveGameState | null;
  onContinue: () => void;
  onNewGame: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedGame,
  onContinue,
  onNewGame,
  onOpenSettings,
}) => {
  return (
    <div
      data-testid="title-screen"
      className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto p-6 sm:p-10 md:p-14 [@media(max-height:480px)]:p-4"
      style={{
        background:
          'linear-gradient(95deg, rgba(14, 16, 24, 0.92) 0%, rgba(14, 16, 24, 0.72) 48%, rgba(14, 16, 24, 0.25) 100%)',
      }}
    >
      <div className="max-w-xl">
        {/* Emblema SVG personalizado estilo placa retro de 1993 */}
        <div className="inline-flex items-center gap-3">
          <svg viewBox="0 0 44 44" className="h-11 w-11 shrink-0" aria-hidden="true">
            <rect x="2" y="2" width="40" height="40" fill="#1b2030" stroke="#f59e0b" strokeWidth="2.5" />
            <rect x="8" y="8" width="28" height="19" fill="#0f2933" stroke="#14b8a6" strokeWidth="2" />
            <rect x="12" y="13" width="12" height="3" fill="#2dd4bf" />
            <rect x="12" y="19" width="18" height="2.5" fill="#f59e0b" />
            <rect x="15" y="31" width="14" height="5" fill="#cbd5e1" />
          </svg>
          <span className="text-sm font-medium text-amber-300/90">
            Año 1993 · Garaje de Desarrollo
          </span>
        </div>

        <h1 className="font-pixel mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl [@media(max-height:480px)]:mt-2 [@media(max-height:480px)]:text-3xl">
          HARD TIMES OF A CODER
        </h1>
        <p className="mt-3 max-w-md text-base leading-relaxed text-slate-300 [@media(max-height:480px)]:mt-1.5 [@media(max-height:480px)]:text-xs">
          Comienza desde tu garaje en la era del PC-DOS, el Gobodore 64 y los
          primeros días de la Web. Diseña con criterio, controla la memoria y
          sobrevive a la crítica especializada.
        </p>

        {/* Acciones principales del menú */}
        <nav
          aria-label="Menú principal"
          className="mt-6 flex max-w-sm flex-col gap-2.5 sm:mt-8 sm:gap-3 [@media(max-height:480px)]:mt-3 [@media(max-height:480px)]:gap-2"
        >
          <button
            type="button"
            disabled={!savedGame}
            onClick={onContinue}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 text-left font-semibold sm:px-5 sm:py-3.5 [@media(max-height:480px)]:py-2 ${
              savedGame
                ? 'retro-btn-primary'
                : 'cursor-not-allowed border-2 border-slate-800 bg-slate-900/70 text-slate-500'
            }`}
          >
            <span className="flex shrink-0 items-center gap-2.5 text-sm sm:gap-3 sm:text-base">
              <FolderOpen className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden="true" />
              Continuar partida
            </span>
            {savedGame ? (
              <span className="font-mono-num min-w-0 truncate text-[11px] opacity-90 sm:text-xs">
                {savedGame.studioName} · ${savedGame.cash}
              </span>
            ) : (
              <span className="text-xs font-normal text-slate-500">Vacío</span>
            )}
          </button>

          {savedGame && (
            <p className="px-1 text-[11px] text-slate-400 sm:text-xs">
              Último guardado: {savedGame.developerName} ·{' '}
              {formatCalendarDate(savedGame.year, savedGame.month, savedGame.day, savedGame.totalDays)} ·{' '}
              {savedGame.releasedGames.length} juegos publicados
            </p>
          )}

          <button
            type="button"
            data-start="true"
            onClick={onNewGame}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm font-semibold sm:px-5 sm:py-3.5 sm:text-base [@media(max-height:480px)]:py-2 ${
              savedGame ? 'retro-btn-secondary' : 'retro-btn-primary'
            }`}
          >
            <span className="flex items-center gap-2.5 sm:gap-3">
              <Play className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden="true" />
              Nueva partida
            </span>
            <span className="text-[11px] opacity-80 sm:text-xs">Crear personaje</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="retro-btn-secondary flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm font-semibold sm:px-5 sm:py-3.5 sm:text-base [@media(max-height:480px)]:py-2"
          >
            <span className="flex items-center gap-2.5 sm:gap-3">
              <Settings className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden="true" />
              Configuraciones
            </span>
            <span className="text-[11px] text-slate-400 sm:text-xs">Audio y pantalla</span>
          </button>
        </nav>
      </div>

      {/* Línea plana de controles en el margen inferior */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
        <span>WASD / Flechas Moverse</span>
        <span aria-hidden="true">·</span>
        <span>E Interactuar en el garaje</span>
        <span aria-hidden="true">·</span>
        <span>Esc Pausa</span>
      </div>
    </div>
  );
};
