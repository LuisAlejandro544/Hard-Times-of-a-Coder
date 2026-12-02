/**
 * Panel modular de Competencia y Noticias de la Industria para la estación de PC.
 * Muestra:
 * - Estudios rivales de los años 90 con sus logotipos SVG propios y cuota estimada.
 * - Lanzamientos recientes de competidores y fenómenos históricos por año/mes real.
 * - Tendencia de género activa en el mercado y feed de noticias / liquidaciones.
 */

import React from 'react';
import { Flame, Newspaper, Trophy, TrendingUp } from 'lucide-react';
import { COMPETITOR_STUDIOS } from '../engine/competitors';
import { GENRES, MONTH_NAMES, PLATFORMS, type CompetitorStudioId, type SaveGameState } from '../types/game';
import { CompetitorLogo } from './CompetitorLogo';

interface CompetitionPanelProps {
  game: SaveGameState;
}

export const CompetitionPanel: React.FC<CompetitionPanelProps> = ({ game }) => {
  const playerTotalUnits = game.releasedGames.reduce((acc, g) => acc + g.unitsSold, 0);
  const releases = game.competitorReleases ?? [];
  const news = game.newsFeed ?? [];

  const studioTotals = (Object.keys(COMPETITOR_STUDIOS) as CompetitorStudioId[]).map((sid) => {
    const studio = COMPETITOR_STUDIOS[sid];
    const studioGames = releases.filter((r) => r.studioId === sid);
    const totalUnits = studioGames.reduce((sum, r) => sum + r.estimatedUnits, 0);
    const best = studioGames.reduce(
      (top, cur) => (!top || cur.score > top.score ? cur : top),
      null as (typeof studioGames)[number] | null,
    );
    return { studio, gamesCount: studioGames.length, totalUnits, best };
  });

  return (
    <div data-testid="competition-panel" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-pixel text-xl font-bold text-amber-400">
            Competencia y Prensa del Sector ({game.year})
          </h3>
          <p className="text-xs text-slate-300">
            Estudios rivales activos, lanzamientos históricos y tendencias que impulsan la demanda.
          </p>
        </div>

        {game.trendingGenre && (
          <div className="flex items-center gap-2 border-2 border-amber-500/70 bg-amber-950/40 px-3 py-1.5 text-xs">
            <TrendingUp className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <span className="text-amber-200">
              Tendencia activa: <strong>{GENRES[game.trendingGenre].name}</strong> (+18% ventas)
            </span>
          </div>
        )}
      </div>

      {/* Estudios competidores con logotipo propio */}
      <div>
        <h4 className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-300">
          <Trophy className="h-4 w-4" aria-hidden="true" />
          Estudios Rivales y Tu Estudio
        </h4>

        <div className="mb-3 retro-inset flex flex-wrap items-center justify-between gap-3 border-2 border-teal-500/60 p-3.5">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
              Tu Estudio · Fundado en 1993
            </span>
            <p className="font-pixel text-lg font-bold text-white">{game.studioName}</p>
            <p className="text-xs text-slate-300">
              {game.releasedGames.length} juegos publicados · {game.fans.toLocaleString('es-ES')} fans
            </p>
          </div>
          <div className="text-right font-mono-num">
            <span className="block text-[10px] uppercase text-slate-400">Copias vendidas</span>
            <span className="text-lg font-bold text-amber-300">
              {playerTotalUnits.toLocaleString('es-ES')}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {studioTotals.map(({ studio, gamesCount, totalUnits, best }) => (
            <div key={studio.id} className="retro-inset flex items-start gap-3.5 p-3.5">
              <CompetitorLogo studioId={studio.id} size={44} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <h5 className="font-pixel text-base font-bold text-white">
                    {studio.name}
                  </h5>
                  <span className="font-mono-num shrink-0 text-[11px] text-slate-400">
                    {studio.country} · {studio.foundedYear}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-300">{studio.tagline}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2 text-[11px]">
                  <span className="text-slate-400">
                    {PLATFORMS[studio.favoritePlatform].name} · {gamesCount} títulos
                  </span>
                  <span className="font-mono-num font-bold text-amber-300">
                    {totalUnits.toLocaleString('es-ES')} uds.
                  </span>
                </div>
                {best && (
                  <p className="mt-1 text-[11px] text-teal-300">
                    Éxito reciente: <strong>{best.title}</strong> ({best.score.toFixed(1)}/10)
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Últimos lanzamientos de la competencia */}
      <div>
        <h4 className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
          <Flame className="h-4 w-4" aria-hidden="true" />
          Lanzamientos Recientes en Tiendas
        </h4>
        <div className="space-y-2">
          {releases.slice(0, 6).map((rel) => (
            <div
              key={rel.id}
              className={`retro-inset flex flex-wrap items-center justify-between gap-3 p-3 ${
                rel.isHistoricHit ? 'border-amber-500/70 bg-amber-950/20' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <CompetitorLogo studioId={rel.studioId} size={34} />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-pixel text-sm font-bold text-white">{rel.title}</span>
                    {rel.isHistoricHit && (
                      <span className="border border-amber-400/70 bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        HIT HISTÓRICO
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {rel.studioName} · {PLATFORMS[rel.platform].name} · {GENRES[rel.genre].name} ·{' '}
                    {String(rel.day).padStart(2, '0')} {MONTH_NAMES[(rel.month - 1) % 12]}{' '}
                    {rel.year}
                  </p>
                </div>
              </div>

              <div className="text-right font-mono-num">
                <span className="block text-sm font-bold text-teal-300">
                  {rel.score.toFixed(1)}/10
                </span>
                <span className="text-[11px] text-slate-400">
                  {rel.estimatedUnits.toLocaleString('es-ES')} copias
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Boletín de noticias históricas y del mercado */}
      <div>
        <h4 className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
          <Newspaper className="h-4 w-4 text-teal-400" aria-hidden="true" />
          Boletín de Noticias y Liquidaciones
        </h4>
        <div className="space-y-2">
          {news.slice(0, 8).map((item) => (
            <div key={item.id} className="retro-inset p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`font-bold ${
                    item.kind === 'historic_hit'
                      ? 'text-amber-300'
                      : item.kind === 'payout'
                        ? 'text-teal-300'
                        : 'text-white'
                  }`}
                >
                  {item.title}
                </span>
                <span className="font-mono-num text-[10px] text-slate-400">
                  {String(item.day).padStart(2, '0')} {MONTH_NAMES[(item.month - 1) % 12]}{' '}
                  {item.year}
                </span>
              </div>
              <p className="mt-1 text-slate-300">{item.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
