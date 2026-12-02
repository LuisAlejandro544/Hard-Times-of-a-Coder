/**
 * Catálogo y simulación de estudios competidores de la era 1993+ (sin marcas registradas reales).
 * Gestiona:
 * - 6 estudios rivales ficticios con identidad visual, plataforma y géneros favoritos.
 * - Eventos históricos programados por año/mes real donde un juego rival se vuelve fenómeno popular
 *   e impulsa la tendencia de su género en el mercado.
 * - Lanzamientos periódicos de la competencia a medida que avanzan los días reales del juego.
 */

import type {
  CompetitorRelease,
  CompetitorStudioDef,
  CompetitorStudioId,
  GenreId,
  IndustryNewsItem,
  PlatformId,
  ThemeId,
} from '../types/game';

export const COMPETITOR_STUDIOS: Record<CompetitorStudioId, CompetitorStudioDef> = {
  identico_soft: {
    id: 'identico_soft',
    name: 'Idéntico Software',
    foundedYear: 1991,
    country: 'EE. UU.',
    tagline: 'Pioneros en motores rápidos 3D y acción frenética para PC-DOS.',
    primaryColor: '#dc2626',
    accentColor: '#fbbf24',
    favoritePlatform: 'pc_dos',
    favoriteGenres: ['accion'],
    reputation: 9,
  },
  brujula_studio: {
    id: 'brujula_studio',
    name: 'Brújula Studio',
    foundedYear: 1989,
    country: 'EE. UU.',
    tagline: 'Referentes de la aventura gráfica narrativa con humor y puzles.',
    primaryColor: '#2563eb',
    accentColor: '#fde047',
    favoritePlatform: 'pc_dos',
    favoriteGenres: ['aventura', 'rpg'],
    reputation: 9,
  },
  ventisca_digital: {
    id: 'ventisca_digital',
    name: 'Ventisca Digital',
    foundedYear: 1991,
    country: 'EE. UU.',
    tagline: 'Estrategia en tiempo real y mundos de fantasía épica muy pulidos.',
    primaryColor: '#0ea5e9',
    accentColor: '#e0f2fe',
    favoritePlatform: 'pc_dos',
    favoriteGenres: ['estrategia', 'rpg'],
    reputation: 9,
  },
  rana_cibernetica: {
    id: 'rana_cibernetica',
    name: 'Rana Cibernética',
    foundedYear: 1987,
    country: 'Reino Unido',
    tagline: 'Simulación satírica, gestión caótica y mundos isométricos.',
    primaryColor: '#16a34a',
    accentColor: '#bbf7d0',
    favoritePlatform: 'pc_dos',
    favoriteGenres: ['simulacion', 'estrategia'],
    reputation: 8,
  },
  mente_maestra: {
    id: 'mente_maestra',
    name: 'Mente Maestra 64',
    foundedYear: 1988,
    country: 'Alemania',
    tagline: 'Maestros del ensamblador 6510 y el chip SID en Gobodore 64.',
    primaryColor: '#f59e0b',
    accentColor: '#fef3c7',
    favoritePlatform: 'gobodore_64',
    favoriteGenres: ['plataformas', 'accion'],
    reputation: 8,
  },
  simulacro_labs: {
    id: 'simulacro_labs',
    name: 'Simulacro Labs',
    foundedYear: 1987,
    country: 'EE. UU.',
    tagline: 'Creadores de simuladores urbanos y sistemas de vida artificial.',
    primaryColor: '#14b8a6',
    accentColor: '#ccfbf1',
    favoritePlatform: 'pc_dos',
    favoriteGenres: ['simulacion'],
    reputation: 8,
  },
};

export interface HistoricMilestoneDef {
  id: string;
  year: number;
  month: number;
  day: number;
  studioId: CompetitorStudioId;
  title: string;
  platform: PlatformId;
  genre: GenreId;
  theme: ThemeId;
  score: number;
  estimatedUnits: number;
  headline: string;
  newsBody: string;
}

