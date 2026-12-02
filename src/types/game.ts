/**
 * Definición de tipos, catálogos y constantes de Hard Times of a Coder (ambientado en 1993+).
 * Modela:
 * - Estadísticas personalizables del fundador (Diseño, Tecnología, Programación, Velocidad, Arreglo de bugs, Arte, Marketing).
 * - Alcance del proyecto (Indie vs Pequeño) y complejidad variable por motor y tecnologías.
 * - Calendario en tiempo real (día de la semana, día del mes, mes y año real).
 * - Competencia de estudios ficticios inspirados en los años 90 con lanzamientos y noticias históricas.
 * - Cuota de mercado dinámica y variable en cada partida entre PC (MS-DOS 386) y Gobodore 64.
 * - Ventas progresivas día a día con barra semanal y liquidación cada 7 días (con huecos extensibles de distribución).
 */

export type ScreenState =
  | 'BOOT_LOADING'
  | 'TITLE'
  | 'CREATOR'
  | 'INTRO_CUTSCENE'
  | 'ENTERING_GARAGE'
  | 'PLAYING'
  | 'PAUSED'
  | 'GAME_OVER';

export type StationId = 0 | 1 | 2 | 3; // 0: PC, 1: Sofá, 2: Café, 3: Pizarra

export type PlatformId = 'pc_dos' | 'gobodore_64';
export type GenreId = 'accion' | 'aventura' | 'rpg' | 'estrategia' | 'simulacion' | 'plataformas';
export type ThemeId =
  | 'fantasia'
  | 'scifi'
  | 'cibernetica'
  | 'terror'
  | 'motor'
  | 'misterio'
  | 'supervivencia'
  | 'gestion';

export type SpecialtyId = 'coder' | 'artist' | 'designer';
export type GameScopeId = 'indie' | 'small';

/**
 * Canal de distribución pensado con huecos extensibles para futuras actualizaciones
 * (venta física en disquete, shareware en BBS, venta por catálogo/editorial).
 */
export type DistributionChannelId = 'disquete_tienda' | 'shareware_bbs' | 'catalogo_correo';

export type EngineId =
  | 'nucleo_garaje'
  | 'sidcore_64'
  | 'modox_turbo'
  | 'questscript_93'
  | 'vektor_lab';

export type TechFeatureId =
  | 'save_password'
  | 'save_disk'
  | 'physics_2d'
  | 'branching_dialog'
  | 'audio_beeper'
  | 'audio_sid_fm'
  | 'audio_pcm'
  | 'ai_routines'
  | 'palette_vga'
  | 'parallax_scroll'
  | 'lz77_compress'
  | 'mouse_hud';

export interface TechFeatureDef {
  id: TechFeatureId;
  stage: 1 | 2 | 3;
  name: string;
  description: string;
  cost: number;
  timeOverheadPct: number;
  techBonus: number;
  designBonus: number;
  category: 'save' | 'audio' | 'graphics' | 'systems';
}

export interface EngineDefinition {
  id: EngineId;
  name: string;
  tagline: string;
  downloadCost: number;
  sizeKb: string;
  speedMultiplier: number;
  qualityBonus: number;
  idealPlatforms: PlatformId[];
  idealGenres: GenreId[];
  warningNote: string;
  supportedTechs: TechFeatureId[];
}

export interface GameScopeDef {
  id: GameScopeId;
  name: string;
  tagline: string;
  costMultiplier: number;
  complexityMultiplier: number;
  pointsMultiplier: number;
  salesCeilingMultiplier: number;
  bugRateMultiplier: number;
  recommendedTechLimit: number;
}

export interface DistributionChannelDef {
  id: DistributionChannelId;
  name: string;
  description: string;
  /** Porcentaje que recibe el estudio del precio bruto (hueco para futuras distribuidoras) */
  revenueShare: number;
  dailyReachBonus: number;
  unlocked: boolean;
}

