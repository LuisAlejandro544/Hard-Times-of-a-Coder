/**
 * Modales secundarios del garaje y ciclo de vida del juego:
 * - Pizarra del Estudio (estadísticas, habilidades y consejos técnicos)
 * - Sofá de Descanso (Siesta 1 día +38% o Descanso largo 3 días +75%)
 * - Pausa (`Esc` / `P`) con fecha real completa
 * - Fin de partida / Bancarrota con métricas finales
 */

import React from 'react';
import { BedDouble, ClipboardList, Pause, RotateCcw, Settings, Trophy, X } from 'lucide-react';
import { formatCalendarDate, MONTHLY_GARAGE_RENT } from '../engine/gameLogic';
import type { SaveGameState } from '../types/game';

interface CorkboardModalProps {
  game: SaveGameState;
  onClose: () => void;
}

export const CorkboardModal: React.FC<CorkboardModalProps> = ({ game, onClose }) => {
  const bestGame = game.releasedGames.reduce(
    (best, cur) => (!best || cur.averageScore > best.averageScore ? cur : best),
    null as SaveGameState['releasedGames'][number] | null,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="corkboard-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-4"
    >
      <div className="retro-panel max-h-[94dvh] w-full max-w-lg overflow-y-auto p-3.5 text-[#eef1f7] sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-700 pb-2.5 sm:pb-3">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <ClipboardList className="h-4 w-4 text-amber-400 sm:h-5 sm:w-5" aria-hidden="true" />
            <h2 id="corkboard-title" className="font-pixel text-lg font-bold text-amber-400 sm:text-2xl">
              Pizarra del Estudio
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar pizarra"
            className="retro-btn-secondary p-1.5 sm:p-2"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 space-y-3 sm:mt-4 sm:space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="retro-inset p-3">
              <span className="text-xs text-slate-400">Desarrollador</span>
              <p className="mt-0.5 text-sm font-bold text-white">{game.developerName}</p>
            </div>
            <div className="retro-inset p-3">
              <span className="text-xs text-slate-400">Seguidores</span>
              <p className="font-mono-num mt-0.5 text-sm font-bold text-teal-300">
                {game.fans.toLocaleString('es-ES')}
              </p>
            </div>
          </div>

          <div className="retro-inset p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Notas de producción ({game.year})
            </p>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-300">
              <li>
                El <strong>Gobodore 64</strong> tiene 64 KB estrictos: evita poner Gráficos y Mundo
                en &quot;Más&quot; si dejas Optimización en &quot;Menos&quot;.
              </li>
              <li>
                Las fases tardan más o menos días según la complejidad del motor, módulos y tu
                estadística de <strong>Velocidad</strong>.
              </li>
              <li>
                Las ventas suben en una barra diaria y se cobran cada <strong>7 días</strong>; los
                juegos mejor puntuados aguantan muchos más días en tiendas.
              </li>
              <li>
                Cada fin de mes se descuentan{' '}
                <strong className="font-mono-num">${MONTHLY_GARAGE_RENT}</strong> de alquiler del
                garaje.
              </li>
            </ul>
          </div>

          {bestGame && (
            <div className="retro-inset flex items-center justify-between p-3.5">
              <div className="flex items-center gap-2.5">
                <Trophy className="h-5 w-5 text-amber-400" aria-hidden="true" />
                <div>
                  <p className="text-xs text-slate-400">Mejor lanzamiento</p>
                  <p className="text-sm font-bold text-white">{bestGame.title}</p>
                </div>
              </div>
              <span className="font-mono-num text-lg font-bold text-teal-300">
                {bestGame.averageScore.toFixed(1)}/10
              </span>
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="retro-btn-primary px-5 py-2 text-sm font-bold"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};

interface SofaRestModalProps {
  energy: number;
  onShortRest: () => void;
  onRest: () => void;
  onClose: () => void;
}

export const SofaRestModal: React.FC<SofaRestModalProps> = ({
  energy,
  onShortRest,
  onRest,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sofa-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-4"
    >
      <div className="retro-panel max-h-[94dvh] w-full max-w-md overflow-y-auto p-3.5 text-[#eef1f7] sm:p-6">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <BedDouble className="h-5 w-5 text-amber-400 sm:h-6 sm:w-6" aria-hidden="true" />
          <h2 id="sofa-title" className="font-pixel text-lg font-bold text-white sm:text-2xl">
            Sofá de descanso
          </h2>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-slate-300 sm:mt-3 sm:text-sm">
          Puedes tomar una <strong className="text-teal-300">siesta (+38% energía · 1 día)</strong>{' '}
          o descansar <strong className="text-amber-300">3 días (+75% energía)</strong> mientras
          avanzan las barras diarias de ventas y la competencia.
        </p>
        <p className="mt-2 font-mono-num text-xs text-slate-400">
          Energía actual: {Math.round(energy)}%
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2 sm:mt-6 sm:gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="retro-btn-secondary px-3.5 py-2 text-xs font-semibold sm:px-4 sm:text-sm"
          >
            Cancelar
          </button>
          <button
            type="button"
            data-testid="btn-siesta-sofa"
            disabled={energy >= 100}
            onClick={onShortRest}
            className="retro-btn-secondary px-3.5 py-2 text-xs font-bold text-teal-300 disabled:opacity-45 sm:px-4 sm:text-sm"
          >
            Siesta 1 día (+38%)
          </button>
          <button
            type="button"
            data-testid="btn-semana-sofa"
            onClick={onRest}
            className="retro-btn-primary px-4 py-2 text-xs font-bold sm:px-5 sm:text-sm"
          >
            Descansar 3 días (+75%)
          </button>
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  game: SaveGameState;
  onResume: () => void;
  onOpenSettings: () => void;
  onQuitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  game,
  onResume,
  onOpenSettings,
  onQuitToTitle,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      data-testid="pause-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4"
    >
      <div className="retro-panel max-h-[94dvh] w-full max-w-sm overflow-y-auto p-4 text-[#eef1f7] sm:p-6">
        <div className="flex items-center gap-3 border-b border-slate-700 pb-2.5 sm:pb-3">
          <Pause className="h-5 w-5 text-amber-400" aria-hidden="true" />
          <div>
            <h2 id="pause-title" className="font-pixel text-xl font-bold text-white sm:text-2xl">
              Pausa
            </h2>
            <p className="text-xs text-slate-400">
              {game.studioName} ·{' '}
              {formatCalendarDate(game.year, game.month, game.day, game.totalDays)}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:mt-5 sm:gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="retro-btn-primary w-full py-2.5 text-sm font-bold"
          >
            Reanudar partida
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="retro-btn-secondary flex w-full items-center justify-center gap-2 py-2.5 text-sm font-semibold"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            Configuraciones
          </button>
          <button
            type="button"
            onClick={onQuitToTitle}
            className="retro-btn-secondary w-full py-2.5 text-sm font-semibold text-slate-300"
          >
            Guardar y salir al menú
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  game: SaveGameState;
  onRestartNew: () => void;
  onBackToTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  game,
  onRestartNew,
  onBackToTitle,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-4"
    >
      <div className="retro-panel max-h-[94dvh] w-full max-w-md overflow-y-auto p-4 text-[#eef1f7] sm:p-6">
        <h2 id="gameover-title" className="font-pixel text-2xl font-bold text-red-400 sm:text-3xl">
          Bancarrota del Estudio
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
          Los gastos del garaje y las licencias superaron el límite de crédito de{' '}
          <strong>{game.studioName}</strong>.
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
          <div className="retro-inset p-3">
            <span className="text-[11px] text-slate-400">Días</span>
            <p className="font-mono-num text-lg font-bold text-white">{game.totalDays}</p>
          </div>
          <div className="retro-inset p-3">
            <span className="text-[11px] text-slate-400">Juegos</span>
            <p className="font-mono-num text-lg font-bold text-amber-300">
              {game.releasedGames.length}
            </p>
          </div>
          <div className="retro-inset p-3">
            <span className="text-[11px] text-slate-400">Fans</span>
            <p className="font-mono-num text-lg font-bold text-teal-300">{game.fans}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={onBackToTitle}
            className="retro-btn-secondary px-4 py-2.5 text-sm font-semibold"
          >
            Menú principal
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onRestartNew}
            className="retro-btn-primary flex items-center gap-2 px-5 py-2.5 text-sm font-bold"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Intentar de nuevo
          </button>
        </div>
      </div>
    </div>
  );
};
