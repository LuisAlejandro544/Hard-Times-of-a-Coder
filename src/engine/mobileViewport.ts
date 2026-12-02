/**
 * Detección pura de teléfonos móviles y control de pantalla completa + orientación horizontal.
 * - Identifica teléfonos tanto en vertical como en horizontal sin falsos positivos en escritorio.
 * - Gestiona la entrada en pantalla completa ocultando la barra de navegación (`navigationUI: 'hide'`)
 *   y el bloqueo a orientación `landscape` con mensajes claros de respaldo para navegadores restrictivos.
 */

export interface ViewportDetectionInput {
  width: number;
  height: number;
  hasTouch: boolean;
  coarsePointer?: boolean;
  userAgent?: string;
}

export interface PhoneViewportInfo {
  isPhone: boolean;
  isPortrait: boolean;
  isLandscape: boolean;
  shouldRecommendLandscape: boolean;
}

export interface FullscreenLandscapeResult {
  fullscreenEntered: boolean;
  orientationLocked: boolean;
  message: string;
}

const PHONE_UA_REGEX = /Android.*Mobile|iPhone|iPod|BlackBerry|IEMobile|Opera Mini|Windows Phone/i;
const TABLET_UA_REGEX = /iPad|Tablet/i;

/**
 * Determina si el dispositivo actual corresponde a un teléfono y si está en vertical.
 * Mantiene `isPhone = true` aunque el usuario ya haya girado el teléfono a horizontal.
 */
export function detectPhoneViewport(input: ViewportDetectionInput): PhoneViewportInfo {
  const width = Math.max(0, input.width);
  const height = Math.max(0, input.height);
  const shortSide = Math.min(width, height);
  const longSide = Math.max(width, height);
  const ua = input.userAgent ?? '';

  const isPhoneUa = PHONE_UA_REGEX.test(ua);
  const isTabletUa = TABLET_UA_REGEX.test(ua);
  const touchLike = input.hasTouch || Boolean(input.coarsePointer);

  const isCompactPhoneDimensions = shortSide > 0 && shortSide <= 540 && longSide <= 1024;
  const isTouchPhoneDimensions = touchLike && shortSide > 0 && shortSide <= 620 && !isTabletUa;

  const isPhone = Boolean(
    !isTabletUa && (isPhoneUa || isCompactPhoneDimensions || isTouchPhoneDimensions),
  );
  const isPortrait = height > width;
  const isLandscape = width >= height;

  return {
    isPhone,
    isPortrait,
    isLandscape,
    shouldRecommendLandscape: isPhone && isPortrait,
  };
}

interface VendorFullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
}

interface VendorFullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
}

interface ScreenOrientationWithLock {
  lock?: (orientation: 'landscape' | 'portrait' | 'any') => Promise<void>;
  unlock?: () => void;
}

export function isDocumentFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as VendorFullscreenDocument;
  return Boolean(
    doc.fullscreenElement ||
      doc.webkitFullscreenElement ||
      doc.mozFullScreenElement ||
      doc.msFullscreenElement,
  );
}

/**
 * Solicita pantalla completa ocultando barras del navegador/sistema (`navigationUI: 'hide'`)
 * e intenta fijar automáticamente la orientación en horizontal (`landscape`).
 */
