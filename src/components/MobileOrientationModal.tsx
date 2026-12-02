/**
 * Aviso modal recomendado al detectar un teléfono en orientación vertical.
 * Permite activar automáticamente la pantalla completa (ocultando la barra de navegación)
 * y el modo horizontal (`landscape`), o continuar en vertical si el jugador lo prefiere.
 */

import React, { useState } from 'react';
import { Maximize2, RotateCw, Smartphone, X } from 'lucide-react';
import { enterFullscreenAndLandscape } from '../engine/mobileViewport';

interface MobileOrientationModalProps {
  onDismiss: () => void;
  onFeedback: (msg: string) => void;
}

export const MobileOrientationModal: React.FC<MobileOrientationModalProps> = ({
  onDismiss,
  onFeedback,
}) => {
  const [busy, setBusy] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const handleActivateLandscape = async () => {
    setBusy(true);
    const result = await enterFullscreenAndLandscape();
    setBusy(false);
    setStatusNote(result.message);
    onFeedback(result.message);

    if (result.fullscreenEntered && result.orientationLocked) {
      onDismiss();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-orient-title"
      data-testid="mobile-orientation-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4"
    >
      <div className="retro-panel max-h-[94dvh] w-full max-w-md overflow-y-auto p-3.5 text-[#eef1f7] sm:p-5">
        <div className="flex items-start justify-between gap-2.5 border-b border-slate-700/80 pb-3 sm:gap-3 sm:pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-amber-500/60 bg-amber-500/15 text-amber-300 sm:h-10 sm:w-10">
              <Smartphone className="h-4 w-4 rotate-90 sm:h-5 sm:w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="mobile-orient-title" className="font-pixel text-lg font-bold text-amber-400 sm:text-xl">
                Modo horizontal recomendado
              </h2>
              <p className="text-[11px] text-slate-400 sm:text-xs">Experiencia optimizada para teléfono</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Cerrar recomendación horizontal"
            className="retro-btn-secondary p-1.5 sm:p-2"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div className="retro-inset flex items-center gap-3 p-3.5 text-xs leading-relaxed text-slate-300">
            <RotateCw className="h-6 w-6 shrink-0 text-teal-400" aria-hidden="true" />
            <p>
              El garaje pixel art (<span className="font-mono-num text-teal-300">16:9</span>), los
              menús de la PC y la cruceta táctil se ven mucho mejor en{' '}
              <strong className="text-white">horizontal y pantalla completa</strong>, ocultando la
              barra de navegación del teléfono.
            </p>
          </div>

          {statusNote && (
            <div
              role="status"
              className="border-2 border-teal-500/50 bg-teal-950/50 p-3 text-xs leading-relaxed text-teal-200"
            >
              {statusNote}
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            disabled={busy}
            data-testid="mobile-landscape-btn"
            onClick={handleActivateLandscape}
            className="retro-btn-primary flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold"
          >
            <Maximize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {busy ? 'Activando pantalla completa...' : 'Poner en horizontal y pantalla completa'}
          </button>

          <button
            type="button"
            data-testid="mobile-portrait-dismiss"
            onClick={onDismiss}
            className="retro-btn-secondary px-4 py-2.5 text-xs font-semibold"
          >
            Seguir en vertical por ahora
          </button>
        </div>
      </div>
    </div>
  );
};
