/**
 * Cinemática pixel art de introducción de Hard Times of a Coder.
 * Se muestra al iniciar una partida nueva tras crear el personaje:
 * narra en 4 escenas animadas (canvas pixel art 240x135) el sueño del protagonista,
 * el esfuerzo por aprender a programar y reunir el capital inicial ($2.400),
 * la amenaza de la competencia establecida y la apertura de su estudio en el garaje.
 */

import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FastForward, Play } from 'lucide-react';
import { audioSynth } from '../engine/audioSynth';
import type { CharacterAppearance } from '../types/game';

interface IntroCutsceneProps {
  studioName: string;
  developerName: string;
  appearance: CharacterAppearance;
  onFinish: () => void;
}

interface CutsceneSlide {
  badge: string;
  title: string;
  narration: string;
}

const SKIN_HEX = ['#fcdabd', '#ecbc92', '#ce986c', '#a6724e', '#784c34', '#f2ccb2'];
const HAIR_HEX = ['#221e26', '#603a26', '#daac4a', '#b6442c', '#a4acbc', '#2e76a8', '#8e449c', '#369270'];
const SHIRT_HEX = ['#307a9c', '#c64840', '#d6942e', '#44945e', '#7456ac', '#d8dae2', '#2e3444', '#d66a30'];
const PANTS_HEX = ['#2c4470', '#262832', '#8a7456', '#525866', '#603634'];

function drawPixelAvatar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  appearance: CharacterAppearance,
  tick: number,
  typing: boolean,
) {
  const skin = SKIN_HEX[appearance.skin % SKIN_HEX.length];
  const hair = HAIR_HEX[appearance.hairColor % HAIR_HEX.length];
  const shirt = SHIRT_HEX[appearance.shirtColor % SHIRT_HEX.length];
  const pants = PANTS_HEX[appearance.pantsColor % PANTS_HEX.length];
  const bob = typing ? (Math.floor(tick * 6) % 2) : 0;

  // Sombra
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x - 1, y + 19, 14, 3);

  // Piernas
  ctx.fillStyle = pants;
  ctx.fillRect(x + 2, y + 14, 3, 5);
  ctx.fillRect(x + 7, y + 14, 3, 5);

  // Torso
  ctx.fillStyle = shirt;
  ctx.fillRect(x + 1, y + 7 + bob, 10, 7);

  // Brazos
  const armOffset = typing ? (Math.floor(tick * 8) % 2) : 0;
  ctx.fillStyle = skin;
  ctx.fillRect(x - 1, y + 8 + armOffset, 2, 5);
  ctx.fillRect(x + 11, y + 8 + (1 - armOffset), 2, 5);

  // Cabeza
  ctx.fillStyle = skin;
  ctx.fillRect(x + 2, y + 1 + bob, 8, 6);

  // Pelo
  ctx.fillStyle = hair;
  ctx.fillRect(x + 1, y - 1 + bob, 10, 3);
  if (appearance.hairStyle % 2 === 1) {
    ctx.fillRect(x + 1, y + 2 + bob, 2, 3);
    ctx.fillRect(x + 9, y + 2 + bob, 2, 3);
  }

  // Ojos / Gafas
  if (appearance.accessory === 1) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 3, y + 3 + bob, 2, 2);
    ctx.fillRect(x + 7, y + 3 + bob, 2, 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x + 5, y + 3 + bob, 2, 1);
  } else {
    ctx.fillStyle = '#111827';
    ctx.fillRect(x + 3, y + 4 + bob, 1, 1);
    ctx.fillRect(x + 8, y + 4 + bob, 1, 1);
  }
}

