/**
 * Pantalla de resultados de lanzamiento y críticas realistas del 1 al 10
 * calculadas de forma determinista por el script Lua WebAssembly.
 * Explica que el juego entra en tiendas hoy y sus ventas se acumulan día a día
 * para liquidarse semanalmente cada 7 días según su nota y alcance.
 */

import React, { useMemo } from 'react';
import { AlertTriangle, Award, CalendarClock, CheckCircle2 } from 'lucide-react';
import { sharedRustEngine } from '../engine/rustEngine';
import { GAME_SCOPES, GENRES, PLATFORMS, THEMES, type ReleasedGame } from '../types/game';

interface ReviewResultsModalProps {
  game: ReleasedGame;
  onClose: () => void;
}

export const ReviewResultsModal: React.FC<ReviewResultsModalProps> = ({ game, onClose }) => {
  const boxArtUrl = useMemo(
    () =>
      sharedRustEngine.renderBoxArtDataUrl(
        GENRES[game.genre].numericId,
        THEMES[game.theme].numericId,
        PLATFORMS[game.platform].numericId,
        game.averageScore,
      ),
    [game],
  );

  const scoreTone =
    game.averageScore >= 8
      ? 'text-teal-300'
      : game.averageScore >= 5.5
        ? 'text-amber-300'
        : 'text-red-400';

  const scopeDef = GAME_SCOPES[game.scope] ?? GAME_SCOPES.indie;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-results-title"
      data-testid="review-results-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-5"
    >
      <div className="retro-panel flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden text-[#eef1f7]">
        {/* Cabecera */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-700 bg-[#171b27] px-3.5 py-2.5 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            {boxArtUrl && (
              <img
                src={boxArtUrl}
                alt={`Carátula de ${game.title}`}
                className="pixelated h-16 w-13 shrink-0 border-2 border-slate-600 sm:h-24 sm:w-20"
              />
            )}
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-amber-400 sm:text-xs">
                Estreno en Tiendas · {scopeDef.name} · {PLATFORMS[game.platform].name}
              </p>
              <h2
                id="review-results-title"
                className="font-pixel truncate text-lg font-bold text-white sm:text-2xl"
              >
                {game.title}
              </h2>
              <p className="mt-0.5 truncate text-[11px] text-slate-300 sm:mt-1 sm:text-xs">
                {GENRES[game.genre].name} · {THEMES[game.theme].name} · {game.synergyLabel}
              </p>
            </div>
          </div>

          <div className="retro-inset shrink-0 px-3 py-1.5 text-center sm:px-5 sm:py-3">
            <span className="block text-[9px] uppercase tracking-wider text-slate-400 sm:text-[10px]">
              Nota Media
            </span>
            <span
              data-testid="review-avg-score"
              className={`font-mono-num text-xl font-bold sm:text-3xl ${scoreTone}`}
            >
              {game.averageScore.toFixed(1)}
            </span>
            <span className="font-mono-num text-xs text-slate-400 sm:text-sm"> / 10</span>
          </div>
        </div>

        <div className="flex-1 space-y-3.5 overflow-y-auto p-3 sm:space-y-5 sm:p-6">
          {/* Aviso de hardware si ocurrió */}
          {game.hardwareWarning && (
            <div className="flex items-start gap-2.5 border-2 border-red-500/70 bg-red-950/45 p-2.5 text-xs text-red-200 sm:gap-3 sm:p-3.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
              <p>{game.hardwareWarning}</p>
            </div>
          )}

          {/* Explicación de barra diaria y cobro semanal */}
          <div className="flex items-start gap-2.5 border-2 border-teal-500/60 bg-teal-950/35 p-2.5 text-[11px] text-teal-100 sm:gap-3 sm:p-3.5 sm:text-xs">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
            <p>
              <strong>Distribución en marcha:</strong> cada día que pase subirá la barra de ventas
              de <strong>{game.title}</strong> y{' '}
              <strong>cada 7 días recibirás la liquidación</strong> con tus estadísticas semanales.
            </p>
          </div>

          {/* Métricas de estreno */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
            <div className="retro-inset p-2.5 sm:p-3.5">
              <span className="text-[11px] text-slate-400 sm:text-xs">Demanda inicial</span>
              <p className="font-mono-num mt-0.5 whitespace-nowrap text-sm font-bold text-white sm:mt-1 sm:text-lg">
                ~{game.dailyPotentialUnits}/día
              </p>
            </div>
            <div className="retro-inset p-2.5 sm:p-3.5">
              <span className="text-[11px] text-slate-400 sm:text-xs">Vida en tiendas</span>
              <p className="font-mono-num mt-0.5 whitespace-nowrap text-sm font-bold text-amber-300 sm:mt-1 sm:text-lg">
                ~{game.maxMarketDays} días
              </p>
            </div>
            <div className="retro-inset p-2.5 sm:p-3.5">
              <span className="text-[11px] text-slate-400 sm:text-xs">Diseño</span>
              <p className="font-mono-num mt-0.5 whitespace-nowrap text-sm font-bold text-amber-300 sm:mt-1 sm:text-lg">
                {game.designPoints ?? 0} pts
              </p>
            </div>
            <div className="retro-inset p-2.5 sm:p-3.5">
              <span className="text-[11px] text-slate-400 sm:text-xs">Tecnología</span>
              <p className="font-mono-num mt-0.5 whitespace-nowrap text-sm font-bold text-teal-300 sm:mt-1 sm:text-lg">
                {game.techPoints ?? 0} pts
              </p>
            </div>
            <div className="retro-inset col-span-2 p-2.5 sm:col-span-1 sm:p-3.5">
              <span className="text-[11px] text-slate-400 sm:text-xs">Bugs finales</span>
              <p
                className={`font-mono-num mt-0.5 whitespace-nowrap text-sm font-bold sm:mt-1 sm:text-lg ${
                  game.bugsLeft > 0 ? 'text-red-400' : 'text-teal-300'
                }`}
              >
                {game.bugsLeft}
              </p>
            </div>
          </div>

          {/* 4 Críticas de la prensa */}
          <div>
            <h3 className="font-pixel flex items-center gap-2 text-base font-bold text-white sm:text-lg">
              <Award className="h-4 w-4 text-amber-400 sm:h-5 sm:w-5" aria-hidden="true" />
              Críticas de la prensa especializada
            </h3>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:mt-3 sm:grid-cols-2 sm:gap-3">
              {game.reviews.map((rev) => (
                <div key={rev.magazine} className="retro-inset flex flex-col justify-between p-3 sm:p-4">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <div>
                        <p className="text-xs font-bold text-amber-300 sm:text-sm">{rev.magazine}</p>
                        <p className="text-[10px] text-slate-400 sm:text-[11px]">
                          Por {rev.criticName}
                        </p>
                      </div>
                      <span
                        className={`font-mono-num text-lg font-bold sm:text-xl ${
                          rev.score >= 8
                            ? 'text-teal-300'
                            : rev.score >= 5.5
                              ? 'text-amber-300'
                              : 'text-red-400'
                        }`}
                      >
                        {rev.score.toFixed(1)}/10
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-200">{rev.verdict}</p>
                  </div>

                  {rev.highlights.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-x-2 gap-y-1 border-t border-slate-800/80 pt-2 text-[10px] text-slate-400 sm:mt-3 sm:text-[11px]">
                      {rev.highlights.slice(0, 3).map((h, i) => (
                        <span key={h}>
                          {i > 0 && '· '}
                          {h}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t-2 border-slate-700 bg-[#171b27] px-3.5 py-2.5 sm:px-6 sm:py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="retro-btn-primary flex items-center gap-2 px-5 py-2 text-xs font-bold whitespace-nowrap sm:py-2.5 sm:text-sm"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Volver al garaje
          </button>
        </div>
      </div>
    </div>
  );
};