/** Nivel discreto derivado para reglas Lua: 0 = Menos, 1 = Medio, 2 = Más */
export type AllocationLevel = 0 | 1 | 2;

export interface CharacterAppearance {
  skin: number;
  hairStyle: number;
  hairColor: number;
  shirtStyle: number;
  shirtColor: number;
  pantsColor: number;
  accessory: number;
}

export type SkillKey =
  | 'design'
  | 'tech'
  | 'coding'
  | 'speed'
  | 'bugFixing'
  | 'art'
  | 'marketing';

export interface StudioSkills {
  design: number;
  tech: number;
  coding: number;
  speed: number;
  bugFixing: number;
  art: number;
  marketing: number;
}

export interface DevelopmentAllocation {
  motor: AllocationLevel;
  jugabilidad: AllocationLevel;
  narrativa: AllocationLevel;
  diseno_mundo: AllocationLevel;
  ia: AllocationLevel;
  sonido: AllocationLevel;
  graficos: AllocationLevel;
  interfaz: AllocationLevel;
  optimizacion: AllocationLevel;
}

/** Porcentajes reales (suman 100 dentro de cada etapa) */
export interface StagePercents {
  // Fase 1
  motor: number;
  jugabilidad: number;
  narrativa: number;
  // Fase 2
  diseno_mundo: number;
  ia: number;
  sonido: number;
  // Fase 3
  graficos: number;
  interfaz: number;
  optimizacion: number;
}

export interface ActiveProject {
  id: string;
  title: string;
  scope: GameScopeId;
  platform: PlatformId;
  genre: GenreId;
  theme: ThemeId;
  engineId: EngineId;
  distributionChannel: DistributionChannelId;
  selectedTechs: TechFeatureId[];
  /** Multiplicador de complejidad por motor y tecnologías de la fase actual */
  stageTimeFactor: number;
  /** Días estimados de la fase actual considerando alcance, motor, módulos y Velocidad */
  stageEstimatedDays: number;
  /** Días transcurridos dentro de la fase actual */
  stageDaysElapsed: number;
  stageTechBonus: number;
  stageDesignBonus: number;
  percents: StagePercents;
  allocation: DevelopmentAllocation;
  phase: 'STAGE_1' | 'STAGE_2' | 'STAGE_3' | 'QA' | 'READY';
  /** Si no es null, el desarrollo espera que el jugador configure porcentajes y módulos de esa fase */
  pendingStage: 1 | 2 | 3 | null;
  stageProgress: number; // 0..100 dentro de la fase actual
  bugs: number;
  fixedBugs: number;
  qaProgress: number; // 0..100 para el siguiente bug corregido
  crunchEnabled: boolean;
  techPoints: number;
  designPoints: number;
  daysSpent: number;
  devCostPaid: number;
  techCostPaid: number;
}

export interface CriticReview {
  magazine: string;
  criticName: string;
  score: number; // 1.0 a 10.0 realista
  verdict: string;
  highlights: string[];
}

export interface WeeklySalesRecord {
  weekNumber: number;
  units: number;
  revenue: number;
}

export interface ReleasedGame {
  id: string;
  title: string;
  scope: GameScopeId;
  platform: PlatformId;
  genre: GenreId;
  theme: ThemeId;
  engineId: EngineId;
  distributionChannel: DistributionChannelId;
  selectedTechs: TechFeatureId[];
  allocation: DevelopmentAllocation;
  percents: StagePercents;
  releaseYear: number;
  releaseMonth: number;
  releaseDay: number;
  averageScore: number; // 1.0 a 10.0
  reviews: CriticReview[];
  hardwareWarning: string | null;
  synergyLabel: string;
  techPoints: number;
  designPoints: number;
  /** Unidades y dinero ya liquidados al estudio */
  unitsSold: number;
  revenue: number;
  devCost: number;
  bugsLeft: number;
  /** Días totales que lleva el juego en tiendas */
  daysOnMarket: number;
  /** Duración máxima estimada en tiendas según puntuación y alcance */
  maxMarketDays: number;
  /** Potencial diario inicial calculado por Lua */
  dailyPotentialUnits: number;
  /** Copias vendidas en el último día simulado */
  lastDailyUnits: number;
  /** Progreso de la barra diaria hacia la liquidación semanal (0..7 días) */
  salesCycleDay: number;
  /** Copias acumuladas esta semana pendientes de cobro */
  pendingWeeklyUnits: number;
  /** Dinero acumulado esta semana pendiente de cobro */
  pendingWeeklyRevenue: number;
  /** Sigue activo generando ventas diarias */
  activeOnMarket: boolean;
  /** Historial estadístico semanal para barras/gráficas */
  weeklyStats: WeeklySalesRecord[];
}

