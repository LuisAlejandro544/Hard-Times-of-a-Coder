/**
 * Puente TypeScript <-> Motor Pixel Art 2D en Rust WebAssembly (`garage_engine.wasm`).
 * Carga el binario compilado con Rust 1.100.1, gestiona la memoria lineal compartida
 * para el framebuffer principal (384x216), la vista previa del personaje (96x96)
 * y las carátulas de juegos (64x80).
 */

import type { CharacterAppearance, StationId } from '../types/game';

interface RustWasmExports extends WebAssembly.Exports {
  memory: WebAssembly.Memory;
  get_fb_ptr: () => number;
  get_fb_width: () => number;
  get_fb_height: () => number;
  get_preview_ptr: () => number;
  get_boxart_ptr: () => number;
  init_world: (seed: number) => void;
  set_player_appearance: (
    skin: number,
    hairStyle: number,
    hairColor: number,
    shirtStyle: number,
    shirtColor: number,
    pantsColor: number,
    accessory: number,
  ) => void;
  set_input: (up: number, down: number, left: number, right: number) => void;
  set_player_state: (x: number, y: number, dir: number, isWorking: number) => void;
  get_player_x: () => number;
  get_player_y: () => number;
  get_player_dir: () => number;
  get_nearby_station: () => number;
  step_world: (dt: number, elapsed: number, isTitleTour: number, isWorking: number) => void;
  render_world: (elapsed: number, crtScanlines: number) => void;
  render_character_preview: (elapsed: number, dir: number, walking: number) => void;
  render_box_art: (genreId: number, themeId: number, platformId: number, scoreX10: number) => void;
}

export class RustPixelEngine {
  private exports: RustWasmExports | null = null;
  private fbImageData: ImageData | null = null;
  private previewImageData: ImageData | null = null;
  private boxArtImageData: ImageData | null = null;

  async init(wasmUrl = '/wasm/garage_engine.wasm'): Promise<void> {
    if (this.exports) return;
    const response = await fetch(wasmUrl);
    if (!response.ok) {
      throw new Error(`No se pudo cargar el motor Rust WASM (${response.status})`);
    }
    const bytes = await response.arrayBuffer();
    const { instance } = await WebAssembly.instantiate(bytes, {});
    this.exports = instance.exports as RustWasmExports;
    this.exports.init_world(1993);
  }

  isReady(): boolean {
    return this.exports !== null;
  }

  setAppearance(app: CharacterAppearance): void {
    if (!this.exports) return;
    this.exports.set_player_appearance(
      app.skin,
      app.hairStyle,
      app.hairColor,
      app.shirtStyle,
      app.shirtColor,
      app.pantsColor,
      app.accessory,
    );
  }

  setInput(up: boolean, down: boolean, left: boolean, right: boolean): void {
    if (!this.exports) return;
    this.exports.set_input(up ? 1 : 0, down ? 1 : 0, left ? 1 : 0, right ? 1 : 0);
  }

  setPlayerState(x: number, y: number, dir: number, isWorking: boolean): void {
    if (!this.exports) return;
    this.exports.set_player_state(x, y, dir, isWorking ? 1 : 0);
  }

  getPlayerPosition(): { x: number; y: number; dir: number } {
    if (!this.exports) return { x: 174, y: 148, dir: 1 };
    return {
      x: this.exports.get_player_x(),
      y: this.exports.get_player_y(),
      dir: this.exports.get_player_dir(),
    };
  }

  getNearbyStation(): StationId | -1 {
    if (!this.exports) return -1;
    const s = this.exports.get_nearby_station();
    if (s >= 0 && s <= 3) return s as StationId;
    return -1;
  }

  stepAndBlitWorld(
    ctx: CanvasRenderingContext2D,
    dt: number,
    elapsed: number,
    isTitleTour: boolean,
    isWorking: boolean,
    crtScanlines: boolean,
  ): void {
    if (!this.exports) return;
    this.exports.step_world(dt, elapsed, isTitleTour ? 1 : 0, isWorking ? 1 : 0);
    this.exports.render_world(elapsed, crtScanlines ? 1 : 0);

    const w = this.exports.get_fb_width();
    const h = this.exports.get_fb_height();
    const ptr = this.exports.get_fb_ptr();
    const view = new Uint8ClampedArray(this.exports.memory.buffer, ptr, w * h * 4);
    if (!this.fbImageData || this.fbImageData.width !== w || this.fbImageData.height !== h) {
      this.fbImageData = new ImageData(w, h);
    }
    this.fbImageData.data.set(view);
    ctx.putImageData(this.fbImageData, 0, 0);
  }

  blitCharacterPreview(
    ctx: CanvasRenderingContext2D,
    elapsed: number,
    dir: number,
    walking: boolean,
  ): void {
    if (!this.exports) return;
    this.exports.render_character_preview(elapsed, dir, walking ? 1 : 0);
    const w = 96;
    const h = 96;
    const ptr = this.exports.get_preview_ptr();
    const view = new Uint8ClampedArray(this.exports.memory.buffer, ptr, w * h * 4);
    if (!this.previewImageData) {
      this.previewImageData = new ImageData(w, h);
    }
    this.previewImageData.data.set(view);
    ctx.putImageData(this.previewImageData, 0, 0);
  }

  renderBoxArtDataUrl(
    genreNumericId: number,
    themeNumericId: number,
    platformNumericId: number,
    averageScore: number,
  ): string {
    if (!this.exports) return '';
    const scoreX10 = Math.max(10, Math.min(100, Math.round(averageScore * 10)));
    this.exports.render_box_art(genreNumericId, themeNumericId, platformNumericId, scoreX10);
    const w = 64;
    const h = 80;
    const ptr = this.exports.get_boxart_ptr();
    const view = new Uint8ClampedArray(this.exports.memory.buffer, ptr, w * h * 4);
    if (!this.boxArtImageData) {
      this.boxArtImageData = new ImageData(w, h);
    }
    this.boxArtImageData.data.set(view);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.putImageData(this.boxArtImageData, 0, 0);
    return canvas.toDataURL();
  }
}

export const sharedRustEngine = new RustPixelEngine();