export const HISTORIC_MILESTONES: HistoricMilestoneDef[] = [
  {
    id: 'hist_1993_06_sindical',
    year: 1993,
    month: 6,
    day: 14,
    studioId: 'rana_cibernetica',
    title: 'Sindicalismo 2093',
    platform: 'pc_dos',
    genre: 'estrategia',
    theme: 'cibernetica',
    score: 8.9,
    estimatedUnits: 42000,
    headline: 'Éxito de crítica: Rana Cibernética arrasa con "Sindicalismo 2093"',
    newsBody:
      'Su táctica ciberpunk en PC-DOS se vuelve tema obligatorio en revistas y eleva el interés por la Estrategia.',
  },
  {
    id: 'hist_1993_09_pendulo',
    year: 1993,
    month: 9,
    day: 20,
    studioId: 'brujula_studio',
    title: 'Día del Pulpo Cósmico',
    platform: 'pc_dos',
    genre: 'aventura',
    theme: 'misterio',
    score: 9.2,
    estimatedUnits: 58000,
    headline: 'Fenómeno en tiendas: "Día del Pulpo Cósmico" conquista a los jugadores',
    newsBody:
      'Brújula Studio firma una aventura gráfica histórica con voces digitalizadas. Se dispara la demanda de Aventura.',
  },
  {
    id: 'hist_1993_12_marte3d',
    year: 1993,
    month: 12,
    day: 10,
    studioId: 'identico_soft',
    title: 'Asalto en Marte 3D',
    platform: 'pc_dos',
    genre: 'accion',
    theme: 'scifi',
    score: 9.5,
    estimatedUnits: 125000,
    headline: '¡BOMBAZO! Idéntico Software revoluciona el PC con "Asalto en Marte 3D"',
    newsBody:
      'Distribuido como shareware por BBS y tiendas, colapsa servidores universitarios y convierte la Acción en el género rey.',
  },
  {
    id: 'hist_1994_03_metropoli',
    year: 1994,
    month: 3,
    day: 18,
    studioId: 'simulacro_labs',
    title: 'Metrópoli 2000',
    platform: 'pc_dos',
    genre: 'simulacion',
    theme: 'gestion',
    score: 9.1,
    estimatedUnits: 86000,
    headline: 'Simulacro Labs rompe récords con "Metrópoli 2000"',
    newsBody:
      'El nuevo estándar en simulación urbana supera previsiones y atrae a miles de nuevos compradores al género Simulación.',
  },
  {
    id: 'hist_1994_11_oros',
    year: 1994,
    month: 11,
    day: 23,
    studioId: 'ventisca_digital',
    title: 'Asedio de Oros',
    platform: 'pc_dos',
    genre: 'estrategia',
    theme: 'fantasia',
    score: 9.3,
    estimatedUnits: 110000,
    headline: 'Ventisca Digital desata la fiebre por la estrategia con "Asedio de Oros"',
    newsBody:
      'Batallas en tiempo real sobre fantasía medieval marcan un antes y un después en PC-DOS.',
  },
  {
    id: 'hist_1995_04_cartucho64',
    year: 1995,
    month: 4,
    day: 8,
    studioId: 'mente_maestra',
    title: 'Leyenda del Chip SID',
    platform: 'gobodore_64',
    genre: 'plataformas',
    theme: 'fantasia',
    score: 9.0,
    estimatedUnits: 64000,
    headline: 'Mente Maestra 64 exprime el Gobodore 64 con "Leyenda del Chip SID"',
    newsBody:
      'Pese al empuje del PC, su scroll paralaje de 64 KB demuestra que las plataformas clásicas siguen muy vivas.',
  },
];

const PROCEDURAL_TITLES: Record<GenreId, string[]> = {
  accion: ['Vector Letal', 'Zona Cero 94', 'Pulso Orbital', 'Comando Silicio', 'Fuego Estelar'],
  aventura: ['La Isla del Módem', 'Cartas de Niebla', 'El Enigma de 1993', 'Archivo Oculto'],
  rpg: ['Reinos de Disquete', 'Códice de Hierro', 'Senda del Oráculo', 'Torres de Éter'],
  estrategia: ['Frente Táctico', 'Imperio Hexagonal', 'Flota Estelar II', 'Dominio 94'],
  simulacion: ['Aeropuerto 94', 'Taller de Circuitos', 'Ferrocarril Central', 'Puerto Libre'],
  plataformas: ['Salto Binario', 'El Caballero 64', 'Túnel Neón', 'Aventuras de Pixelín'],
};

const PROCEDURAL_THEMES: Record<GenreId, ThemeId[]> = {
  accion: ['scifi', 'cibernetica', 'terror'],
  aventura: ['misterio', 'fantasia', 'terror'],
  rpg: ['fantasia', 'scifi', 'supervivencia'],
  estrategia: ['fantasia', 'scifi', 'gestion'],
  simulacion: ['gestion', 'motor', 'supervivencia'],
  plataformas: ['fantasia', 'scifi', 'cibernetica'],
};

