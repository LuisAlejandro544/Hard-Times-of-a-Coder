/**
 * Flujo de inicio de Nueva Partida en 2 pasos:
 * Paso 1: Solicita nombre de la empresa, nombre del jugador, especialidad inicial
 * y permite repartir puntos de habilidad entre Diseño, Tecnología, Programación,
 * Velocidad, Arreglo de bugs, Arte y Audio, y Marketing.
 * Paso 2: Creador de personaje pixel art en vivo mediante Rust WebAssembly.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  Minus,
  Play,
  Plus,
  RotateCw,
  Shuffle,
  Sliders,
  User,
} from 'lucide-react';
import { adjustSkillStat, getRemainingSkillPoints } from '../engine/gameLogic';
import { sharedRustEngine } from '../engine/rustEngine';
import {
  ACCESSORY_LABELS,
  HAIR_COLOR_LABELS,
  HAIR_STYLE_LABELS,
  INITIAL_SKILL_POINTS,
  MAX_SKILL_LEVEL,
  PANTS_COLOR_LABELS,
  SHIRT_COLOR_LABELS,
  SHIRT_STYLE_LABELS,
  SKILL_META,
  SKIN_LABELS,
  SPECIALTIES,
  type CharacterAppearance,
  type SkillKey,
  type SpecialtyId,
  type StudioSkills,
} from '../types/game';

interface CharacterCreatorProps {
  onBack: () => void;
  onConfirm: (payload: {
    studioName: string;
    developerName: string;
    specialty: SpecialtyId;
    skills: StudioSkills;
    appearance: CharacterAppearance;
  }) => void;
}

const SKIN_HEX = ['#fcdabd', '#ecbc92', '#ce986c', '#a6724e', '#784c34', '#f2ccb2'];
const HAIR_HEX = ['#221e26', '#603a26', '#daac4a', '#b6442c', '#a4acbc', '#2e76a8', '#8e449c', '#369270'];
const SHIRT_HEX = ['#307a9c', '#c64840', '#d6942e', '#44945e', '#7456ac', '#d8dae2', '#2e3444', '#d66a30'];
const PANTS_HEX = ['#2c4470', '#262832', '#8a7456', '#525866', '#603634'];

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({ onBack, onConfirm }) => {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [step, setStep] = useState<'IDENTITY' | 'AVATAR'>('IDENTITY');
  const [studioName, setStudioName] = useState('');
  const [developerName, setDeveloperName] = useState('');
  const [specialty, setSpecialty] = useState<SpecialtyId>('coder');
  const [skills, setSkills] = useState<StudioSkills>(() => ({ ...SPECIALTIES.coder.skills }));
  const [appearance, setAppearance] = useState<CharacterAppearance>({
    skin: 1,
    hairStyle: 0,
    hairColor: 1,
    shirtStyle: 0,
    shirtColor: 0,
    pantsColor: 0,
    accessory: 1,
  });
  const [previewDir, setPreviewDir] = useState<number>(0);
  const [walkingPreview, setWalkingPreview] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const remainingPoints = getRemainingSkillPoints(specialty, skills);

  useEffect(() => {
    sharedRustEngine.setAppearance(appearance);
  }, [appearance]);

  useEffect(() => {
    if (step !== 'AVATAR') return;
    let rafId = 0;
    const start = performance.now();
    const renderLoop = (now: number) => {
      const canvas = previewCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          sharedRustEngine.blitCharacterPreview(
            ctx,
            (now - start) / 1000,
            previewDir,
            walkingPreview,
          );
        }
      }
      rafId = requestAnimationFrame(renderLoop);
    };
    rafId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(rafId);
  }, [step, previewDir, walkingPreview]);

  const handleSelectSpecialty = (nextSpec: SpecialtyId) => {
    setSpecialty(nextSpec);
    setSkills({ ...SPECIALTIES[nextSpec].skills });
  };

  const handleAdjustSkill = (key: SkillKey, delta: 1 | -1) => {
    setSkills((prev) => adjustSkillStat(specialty, prev, key, delta));
  };

  const randomize = () => {
    setAppearance({
      skin: Math.floor(Math.random() * SKIN_LABELS.length),
      hairStyle: Math.floor(Math.random() * HAIR_STYLE_LABELS.length),
      hairColor: Math.floor(Math.random() * HAIR_COLOR_LABELS.length),
      shirtStyle: Math.floor(Math.random() * SHIRT_STYLE_LABELS.length),
      shirtColor: Math.floor(Math.random() * SHIRT_COLOR_LABELS.length),
      pantsColor: Math.floor(Math.random() * PANTS_COLOR_LABELS.length),
      accessory: Math.floor(Math.random() * ACCESSORY_LABELS.length),
    });
  };

  const handleIdentityNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studioName.trim()) {
      setError('Escribe el nombre que quieres darle a tu empresa.');
      return;
    }
    if (!developerName.trim()) {
      setError('Escribe el nombre de tu personaje jugador.');
      return;
    }
    setError(null);
    setStep('AVATAR');
  };

  const handleConfirmAvatar = () => {
    onConfirm({
      studioName: studioName.trim(),
      developerName: developerName.trim(),
      specialty,
      skills,
      appearance,
    });
  };

  return (
    <div
      data-testid="character-creator"
      className="fixed inset-0 z-30 overflow-y-auto bg-[#11131a] p-2.5 sm:p-6"
    >
      {step === 'IDENTITY' ? (
        <form
          onSubmit={handleIdentityNext}
          className="retro-panel mx-auto mt-1 flex w-full max-w-3xl flex-col gap-3.5 p-3.5 sm:mt-2 sm:gap-5 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 pb-3 sm:gap-4 sm:pb-4">
            <div>
              <p className="text-[11px] font-semibold text-amber-400 sm:text-xs">
                Paso 1 de 2 · Nueva partida
              </p>
              <h1 className="font-pixel text-xl font-bold text-white sm:text-3xl">
                Funda tu empresa en 1993
              </h1>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="retro-btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <div>
              <label
                htmlFor="studio-name"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 sm:gap-2 sm:text-sm"
              >
                <Building2 className="h-4 w-4 text-amber-400" aria-hidden="true" />
                ¿Qué nombre quieres ponerle a tu empresa?
              </label>
              <input
                id="studio-name"
                type="text"
                maxLength={22}
                placeholder="Ej: BitGaraje Estudios"
                value={studioName}
                onChange={(e) => {
                  setError(null);
                  setStudioName(e.target.value);
                }}
                className="mt-1.5 w-full border-2 border-slate-700 bg-[#0e1017] px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none sm:mt-2 sm:px-3.5 sm:py-2.5 sm:text-base"
              />
            </div>

            <div>
              <label
                htmlFor="dev-name"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 sm:gap-2 sm:text-sm"
              >
                <User className="h-4 w-4 text-teal-400" aria-hidden="true" />
                ¿Cómo se llama tu jugador?
              </label>
              <input
                id="dev-name"
                type="text"
                maxLength={18}
                placeholder="Ej: Sofía"
                value={developerName}
                onChange={(e) => {
                  setError(null);
                  setDeveloperName(e.target.value);
                }}
                className="mt-1.5 w-full border-2 border-slate-700 bg-[#0e1017] px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none sm:mt-2 sm:px-3.5 sm:py-2.5 sm:text-base"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-200 sm:text-sm">
              Especialidad inicial del fundador
            </span>
            <div className="mt-1.5 grid grid-cols-1 gap-2 sm:mt-2 sm:grid-cols-3 sm:gap-2.5">
              {(Object.keys(SPECIALTIES) as SpecialtyId[]).map((id) => {
                const sp = SPECIALTIES[id];
                const active = specialty === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectSpecialty(id)}
                    className={`p-3 text-left transition-colors ${
                      active
                        ? 'border-2 border-amber-400 bg-amber-500/15'
                        : 'border-2 border-slate-700 bg-[#12151e] hover:border-slate-500'
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{sp.name}</p>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">
                      {sp.bonusDesc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reparto de puntos de habilidad iniciales */}
          <div className="retro-inset space-y-2.5 p-3 sm:space-y-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-teal-400" aria-hidden="true" />
                <span className="text-xs font-bold text-white sm:text-sm">
                  Estadísticas y Puntos de Habilidad
                </span>
              </div>
              <span
                data-testid="skill-points-remaining"
                className={`font-mono-num border px-2 py-0.5 text-[11px] font-bold sm:px-2.5 sm:text-xs ${
                  remainingPoints > 0
                    ? 'border-amber-500/70 bg-amber-950/50 text-amber-300'
                    : 'border-teal-500/70 bg-teal-950/50 text-teal-300'
                }`}
              >
                Puntos libres: {remainingPoints} / {INITIAL_SKILL_POINTS}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2.5">
              {SKILL_META.map((sk) => {
                const val = skills[sk.key];
                const base = SPECIALTIES[specialty].skills[sk.key];
                const canDec = val > base;
                const canInc = remainingPoints > 0 && val < MAX_SKILL_LEVEL;

                return (
                  <div
                    key={sk.key}
                    className="flex items-center justify-between gap-2 border border-slate-800 bg-[#0d1018] px-2.5 py-1.5 sm:gap-3 sm:px-3 sm:py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white">{sk.label}</p>
                      <p className="text-[10px] leading-snug text-slate-400">{sk.shortDesc}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                      <button
                        type="button"
                        data-testid={`skill-dec-${sk.key}`}
                        aria-label={`Reducir ${sk.label}`}
                        disabled={!canDec}
                        onClick={() => handleAdjustSkill(sk.key, -1)}
                        className="retro-btn-secondary flex h-7 w-7 items-center justify-center disabled:opacity-35"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span
                        data-testid={`skill-val-${sk.key}`}
                        className="font-mono-num w-6 text-center text-sm font-bold text-amber-300"
                      >
                        {val}
                      </span>
                      <button
                        type="button"
                        data-testid={`skill-inc-${sk.key}`}
                        aria-label={`Subir ${sk.label}`}
                        disabled={!canInc}
                        onClick={() => handleAdjustSkill(sk.key, 1)}
                        className="retro-btn-secondary flex h-7 w-7 items-center justify-center disabled:opacity-35"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-red-400">
              {error}
            </p>
          )}

          <div className="flex justify-end border-t border-slate-700/80 pt-3 sm:pt-4">
            <button
              type="submit"
              data-testid="btn-ir-creador-avatar"
              className="retro-btn-primary flex w-full items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold whitespace-nowrap sm:w-auto sm:px-6 sm:py-3"
            >
              Siguiente: Crear personaje pixel art
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      ) : (
        <div className="retro-panel mx-auto flex w-full max-w-5xl flex-col gap-3.5 p-3.5 sm:gap-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 pb-3 sm:gap-4 sm:pb-4">
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-amber-400 sm:text-xs">
                Paso 2 de 2 · {studioName} ({developerName})
              </p>
              <h1 className="font-pixel text-lg font-bold text-white sm:text-3xl">
                Diseña tu personaje en pixel art
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setStep('IDENTITY')}
              className="retro-btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Cambiar datos y stats
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:gap-6 lg:gap-8">
            {/* Columna izquierda: Vista previa Rust WASM */}
            <div className="retro-inset flex flex-col items-center justify-between p-3 sm:col-span-5 sm:p-4 lg:p-5">
              <div className="w-full text-center">
                <p className="text-[11px] font-medium text-slate-400 sm:text-xs">
                  Vista previa en motor Rust WebAssembly
                </p>
                <div className="mx-auto mt-2 flex h-32 w-32 items-center justify-center border-2 border-slate-700 bg-[#1a1e2a] sm:mt-3 sm:h-44 sm:w-44 lg:h-60 lg:w-60">
                  <canvas
                    ref={previewCanvasRef}
                    width={96}
                    height={96}
                    className="pixelated h-full w-full"
                  />
                </div>
              </div>

              <div className="mt-3 flex w-full flex-wrap items-center justify-center gap-1.5 sm:mt-4 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDir((d) => (d + 1) % 4)}
                  className="retro-btn-secondary flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Girar vista
                </button>
                <button
                  type="button"
                  onClick={() => setWalkingPreview((w) => !w)}
                  className="retro-btn-secondary px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap sm:px-3 sm:py-2 sm:text-xs"
                >
                  {walkingPreview ? 'Caminar' : 'Quieto'}
                </button>
                <button
                  type="button"
                  onClick={randomize}
                  className="retro-btn-secondary flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs"
                >
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                  Aleatorio
                </button>
              </div>
            </div>

            {/* Columna derecha: Personalización pixel art */}
            <div className="flex flex-col justify-between gap-4 sm:col-span-7">
              <div className="space-y-3 sm:space-y-4">
                <div>
                  <span className="text-xs font-semibold text-slate-300">
                    Tono de piel · {SKIN_LABELS[appearance.skin]}
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 sm:mt-2 sm:gap-2">
                    {SKIN_HEX.map((hex, i) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Piel ${SKIN_LABELS[i]}`}
                        onClick={() => setAppearance({ ...appearance, skin: i })}
                        className={`h-7 w-7 border-2 transition-transform sm:h-8 sm:w-8 ${
                          appearance.skin === i
                            ? 'scale-110 border-amber-400'
                            : 'border-slate-700 hover:border-slate-500'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <span className="text-xs font-semibold text-slate-300">Peinado</span>
                    <div className="mt-1.5 flex items-center justify-between border-2 border-slate-700 bg-[#12151e] px-2 py-1.5">
                      <button
                        type="button"
                        aria-label="Peinado anterior"
                        onClick={() =>
                          setAppearance({
                            ...appearance,
                            hairStyle:
                              (appearance.hairStyle - 1 + HAIR_STYLE_LABELS.length) %
                              HAIR_STYLE_LABELS.length,
                          })
                        }
                        className="p-1 text-slate-300 hover:text-amber-400"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="text-sm font-medium">
                        {HAIR_STYLE_LABELS[appearance.hairStyle]}
                      </span>
                      <button
                        type="button"
                        aria-label="Peinado siguiente"
                        onClick={() =>
                          setAppearance({
                            ...appearance,
                            hairStyle: (appearance.hairStyle + 1) % HAIR_STYLE_LABELS.length,
                          })
                        }
                        className="p-1 text-slate-300 hover:text-amber-400"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="text-xs font-semibold text-slate-300">
                      Color de pelo · {HAIR_COLOR_LABELS[appearance.hairColor]}
                    </span>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {HAIR_HEX.map((hex, i) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Pelo ${HAIR_COLOR_LABELS[i]}`}
                          onClick={() => setAppearance({ ...appearance, hairColor: i })}
                          className={`h-7 w-7 border-2 ${
                            appearance.hairColor === i ? 'border-amber-400' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <span className="text-xs font-semibold text-slate-300">Prenda superior</span>
                    <div className="mt-1.5 flex items-center justify-between border-2 border-slate-700 bg-[#12151e] px-2 py-1.5">
                      <button
                        type="button"
                        aria-label="Prenda anterior"
                        onClick={() =>
                          setAppearance({
                            ...appearance,
                            shirtStyle:
                              (appearance.shirtStyle - 1 + SHIRT_STYLE_LABELS.length) %
                              SHIRT_STYLE_LABELS.length,
                          })
                        }
                        className="p-1 text-slate-300 hover:text-amber-400"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="text-sm font-medium">
                        {SHIRT_STYLE_LABELS[appearance.shirtStyle]}
                      </span>
                      <button
                        type="button"
                        aria-label="Prenda siguiente"
                        onClick={() =>
                          setAppearance({
                            ...appearance,
                            shirtStyle: (appearance.shirtStyle + 1) % SHIRT_STYLE_LABELS.length,
                          })
                        }
                        className="p-1 text-slate-300 hover:text-amber-400"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="text-xs font-semibold text-slate-300">
                      Color de prenda · {SHIRT_COLOR_LABELS[appearance.shirtColor]}
                    </span>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {SHIRT_HEX.map((hex, i) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Camisa ${SHIRT_COLOR_LABELS[i]}`}
                          onClick={() => setAppearance({ ...appearance, shirtColor: i })}
                          className={`h-7 w-7 border-2 ${
                            appearance.shirtColor === i ? 'border-amber-400' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <span className="text-xs font-semibold text-slate-300">
                      Pantalón · {PANTS_COLOR_LABELS[appearance.pantsColor]}
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {PANTS_HEX.map((hex, i) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Pantalón ${PANTS_COLOR_LABELS[i]}`}
                          onClick={() => setAppearance({ ...appearance, pantsColor: i })}
                          className={`h-7 w-7 border-2 ${
                            appearance.pantsColor === i ? 'border-amber-400' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-xs font-semibold text-slate-300">Accesorio</span>
                    <div className="mt-1.5 flex items-center justify-between border-2 border-slate-700 bg-[#12151e] px-2 py-1.5">
                      <button
                        type="button"
                        aria-label="Accesorio anterior"
                        onClick={() =>
                          setAppearance({
                            ...appearance,
                            accessory:
                              (appearance.accessory - 1 + ACCESSORY_LABELS.length) %
                              ACCESSORY_LABELS.length,
                          })
                        }
                        className="p-1 text-slate-300 hover:text-amber-400"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="text-sm font-medium">
                        {ACCESSORY_LABELS[appearance.accessory]}
                      </span>
                      <button
                        type="button"
                        aria-label="Accesorio siguiente"
                        onClick={() =>
                          setAppearance({
                            ...appearance,
                            accessory: (appearance.accessory + 1) % ACCESSORY_LABELS.length,
                          })
                        }
                        className="p-1 text-slate-300 hover:text-amber-400"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end border-t border-slate-700/80 pt-4">
                <button
                  type="button"
                  data-testid="btn-comenzar-garaje"
                  onClick={handleConfirmAvatar}
                  className="retro-btn-primary flex items-center gap-2 px-6 py-3 text-base font-bold whitespace-nowrap"
                >
                  <Play className="h-5 w-5" aria-hidden="true" />
                  Comenzar en el Garaje
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