export async function enterFullscreenAndLandscape(): Promise<FullscreenLandscapeResult> {
  if (typeof document === 'undefined') {
    return {
      fullscreenEntered: false,
      orientationLocked: false,
      message: 'Entorno sin navegador.',
    };
  }

  let fullscreenEntered = isDocumentFullscreen();
  const root = document.documentElement as VendorFullscreenElement;

  if (!fullscreenEntered) {
    try {
      if (typeof root.requestFullscreen === 'function') {
        try {
          await root.requestFullscreen({ navigationUI: 'hide' });
        } catch {
          await root.requestFullscreen();
        }
        fullscreenEntered = isDocumentFullscreen();
      } else if (typeof root.webkitRequestFullscreen === 'function') {
        await root.webkitRequestFullscreen();
        fullscreenEntered = isDocumentFullscreen();
      } else if (typeof root.mozRequestFullScreen === 'function') {
        await root.mozRequestFullScreen();
        fullscreenEntered = isDocumentFullscreen();
      } else if (typeof root.msRequestFullscreen === 'function') {
        await root.msRequestFullscreen();
        fullscreenEntered = isDocumentFullscreen();
      }
    } catch {
      fullscreenEntered = isDocumentFullscreen();
    }
  }

  let orientationLocked = false;
  try {
    const orientation =
      typeof screen !== 'undefined'
        ? (screen.orientation as unknown as ScreenOrientationWithLock | undefined)
        : undefined;
    if (orientation && typeof orientation.lock === 'function') {
      await orientation.lock('landscape');
      orientationLocked = true;
    }
  } catch {
    orientationLocked = false;
  }

  if (fullscreenEntered && orientationLocked) {
    return {
      fullscreenEntered: true,
      orientationLocked: true,
      message: 'Modo horizontal y pantalla completa activados.',
    };
  }

  if (fullscreenEntered) {
    return {
      fullscreenEntered: true,
      orientationLocked: false,
      message:
        'Pantalla completa activada con barra oculta. Si no giró automáticamente, rota el teléfono a horizontal.',
    };
  }

  if (orientationLocked) {
    return {
      fullscreenEntered: false,
      orientationLocked: true,
      message: 'Orientación horizontal activada.',
    };
  }

  return {
    fullscreenEntered: false,
    orientationLocked: false,
    message:
      'Tu navegador bloqueó el giro o la pantalla completa automática. Activa la rotación del teléfono y gíralo a horizontal.',
  };
}

export async function exitFullscreenMode(): Promise<void> {
  if (typeof document === 'undefined') return;
  const doc = document as VendorFullscreenDocument;
  try {
    if (isDocumentFullscreen()) {
      if (typeof doc.exitFullscreen === 'function') {
        await doc.exitFullscreen();
      } else if (typeof doc.webkitExitFullscreen === 'function') {
        await doc.webkitExitFullscreen();
      } else if (typeof doc.mozCancelFullScreen === 'function') {
        await doc.mozCancelFullScreen();
      } else if (typeof doc.msExitFullscreen === 'function') {
        await doc.msExitFullscreen();
      }
    }
  } catch {
    // Ignorar si el navegador ya salió de pantalla completa
  }

  try {
    const orientation =
      typeof screen !== 'undefined'
        ? (screen.orientation as unknown as ScreenOrientationWithLock | undefined)
        : undefined;
    orientation?.unlock?.();
  } catch {
    // Ignorar si el navegador no soporta unlock
  }
}

export interface TouchPadDirections {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

/**
 * Convierte un desplazamiento táctil (dx, dy) respecto al centro de la cruceta
 * en las 4 banderas cardinales, permitiendo diagonales suaves y zona muerta central.
 */
export function resolveTouchPadDirections(
  dx: number,
  dy: number,
  deadZone = 8,
): TouchPadDirections {
  const dist = Math.hypot(dx, dy);
  if (dist < deadZone || dist === 0) {
    return { up: false, down: false, left: false, right: false };
  }
  const nx = dx / dist;
  const ny = dy / dist;
  // cos(67.5°) ≈ 0.3827: permite 8 direcciones limpias al deslizar el pulgar
  const threshold = 0.38;
  return {
    up: ny < -threshold,
    down: ny > threshold,
    left: nx < -threshold,
    right: nx > threshold,
  };
}

/**
 * Limita el desplazamiento visual del indicador táctil dentro de un radio máximo.
 */
export function clampTouchKnobOffset(
  dx: number,
  dy: number,
  maxRadius: number,
): { x: number; y: number } {
  const dist = Math.hypot(dx, dy);
  if (dist <= maxRadius || dist === 0) {
    return { x: dx, y: dy };
  }
  const ratio = maxRadius / dist;
  return { x: dx * ratio, y: dy * ratio };
}

