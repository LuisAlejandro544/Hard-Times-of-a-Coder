/**
 * Componente raíz de Hard Times of a Coder.
 * Orquesta:
 * 1. Inicialización del motor pixel art en Rust WebAssembly y la VM Lua WebAssembly.
 * 2. Máquina de estados (BOOT_LOADING -> TITLE -> CREATOR -> INTRO_CUTSCENE -> ENTERING_GARAGE -> PLAYING / PAUSED / GAME_OVER).
 * 3. Bucle de renderizado desacoplado de React (requestAnimationFrame sobre canvas 384x216).
 * 4. Simulación en tiempo real continua de calendario (día, fecha, mes, año), cuota dinámica entre PC y Gobodore 64,
 *    barra diaria de ventas, liquidaciones semanales, competencia histórica y desarrollo por complejidad y Velocidad.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ActiveDevOverlay } from './components/ActiveDevOverlay';
import { CharacterCreator } from './components/CharacterCreator';
import { GarageHud } from './components/GarageHud';
import { IntroCutscene } from './components/IntroCutscene';
import { LoadingScreen } from './components/LoadingScreen';
import { MobileOrientationModal } from './components/MobileOrientationModal';
import { PcWorkstationModal, type PcTab } from './components/PcWorkstationModal';
import { ReviewResultsModal } from './components/ReviewResultsModal';
import { SettingsModal } from './components/SettingsModal';
import { StageConfigModal } from './components/StageConfigModal';
import { CorkboardModal, GameOverModal, PauseModal, SofaRestModal } from './components/StationModals';
import { TitleScreen } from './components/TitleScreen';
import { audioSynth } from './engine/audioSynth';
import {
  advanceIdleDays,
  applyStageConfig,
  createNewSaveGame,
  downloadEngine,
  finalizeGameRelease,
  startNewProject,
  takeShortRest,
  tickRealTimeDevelopment,
} from './engine/gameLogic';
import { sharedLuaVm } from './engine/luaVm';
import {
  detectPhoneViewport,
  enterFullscreenAndLandscape,
  exitFullscreenMode,
  isDocumentFullscreen,
  type PhoneViewportInfo,
} from './engine/mobileViewport';
import { sharedRustEngine } from './engine/rustEngine';
import {
  DEFAULT_SETTINGS,
  deleteSavedGame,
  loadSavedGame,
  loadSettings,
  saveGame,
  saveSettings,
} from './engine/storage';
import type {
  CharacterAppearance,
  DistributionChannelId,
  EngineId,
  GameScopeId,
  GameSettings,
  GenreId,
  PlatformId,
  ReleasedGame,
  SaveGameState,
  ScreenState,
  SpecialtyId,
  StagePercents,
  StationId,
  StudioSkills,
  TechFeatureId,
  ThemeId,
} from './types/game';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [screen, setScreen] = useState<ScreenState>('BOOT_LOADING');
  const [bootProgress, setBootProgress] = useState(12);
  const [bootSubtitle, setBootSubtitle] = useState('Cargando motor gráfico Rust WebAssembly...');
  const [bootError, setBootError] = useState<string | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [savedPreview, setSavedPreview] = useState<SaveGameState | null>(() => loadSavedGame());
  const [game, setGame] = useState<SaveGameState | null>(null);

  const [showSettings, setShowSettings] = useState(false);
  const [nearbyStation, setNearbyStation] = useState<StationId | -1>(-1);
  const [pcModalTab, setPcModalTab] = useState<PcTab | null>(null);
  const [showSofaModal, setShowSofaModal] = useState(false);
  const [showCorkboardModal, setShowCorkboardModal] = useState(false);
  const [justReleased, setJustReleased] = useState<ReleasedGame | null>(null);
  const [simSpeed, setSimSpeed] = useState<number>(1);
  const [seatedAtPc, setSeatedAtPc] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [phoneViewport, setPhoneViewport] = useState<PhoneViewportInfo>({
    isPhone: false,
    isPortrait: false,
    isLandscape: true,
    shouldRecommendLandscape: false,
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dismissedOrientationPrompt, setDismissedOrientationPrompt] = useState(false);

  const screenRef = useRef<ScreenState>(screen);
  const settingsRef = useRef<GameSettings>(settings);
  const gameRef = useRef<SaveGameState | null>(game);
  const seatedRef = useRef<boolean>(seatedAtPc);
  const keysRef = useRef<{ up: boolean; down: boolean; left: boolean; right: boolean }>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const nearbyRef = useRef<StationId | -1>(-1);
  const hasBlockingModalRef = useRef<boolean>(false);

  screenRef.current = screen;
  settingsRef.current = settings;
  gameRef.current = game;
  seatedRef.current = seatedAtPc;
  hasBlockingModalRef.current = Boolean(
    showSettings ||
      pcModalTab ||
      showSofaModal ||
      showCorkboardModal ||
      justReleased ||
      (seatedAtPc && game?.activeProject?.pendingStage !== null),
  );

  // Sincronizar audio
  useEffect(() => {
    audioSynth.setConfig(settings.masterVolume, settings.muted);
    saveSettings(settings);
  }, [settings]);

  // Detectar soporte táctil, orientación de teléfono y estado de pantalla completa
  useEffect(() => {
    const syncViewportState = () => {
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      const coarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
      const vp = detectPhoneViewport({
        width: window.innerWidth,
        height: window.innerHeight,
        hasTouch,
        coarsePointer,
        userAgent: navigator.userAgent,
      });
      setPhoneViewport(vp);
      setIsTouchDevice(hasTouch || vp.isPhone || window.innerWidth < 768);
      setIsFullscreen(isDocumentFullscreen());
    };
    syncViewportState();
    window.addEventListener('resize', syncViewportState);
    window.addEventListener('orientationchange', syncViewportState);
    document.addEventListener('fullscreenchange', syncViewportState);
    document.addEventListener('webkitfullscreenchange', syncViewportState);
    return () => {
      window.removeEventListener('resize', syncViewportState);
      window.removeEventListener('orientationchange', syncViewportState);
      document.removeEventListener('fullscreenchange', syncViewportState);
      document.removeEventListener('webkitfullscreenchange', syncViewportState);
    };
  }, []);

  // Sincronizar document.body.dataset.state para verificación automatizada
  useEffect(() => {
    const mapped =
      screen === 'PLAYING'
        ? 'playing'
        : screen === 'PAUSED'
          ? 'paused'
          : screen === 'GAME_OVER'
            ? 'gameover'
            : screen === 'INTRO_CUTSCENE'
              ? 'cutscene'
              : 'title';
    document.body.dataset.state = mapped;
  }, [screen]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const handleToggleFullscreen = useCallback(async () => {
    audioSynth.playClick();
    if (isDocumentFullscreen()) {
      await exitFullscreenMode();
      setIsFullscreen(false);
      showToast('Saliste de pantalla completa.');
      return;
    }
    const res = await enterFullscreenAndLandscape();
    setIsFullscreen(isDocumentFullscreen());
    showToast(res.message);
  }, [showToast]);

  // Arranque del motor Rust WASM y la VM Lua WASM
  const bootEngines = useCallback(async () => {
    try {
      setBootError(null);
      setBootProgress(20);
      setBootSubtitle('Cargando motor gráfico Rust WebAssembly (1.100.1)...');
      await sharedRustEngine.init('/wasm/garage_engine.wasm');

      setBootProgress(62);
      setBootSubtitle('Inicializando máquina virtual Lua en WebAssembly...');
      await sharedLuaVm.init('/wasm/glue.wasm');

      setBootProgress(92);
      setBootSubtitle('Preparando garaje y sprites pixel art...');

      const autostart = new URLSearchParams(window.location.search).get('autostart') === '1';
      await new Promise((r) => setTimeout(r, 180));
      setBootProgress(100);

      if (autostart) {
        const existing = loadSavedGame();
        const initial =
          existing ??
          createNewSaveGame({
            studioName: 'BitGaraje',
            developerName: 'Alex',
            specialty: 'coder',
            appearance: {
              skin: 1,
              hairStyle: 0,
              hairColor: 1,
              shirtStyle: 0,
              shirtColor: 0,
              pantsColor: 0,
              accessory: 1,
            },
          });
        sharedRustEngine.setAppearance(initial.appearance);
        sharedRustEngine.setPlayerState(
          initial.playerX,
          initial.playerY,
          initial.playerDir,
          Boolean(initial.activeProject),
        );
        setGame(initial);
        setScreen('PLAYING');
      } else {
        setScreen('TITLE');
      }
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Fallo desconocido al cargar WebAssembly.');
    }
  }, []);

  useEffect(() => {
    void bootEngines();
  }, [bootEngines]);

  // Persistencia automática del estado del juego
  useEffect(() => {
    if (game && (screen === 'PLAYING' || screen === 'PAUSED')) {
      saveGame(game);
      setSavedPreview(game);
    }
  }, [game, screen]);

  // Bucle único de simulación y renderizado 60Hz sobre el canvas Rust WASM
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      const canvas = canvasRef.current;
      if (canvas && sharedRustEngine.isReady()) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const curScreen = screenRef.current;
          const isTitleTour =
            curScreen === 'TITLE' ||
            curScreen === 'CREATOR' ||
            curScreen === 'INTRO_CUTSCENE' ||
            curScreen === 'BOOT_LOADING';
          const curGame = gameRef.current;
          const isWorking = Boolean(
            curScreen === 'PLAYING' && curGame?.activeProject && seatedRef.current,
          );
          const pausedOrModal =
            curScreen !== 'PLAYING' || hasBlockingModalRef.current || seatedRef.current;

          if (pausedOrModal) {
            sharedRustEngine.setInput(false, false, false, false);
          } else {
            const k = keysRef.current;
            sharedRustEngine.setInput(k.up, k.down, k.left, k.right);
          }

          sharedRustEngine.stepAndBlitWorld(
            ctx,
            curScreen === 'PAUSED' ? 0 : dt,
            elapsed,
            isTitleTour,
            isWorking,
            settingsRef.current.crtScanlines,
          );

          if (curScreen === 'PLAYING') {
            const st = sharedRustEngine.getNearbyStation();
            if (st !== nearbyRef.current) {
              nearbyRef.current = st;
              setNearbyStation(st);
            }
          }
        }
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Transición con pantalla de carga al entrar al garaje
  const enterGarageWithLoading = useCallback((targetSave: SaveGameState) => {
    setScreen('ENTERING_GARAGE');
    setBootProgress(15);
    setBootSubtitle(`Cargando estudio ${targetSave.studioName} (${targetSave.year})...`);
    sharedRustEngine.setAppearance(targetSave.appearance);
    sharedRustEngine.setPlayerState(
      targetSave.playerX,
      targetSave.playerY,
      targetSave.playerDir,
      Boolean(targetSave.activeProject),
    );
    setSeatedAtPc(Boolean(targetSave.activeProject));
    setSimSpeed(1);
    setGame(targetSave);

    setTimeout(() => {
      setBootProgress(68);
      setBootSubtitle('Sincronizando Gobodore 64 y PC-DOS 386...');
    }, 180);
    setTimeout(() => {
      setBootProgress(100);
      setScreen('PLAYING');
      audioSynth.playConfirm();
    }, 420);
  }, []);

  // Bucle continuo en tiempo real: avanza fecha real, ventas diarias, competencia y desarrollo activo
  const pendingStage = game?.activeProject?.pendingStage ?? null;
  const hasModalBlocking = Boolean(
    showSettings ||
      pcModalTab ||
      showSofaModal ||
      showCorkboardModal ||
      justReleased ||
      (seatedAtPc && pendingStage !== null),
  );

  useEffect(() => {
    if (screen !== 'PLAYING' || hasModalBlocking || simSpeed <= 0) {
      return;
    }

    const id = setInterval(() => {
      const cur = gameRef.current;
      if (!cur) return;

      const isWorkingAtPc = Boolean(
        seatedRef.current &&
          cur.activeProject &&
          cur.activeProject.pendingStage === null &&
          cur.activeProject.phase !== 'READY',
      );
      const effectiveSpeed = seatedRef.current ? simSpeed : 1;

      const res = tickRealTimeDevelopment(
        cur,
        0.15,
        effectiveSpeed,
        isWorkingAtPc,
        (score, days, maxDays, potential, price, share, trendMult, marketMult) =>
          sharedLuaVm.simulateSalesDay(
            score,
            days,
            maxDays,
            potential,
            price,
            share,
            trendMult,
            marketMult,
          ),
      );

      const pos = sharedRustEngine.getPlayerPosition();
      const updated: SaveGameState = {
        ...res.nextState,
        playerX: pos.x,
        playerY: pos.y,
        playerDir: pos.dir,
      };
      setGame(updated);

      if (res.techDelta > 0 || res.designDelta > 0) {
        audioSynth.playKeystroke();
      }
      if (res.bugFixedDelta > 0) {
        audioSynth.playClick();
      }
      if (res.stageJustFinished) {
        audioSynth.playConfirm();
        if (updated.activeProject?.phase === 'QA') {
          showToast('Fase 3 completada: iniciando depuración de errores en QA.');
        } else if (updated.activeProject?.phase === 'READY') {
          showToast('¡Compilación sin bugs lista para publicar!');
        }
      }
      if (res.weeklyPayoutTotal > 0) {
        audioSynth.playConfirm();
        showToast(
          `Liquidación semanal: +$${res.weeklyPayoutTotal.toLocaleString('es-ES')} (${res.weeklyPayoutUnits} copias)`,
        );
      } else if (res.newCompetitorReleases.length > 0) {
        const latest = res.newCompetitorReleases[0];
        showToast(latest.isHistoricHit ? `¡BOMBAZO! ${latest.headline}` : latest.headline);
      } else if (res.rentPaid > 0) {
        showToast(`Fin de mes: -$${res.rentPaid} alquiler del garaje`);
      }

      if (res.gameOver) {
        setSimSpeed(0);
        setScreen('GAME_OVER');
      }
    }, 150);

    return () => clearInterval(id);
  }, [screen, hasModalBlocking, simSpeed, showToast]);

  // Interactuar con estación cercana del garaje
  const handleInteractStation = useCallback(
    (station: StationId) => {
      const cur = gameRef.current;
      if (!cur) return;
      audioSynth.playConfirm();
      if (station === 0) {
        if (cur.activeProject) {
          setSeatedAtPc(true);
        } else {
          setPcModalTab('HOME');
        }
      } else if (station === 1) {
        setShowSofaModal(true);
      } else if (station === 2) {
        if (cur.cash < 8) {
          showToast('No te alcanza ni para un café ($8).');
          return;
        }
        if (cur.energy >= 100) {
          showToast('Tu energía ya está al máximo.');
          return;
        }
        audioSynth.playCoffee();
        setGame({
          ...cur,
          cash: cur.cash - 8,
          energy: Math.min(100, cur.energy + 22),
        });
        showToast('Café cargado: +22% energía (-$8)');
      } else if (station === 3) {
        setShowCorkboardModal(true);
      }
    },
    [showToast],
  );

  // Gestión unificada de teclado + liberación al perder foco
  useEffect(() => {
    const clearKeys = () => {
      keysRef.current = { up: false, down: false, left: false, right: false };
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (typeof e.key !== 'string') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const curScreen = screenRef.current;
      const key = e.key.toLowerCase();

      if (curScreen === 'TITLE' && !showSettings && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        audioSynth.playConfirm();
        if (savedPreview) {
          enterGarageWithLoading(savedPreview);
        } else {
          setScreen('CREATOR');
        }
        return;
      }

      if (
        e.key === 'Escape' ||
        (key === 'p' && curScreen === 'PLAYING' && !hasBlockingModalRef.current)
      ) {
        if (showSettings) {
          setShowSettings(false);
          return;
        }
        if (pcModalTab) {
          setPcModalTab(null);
          return;
        }
        if (showSofaModal) {
          setShowSofaModal(false);
          return;
        }
        if (showCorkboardModal) {
          setShowCorkboardModal(false);
          return;
        }
        if (curScreen === 'PLAYING') {
          clearKeys();
          setScreen('PAUSED');
        } else if (curScreen === 'PAUSED') {
          setScreen('PLAYING');
        }
        return;
      }

      if (key === 'm' && curScreen === 'PLAYING' && !hasBlockingModalRef.current) {
        setSettings((prev) => ({ ...prev, muted: !prev.muted }));
        return;
      }

      if (curScreen !== 'PLAYING' || hasBlockingModalRef.current || seatedRef.current) return;

      if (key === 'w' || e.key === 'ArrowUp') keysRef.current.up = true;
      if (key === 's' || e.key === 'ArrowDown') keysRef.current.down = true;
      if (key === 'a' || e.key === 'ArrowLeft') keysRef.current.left = true;
      if (key === 'd' || e.key === 'ArrowRight') keysRef.current.right = true;

      if (key === 'e' && !e.repeat) {
        const st = nearbyRef.current;
        if (st !== -1) {
          handleInteractStation(st);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (typeof e.key !== 'string') return;
      const key = e.key.toLowerCase();
      if (key === 'w' || e.key === 'ArrowUp') keysRef.current.up = false;
      if (key === 's' || e.key === 'ArrowDown') keysRef.current.down = false;
      if (key === 'a' || e.key === 'ArrowLeft') keysRef.current.left = false;
      if (key === 'd' || e.key === 'ArrowRight') keysRef.current.right = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', clearKeys);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', clearKeys);
    };
  }, [
    enterGarageWithLoading,
    handleInteractStation,
    pcModalTab,
    savedPreview,
    showCorkboardModal,
    showSettings,
    showSofaModal,
  ]);

  const handleDownloadEngine = (engineId: EngineId): string | null => {
    if (!game) return 'Partida no cargada.';
    const res = downloadEngine(game, engineId);
    if (res.error) return res.error;
    audioSynth.playConfirm();
    setGame(res.nextState);
    saveGame(res.nextState);
    return null;
  };

  const handleStartProject = (payload: {
    title: string;
    scope: GameScopeId;
    platform: PlatformId;
    genre: GenreId;
    theme: ThemeId;
    engineId: EngineId;
    distributionChannel: DistributionChannelId;
  }): string | null => {
    if (!game) return 'Partida no cargada.';
    const res = startNewProject(game, payload);
    if (res.error) return res.error;
    audioSynth.playConfirm();
    setGame(res.nextState);
    setPcModalTab(null);
    setSimSpeed(1);
    setSeatedAtPc(true);
    return null;
  };

  const handlePublishProject = () => {
    if (!game || !game.activeProject) return;
    setSeatedAtPc(false);
    sharedRustEngine.setPlayerState(112, 102, 0, false);
    const proj = game.activeProject;
    const lastGame = game.releasedGames[0];
    const repeatedCombo = Boolean(
      lastGame && lastGame.genre === proj.genre && lastGame.theme === proj.theme,
    );

    const evaluation = sharedLuaVm.evaluateGame({
      genre: proj.genre,
      theme: proj.theme,
      platform: proj.platform,
      scope: proj.scope,
      engineId: proj.engineId,
      selectedTechs: proj.selectedTechs,
      allocation: proj.allocation,
      bugs: proj.bugs,
      skills: game.skills,
      techPoints: Math.round(proj.techPoints),
      designPoints: Math.round(proj.designPoints),
      fans: game.fans,
      repeatedCombo,
      crunchUsed: proj.crunchEnabled,
      trendingMatch: game.trendingGenre === proj.genre,
      platformSharePct: game.platformShares?.[proj.platform],
    });

    const { nextState, released } = finalizeGameRelease(game, evaluation);
    audioSynth.playReleaseFanfare(released.averageScore);
    setGame(nextState);
    saveGame(nextState);
    setJustReleased(released);
  };

  const handleShortRest = () => {
    const cur = gameRef.current;
    if (!cur) return;
    const res = takeShortRest(
      cur,
      (score, days, maxDays, potential, price, share, trendMult, marketMult) =>
        sharedLuaVm.simulateSalesDay(
          score,
          days,
          maxDays,
          potential,
          price,
          share,
          trendMult,
          marketMult,
        ),
    );
    if (res.error) {
      showToast(res.error);
      return;
    }
    audioSynth.playRest();
    setGame(res.nextState);
    if (res.weeklyPayoutTotal > 0) {
      showToast(
        `Siesta (+38% energía) · Cobro semanal: +$${res.weeklyPayoutTotal.toLocaleString('es-ES')}`,
      );
    } else if (res.rentPaid > 0) {
      showToast(`Siesta (+38% energía) · Alquiler: -$${res.rentPaid}`);
    } else {
      showToast('Siesta completada (+38% energía · +1 día)');
    }
    if (res.gameOver) {
      setSimSpeed(0);
      setScreen('GAME_OVER');
    }
  };

  const handleRestOnSofa = () => {
    if (!game) return;
    audioSynth.playRest();
    const res = advanceIdleDays(
      game,
      3,
      (score, days, maxDays, potential, price, share, trendMult, marketMult) =>
        sharedLuaVm.simulateSalesDay(
          score,
          days,
          maxDays,
          potential,
          price,
          share,
          trendMult,
          marketMult,
        ),
    );
    setGame(res.nextState);
    setShowSofaModal(false);
    if (res.weeklyPayoutTotal > 0) {
      showToast(
        `Descanso 3 días (+75% energía) · Cobro: +$${res.weeklyPayoutTotal.toLocaleString('es-ES')}`,
      );
    } else if (res.rentPaid > 0) {
      showToast(`Descanso 3 días (+75% energía) · Alquiler: -$${res.rentPaid}`);
    } else {
      showToast('Descansaste 3 días (+75% energía)');
    }
    if (res.gameOver) {
      setScreen('GAME_OVER');
    }
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#11131a] select-none">
      {/* Canvas único del motor pixel art Rust WebAssembly (384x216 escalado con nitidez) */}
      <canvas
        ref={canvasRef}
        data-testid="garage-canvas"
        width={384}
        height={216}
        className="pixelated h-full w-full object-cover"
      />

      {/* Pantallas de carga inicial y transición al garaje */}
      {(screen === 'BOOT_LOADING' || screen === 'ENTERING_GARAGE') && (
        <LoadingScreen
          title="HARD TIMES OF A CODER"
          subtitle={bootSubtitle}
          progress={bootProgress}
          error={bootError}
          onRetry={bootEngines}
        />
      )}

      {/* Menú Principal */}
      {screen === 'TITLE' && (
        <TitleScreen
          savedGame={savedPreview}
          onContinue={() => {
            if (savedPreview) {
              audioSynth.playConfirm();
              enterGarageWithLoading(savedPreview);
            }
          }}
          onNewGame={() => {
            audioSynth.playClick();
            setScreen('CREATOR');
          }}
          onOpenSettings={() => {
            audioSynth.playClick();
            setShowSettings(true);
          }}
        />
      )}

      {/* Creador de Personaje Pixel Art y Puntos de Habilidad */}
      {screen === 'CREATOR' && (
        <CharacterCreator
          onBack={() => {
            audioSynth.playClick();
            setScreen('TITLE');
          }}
          onConfirm={(payload: {
            studioName: string;
            developerName: string;
            specialty: SpecialtyId;
            skills: StudioSkills;
            appearance: CharacterAppearance;
          }) => {
            const fresh = createNewSaveGame(payload);
            saveGame(fresh);
            setSavedPreview(fresh);
            setGame(fresh);
            audioSynth.playConfirm();
            setScreen('INTRO_CUTSCENE');
          }}
        />
      )}

      {/* Cinemática pixel art de lore al iniciar nueva partida */}
      {screen === 'INTRO_CUTSCENE' && game && (
        <IntroCutscene
          studioName={game.studioName}
          developerName={game.developerName}
          appearance={game.appearance}
          onFinish={() => {
            enterGarageWithLoading(game);
          }}
        />
      )}

      {/* HUD del Garaje */}
      {(screen === 'PLAYING' || screen === 'PAUSED') && game && (
        <GarageHud
          game={game}
          settings={settings}
          nearbyStation={nearbyStation}
          hasOpenModal={
            Boolean(
              pcModalTab ||
                showSofaModal ||
                showCorkboardModal ||
                justReleased ||
                showSettings ||
                seatedAtPc,
            ) || screen === 'PAUSED'
          }
          isTouchDevice={isTouchDevice}
          isPhone={phoneViewport.isPhone}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onInteract={handleInteractStation}
          onTouchDir={(dir, pressed) => {
            keysRef.current[dir] = pressed;
          }}
          onOpenPortfolio={() => {
            audioSynth.playClick();
            setPcModalTab('HISTORY');
          }}
          onOpenSettings={() => {
            audioSynth.playClick();
            setShowSettings(true);
          }}
          onToggleMute={() => setSettings((prev) => ({ ...prev, muted: !prev.muted }))}
          onPause={() => {
            audioSynth.playClick();
            setScreen('PAUSED');
          }}
        />
      )}

      {/* Asignación por fase (Fase 1, Fase 2 y Fase 3) */}
      {screen === 'PLAYING' &&
        game?.activeProject &&
        game.activeProject.pendingStage !== null &&
        seatedAtPc &&
        !justReleased && (
          <StageConfigModal
            key={`stage-${game.activeProject.id}-${game.activeProject.pendingStage}`}
            project={game.activeProject}
            stageNumber={game.activeProject.pendingStage}
            speedSkill={game.skills.speed}
            cash={game.cash}
            onConfirmStage={(percents: StagePercents, stageTechs: TechFeatureId[]) => {
              audioSynth.playConfirm();
              setGame((prev) =>
                prev && prev.activeProject?.pendingStage
                  ? applyStageConfig(prev, prev.activeProject.pendingStage, percents, stageTechs)
                  : prev,
              );
            }}
          />
        )}

      {/* Superposición de desarrollo activo en tiempo real frente a la PC */}
      {screen === 'PLAYING' &&
        game?.activeProject &&
        game.activeProject.pendingStage === null &&
        seatedAtPc &&
        !justReleased && (
          <ActiveDevOverlay
            project={game.activeProject}
            year={game.year}
            month={game.month}
            day={game.day}
            totalDays={game.totalDays}
            dayMinutes={game.dayMinutes}
            speedSkill={game.skills.speed}
            energy={game.energy}
            simSpeed={simSpeed}
            onChangeSpeed={(speed) => {
              audioSynth.playClick();
              setSimSpeed(speed);
            }}
            onToggleCrunch={() => {
              audioSynth.playClick();
              setGame((prev) =>
                prev && prev.activeProject
                  ? {
                      ...prev,
                      activeProject: {
                        ...prev.activeProject,
                        crunchEnabled: !prev.activeProject.crunchEnabled,
                      },
                    }
                  : prev,
              );
            }}
            onRest={handleShortRest}
            onStandUp={() => {
              audioSynth.playClick();
              setSeatedAtPc(false);
              sharedRustEngine.setPlayerState(112, 102, 0, false);
              setGame((prev) =>
                prev ? { ...prev, playerX: 112, playerY: 102, playerDir: 0 } : prev,
              );
            }}
            onPublish={handlePublishProject}
          />
        )}

      {/* Aviso breve (toast) en la parte superior central */}
      {toastMsg && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-50 -translate-x-1/2">
          <div className="retro-panel px-4 py-2 text-xs font-semibold text-amber-200">
            {toastMsg}
          </div>
        </div>
      )}

      {/* Modal de PC de Desarrollo */}
      {pcModalTab && game && (
        <PcWorkstationModal
          game={game}
          initialTab={pcModalTab}
          onStartProject={handleStartProject}
          onDownloadEngine={handleDownloadEngine}
          onClose={() => {
            audioSynth.playClick();
            setPcModalTab(null);
          }}
        />
      )}

      {/* Modal de Críticas Realistas (1-10) */}
      {justReleased && (
        <ReviewResultsModal
          game={justReleased}
          onClose={() => {
            audioSynth.playClick();
            setJustReleased(null);
          }}
        />
      )}

      {/* Modal de Sofá */}
      {showSofaModal && game && (
        <SofaRestModal
          energy={game.energy}
          onShortRest={() => {
            handleShortRest();
            setShowSofaModal(false);
          }}
          onRest={handleRestOnSofa}
          onClose={() => setShowSofaModal(false)}
        />
      )}

      {/* Modal de Pizarra */}
      {showCorkboardModal && game && (
        <CorkboardModal game={game} onClose={() => setShowCorkboardModal(false)} />
      )}

      {/* Modal de Pausa */}
      {screen === 'PAUSED' && game && !showSettings && (
        <PauseModal
          game={game}
          onResume={() => {
            audioSynth.playClick();
            setScreen('PLAYING');
          }}
          onOpenSettings={() => {
            audioSynth.playClick();
            setShowSettings(true);
          }}
          onQuitToTitle={() => {
            audioSynth.playClick();
            saveGame(game);
            setSavedPreview(game);
            setScreen('TITLE');
          }}
        />
      )}

      {/* Modal de Configuraciones */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          hasSavedGame={Boolean(savedPreview)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onUpdateSettings={(next) => {
            audioSynth.playClick();
            setSettings(next);
          }}
          onDeleteSave={() => {
            deleteSavedGame();
            setSavedPreview(null);
            setSettings((s) => ({ ...DEFAULT_SETTINGS, ...s }));
            showToast('Partida guardada eliminada.');
          }}
          onClose={() => {
            audioSynth.playClick();
            setShowSettings(false);
          }}
        />
      )}

      {/* Recomendación automática de modo horizontal y pantalla completa en teléfonos */}
      {phoneViewport.shouldRecommendLandscape &&
        !dismissedOrientationPrompt &&
        screen !== 'BOOT_LOADING' &&
        screen !== 'ENTERING_GARAGE' && (
          <MobileOrientationModal
            onDismiss={() => {
              audioSynth.playClick();
              setDismissedOrientationPrompt(true);
            }}
            onFeedback={showToast}
          />
        )}

      {/* Modal de Game Over */}
      {screen === 'GAME_OVER' && game && (
        <GameOverModal
          game={game}
          onRestartNew={() => {
            deleteSavedGame();
            setSavedPreview(null);
            setScreen('CREATOR');
          }}
          onBackToTitle={() => {
            setScreen('TITLE');
          }}
        />
      )}
    </main>
  );
}