export type CompetitorStudioId =
  | 'identico_soft'
  | 'brujula_studio'
  | 'ventisca_digital'
  | 'rana_cibernetica'
  | 'mente_maestra'
  | 'simulacro_labs';

export interface CompetitorStudioDef {
  id: CompetitorStudioId;
  name: string;
  foundedYear: number;
  country: string;
  tagline: string;
  primaryColor: string;
  accentColor: string;
  favoritePlatform: PlatformId;
  favoriteGenres: GenreId[];
  reputation: number; // 1..10
}

export interface CompetitorRelease {
  id: string;
  studioId: CompetitorStudioId;
  studioName: string;
  title: string;
  platform: PlatformId;
  genre: GenreId;
  theme: ThemeId;
  year: number;
  month: number;
  day: number;
  score: number;
  estimatedUnits: number;
  isHistoricHit: boolean;
  headline: string;
}

export interface IndustryNewsItem {
  id: string;
  year: number;
  month: number;
  day: number;
  title: string;
  body: string;
  kind: 'historic_hit' | 'competitor' | 'market' | 'payout';
  boostedGenre?: GenreId;
}

export interface GameSettings {
  masterVolume: number; // 0..1
  muted: boolean;
  crtScanlines: boolean;
  touchControls: 'auto' | 'always' | 'off';
}

export interface PlatformShareSnapshot {
  year: number;
  month: number;
  pc_dos: number;
  gobodore_64: number;
}

export interface SaveGameState {
  version: number;
  studioName: string;
  developerName: string;
  specialty: SpecialtyId;
  appearance: CharacterAppearance;
  cash: number;
  fans: number;
  energy: number; // 0..100
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  /** Minuto dentro del día laboral (540 = 09:00, 1440 = fin del día) */
  dayMinutes: number;
  totalDays: number;
  ownedEngines: EngineId[];
  skills: StudioSkills;
  activeProject: ActiveProject | null;
  releasedGames: ReleasedGame[];
  competitorReleases: CompetitorRelease[];
  newsFeed: IndustryNewsItem[];
  triggeredHistoricIds: string[];
  trendingGenre: GenreId | null;
  trendingDaysLeft: number;
  /** Semilla única de la partida para generar evoluciones irrepetibles de cuota de mercado */
  marketSeed: number;
  /** Cuota dinámica en % (0..100) entre PC (MS-DOS 386) y Gobodore 64 */
  platformShares: Record<PlatformId, number>;
  /** Variación en puntos porcentuales respecto al mes anterior */
  platformShareDelta: Record<PlatformId, number>;
  /** Serie histórica mensual de cuota de mercado para gráficas */
  platformShareHistory: PlatformShareSnapshot[];
  lastNews: string;
  playerX: number;
  playerY: number;
  playerDir: number;
}

export const INITIAL_SKILL_POINTS = 8;
export const MAX_SKILL_LEVEL = 10;

