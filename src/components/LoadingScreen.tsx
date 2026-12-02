/**
 * Pantalla de carga retro para la inicialización del motor Rust/Lua WebAssembly
 * y para la transición hacia el garaje tras crear o continuar una partida.
 */

import React from 'react';

interface LoadingScreenProps {
  title: string;
  subtitle: string;
  progress: number; // 0..100
  error?: string | null;
  onRetry?: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  title,
  subtitle,
  progress,
  error,
  onRetry,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      data-testid="loading-screen"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#11131a] px-6 text-[#eef1f7]"
    >
      <div className="retro-panel w-full max-w-md p-7">
        <div className="flex items-center gap-4">
          {/* Icono pixel art de disquete 3.5" en SVG inline */}
          <svg
            viewBox="0 0 24 24"
            className="h-12 w-12 shrink-0"
            aria-hidden="true"
          >
            <rect x="2" y="2" width="20" height="20" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" />
            <rect x="6" y="2" width="10" height="7" fill="#cbd5e1" />
            <rect x="12" y="3" width="2.5" height="4.5" fill="#1e293b" />
            <rect x="5" y="12" width="14" height="8" fill="#f8fafc" />
            <rect x="7" y="14" width="10" height="1.5" fill="#d97706" />
            <rect x="7" y="17" width="7" height="1.5" fill="#64748b" />
          </svg>
          <div>
            <h1 className="font-pixel text-2xl font-bold tracking-tight text-amber-400">
              {title}
            </h1>
            <p className="mt-1 text-sm text-slate-300">{subtitle}</p>
          </div>
        </div>

        {error ? (
          <div className="mt-6 border border-red-500/60 bg-red-950/50 p-4 text-sm text-red-200">
            <p className="font-semibold">Error de inicialización</p>
            <p className="mt-1 text-xs text-red-300">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="retro-btn-primary mt-4 px-4 py-2 text-sm font-semibold whitespace-nowrap"
              >
                Reintentar carga
              </button>
            )}
          </div>
        ) : (
          <div className="mt-6">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Preparando entorno</span>
              <span className="font-mono-num font-semibold text-amber-300">
                {clamped}%
              </span>
            </div>
            <div className="retro-inset mt-2 h-5 w-full p-1">
              <div
                className="h-full bg-amber-500 transition-[width] duration-150 ease-out"
                style={{ width: `${clamped}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