export function createInitialCompetitorFeed(
  initialShares?: Record<PlatformId, number>,
): {
  releases: CompetitorRelease[];
  news: IndustryNewsItem[];
} {
  const gobPct = initialShares ? initialShares.gobodore_64.toFixed(1) : '58.0';
  const pcPct = initialShares ? initialShares.pc_dos.toFixed(1) : '42.0';

  const initialRelease: CompetitorRelease = {
    id: 'comp_init_brujula',
    studioId: 'brujula_studio',
    studioName: COMPETITOR_STUDIOS.brujula_studio.name,
    title: 'Misterio en la Bahía',
    platform: 'pc_dos',
    genre: 'aventura',
    theme: 'misterio',
    year: 1993,
    month: 2,
    day: 18,
    score: 8.4,
    estimatedUnits: 29500,
    isHistoricHit: false,
    headline: 'Brújula Studio abre 1993 liderando ventas con "Misterio en la Bahía".',
  };

  const initialNews: IndustryNewsItem = {
    id: 'news_init_1993',
    year: 1993,
    month: 3,
    day: 1,
    title: 'Arranca 1993: el mercado del garaje está en ebullición',
    body: `Gobodore 64 arranca liderando en hogares (${gobPct}%) mientras PC-DOS 386 (${pcPct}%) acelera con fuerza. Grandes estudios ya preparan hits históricos para fin de año.`,
    kind: 'market',
  };

  return {
    releases: [initialRelease],
    news: [initialNews],
  };
}

/**
 * Evalúa si en la fecha actual (year, month, day, totalDays) se dispara algún
 * hito histórico famoso o un lanzamiento periódico de un estudio competidor.
 */
export function evaluateDailyCompetitors(params: {
  year: number;
  month: number;
  day: number;
  totalDays: number;
  triggeredHistoricIds: string[];
}): {
  newReleases: CompetitorRelease[];
  newNews: IndustryNewsItem[];
  newlyTriggeredIds: string[];
  boostedGenre: GenreId | null;
} {
  const newReleases: CompetitorRelease[] = [];
  const newNews: IndustryNewsItem[] = [];
  const newlyTriggeredIds: string[] = [];
  let boostedGenre: GenreId | null = null;

  // 1. Eventos históricos exactos (año/mes/día)
  for (const ev of HISTORIC_MILESTONES) {
    if (params.triggeredHistoricIds.includes(ev.id)) continue;
    const dateReached =
      params.year > ev.year ||
      (params.year === ev.year && params.month > ev.month) ||
      (params.year === ev.year && params.month === ev.month && params.day >= ev.day);
    if (dateReached) {
      const studio = COMPETITOR_STUDIOS[ev.studioId];
      newReleases.push({
        id: `rel_${ev.id}`,
        studioId: ev.studioId,
        studioName: studio.name,
        title: ev.title,
        platform: ev.platform,
        genre: ev.genre,
        theme: ev.theme,
        year: ev.year,
        month: ev.month,
        day: ev.day,
        score: ev.score,
        estimatedUnits: ev.estimatedUnits,
        isHistoricHit: true,
        headline: ev.headline,
      });
      newNews.push({
        id: `news_${ev.id}`,
        year: params.year,
        month: params.month,
        day: params.day,
        title: ev.headline,
        body: ev.newsBody,
        kind: 'historic_hit',
        boostedGenre: ev.genre,
      });
      newlyTriggeredIds.push(ev.id);
      boostedGenre = ev.genre;
    }
  }

  // 2. Lanzamientos periódicos deterministas de competidores cada 42 días
  if (params.totalDays > 1 && params.totalDays % 42 === 0 && newReleases.length === 0) {
    const studioList = Object.values(COMPETITOR_STUDIOS);
    const idx = Math.floor(params.totalDays / 42) % studioList.length;
    const studio = studioList[idx];
    const genre = studio.favoriteGenres[params.totalDays % studio.favoriteGenres.length];
    const titles = PROCEDURAL_TITLES[genre];
    const themes = PROCEDURAL_THEMES[genre];
    const title = titles[(params.totalDays + idx) % titles.length];
    const theme = themes[(params.totalDays + idx) % themes.length];
    const score = Number((7.1 + ((params.totalDays + idx * 3) % 19) * 0.1).toFixed(1));
    const units = Math.round((12000 + studio.reputation * 2800) * (score / 8.0));
    const headline = `${studio.name} lanza "${title}" (${score.toFixed(1)}/10)`;

    newReleases.push({
      id: `comp_${params.totalDays}_${studio.id}`,
      studioId: studio.id,
      studioName: studio.name,
      title,
      platform: studio.favoritePlatform,
      genre,
      theme,
      year: params.year,
      month: params.month,
      day: params.day,
      score,
      estimatedUnits: units,
      isHistoricHit: false,
      headline,
    });
    newNews.push({
      id: `news_comp_${params.totalDays}`,
      year: params.year,
      month: params.month,
      day: params.day,
      title: headline,
      body: `${studio.name} publica un nuevo título de ${genre} en tiendas y suma ${units.toLocaleString('es-ES')} copias iniciales.`,
      kind: 'competitor',
    });
  }

  return {
    newReleases,
    newNews,
    newlyTriggeredIds,
    boostedGenre,
  };
}