export const SKILL_META: Array<{
  key: SkillKey;
  label: string;
  shortDesc: string;
}> = [
  {
    key: 'design',
    label: 'Diseño',
    shortDesc: 'Genera más puntos de Diseño y mejora la cohesión de mecánicas.',
  },
  {
    key: 'tech',
    label: 'Tecnología',
    shortDesc: 'Genera más puntos de Tecnología y potencia módulos avanzados.',
  },
  {
    key: 'coding',
    label: 'Programación',
    shortDesc: 'Reduce la aparición de bugs durante el desarrollo y estabiliza el motor.',
  },
  {
    key: 'speed',
    label: 'Velocidad',
    shortDesc: 'Reduce los días necesarios para completar cada fase del proyecto.',
  },
  {
    key: 'bugFixing',
    label: 'Arreglo de bugs',
    shortDesc: 'Acelera la depuración en fase QA para publicar antes y sin fallos.',
  },
  {
    key: 'art',
    label: 'Arte y Audio',
    shortDesc: 'Eleva la calidad pixel art, el sonido y la nota artística de prensa.',
  },
  {
    key: 'marketing',
    label: 'Marketing',
    shortDesc: 'Aumenta ventas diarias iniciales, permanencia en tiendas y fans ganados.',
  },
];

export const GAME_SCOPES: Record<GameScopeId, GameScopeDef> = {
  indie: {
    id: 'indie',
    name: 'Juego Indie',
    tagline: 'Producción ágil y barata. Menos días de desarrollo, riesgo bajo y techo moderado.',
    costMultiplier: 0.75,
    complexityMultiplier: 0.82,
    pointsMultiplier: 0.86,
    salesCeilingMultiplier: 0.8,
    bugRateMultiplier: 0.78,
    recommendedTechLimit: 2,
  },
  small: {
    id: 'small',
    name: 'Juego Pequeño',
    tagline: 'Proyecto comercial estándar de estudio. Más complejo y lento, pero vende mucho más.',
    costMultiplier: 1.15,
    complexityMultiplier: 1.25,
    pointsMultiplier: 1.2,
    salesCeilingMultiplier: 1.32,
    bugRateMultiplier: 1.12,
    recommendedTechLimit: 4,
  },
};

export const DISTRIBUTION_CHANNELS: Record<DistributionChannelId, DistributionChannelDef> = {
  disquete_tienda: {
    id: 'disquete_tienda',
    name: 'Disquetes en Tiendas',
    description: 'Venta física tradicional en tiendas locales de informática (activo en 1993).',
    revenueShare: 1.0,
    dailyReachBonus: 1.0,
    unlocked: true,
  },
  shareware_bbs: {
    id: 'shareware_bbs',
    name: 'Episodio Shareware (BBS)',
    description: 'Primer capítulo gratis por módem y versión completa por correo (próximamente).',
    revenueShare: 0.9,
    dailyReachBonus: 1.15,
    unlocked: false,
  },
  catalogo_correo: {
    id: 'catalogo_correo',
    name: 'Pedido por Catálogo / Revista',
    description: 'Distribución nacional con distribuidora editorial (próximamente).',
    revenueShare: 0.72,
    dailyReachBonus: 1.45,
    unlocked: false,
  },
};

export const PLATFORMS: Record<
  PlatformId,
  {
    id: PlatformId;
    numericId: number;
    name: string;
    cpuRam: string;
    devCost: number;
    pricePerCopy: number;
    marketShare: number;
    description: string;
  }
> = {
  pc_dos: {
    id: 'pc_dos',
    numericId: 0,
    name: 'PC (MS-DOS 386)',
    cpuRam: '386DX · 4 MB RAM · VGA',
    devCost: 420,
    pricePerCopy: 18,
    marketShare: 44,
    description:
      'Hardware potente para estrategia, simulación y RPG profundos. Mayor coste de licencia y exigencia de interfaz.',
  },
  gobodore_64: {
    id: 'gobodore_64',
    numericId: 1,
    name: 'Gobodore 64',
    cpuRam: '6510 · 64 KB RAM · Chip SID',
    devCost: 220,
    pricePerCopy: 12,
    marketShare: 56,
    description:
      'Enorme base instalada doméstica. Imbatible en acción y plataformas, pero sus 64 KB castigan gráficos sin optimización.',
  },
};