export const IntroCutscene: React.FC<IntroCutsceneProps> = ({
  studioName,
  developerName,
  appearance,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [typedChars, setTypedChars] = useState(0);

  const slides: CutsceneSlide[] = [
    {
      badge: '1992 · El Sueño Nocturno',
      title: 'Aprender cada línea de código',
      narration: `${developerName} soñaba con crear videojuegos que marcaran una época. Noche tras noche, entre manuales de ensamblador 6510, C y gráficos VGA, aprendió a dominar el silicio desde cero.`,
    },
    {
      badge: 'Finales de 1992 · Sacrificio',
      title: 'Reunir el primer capital',
      narration: `Sin inversores ni grandes editoriales, tocó arreglar ordenadores y programar utilidades por encargo hasta juntar $2.400, comprar un equipo propio y alquilar un modesto garaje.`,
    },
    {
      badge: 'Principios de 1993 · El Reto',
      title: 'La competencia no tendrá piedad',
      narration: `Mientras tanto, gigantes como Idéntico Software, Brújula Studio o Ventisca Digital ya dominan los escaparates con presupuestos millonarios y cuotas cambiantes entre PC y Gobodore 64.`,
    },
    {
      badge: `Marzo de 1993 · ${studioName}`,
      title: 'Comienza tu historia en el garaje',
      narration: `El portón se abre por fin. Un garaje, una caja de disquetes y todo por demostrar. Aquí comienzan los tiempos difíciles de un programador... y el nacimiento de ${studioName}.`,
    },
  ];

  const currentSlide = slides[sceneIndex];
  const isTextComplete = typedChars >= currentSlide.narration.length;

  // Efecto máquina de escribir sincronizado con reloj real
  useEffect(() => {
    setTypedChars(0);
    const total = currentSlide.narration.length;
    const startMs = performance.now();
    const interval = setInterval(() => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      const nextCount = Math.min(total, Math.floor(elapsedSec * 72));
      setTypedChars((prev) => {
        if (prev >= total) {
          clearInterval(interval);
          return total;
        }
        const merged = Math.max(prev, nextCount);
        if (merged >= total) {
          clearInterval(interval);
        }
        return merged;
      });
    }, 28);
    return () => clearInterval(interval);
  }, [sceneIndex, currentSlide.narration.length]);

  // Atajos de teclado (Escape salta, Enter/Derecha avanza)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        audioSynth.playClick();
        onFinish();
      } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (!isTextComplete) {
          setTypedChars(currentSlide.narration.length);
        } else if (sceneIndex < slides.length - 1) {
          audioSynth.playClick();
          setSceneIndex((s) => s + 1);
        } else {
          audioSynth.playConfirm();
          onFinish();
        }
      } else if (e.key === 'ArrowLeft' && sceneIndex > 0) {
        e.preventDefault();
        audioSynth.playClick();
        setSceneIndex((s) => s - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentSlide.narration.length, isTextComplete, onFinish, sceneIndex, slides.length]);

  // Renderizado pixel art animado en canvas 240x135
  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          const t = (now - start) / 1000;
          const w = 240;
          const h = 135;

          // Fondo base
          ctx.fillStyle = '#0c101d';
          ctx.fillRect(0, 0, w, h);

          if (sceneIndex === 0) {
            // ESCENA 1: Habitación nocturna estudiando código
            ctx.fillStyle = '#151b2e';
            ctx.fillRect(0, 0, w, 92);
            ctx.fillStyle = '#1c1926';
            ctx.fillRect(0, 92, w, 43);

            // Ventana con noche estrellada y luna
            ctx.fillStyle = '#070b18';
            ctx.fillRect(24, 16, 48, 36);
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 2;
            ctx.strokeRect(24, 16, 48, 36);
            ctx.fillStyle = '#334155';
            ctx.fillRect(47, 16, 2, 36);
            ctx.fillRect(24, 33, 48, 2);
            ctx.fillStyle = '#fde68a';
            ctx.fillRect(58, 22, 6, 6);
            const stars = [
              [30, 22],
              [39, 28],
              [33, 42],
              [62, 41],
            ];
            stars.forEach(([sx, sy], idx) => {
              ctx.fillStyle = (Math.floor(t * 2 + idx) % 3 === 0) ? '#94a3b8' : '#f8fafc';
              ctx.fillRect(sx, sy, 1, 1);
            });

            // Póster retro en la pared
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(164, 16, 36, 42);
            ctx.fillStyle = '#d97706';
            ctx.fillRect(168, 20, 28, 18);
            ctx.fillStyle = '#14b8a6';
            ctx.fillRect(172, 42, 20, 4);

            // Lámpara de escritorio cálida
            ctx.fillStyle = '#334155';
            ctx.fillRect(148, 62, 2, 12);
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(144, 58, 9, 5);
            ctx.fillStyle = 'rgba(245, 158, 11, 0.10)';
            ctx.fillRect(138, 63, 20, 14);

            // Escritorio y monitor CRT con código parpadeante
            ctx.fillStyle = '#5c3c24';
            ctx.fillRect(72, 74, 96, 18);
            ctx.fillStyle = '#3f2817';
            ctx.fillRect(76, 92, 6, 18);
            ctx.fillRect(158, 92, 6, 18);

            // Torre y monitor
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(102, 46, 36, 26);
            ctx.fillStyle = '#071c1f';
            ctx.fillRect(106, 50, 28, 18);
            // Líneas de código animadas
            const scroll = Math.floor(t * 4) % 5;
            for (let row = 0; row < 5; row += 1) {
              ctx.fillStyle = row === 2 ? '#fbbf24' : '#2dd4bf';
              const len = 10 + ((row + scroll) * 5) % 14;
              ctx.fillRect(108, 52 + row * 3, len, 1);
            }
            // Teclado y pila de manuales
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(106, 76, 28, 4);
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(78, 66, 18, 4);
            ctx.fillStyle = '#2563eb';
            ctx.fillRect(80, 62, 16, 4);
            ctx.fillStyle = '#d97706';
            ctx.fillRect(81, 58, 14, 4);

            // Luz suave del monitor
            ctx.fillStyle = 'rgba(45, 212, 191, 0.11)';
            ctx.fillRect(92, 40, 56, 36);

            // Silla de estudio y protagonista programando frente al escritorio
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(113, 88, 14, 15);
            drawPixelAvatar(ctx, 114, 83, appearance, t, true);
          } else if (sceneIndex === 1) {
            // ESCENA 2: Reunir el capital ($2.400) moneda a moneda
            ctx.fillStyle = '#181c2b';
            ctx.fillRect(0, 0, w, 92);
            ctx.fillStyle = '#241f29';
            ctx.fillRect(0, 92, w, 43);

            // Mesa de trabajo
            ctx.fillStyle = '#475569';
            ctx.fillRect(28, 76, 184, 16);
            ctx.fillStyle = '#334155';
            ctx.fillRect(34, 92, 8, 22);
            ctx.fillRect(198, 92, 8, 22);

            // Pilas de disquetes vendidos/trabajados
            const diskColors = ['#2563eb', '#14b8a6', '#f59e0b', '#dc2626'];
            for (let i = 0; i < 6; i += 1) {
              ctx.fillStyle = diskColors[i % diskColors.length];
              ctx.fillRect(42 + (i % 2) * 18, 72 - Math.floor(i / 2) * 5, 14, 4);
            }

            // Caja fuerte / Hucha de capital
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(102, 44, 40, 32);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2;
            ctx.strokeRect(102, 44, 40, 32);
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(114, 47, 16, 2);

            // Monedas cayendo en bucle
            for (let c = 0; c < 3; c += 1) {
              const cy = 12 + ((t * 42 + c * 14) % 34);
              ctx.fillStyle = '#fbbf24';
              ctx.fillRect(119 + (c - 1) * 4, Math.floor(cy), 5, 5);
              ctx.fillStyle = '#fef3c7';
              ctx.fillRect(120 + (c - 1) * 4, Math.floor(cy) + 1, 2, 2);
            }

            // Barra de meta $2.400 en pared
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(152, 28, 66, 24);
            ctx.strokeStyle = '#14b8a6';
            ctx.lineWidth = 1;
            ctx.strokeRect(152, 28, 66, 24);
            const fillW = Math.min(58, Math.floor(((t * 18) % 62)));
            ctx.fillStyle = '#14b8a6';
            ctx.fillRect(156, 42, fillW, 5);
            ctx.fillStyle = '#fbbf24';
            ctx.font = 'bold 8px monospace';
            ctx.fillText('$2400', 164, 38);

            drawPixelAvatar(ctx, 82, 74, appearance, t, false);
          } else if (sceneIndex === 2) {
            // ESCENA 3: Competencia gigante en escaparates de 1993
            ctx.fillStyle = '#090d1a';
            ctx.fillRect(0, 0, w, 96);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(0, 96, w, 39);

            // Escaparates / Estandartes de estudios rivales
            const rivals = [
              { x: 18, color: '#dc2626', accent: '#fbbf24', label: 'IDENTICO' },
              { x: 72, color: '#2563eb', accent: '#fde047', label: 'BRUJULA' },
              { x: 126, color: '#0ea5e9', accent: '#e0f2fe', label: 'VENTISCA' },
              { x: 180, color: '#f59e0b', accent: '#fef3c7', label: 'MENTE 64' },
            ];

            rivals.forEach((rv, i) => {
              const pulse = Math.floor(t * 2 + i) % 2 === 0 ? 0 : -1;
              ctx.fillStyle = '#111827';
              ctx.fillRect(rv.x, 18 + pulse, 42, 62);
              ctx.strokeStyle = rv.color;
              ctx.lineWidth = 2;
              ctx.strokeRect(rv.x, 18 + pulse, 42, 62);
              // Logo simplificado
              ctx.fillStyle = rv.color;
              ctx.fillRect(rv.x + 12, 26 + pulse, 18, 18);
              ctx.fillStyle = rv.accent;
              ctx.fillRect(rv.x + 16, 31 + pulse, 10, 8);
              // Estante de cajas
              ctx.fillStyle = '#334155';
              ctx.fillRect(rv.x + 5, 56 + pulse, 32, 3);
              ctx.fillStyle = rv.accent;
              ctx.fillRect(rv.x + 7, 50 + pulse, 6, 6);
              ctx.fillRect(rv.x + 16, 50 + pulse, 6, 6);
              ctx.fillRect(rv.x + 25, 50 + pulse, 6, 6);
            });

            // Protagonista mirando la avenida frente a los gigantes
            drawPixelAvatar(ctx, 114, 92, appearance, t, false);
          } else {
            // ESCENA 4: Apertura del garaje y luz cálida del amanecer
            // Cielo amanecer
            ctx.fillStyle = '#1e1b4b';
            ctx.fillRect(0, 0, w, 135);
            ctx.fillStyle = '#7c2d12';
            ctx.fillRect(0, 56, w, 40);
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(92, 66, 56, 26);

            // Estructura del garaje
            ctx.fillStyle = '#1f2433';
            ctx.fillRect(0, 0, 52, 135);
            ctx.fillRect(188, 0, 52, 135);
            ctx.fillRect(52, 0, 136, 28);

            // Puerta del garaje subiendo al iniciar escena
            const doorLift = Math.min(54, Math.floor(t * 28));
            ctx.fillStyle = '#334155';
            ctx.fillRect(52, 28, 136, Math.max(8, 66 - doorLift));
            ctx.fillStyle = '#475569';
            ctx.fillRect(52, 28 + Math.max(6, 64 - doorLift), 136, 3);

            // Interior con PC y Gobodore encendidos
            ctx.fillStyle = '#161a26';
            ctx.fillRect(52, 92, 136, 43);
            ctx.fillStyle = '#6b4423';
            ctx.fillRect(74, 80, 62, 14);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(88, 62, 24, 18);
            ctx.fillStyle = '#0f2933';
            ctx.fillRect(91, 65, 18, 12);
            ctx.fillStyle = '#2dd4bf';
            ctx.fillRect(93, 68, 12, 2);
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(93, 72, 8, 2);

            // Avatar caminando hacia el centro del garaje
            const walkX = Math.min(136, 70 + Math.floor(t * 24));
            drawPixelAvatar(ctx, walkX, 82, appearance, t, walkX < 136);
          }

          // Barras cinematográficas superior e inferior
          ctx.fillStyle = '#05070d';
          ctx.fillRect(0, 0, w, 8);
          ctx.fillRect(0, h - 8, w, 8);
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [appearance, sceneIndex]);

  return (
    <div
      data-testid="intro-cutscene"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090b12]/95 p-2 sm:p-5"
    >
      <div className="retro-panel flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden text-[#eef1f7]">
        {/* Cabecera compacta */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-slate-700 bg-[#171b27] px-3 py-2 sm:px-6 sm:py-3">
          <div className="min-w-0">
            <span className="block truncate text-[11px] font-semibold text-amber-400 sm:text-xs">
              {currentSlide.badge}
            </span>
            <h2 className="font-pixel truncate text-base font-bold text-white sm:text-xl">
              {currentSlide.title}
            </h2>
          </div>
          <button
            type="button"
            data-testid="btn-skip-cutscene"
            onClick={() => {
              audioSynth.playClick();
              onFinish();
            }}
            className="retro-btn-secondary flex shrink-0 items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap sm:px-3"
          >
            <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
            Saltar intro
          </button>
        </div>

        {/* Cuerpo: apilado en vertical/escritorio, en 2 columnas en móvil horizontal */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto [@media(max-height:520px)]:grid-cols-12 [@media(max-height:520px)]:items-center">
          {/* Lienzo pixel art 16:9 */}
          <div className="bg-[#07090f] px-3 pt-3 sm:px-6 sm:pt-4 [@media(max-height:520px)]:col-span-6 [@media(max-height:520px)]:p-3">
            <div className="relative mx-auto aspect-video w-full max-w-2xl overflow-hidden border-2 border-slate-700 bg-[#0c101d] [@media(max-height:520px)]:max-h-[62dvh]">
              <canvas
                ref={canvasRef}
                width={240}
                height={135}
                className="pixelated h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute right-2 bottom-2 border border-slate-700 bg-[#0b0e17]/90 px-2 py-0.5 font-mono-num text-[10px] text-amber-300">
                ESCENA {sceneIndex + 1} / {slides.length}
              </div>
            </div>
          </div>

          {/* Narración y controles */}
          <div className="flex flex-col justify-between gap-3 p-3 sm:gap-4 sm:p-6 [@media(max-height:520px)]:col-span-6 [@media(max-height:520px)]:p-3">
            <div className="retro-inset min-h-[72px] p-3 sm:min-h-[84px] sm:p-4">
              <p
                data-testid="cutscene-narration"
                className="text-xs leading-relaxed text-slate-100 sm:text-base"
              >
                {currentSlide.narration.slice(0, typedChars)}
                {!isTextComplete && (
                  <span className="ml-0.5 inline-block h-3.5 w-2 bg-amber-400 align-middle sm:h-4" />
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
              {/* Indicadores de escena */}
              <div className="flex items-center gap-1.5">
                {slides.map((s, idx) => (
                  <button
                    key={s.badge}
                    type="button"
                    aria-label={`Ir a escena ${idx + 1}`}
                    onClick={() => {
                      audioSynth.playClick();
                      setSceneIndex(idx);
                    }}
                    className={`h-2 transition-all sm:h-2.5 ${
                      idx === sceneIndex
                        ? 'w-6 bg-amber-400 sm:w-7'
                        : idx < sceneIndex
                          ? 'w-2.5 bg-teal-500 sm:w-3'
                          : 'w-2.5 bg-slate-700 sm:w-3'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                {sceneIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      audioSynth.playClick();
                      setSceneIndex((s) => s - 1);
                    }}
                    className="retro-btn-secondary flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap sm:px-3.5 sm:py-2"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Anterior
                  </button>
                )}

                {sceneIndex < slides.length - 1 ? (
                  <button
                    type="button"
                    data-testid="btn-next-cutscene"
                    onClick={() => {
                      if (!isTextComplete) {
                        setTypedChars(currentSlide.narration.length);
                      } else {
                        audioSynth.playClick();
                        setSceneIndex((s) => s + 1);
                      }
                    }}
                    className="retro-btn-primary flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold whitespace-nowrap sm:px-5 sm:py-2 sm:text-sm"
                  >
                    {isTextComplete ? 'Siguiente' : 'Completar texto'}
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="btn-finish-cutscene"
                    onClick={() => {
                      audioSynth.playConfirm();
                      onFinish();
                    }}
                    className="retro-btn-primary flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold whitespace-nowrap sm:gap-2 sm:px-5 sm:py-2 sm:text-sm"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Entrar al garaje
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

