/**
 * Pantalla/Modal de configuraciones de audio, filtro CRT, controles táctiles
 * y administración del guardado local.
 */

import React, { useState } from 'react';
import { Maximize2, Minimize2, Monitor, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import type { GameSettings } from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  hasSavedGame: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onUpdateSettings: (next: GameSettings) => void;
  onDeleteSave: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  hasSavedGame,
  isFullscreen = false,
  onToggleFullscreen,
  onUpdateSettings,
  onDeleteSave,
  onClose,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="retro-panel max-h-[92vh] w-full max-w-lg overflow-y-auto p-6 text-[#eef1f7]">
        <div className="flex items-center justify-between border-b border-slate-700/80 pb-4">
          <h2 id="settings-title" className="font-pixel text-2xl font-bold text-amber-400">
            Configuraciones
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuraciones"
            className="retro-btn-secondary p-2"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Audio */}
          <div className="retro-inset p-4">
            <div className="flex items-center justify-between">
              <label htmlFor="vol-slider" className="flex items-center gap-2 text-sm font-semibold">
                {settings.muted ? (
                  <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4 text-amber-400" aria-hidden="true" />
                )}
                Volumen de efectos
              </label>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, muted: !settings.muted })}
                className="retro-btn-secondary px-3 py-1 text-xs font-medium whitespace-nowrap"
              >
                {settings.muted ? 'Silenciado' : 'Activo'}
              </button>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <input
                id="vol-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.masterVolume * 100)}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    masterVolume: Number(e.target.value) / 100,
                    muted: false,
                  })
                }
                className="h-2 w-full cursor-pointer accent-amber-500"
              />
              <span className="font-mono-num w-10 text-right text-xs text-slate-300">
                {Math.round(settings.masterVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Pantalla CRT */}
          <div className="retro-inset flex items-center justify-between gap-4 p-4">
            <div className="flex items-start gap-3">
              <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold">Líneas de barrido CRT</p>
                <p className="text-xs text-slate-400">
                  Aplica un suavizado sutil de monitor retro en el motor Rust.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ ...settings, crtScanlines: !settings.crtScanlines })
              }
              className={`px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                settings.crtScanlines ? 'retro-btn-primary' : 'retro-btn-secondary'
              }`}
            >
              {settings.crtScanlines ? 'Activado' : 'Desactivado'}
            </button>
          </div>

          {/* Controles táctiles */}
          <div className="retro-inset p-4">
            <p className="text-sm font-semibold">Cruceta táctil en pantalla</p>
            <p className="mt-0.5 text-xs text-slate-400">
              Útil para jugar desde teléfono o pantalla táctil sin teclado físico.
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(
                [
                  ['auto', 'Automático'],
                  ['always', 'Siempre'],
                  ['off', 'Ocultar'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, touchControls: val })}
                  className={`py-2 text-xs font-semibold whitespace-nowrap ${
                    settings.touchControls === val
                      ? 'retro-btn-primary'
                      : 'retro-btn-secondary'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Pantalla completa y horizontal */}
          {onToggleFullscreen && (
            <div className="retro-inset flex items-center justify-between gap-4 p-4">
              <div className="flex items-start gap-3">
                {isFullscreen ? (
                  <Minimize2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                ) : (
                  <Maximize2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" aria-hidden="true" />
                )}
                <div>
                  <p className="text-sm font-semibold">Pantalla completa y horizontal</p>
                  <p className="text-xs text-slate-400">
                    Oculta la barra de navegación y solicita orientación horizontal en móviles.
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="settings-fullscreen-btn"
                onClick={onToggleFullscreen}
                className={`px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  isFullscreen ? 'retro-btn-primary' : 'retro-btn-secondary'
                }`}
              >
                {isFullscreen ? 'Activa' : 'Activar'}
              </button>
            </div>
          )}

          {/* Borrar partida */}
          {hasSavedGame && (
            <div className="border-t border-slate-700/80 pt-4">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="flex items-center gap-2 text-xs font-semibold text-red-400 hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Borrar partida guardada
                </button>
              ) : (
                <div className="flex items-center justify-between gap-3 bg-red-950/50 p-3 text-xs text-red-200">
                  <span>¿Eliminar tu progreso actual de forma permanente?</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="retro-btn-secondary px-3 py-1"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteSave();
                        setConfirmDelete(false);
                      }}
                      className="border border-red-400 bg-red-700 px-3 py-1 font-semibold text-white hover:bg-red-600"
                    >
                      Confirmar
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="retro-btn-primary px-5 py-2 text-sm font-semibold whitespace-nowrap"
          >
            Guardar y cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