export const GENRES: Record<
  GenreId,
  { id: GenreId; numericId: number; name: string; summary: string }
> = {
  accion: {
    id: 'accion',
    numericId: 0,
    name: 'Acción',
    summary: 'Prioriza jugabilidad inmediata, respuesta del motor, gráficos fluidos y optimización.',
  },
  aventura: {
    id: 'aventura',
    numericId: 1,
    name: 'Aventura',
    summary: 'Exige narrativa sólida, diseño de mundo evocador, arte detallado e interfaz clara.',
  },
  rpg: {
    id: 'rpg',
    numericId: 2,
    name: 'RPG',
    summary: 'Demanda narrativa profunda, diseño de mundo extenso, sistemas de juego e interfaz.',
  },
  estrategia: {
    id: 'estrategia',
    numericId: 3,
    name: 'Estrategia',
    summary: 'Requiere inteligencia artificial competente, interfaz táctica limpia y buena jugabilidad.',
  },
  simulacion: {
    id: 'simulacion',
    numericId: 4,
    name: 'Simulación',
    summary: 'Se apoya en un motor matemático robusto, IA sistémica, optimización e interfaz precisa.',
  },
  plataformas: {
    id: 'plataformas',
    numericId: 5,
    name: 'Plataformas',
    summary: 'Necesita controles milimétricos, diseño de niveles rítmico, arte claro y 60 FPS estables.',
  },
};

export const THEMES: Record<ThemeId, { id: ThemeId; numericId: number; name: string }> = {
  fantasia: { id: 'fantasia', numericId: 0, name: 'Fantasía Medieval' },
  scifi: { id: 'scifi', numericId: 1, name: 'Ciencia Ficción' },
  cibernetica: { id: 'cibernetica', numericId: 2, name: 'Cibernética' },
  terror: { id: 'terror', numericId: 3, name: 'Terror Cósmico' },
  motor: { id: 'motor', numericId: 4, name: 'Carreras y Motor' },
  misterio: { id: 'misterio', numericId: 5, name: 'Misterio Policial' },
  supervivencia: { id: 'supervivencia', numericId: 6, name: 'Supervivencia' },
  gestion: { id: 'gestion', numericId: 7, name: 'Gestión Urbana' },
};

export interface StagePillarMeta {
  key: keyof StagePercents;
  label: string;
  hint: string;
  pointFocus: 'tech' | 'design' | 'both';
}

export const STAGE_GROUPS: Array<{
  stageNumber: 1 | 2 | 3;
  stageTitle: string;
  stageDesc: string;
  items: StagePillarMeta[];
}> = [
  {
    stageNumber: 1,
    stageTitle: 'Fase 1 · Núcleo y Código',
    stageDesc: 'Define la base arquitectónica, respuesta jugable y guion inicial.',
    items: [
      { key: 'motor', label: 'Motor y Código', hint: 'Estabilidad, físicas y cálculo interno', pointFocus: 'tech' },
      { key: 'jugabilidad', label: 'Jugabilidad', hint: 'Controles, ritmo y bucle central', pointFocus: 'design' },
      { key: 'narrativa', label: 'Narrativa', hint: 'Historia, diálogos y trasfondo', pointFocus: 'design' },
    ],
  },
  {
    stageNumber: 2,
    stageTitle: 'Fase 2 · Mundo y Sistemas',
    stageDesc: 'Asigna el esfuerzo de esta fase a escenarios, IA y sonido.',
    items: [
      { key: 'diseno_mundo', label: 'Diseño de Mundo', hint: 'Mapas, niveles y progresión', pointFocus: 'design' },
      { key: 'ia', label: 'Inteligencia Artificial', hint: 'Comportamiento de enemigos y NPCs', pointFocus: 'tech' },
      { key: 'sonido', label: 'Sonido y Música', hint: 'Síntesis SID / Sound Blaster y efectos', pointFocus: 'both' },
    ],
  },
  {
    stageNumber: 3,
    stageTitle: 'Fase 3 · Visual y Pulido',
    stageDesc: 'Cierra el acabado pixel art, menús y optimización antes de depurar.',
    items: [
      { key: 'graficos', label: 'Gráficos Pixel Art', hint: 'Sprites, tilesets y animaciones', pointFocus: 'design' },
      { key: 'interfaz', label: 'Interfaz y Menús', hint: 'Claridad de HUD, inventario y datos', pointFocus: 'design' },
      { key: 'optimizacion', label: 'Optimización y QA', hint: 'Uso de RAM, fluidez y prevención de bugs', pointFocus: 'tech' },
    ],
  },
];

