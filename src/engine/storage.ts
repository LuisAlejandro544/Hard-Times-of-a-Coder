/**
 * Persistencia local de partidas guardadas (v5, retrocompatible con v4) y configuraciones en `localStorage`.
 * Permite usar "Continuar partida" desde el menú principal y guardar preferencias
 * de volumen, filtro CRT y controles táctiles.
 */

import type { GameSettings, SaveGameState } from '../types/game';
import { createInitialPlatformMarket, generateMarketSeed } from './marketShare';

const SAVE_KEY = 'silicio93_save_v1';
const SETTINGS_KEY = 'silicio93_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.6,
  muted: false,
  crtScanlines: true,
  touchControls: 'auto',
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? parsed.masterVolume
          : DEFAULT_SETTINGS.masterVolume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      crtScanlines:
        typeof parsed.crtScanlines === 'boolean'
          ? parsed.crtScanlines
          : DEFAULT_SETTINGS.crtScanlines,
      touchControls:
        parsed.touchControls === 'always' ||
        parsed.touchControls === 'off' ||
        parsed.touchControls === 'auto'
          ? parsed.touchControls
          : 'auto',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignorar error de cuota en navegación privada
  }
}

export function loadSavedGame(): SaveGameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveGameState;
    if (
      !parsed ||
      (parsed.version !== 4 && parsed.version !== 5) ||
      typeof parsed.studioName !== 'string' ||
      typeof parsed.cash !== 'number' ||
      typeof parsed.day !== 'number'
    ) {
      return null;
    }
    if (!parsed.platformShares || !parsed.platformShareHistory) {
      const seed = parsed.marketSeed ?? generateMarketSeed();
      const initial = createInitialPlatformMarket(seed);
      return {
        ...parsed,
        version: 5,
        marketSeed: seed,
        platformShares: initial.platformShares,
        platformShareDelta: initial.platformShareDelta,
        platformShareHistory: initial.platformShareHistory,
      };
    }
    return { ...parsed, version: 5 };
  } catch {
    return null;
  }
}

export function saveGame(state: SaveGameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignorar error de cuota
  }
}

export function deleteSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignorar
  }
}
