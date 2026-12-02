/**
 * Puente TypeScript <-> Máquina Virtual Lua en WebAssembly (Wasmoon).
 * Carga el script económico y de evaluación crítica (`TYCOON_LUA_SCRIPT`)
 * dentro de la VM de Lua y expone llamadas tipadas para evaluar lanzamientos
 * y calcular tanto ventas diarias como semanales.
 */

import { LuaEngine, LuaFactory } from 'wasmoon';
import { TYCOON_LUA_SCRIPT } from '../lua/tycoonRules.lua';
import {
  ENGINES,
  GAME_SCOPES,
  type CriticReview,
  type DevelopmentAllocation,
  type EngineId,
  type GameScopeId,
  type GenreId,
  type PlatformId,
  type StudioSkills,
  type TechFeatureId,
  type ThemeId,
} from '../types/game';

export interface EvaluateGameInput {
  genre: GenreId;
  theme: ThemeId;
  platform: PlatformId;
  scope?: GameScopeId;
  engineId?: EngineId;
  selectedTechs?: TechFeatureId[];
  allocation: DevelopmentAllocation;
  bugs: number;
  skills: StudioSkills;
  techPoints?: number;
  designPoints?: number;
  fans: number;
  repeatedCombo: boolean;
  crunchUsed: boolean;
  trendingMatch?: boolean;
  platformSharePct?: number;
}

export interface EvaluateGameOutput {
  averageScore: number;
  reviews: CriticReview[];
  hardwareWarning: string | null;
  synergyLabel: string;
  dailyPotentialUnits: number;
  maxMarketDays: number;
  pricePerCopy: number;
  fanGain: number;
}

export interface DailySalesOutput {
  units: number;
  revenue: number;
  stillActive: boolean;
}

export interface WeeklySalesOutput {
  units: number;
  revenue: number;
}

export class TycoonLuaVm {
  private engine: LuaEngine | null = null;
  private luaVersion = 'Lua 5.4 (WASM)';

  async init(customWasmUri?: string): Promise<string> {
    if (this.engine) {
      return this.luaVersion;
    }
    const factory = customWasmUri ? new LuaFactory(customWasmUri) : new LuaFactory();
    const engine = await factory.createEngine();
    await engine.doString(TYCOON_LUA_SCRIPT);
    const ver = await engine.doString('return _VERSION');
    this.luaVersion = typeof ver === 'string' ? ver : 'Lua 5.4';
    this.engine = engine;
    return this.luaVersion;
  }

  getVersion(): string {
    return this.luaVersion;
  }

  evaluateGame(input: EvaluateGameInput): EvaluateGameOutput {
    if (!this.engine) {
      throw new Error('La máquina virtual Lua aún no ha sido inicializada.');
    }
    const eng = ENGINES[input.engineId ?? 'nucleo_garaje'] ?? ENGINES.nucleo_garaje;
    const scopeDef = GAME_SCOPES[input.scope ?? 'indie'] ?? GAME_SCOPES.indie;
    const techs = input.selectedTechs ?? [];
    const hasSave = techs.includes('save_password') || techs.includes('save_disk');
    const hasDiskSave = techs.includes('save_disk');
    const hasAdvAudio = techs.includes('audio_sid_fm') || techs.includes('audio_pcm');
    const hasCompression = techs.includes('lz77_compress');

    const fn = this.engine.global.get('evaluate_game') as (
      payload: Record<string, unknown>,
    ) => Record<string, unknown>;
    const raw = fn({
      genre: input.genre,
      theme: input.theme,
      platform: input.platform,
      scope: scopeDef.id,
      scope_sales_mult: scopeDef.salesCeilingMultiplier,
      allocation: { ...input.allocation },
      bugs: input.bugs,
      skills: { ...input.skills },
      tech_points: input.techPoints ?? 22,
      design_points: input.designPoints ?? 22,
      engine_quality_bonus: eng.qualityBonus,
      engine_platform_fit: eng.idealPlatforms.includes(input.platform),
      engine_genre_fit: eng.idealGenres.includes(input.genre),
      has_save: hasSave,
      has_disk_save: hasDiskSave,
      has_adv_audio: hasAdvAudio,
      has_compression: hasCompression,
      tech_count: techs.length,
      fans: input.fans,
      repeated_combo: input.repeatedCombo,
      crunch_used: input.crunchUsed,
      trending_match: Boolean(input.trendingMatch),
      platform_share_pct: input.platformSharePct,
    });

    const rawReviews = Array.isArray(raw.reviews)
      ? raw.reviews
      : Object.values((raw.reviews as Record<string, unknown>) || {});

    const reviews: CriticReview[] = rawReviews.map((item) => {
      const r = item as Record<string, unknown>;
      const rawHighlights = Array.isArray(r.highlights)
        ? r.highlights
        : Object.values((r.highlights as Record<string, unknown>) || {});
      return {
        magazine: String(r.magazine ?? 'Revista'),
        criticName: String(r.criticName ?? 'Redacción'),
        score: Number(r.score ?? 5),
        verdict: String(r.verdict ?? ''),
        highlights: rawHighlights.map((h) => String(h)),
      };
    });

    return {
      averageScore: Number(raw.averageScore ?? 5),
      reviews,
      hardwareWarning: raw.hardwareWarning ? String(raw.hardwareWarning) : null,
      synergyLabel: String(raw.synergyLabel ?? 'Combinación estándar'),
      dailyPotentialUnits: Number(raw.dailyPotentialUnits ?? 8),
      maxMarketDays: Number(raw.maxMarketDays ?? 42),
      pricePerCopy: Number(raw.pricePerCopy ?? 12),
      fanGain: Number(raw.fanGain ?? 0),
    };
  }

  simulateSalesDay(
    gameScore: number,
    daysOnMarket: number,
    maxMarketDays: number,
    dailyPotentialUnits: number,
    pricePerCopy: number,
    revenueShare = 1.0,
    trendMult = 1.0,
    marketMult = 1.0,
  ): DailySalesOutput {
    if (!this.engine) {
      throw new Error('La máquina virtual Lua aún no ha sido inicializada.');
    }
    const fn = this.engine.global.get('simulate_sales_day') as (
      score: number,
      days: number,
      maxDays: number,
      potential: number,
      price: number,
      share: number,
      trend: number,
      market: number,
    ) => Record<string, unknown>;
    const raw = fn(
      gameScore,
      daysOnMarket,
      maxMarketDays,
      dailyPotentialUnits,
      pricePerCopy,
      revenueShare,
      trendMult,
      marketMult,
    );
    return {
      units: Number(raw.units ?? 0),
      revenue: Number(raw.revenue ?? 0),
      stillActive: Boolean(raw.still_active),
    };
  }

  simulateSalesWeek(
    gameScore: number,
    weeksOnMarket: number,
    currentWeeklyUnits: number,
    pricePerCopy: number,
  ): WeeklySalesOutput {
    if (!this.engine) {
      throw new Error('La máquina virtual Lua aún no ha sido inicializada.');
    }
    const fn = this.engine.global.get('simulate_sales_week') as (
      score: number,
      weeks: number,
      prevUnits: number,
      price: number,
    ) => Record<string, unknown>;
    const raw = fn(gameScore, weeksOnMarket, currentWeeklyUnits, pricePerCopy);
    return {
      units: Number(raw.units ?? 0),
      revenue: Number(raw.revenue ?? 0),
    };
  }

  close(): void {
    if (this.engine) {
      this.engine.global.close();
      this.engine = null;
    }
  }
}

export const sharedLuaVm = new TycoonLuaVm();