export const SKIN_LABELS = ['Porcelana', 'Cálido', 'Trigueño', 'Bronce', 'Ébano', 'Marfil'];
export const HAIR_STYLE_LABELS = ['Despeinado', 'Corto Clásico', 'Coleta Alta', 'Rizos', 'Gorra Retro', 'Melena'];
export const HAIR_COLOR_LABELS = ['Azabache', 'Castaño', 'Rubio', 'Pelirrojo', 'Plata', 'Azul Synth', 'Violeta', 'Menta'];
export const SHIRT_STYLE_LABELS = ['Sudadera', 'Cuadros', 'Chaleco', 'Camiseta', 'Chaqueta'];
export const SHIRT_COLOR_LABELS = ['Teal 93', 'Rojo Arcade', 'Ámbar', 'Bosque', 'Púrpura', 'Gris', 'Carbón', 'Naranja'];
export const PANTS_COLOR_LABELS = ['Jeans', 'Negro', 'Caqui', 'Cargo', 'Burdeos'];
export const ACCESSORY_LABELS = ['Ninguno', 'Gafas Negras', 'Gafas Oro', 'Auriculares'];

export const SPECIALTIES: Record<
  SpecialtyId,
  { id: SpecialtyId; name: string; bonusDesc: string; skills: StudioSkills }
> = {
  coder: {
    id: 'coder',
    name: 'Programador de Sistemas',
    bonusDesc: 'Base fuerte en Programación, Tecnología y Arreglo de bugs.',
    skills: { design: 1, tech: 2, coding: 3, speed: 2, bugFixing: 2, art: 1, marketing: 1 },
  },
  designer: {
    id: 'designer',
    name: 'Diseñador de Sistemas',
    bonusDesc: 'Base sólida en Diseño, Marketing y visión de producto.',
    skills: { design: 3, tech: 1, coding: 1, speed: 2, bugFixing: 1, art: 2, marketing: 2 },
  },
  artist: {
    id: 'artist',
    name: 'Artista Pixel & Audio',
    bonusDesc: 'Destaca en Arte y Audio, Diseño visual y ritmo creativo.',
    skills: { design: 2, tech: 1, coding: 1, speed: 2, bugFixing: 1, art: 3, marketing: 2 },
  },
};

export const MONTH_NAMES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

