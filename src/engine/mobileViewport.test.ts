/**
 * Pruebas unitarias de detección de teléfonos móviles y recomendación horizontal (`mobileViewport.ts`).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampTouchKnobOffset,
  detectPhoneViewport,
  resolveTouchPadDirections,
} from './mobileViewport';

test('detecta teléfono en vertical y recomienda modo horizontal', () => {
  const res = detectPhoneViewport({
    width: 390,
    height: 844,
    hasTouch: true,
    coarsePointer: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Mobile Safari/537.36',
  });
  assert.equal(res.isPhone, true);
  assert.equal(res.isPortrait, true);
  assert.equal(res.isLandscape, false);
  assert.equal(res.shouldRecommendLandscape, true);
});

test('mantiene isPhone en horizontal pero deja de recomendar giro cuando ya está horizontal', () => {
  const res = detectPhoneViewport({
    width: 844,
    height: 390,
    hasTouch: true,
    coarsePointer: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148',
  });
  assert.equal(res.isPhone, true);
  assert.equal(res.isPortrait, false);
  assert.equal(res.isLandscape, true);
  assert.equal(res.shouldRecommendLandscape, false);
});

test('no activa recomendación en escritorio estándar (1440x900)', () => {
  const res = detectPhoneViewport({
    width: 1440,
    height: 900,
    hasTouch: false,
    coarsePointer: false,
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
  });
  assert.equal(res.isPhone, false);
  assert.equal(res.shouldRecommendLandscape, false);
});

test('no confunde una tableta grande vertical (iPad 768x1024) con un teléfono', () => {
  const res = detectPhoneViewport({
    width: 768,
    height: 1024,
    hasTouch: true,
    coarsePointer: true,
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15',
  });
  assert.equal(res.isPhone, false);
  assert.equal(res.shouldRecommendLandscape, false);
});

test('cruceta táctil respeta zona muerta y resuelve direcciones cardinales y diagonales', () => {
  assert.deepEqual(resolveTouchPadDirections(3, -4, 8), {
    up: false,
    down: false,
    left: false,
    right: false,
  });
  assert.deepEqual(resolveTouchPadDirections(0, -30, 8), {
    up: true,
    down: false,
    left: false,
    right: false,
  });
  assert.deepEqual(resolveTouchPadDirections(24, 24, 8), {
    up: false,
    down: true,
    left: false,
    right: true,
  });
  const clamped = clampTouchKnobOffset(60, 0, 22);
  assert.equal(Math.round(clamped.x), 22);
  assert.equal(Math.round(clamped.y), 0);
});