export const WEEKDAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export const TECH_FEATURES: Record<TechFeatureId, TechFeatureDef> = {
  // Fase 1 · Núcleo y Código
  save_password: {
    id: 'save_password',
    stage: 1,
    name: 'Guardado por Clave',
    description: 'Códigos alfanuméricos clásicos para retomar fases sin ocupar espacio en disquete.',
    cost: 0,
    timeOverheadPct: 8,
    techBonus: 1,
    designBonus: 3,
    category: 'save',
  },
  save_disk: {
    id: 'save_disk',
    stage: 1,
    name: 'Guardado en Disquete 3.5"',
    description: 'Serialización completa de partida, inventario y progreso en archivos binarios.',
    cost: 55,
    timeOverheadPct: 22,
    techBonus: 4,
    designBonus: 5,
    category: 'save',
  },
  physics_2d: {
    id: 'physics_2d',
    stage: 1,
    name: 'Colisión Subpíxel 2D',
    description: 'Detección precisa de rampas, inercia y rebotes para acción y plataformas.',
    cost: 65,
    timeOverheadPct: 26,
    techBonus: 6,
    designBonus: 2,
    category: 'systems',
  },
  branching_dialog: {
    id: 'branching_dialog',
    stage: 1,
    name: 'Diálogos Ramificados',
    description: 'Árboles de conversación con banderas de decisión para aventuras y RPG.',
    cost: 50,
    timeOverheadPct: 20,
    techBonus: 2,
    designBonus: 7,
    category: 'systems',
  },

  // Fase 2 · Mundo y Sistemas
  audio_beeper: {
    id: 'audio_beeper',
    stage: 2,
    name: 'Audio PC Speaker / Beeper',
    description: 'Tonos monofónicos básicos por altavoz interno. No cuesta dinero pero es austero.',
    cost: 0,
    timeOverheadPct: 6,
    techBonus: 2,
    designBonus: 1,
    category: 'audio',
  },
  audio_sid_fm: {
    id: 'audio_sid_fm',
    stage: 2,
    name: 'Síntesis Chip SID / FM',
    description: 'Banda sonora de 3 voces en Gobodore 64 o síntesis AdLib FM en PC-DOS.',
    cost: 65,
    timeOverheadPct: 22,
    techBonus: 4,
    designBonus: 5,
    category: 'audio',
  },
  audio_pcm: {
    id: 'audio_pcm',
    stage: 2,
    name: 'Audio Digitalizado PCM',
    description: 'Voces y efectos muestreados para tarjetas Sound Blaster de 1993.',
    cost: 120,
    timeOverheadPct: 32,
    techBonus: 7,
    designBonus: 5,
    category: 'audio',
  },
  ai_routines: {
    id: 'ai_routines',
    stage: 2,
    name: 'Rutinas IA y Búsqueda',
    description: 'Máquinas de estados y cálculo de rutas A* para estrategia, simulación y RPG.',
    cost: 80,
    timeOverheadPct: 28,
    techBonus: 8,
    designBonus: 2,
    category: 'systems',
  },

  // Fase 3 · Visual y Pulido
  palette_vga: {
    id: 'palette_vga',
    stage: 3,
    name: 'Paleta VGA 256 Colores',
    description: 'Iluminación pixel art rica en degradados para tarjetas VGA.',
    cost: 75,
    timeOverheadPct: 24,
    techBonus: 3,
    designBonus: 7,
    category: 'graphics',
  },
  parallax_scroll: {
    id: 'parallax_scroll',
    stage: 3,
    name: 'Scroll Paralaje / Multiplexor',
    description: 'Capas múltiples de fondo y trucos de raster para sensación de profundidad.',
    cost: 85,
    timeOverheadPct: 28,
    techBonus: 6,
    designBonus: 5,
    category: 'graphics',
  },
  lz77_compress: {
    id: 'lz77_compress',
    stage: 3,
    name: 'Compresión LZ77 en RAM',
    description: 'Empaqueta sprites y mapas para exprimir los 64 KB del Gobodore 64 sin tirones.',
    cost: 45,
    timeOverheadPct: 18,
    techBonus: 7,
    designBonus: 1,
    category: 'systems',
  },
  mouse_hud: {
    id: 'mouse_hud',
    stage: 3,
    name: 'Puntero Ratón y Ventanas',
    description: 'Soporte de driver de ratón y paneles interactivos clásicos en pantalla.',
    cost: 0,
    timeOverheadPct: 12,
    techBonus: 2,
    designBonus: 5,
    category: 'graphics',
  },
};

export const ENGINES: Record<EngineId, EngineDefinition> = {
  nucleo_garaje: {
    id: 'nucleo_garaje',
    name: 'Núcleo Garaje 1.0',
    tagline: 'Kit básico en C incluido de serie. Ligero y rápido, pero limitado en módulos avanzados.',
    downloadCost: 0,
    sizeKb: '140 KB',
    speedMultiplier: 1.12,
    qualityBonus: 0.0,
    idealPlatforms: ['pc_dos', 'gobodore_64'],
    idealGenres: ['accion', 'plataformas'],
    warningNote: 'No soporta guardado en disquete, audio FM/PCM ni compresión LZ77.',
    supportedTechs: ['save_password', 'audio_beeper', 'mouse_hud'],
  },
  sidcore_64: {
    id: 'sidcore_64',
    name: 'SidCore 64 SceneKit',
    tagline: 'Kit gratuito de la escena demoscene para exprimir los 64 KB del Gobodore 64.',
    downloadCost: 0,
    sizeKb: '96 KB',
    speedMultiplier: 1.0,
    qualityBonus: 0.35,
    idealPlatforms: ['gobodore_64'],
    idealGenres: ['accion', 'plataformas', 'aventura'],
    warningNote: 'Diseñado para Gobodore 64. En PC-DOS rinde peor y carece de VGA 256 o audio PCM.',
    supportedTechs: [
      'save_password',
      'physics_2d',
      'audio_beeper',
      'audio_sid_fm',
      'parallax_scroll',
      'lz77_compress',
    ],
  },
  modox_turbo: {
    id: 'modox_turbo',
    name: 'ModoX Turbo 2D',
    tagline: 'Motor shareware ágil para scroll rápido, VGA y guardado en disquete.',
    downloadCost: 180,
    sizeKb: '420 KB',
    speedMultiplier: 0.9,
    qualityBonus: 0.45,
    idealPlatforms: ['pc_dos', 'gobodore_64'],
    idealGenres: ['accion', 'plataformas', 'estrategia'],
    warningNote: 'Muy completo en visual y acción, pero no incluye árboles de diálogos ni IA avanzada.',
    supportedTechs: [
      'save_password',
      'save_disk',
      'physics_2d',
      'audio_beeper',
      'audio_sid_fm',
      'palette_vga',
      'parallax_scroll',
      'lz77_compress',
      'mouse_hud',
    ],
  },
  questscript_93: {
    id: 'questscript_93',
    name: 'QuestScript 93',
    tagline: 'Motor comercial narrativo con diálogos ramificados, guardado en disquete y audio rico.',
    downloadCost: 260,
    sizeKb: '510 KB',
    speedMultiplier: 0.84,
    qualityBonus: 0.55,
    idealPlatforms: ['pc_dos', 'gobodore_64'],
    idealGenres: ['aventura', 'rpg'],
    warningNote: 'Exige más días de desarrollo y carece de físicas subpíxel para plataformas.',
    supportedTechs: [
      'save_password',
      'save_disk',
      'branching_dialog',
      'audio_beeper',
      'audio_sid_fm',
      'audio_pcm',
      'ai_routines',
      'palette_vga',
      'lz77_compress',
      'mouse_hud',
    ],
  },
  vektor_lab: {
    id: 'vektor_lab',
    name: 'VektorLab Pro 93',
    tagline: 'Suite profesional para PC-DOS 386 con IA táctica, PCM, VGA y todos los módulos.',
    downloadCost: 420,
    sizeKb: '1.2 MB',
    speedMultiplier: 0.74,
    qualityBonus: 0.75,
    idealPlatforms: ['pc_dos'],
    idealGenres: ['simulacion', 'estrategia', 'rpg', 'accion'],
    warningNote: 'Potencia máxima, pero aumenta bastante la complejidad y duración de cada fase.',
    supportedTechs: [
      'save_password',
      'save_disk',
      'physics_2d',
      'branching_dialog',
      'audio_beeper',
      'audio_sid_fm',
      'audio_pcm',
      'ai_routines',
      'palette_vga',
      'parallax_scroll',
      'lz77_compress',
      'mouse_hud',
    ],
  },
};
