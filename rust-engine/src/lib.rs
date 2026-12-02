#![allow(static_mut_refs)]

//! Motor de renderizado pixel art 2D y simulación física top-down en Rust (WebAssembly).
//!
//! Este módulo compila directamente a `wasm32-unknown-unknown` usando Rust 1.100.1 (Edition 2024)
//! para un control total por píxel sobre el framebuffer RGBA.
//! Incluye:
//! - Framebuffer principal de 384x216 (escala 16:9 pulida estilo 16-bit).
//! - Buffer de vista previa de personaje de 96x96 para el creador y el HUD.
//! - Buffer de carátula procedural de 64x80 para cada videojuego desarrollado.
//! - Detección de colisiones AABB con deslizamiento suave y cámara con seguimiento amortiguado.
//! - Iluminación ambiental cálida (lámpara de escritorio, brillo CRT, partículas de polvo).


pub const FB_W: usize = 384;
pub const FB_H: usize = 216;
pub const WORLD_W: i32 = 480;
pub const WORLD_H: i32 = 304;

pub const PREVIEW_W: usize = 96;
pub const PREVIEW_H: usize = 96;

pub const BOX_W: usize = 64;
pub const BOX_H: usize = 80;

static mut FRAMEBUFFER: [u8; FB_W * FB_H * 4] = [0; FB_W * FB_H * 4];
static mut PREVIEW_BUF: [u8; PREVIEW_W * PREVIEW_H * 4] = [0; PREVIEW_W * PREVIEW_H * 4];
static mut BOXART_BUF: [u8; BOX_W * BOX_H * 4] = [0; BOX_W * BOX_H * 4];

#[derive(Clone, Copy)]
struct Color {
    r: u8,
    g: u8,
    b: u8,
    a: u8,
}

impl Color {
    const fn rgb(r: u8, g: u8, b: u8) -> Self {
        Self { r, g, b, a: 255 }
    }
    const fn rgba(r: u8, g: u8, b: u8, a: u8) -> Self {
        Self { r, g, b, a }
    }
}

#[derive(Clone, Copy)]
struct Rect {
    x: f32,
    y: f32,
    w: f32,
    h: f32,
}

#[derive(Clone, Copy)]
struct Appearance {
    skin: u8,
    hair_style: u8,
    hair_color: u8,
    shirt_style: u8,
    shirt_color: u8,
    pants_color: u8,
    accessory: u8,
}

#[derive(Clone, Copy)]
struct DustMote {
    x: f32,
    y: f32,
    vx: f32,
    vy: f32,
    phase: f32,
}

struct WorldState {
    player_x: f32,
    player_y: f32,
    player_vx: f32,
    player_vy: f32,
    player_dir: u8, // 0: Down, 1: Up, 2: Left, 3: Right
    walk_dist: f32,
    cam_x: f32,
    cam_y: f32,
    input_up: bool,
    input_down: bool,
    input_left: bool,
    input_right: bool,
    is_working: bool,
    nearby_station: i32,
    appearance: Appearance,
    motes: [DustMote; 28],
}

static mut WORLD: WorldState = WorldState {
    player_x: 174.0,
    player_y: 148.0,
    player_vx: 0.0,
    player_vy: 0.0,
    player_dir: 1,
    walk_dist: 0.0,
    cam_x: 0.0,
    cam_y: 28.0,
    input_up: false,
    input_down: false,
    input_left: false,
    input_right: false,
    is_working: false,
    nearby_station: -1,
    appearance: Appearance {
        skin: 1,
        hair_style: 0,
        hair_color: 1,
        shirt_style: 0,
        shirt_color: 0,
        pants_color: 0,
        accessory: 1,
    },
    motes: [DustMote {
        x: 120.0,
        y: 80.0,
        vx: 3.0,
        vy: -1.5,
        phase: 0.0,
    }; 28],
};

// Cajas de colisión AABB del garaje (paredes y mobiliario principal)
const COLLIDERS: [Rect; 12] = [
    // Pared superior
    Rect { x: 0.0, y: 0.0, w: 480.0, h: 46.0 },
    // Pared izquierda
    Rect { x: 0.0, y: 0.0, w: 18.0, h: 304.0 },
    // Pared derecha
    Rect { x: 462.0, y: 0.0, w: 18.0, h: 304.0 },
    // Pared / Puerta de garaje inferior
    Rect { x: 0.0, y: 278.0, w: 480.0, h: 26.0 },
    // Escritorio principal (PC + Gobodore 64)
    Rect { x: 56.0, y: 46.0, w: 112.0, h: 40.0 },
    // Estantería con cajas y disquetes
    Rect { x: 296.0, y: 42.0, w: 58.0, h: 24.0 },
    // Rincón de café y mini nevera
    Rect { x: 374.0, y: 44.0, w: 66.0, h: 36.0 },
    // Sofá de descanso
    Rect { x: 38.0, y: 196.0, w: 84.0, h: 36.0 },
    // Mesita baja frente al sofá
    Rect { x: 54.0, y: 242.0, w: 50.0, h: 20.0 },
    // Banco de trabajo electrónico (derecha abajo)
    Rect { x: 344.0, y: 192.0, w: 98.0, h: 36.0 },
    // Cajas de archivo apiladas
    Rect { x: 382.0, y: 238.0, w: 52.0, h: 28.0 },
    // Archivador junto al escritorio
    Rect { x: 24.0, y: 48.0, w: 26.0, h: 32.0 },
];

// Paletas de piel (base, sombra, luz)
const SKIN_TONES: [(Color, Color, Color); 6] = [
    (Color::rgb(252, 218, 189), Color::rgb(218, 168, 138), Color::rgb(255, 236, 216)),
    (Color::rgb(236, 188, 146), Color::rgb(196, 138, 102), Color::rgb(250, 210, 174)),
    (Color::rgb(206, 152, 108), Color::rgb(162, 108, 72), Color::rgb(226, 174, 132)),
    (Color::rgb(166, 114, 78), Color::rgb(124, 78, 50), Color::rgb(188, 136, 98)),
    (Color::rgb(120, 76, 52), Color::rgb(86, 50, 34), Color::rgb(144, 96, 68)),
    (Color::rgb(242, 204, 178), Color::rgb(202, 152, 130), Color::rgb(255, 224, 204)),
];

// Paletas de cabello (base, sombra, brillo)
const HAIR_COLORS: [(Color, Color, Color); 8] = [
    (Color::rgb(34, 30, 38), Color::rgb(20, 17, 24), Color::rgb(58, 52, 66)),       // Negro azabache
    (Color::rgb(96, 58, 38), Color::rgb(64, 36, 24), Color::rgb(132, 84, 56)),     // Castaño
    (Color::rgb(218, 172, 74), Color::rgb(174, 124, 42), Color::rgb(246, 208, 110)), // Rubio retro
    (Color::rgb(182, 68, 44), Color::rgb(134, 42, 28), Color::rgb(218, 96, 62)),   // Pelirrojo
    (Color::rgb(164, 172, 188), Color::rgb(116, 124, 142), Color::rgb(206, 214, 228)), // Plata/Canoso
    (Color::rgb(46, 118, 168), Color::rgb(28, 78, 122), Color::rgb(78, 158, 206)), // Azul synth
    (Color::rgb(142, 68, 156), Color::rgb(98, 42, 114), Color::rgb(182, 102, 196)), // Violeta
    (Color::rgb(54, 146, 112), Color::rgb(34, 102, 78), Color::rgb(86, 184, 144)), // Verde menta
];

// Paletas de ropa superior (base, sombra, brillo)
const SHIRT_COLORS: [(Color, Color, Color); 8] = [
    (Color::rgb(48, 122, 156), Color::rgb(30, 84, 114), Color::rgb(78, 158, 194)),   // Teal 90s
    (Color::rgb(198, 72, 64), Color::rgb(148, 44, 40), Color::rgb(228, 104, 92)),    // Rojo arcade
    (Color::rgb(214, 148, 46), Color::rgb(166, 104, 24), Color::rgb(242, 182, 76)),  // Ámbar cálido
    (Color::rgb(68, 148, 94), Color::rgb(44, 104, 64), Color::rgb(102, 184, 126)),   // Verde bosque
    (Color::rgb(116, 86, 172), Color::rgb(78, 54, 128), Color::rgb(148, 118, 204)),  // Púrpura
    (Color::rgb(216, 218, 226), Color::rgb(164, 168, 182), Color::rgb(244, 246, 250)), // Gris claro
    (Color::rgb(46, 52, 68), Color::rgb(28, 32, 44), Color::rgb(72, 80, 102)),       // Carbón
    (Color::rgb(214, 106, 48), Color::rgb(164, 72, 28), Color::rgb(240, 140, 76)),   // Naranja retro
];

// Paletas de pantalones
const PANTS_COLORS: [(Color, Color); 5] = [
    (Color::rgb(44, 68, 112), Color::rgb(28, 46, 80)),   // Jeans azul
    (Color::rgb(38, 40, 50), Color::rgb(22, 24, 32)),    // Pantalón negro
    (Color::rgb(138, 116, 86), Color::rgb(102, 82, 58)), // Caqui
    (Color::rgb(82, 88, 102), Color::rgb(56, 62, 74)),   // Gris cargo
    (Color::rgb(96, 54, 52), Color::rgb(68, 36, 36)),    // Burdeos oscuro
];

#[inline(always)]
fn sin_approx(x: f32) -> f32 {
    let pi = core::f32::consts::PI;
    let two_pi = 2.0 * pi;
    let mut t = x % two_pi;
    if t > pi {
        t -= two_pi;
    } else if t < -pi {
        t += two_pi;
    }
    let b = 4.0 / pi;
    let c = -4.0 / (pi * pi);
    let y = b * t + c * t * if t < 0.0 { -t } else { t };
    0.225 * (y * if y < 0.0 { -y } else { y } - y) + y
}

#[inline(always)]
fn cos_approx(x: f32) -> f32 {
    sin_approx(x + core::f32::consts::FRAC_PI_2)
}

#[inline(always)]
fn clamp_u8(v: i32) -> u8 {
    if v < 0 { 0 } else if v > 255 { 255 } else { v as u8 }
}

struct Canvas<'a> {
    buf: &'a mut [u8],
    w: usize,
    h: usize,
}

impl<'a> Canvas<'a> {
    #[inline(always)]
    fn blend_px(&mut self, x: i32, y: i32, c: Color) {
        if x < 0 || y < 0 || x >= self.w as i32 || y >= self.h as i32 || c.a == 0 {
            return;
        }
        let idx = ((y as usize) * self.w + (x as usize)) * 4;
        if c.a == 255 {
            self.buf[idx] = c.r;
            self.buf[idx + 1] = c.g;
            self.buf[idx + 2] = c.b;
            self.buf[idx + 3] = 255;
        } else {
            let alpha = c.a as u32;
            let inv = 255 - alpha;
            self.buf[idx] = ((c.r as u32 * alpha + self.buf[idx] as u32 * inv) / 255) as u8;
            self.buf[idx + 1] = ((c.g as u32 * alpha + self.buf[idx + 1] as u32 * inv) / 255) as u8;
            self.buf[idx + 2] = ((c.b as u32 * alpha + self.buf[idx + 2] as u32 * inv) / 255) as u8;
            self.buf[idx + 3] = 255;
        }
    }

    fn fill_rect(&mut self, x: i32, y: i32, w: i32, h: i32, c: Color) {
        let x0 = x.max(0);
        let y0 = y.max(0);
        let x1 = (x + w).min(self.w as i32);
        let y1 = (y + h).min(self.h as i32);
        if x0 >= x1 || y0 >= y1 {
            return;
        }
        for py in y0..y1 {
            for px in x0..x1 {
                self.blend_px(px, py, c);
            }
        }
    }

    fn draw_box_shaded(&mut self, x: i32, y: i32, w: i32, h: i32, base: Color, hi: Color, lo: Color, outline: Color) {
        self.fill_rect(x, y, w, h, outline);
        if w > 2 && h > 2 {
            self.fill_rect(x + 1, y + 1, w - 2, h - 2, base);
            self.fill_rect(x + 1, y + 1, w - 2, 1, hi);
            self.fill_rect(x + 1, y + h - 2, w - 2, 1, lo);
        }
    }

    fn fill_ellipse_shadow(&mut self, cx: i32, cy: i32, rx: i32, ry: i32, alpha: u8) {
        for dy in -ry..=ry {
            for dx in -rx..=rx {
                let nx = (dx as f32) / (rx.max(1) as f32);
                let ny = (dy as f32) / (ry.max(1) as f32);
                if nx * nx + ny * ny <= 1.0 {
                    self.blend_px(cx + dx, cy + dy, Color::rgba(8, 10, 16, alpha));
                }
            }
        }
    }
}

fn hash2d(x: i32, y: i32) -> u32 {
    let mut h = (x as u32).wrapping_mul(374761393).wrapping_add((y as u32).wrapping_mul(668265263));
    h = (h ^ (h >> 13)).wrapping_mul(1274126177);
    h ^ (h >> 16)
}

fn draw_character(
    c: &mut Canvas,
    sx: i32,
    sy: i32,
    app: Appearance,
    dir: u8,
    walk_dist: f32,
    is_walking: bool,
    is_working: bool,
    elapsed: f32,
    scale: i32,
) {
    let (skin_base, skin_sh, skin_hi) = SKIN_TONES[(app.skin as usize) % SKIN_TONES.len()];
    let (hair_base, hair_sh, hair_hi) = HAIR_COLORS[(app.hair_color as usize) % HAIR_COLORS.len()];
    let (shirt_base, shirt_sh, shirt_hi) = SHIRT_COLORS[(app.shirt_color as usize) % SHIRT_COLORS.len()];
    let (pants_base, pants_sh) = PANTS_COLORS[(app.pants_color as usize) % PANTS_COLORS.len()];
    let outline = Color::rgb(18, 20, 28);
    let shoe_c = Color::rgb(34, 30, 34);
    let eye_c = Color::rgb(22, 24, 34);
    let eye_white = Color::rgb(240, 244, 248);

    // Ciclo de caminata o respiración
    let walk_phase = if is_walking {
        ((walk_dist * 0.18) as i32) % 4
    } else {
        0
    };
    let bob = if is_walking {
        if walk_phase == 1 || walk_phase == 3 { -1 } else { 0 }
    } else if is_working {
        if ((elapsed * 7.0) as i32) % 2 == 0 { 0 } else { 1 }
    } else {
        if sin_approx(elapsed * 2.8) > 0.55 { -1 } else { 0 }
    };

    let leg_l = if is_walking {
        match walk_phase { 1 => -1, 3 => 1, _ => 0 }
    } else { 0 };
    let leg_r = -leg_l;

    // Sombra suave en el suelo (sin bob)
    if scale == 1 {
        c.fill_ellipse_shadow(sx + 8, sy + 21, 6, 2, 115);
    } else {
        c.fill_ellipse_shadow(sx + 8 * scale, sy + 22 * scale, 6 * scale, 2 * scale, 95);
    }

    // Helper para escalar píxeles en preview 96x96 o mundo 1:1
    let mut px_rect = |rx: i32, ry: i32, rw: i32, rh: i32, col: Color| {
        c.fill_rect(sx + rx * scale, sy + (ry + bob) * scale, rw * scale, rh * scale, col);
    };

    // Piernas y zapatos (coordenadas base 16x22)
    if !is_working {
        // Pierna izquierda
        px_rect(4, 15 + leg_l, 4, 5, outline);
        px_rect(5, 15 + leg_l, 2, 4, pants_base);
        px_rect(5, 19 + leg_l, 3, 2, shoe_c);
        // Pierna derecha
        px_rect(8, 15 + leg_r, 4, 5, outline);
        px_rect(9, 15 + leg_r, 2, 4, pants_sh);
        px_rect(9, 19 + leg_r, 3, 2, shoe_c);
    } else {
        // Sentado en la silla
        px_rect(4, 15, 8, 4, pants_sh);
    }

    // Torso según estilo de ropa
    px_rect(3, 9, 10, 7, outline);
    px_rect(4, 10, 8, 5, shirt_base);
    px_rect(4, 10, 8, 1, shirt_hi);
    px_rect(4, 14, 8, 1, shirt_sh);

    match app.shirt_style % 5 {
        0 => {
            // Sudadera con capucha y cordones
            px_rect(6, 10, 4, 1, shirt_sh);
            px_rect(6, 11, 1, 2, Color::rgb(230, 232, 238));
            px_rect(9, 11, 1, 2, Color::rgb(230, 232, 238));
        }
        1 => {
            // Camisa de cuadros
            px_rect(5, 11, 2, 1, shirt_sh);
            px_rect(9, 11, 2, 1, shirt_sh);
            px_rect(7, 10, 2, 5, shirt_hi);
        }
        2 => {
            // Chaleco técnico con camiseta interior clara
            px_rect(6, 10, 4, 5, Color::rgb(225, 228, 234));
            px_rect(4, 10, 2, 5, shirt_sh);
            px_rect(10, 10, 2, 5, shirt_sh);
        }
        3 => {
            // Camiseta gráfica retro con emblema pixel
            px_rect(6, 11, 4, 3, Color::rgb(245, 192, 68));
            px_rect(7, 12, 2, 1, Color::rgb(222, 74, 58));
        }
        _ => {
            // Chaqueta abierta con cuello
            px_rect(7, 10, 2, 5, Color::rgb(42, 46, 58));
            px_rect(5, 10, 1, 2, shirt_hi);
            px_rect(10, 10, 1, 2, shirt_hi);
        }
    }

    // Brazos
    let arm_off_l = if is_working {
        if ((elapsed * 11.0) as i32) % 2 == 0 { -1 } else { 0 }
    } else if is_walking {
        -leg_l
    } else { 0 };
    let arm_off_r = if is_working {
        if ((elapsed * 11.0) as i32) % 2 == 1 { -1 } else { 0 }
    } else if is_walking {
        -leg_r
    } else { 0 };

    if dir == 2 {
        // Mirando izquierda
        px_rect(6, 10 + arm_off_l, 3, 5, outline);
        px_rect(7, 10 + arm_off_l, 2, 3, shirt_hi);
        px_rect(7, 13 + arm_off_l, 2, 2, skin_base);
    } else if dir == 3 {
        // Mirando derecha
        px_rect(7, 10 + arm_off_r, 3, 5, outline);
        px_rect(7, 10 + arm_off_r, 2, 3, shirt_hi);
        px_rect(7, 13 + arm_off_r, 2, 2, skin_base);
    } else {
        // Frente o espalda
        px_rect(2, 10 + arm_off_l, 2, 5, outline);
        px_rect(2, 10 + arm_off_l, 2, 3, shirt_base);
        px_rect(2, 13 + arm_off_l, 2, 2, skin_base);

        px_rect(12, 10 + arm_off_r, 2, 5, outline);
        px_rect(12, 10 + arm_off_r, 2, 3, shirt_sh);
        px_rect(12, 13 + arm_off_r, 2, 2, skin_sh);
    }

    // Cabeza (10x9 con borde redondeado pixel)
    px_rect(3, 1, 10, 9, outline);
    px_rect(4, 2, 8, 7, skin_base);
    px_rect(4, 2, 8, 2, skin_hi);
    px_rect(4, 8, 8, 1, skin_sh);

    // Rostro según dirección
    if dir == 0 {
        // Mirando abajo (frente)
        px_rect(5, 5, 1, 2, eye_c);
        px_rect(10, 5, 1, 2, eye_c);
        px_rect(5, 5, 1, 1, eye_white);
        px_rect(10, 5, 1, 1, eye_white);
        // Sonrisa sutil / mejillas
        px_rect(4, 7, 1, 1, skin_sh);
        px_rect(11, 7, 1, 1, skin_sh);
    } else if dir == 2 {
        // Izquierda
        px_rect(5, 5, 1, 2, eye_c);
        px_rect(5, 5, 1, 1, eye_white);
    } else if dir == 3 {
        // Derecha
        px_rect(10, 5, 1, 2, eye_c);
        px_rect(10, 5, 1, 1, eye_white);
    }

    // Peinado (6 estilos detallados)
    match app.hair_style % 6 {
        0 => {
            // Despeinado retro con flequillo
            px_rect(3, 0, 10, 3, hair_base);
            px_rect(4, 0, 8, 1, hair_hi);
            px_rect(3, 2, 2, 3, hair_sh);
            px_rect(11, 2, 2, 3, hair_sh);
            if dir != 1 {
                px_rect(5, 2, 2, 2, hair_base);
                px_rect(8, 2, 3, 1, hair_base);
            } else {
                px_rect(3, 2, 10, 6, hair_base);
                px_rect(4, 6, 8, 2, hair_sh);
            }
        }
        1 => {
            // Corto clásico con raya
            px_rect(3, 1, 10, 2, hair_base);
            px_rect(4, 1, 6, 1, hair_hi);
            px_rect(3, 2, 1, 3, hair_sh);
            px_rect(12, 2, 1, 3, hair_sh);
            if dir == 1 {
                px_rect(3, 2, 10, 5, hair_base);
            }
        }
        2 => {
            // Coleta alta
            px_rect(3, 1, 10, 3, hair_base);
            px_rect(5, 0, 6, 1, hair_hi);
            if dir == 1 {
                px_rect(4, 2, 8, 5, hair_base);
                px_rect(6, 4, 4, 6, hair_sh);
                px_rect(7, 3, 2, 1, Color::rgb(230, 84, 72));
            } else {
                px_rect(11, 1, 3, 4, hair_sh);
            }
        }
        3 => {
            // Rizos voluminosos
            px_rect(2, 0, 12, 4, hair_base);
            px_rect(3, 0, 3, 2, hair_hi);
            px_rect(8, 0, 4, 2, hair_hi);
            px_rect(2, 3, 2, 4, hair_sh);
            px_rect(12, 3, 2, 4, hair_sh);
            if dir == 1 {
                px_rect(3, 2, 10, 6, hair_base);
            }
        }
        4 => {
            // Gorra retro hacia atrás
            px_rect(3, 0, 10, 3, Color::rgb(196, 62, 54));
            px_rect(4, 0, 8, 1, Color::rgb(228, 96, 82));
            px_rect(11, 2, 3, 1, Color::rgb(142, 40, 36));
            px_rect(3, 3, 1, 2, hair_base);
            px_rect(12, 3, 1, 2, hair_base);
        }
        _ => {
            // Melena ondulada larga
            px_rect(3, 0, 10, 3, hair_base);
            px_rect(4, 0, 8, 1, hair_hi);
            px_rect(2, 2, 2, 8, hair_base);
            px_rect(12, 2, 2, 8, hair_sh);
            if dir == 1 {
                px_rect(3, 2, 10, 8, hair_base);
                px_rect(4, 8, 8, 2, hair_sh);
            }
        }
    }

    // Accesorios (gafas o auriculares)
    match app.accessory % 4 {
        1 => {
            // Gafas cuadradas oscuras con reflejo
            let lens = Color::rgb(156, 218, 232);
            let frame = Color::rgb(32, 36, 48);
            if dir == 0 {
                px_rect(4, 5, 3, 2, frame);
                px_rect(9, 5, 3, 2, frame);
                px_rect(7, 5, 2, 1, frame);
                px_rect(5, 5, 1, 1, lens);
                px_rect(10, 5, 1, 1, lens);
            } else if dir == 2 {
                px_rect(4, 5, 3, 2, frame);
                px_rect(5, 5, 1, 1, lens);
            } else if dir == 3 {
                px_rect(9, 5, 3, 2, frame);
                px_rect(10, 5, 1, 1, lens);
            }
        }
        2 => {
            // Gafas redondas doradas
            let gold = Color::rgb(214, 168, 66);
            if dir == 0 {
                px_rect(4, 5, 3, 2, gold);
                px_rect(9, 5, 3, 2, gold);
                px_rect(7, 5, 2, 1, gold);
            }
        }
        3 => {
            // Auriculares retro de estudio
            let band = Color::rgb(52, 58, 72);
            let pad = Color::rgb(228, 146, 54);
            px_rect(3, 0, 10, 1, band);
            px_rect(2, 3, 2, 4, pad);
            px_rect(12, 3, 2, 4, pad);
        }
        _ => {}
    }
}

fn draw_garage_world(c: &mut Canvas, w: &WorldState, elapsed: f32) {
    let cx = w.cam_x as i32;
    let cy = w.cam_y as i32;

    // 1. Suelo de cemento pulido en baldosas de 16x16 con textura sutil
    for ty in 0..19 {
        for tx in 0..30 {
            let wx = tx * 16 - cx;
            let wy = ty * 16 - cy;
            if wx + 16 < 0 || wy + 16 < 0 || wx >= FB_W as i32 || wy >= FB_H as i32 {
                continue;
            }
            let h = hash2d(tx, ty);
            let checker = ((tx + ty) & 1) as i32;
            let base_v = 48 + checker * 4 + ((h & 3) as i32);
            let tile_c = Color::rgb(base_v as u8, (base_v + 3) as u8, (base_v + 11) as u8);
            let grout_c = Color::rgb(37, 39, 47);
            c.fill_rect(wx, wy, 16, 16, tile_c);
            c.fill_rect(wx, wy + 15, 16, 1, grout_c);
            c.fill_rect(wx + 15, wy, 1, 16, grout_c);
            if (h & 31) == 0 {
                c.fill_rect(wx + 5, wy + 7, 3, 2, Color::rgb(40, 42, 50));
            }
        }
    }

    // Alfombra central tejida (zona segura amplia y acogedora)
    let rx = 152 - cx;
    let ry = 114 - cy;
    c.fill_rect(rx, ry, 140, 74, Color::rgb(52, 32, 38));
    c.fill_rect(rx + 2, ry + 2, 136, 70, Color::rgb(98, 44, 48));
    c.fill_rect(rx + 6, ry + 6, 128, 62, Color::rgb(122, 56, 54));
    c.fill_rect(rx + 10, ry + 10, 120, 54, Color::rgb(82, 42, 48));
    // Patrón geométrico de la alfombra
    for i in 0..5 {
        c.fill_rect(rx + 20 + i * 22, ry + 34, 10, 6, Color::rgb(196, 144, 78));
    }

    // Alfombrilla protectora bajo la silla del PC
    c.fill_rect(86 - cx, 88 - cy, 62, 34, Color::rgb(38, 46, 58));
    c.fill_rect(87 - cx, 89 - cy, 60, 32, Color::rgb(52, 64, 80));

    // 2. Paredes del garaje (ladrillo y friso pintado)
    let wall_y = -cy;
    c.fill_rect(-cx, wall_y, WORLD_W, 46, Color::rgb(42, 46, 58));
    c.fill_rect(-cx, wall_y + 38, WORLD_W, 6, Color::rgb(62, 68, 84));
    c.fill_rect(-cx, wall_y + 44, WORLD_W, 2, Color::rgb(26, 28, 36));
    // Ladrillos texturizados en la franja superior
    for by in 0..4 {
        for bx in 0..24 {
            let ox = if by % 2 == 1 { 10 } else { 0 };
            let px = bx * 20 + ox - cx;
            let py = by * 9 + 2 + wall_y;
            c.fill_rect(px, py, 18, 7, Color::rgb(52, 56, 70));
            c.fill_rect(px, py, 18, 1, Color::rgb(64, 68, 84));
        }
    }

    // Paredes laterales
    c.fill_rect(-cx, -cy, 18, WORLD_H, Color::rgb(34, 37, 48));
    c.fill_rect(17 - cx, -cy, 2, WORLD_H, Color::rgb(58, 62, 76));
    c.fill_rect(462 - cx, -cy, 18, WORLD_H, Color::rgb(34, 37, 48));
    c.fill_rect(461 - cx, -cy, 2, WORLD_H, Color::rgb(58, 62, 76));

    // Ventana nocturna en pared superior (x = 188..232)
    let winx = 188 - cx;
    let winy = 8 - cy;
    c.draw_box_shaded(
        winx, winy, 44, 28,
        Color::rgb(24, 38, 64), Color::rgb(78, 86, 108), Color::rgb(36, 42, 56), Color::rgb(20, 22, 30),
    );
    c.fill_rect(winx + 21, winy + 2, 2, 24, Color::rgb(58, 64, 82));
    c.fill_rect(winx + 2, winy + 13, 40, 2, Color::rgb(58, 64, 82));
    // Estrellas y luna sutil en la ventana
    c.blend_px(winx + 8, winy + 6, Color::rgb(230, 236, 248));
    c.blend_px(winx + 32, winy + 8, Color::rgb(210, 220, 240));
    c.fill_rect(winx + 30, winy + 4, 4, 4, Color::rgb(246, 232, 182));

    // Póster retro espacial junto al escritorio (x = 148, y = 10)
    c.draw_box_shaded(
        148 - cx, 10 - cy, 24, 26,
        Color::rgb(28, 34, 62), Color::rgb(196, 198, 212), Color::rgb(120, 124, 140), Color::rgb(20, 22, 28),
    );
    c.fill_rect(155 - cx, 17 - cy, 10, 8, Color::rgb(228, 128, 56));
    c.fill_rect(158 - cx, 15 - cy, 4, 4, Color::rgb(246, 220, 120));

    // 3. Pizarra de planificación del estudio (Estación 3)
    let bx = 244 - cx;
    let by = 10 - cy;
    c.draw_box_shaded(
        bx, by, 42, 28,
        Color::rgb(184, 134, 82), Color::rgb(128, 82, 46), Color::rgb(88, 54, 30), Color::rgb(24, 20, 22),
    );
    // Notas de colores clavadas en el corcho
    c.fill_rect(bx + 5, by + 5, 11, 9, Color::rgb(244, 232, 146));
    c.fill_rect(bx + 19, by + 6, 10, 8, Color::rgb(154, 220, 236));
    c.fill_rect(bx + 8, by + 16, 13, 8, Color::rgb(244, 176, 168));
    c.fill_rect(bx + 26, by + 16, 10, 8, Color::rgb(174, 232, 176));
    if w.nearby_station == 3 {
        c.fill_rect(bx - 1, by - 1, 44, 1, Color::rgb(245, 190, 68));
        c.fill_rect(bx - 1, by + 28, 44, 1, Color::rgb(245, 190, 68));
    }

    // Estantería con manuales y cajas de juego (x = 296, y = 26)
    let shx = 296 - cx;
    let shy = 24 - cy;
    c.draw_box_shaded(
        shx, shy, 58, 42,
        Color::rgb(108, 72, 46), Color::rgb(142, 98, 64), Color::rgb(72, 46, 28), Color::rgb(24, 18, 18),
    );
    c.fill_rect(shx + 3, shy + 14, 52, 2, Color::rgb(72, 46, 28));
    c.fill_rect(shx + 3, shy + 28, 52, 2, Color::rgb(72, 46, 28));
    // Lomos de libros y cajas de disquetes
    let book_cols = [
        Color::rgb(208, 72, 64), Color::rgb(68, 144, 196), Color::rgb(228, 176, 64),
        Color::rgb(78, 164, 106), Color::rgb(168, 94, 186), Color::rgb(218, 218, 224),
    ];
    for i in 0..8 {
        c.fill_rect(shx + 6 + i * 6, shy + 5, 4, 9, book_cols[i as usize % 6]);
        c.fill_rect(shx + 6 + i * 6, shy + 18, 5, 10, book_cols[(i + 2) as usize % 6]);
    }

    // Archivador junto al escritorio (x = 24, y = 48)
    c.draw_box_shaded(
        24 - cx, 48 - cy, 26, 32,
        Color::rgb(82, 90, 104), Color::rgb(112, 122, 138), Color::rgb(56, 62, 74), Color::rgb(22, 24, 32),
    );
    c.fill_rect(28 - cx, 56 - cy, 18, 8, Color::rgb(68, 76, 90));
    c.fill_rect(35 - cx, 59 - cy, 4, 2, Color::rgb(188, 194, 206));
    c.fill_rect(28 - cx, 67 - cy, 18, 8, Color::rgb(68, 76, 90));
    c.fill_rect(35 - cx, 70 - cy, 4, 2, Color::rgb(188, 194, 206));

    // 4. ESTACIÓN PRINCIPAL: Escritorio de desarrollo (PC + Gobodore 64 + Monitor CRT) [Estación 0]
    let dx = 56 - cx;
    let dy = 46 - cy;
    c.fill_ellipse_shadow(dx + 56, dy + 40, 56, 6, 95);
    c.draw_box_shaded(
        dx, dy, 112, 38,
        Color::rgb(138, 94, 58), Color::rgb(174, 124, 80), Color::rgb(96, 62, 36), Color::rgb(26, 20, 18),
    );
    // Patas y frontal del escritorio
    c.fill_rect(dx + 2, dy + 32, 108, 6, Color::rgb(86, 56, 34));

    // Lámpara de escritorio cálida (izq)
    c.fill_rect(dx + 8, dy + 8, 8, 6, Color::rgb(46, 52, 64));
    c.fill_rect(dx + 10, dy + 3, 4, 6, Color::rgb(186, 192, 204));
    c.fill_rect(dx + 12, dy + 1, 10, 5, Color::rgb(224, 152, 48));
    c.fill_rect(dx + 14, dy + 5, 7, 2, Color::rgb(255, 224, 130));

    // Torre PC-DOS 386 (beige clásico con disquetera 3.5" y LED ámbar)
    c.draw_box_shaded(
        dx + 26, dy + 4, 16, 24,
        Color::rgb(208, 202, 186), Color::rgb(234, 228, 214), Color::rgb(156, 150, 136), Color::rgb(32, 34, 40),
    );
    c.fill_rect(dx + 29, dy + 8, 10, 2, Color::rgb(52, 54, 62));
    c.fill_rect(dx + 29, dy + 13, 10, 2, Color::rgb(52, 54, 62));
    let hdd_on = ((elapsed * 5.0) as i32) % 3 == 0;
    c.blend_px(dx + 30, dy + 22, Color::rgb(56, 214, 126));
    c.blend_px(dx + 33, dy + 22, if hdd_on || w.is_working { Color::rgb(245, 168, 42) } else { Color::rgb(88, 58, 28) });

    // Monitor CRT principal (x + 48)
    c.draw_box_shaded(
        dx + 46, dy + 2, 28, 22,
        Color::rgb(214, 208, 192), Color::rgb(238, 232, 218), Color::rgb(162, 156, 142), Color::rgb(28, 30, 38),
    );
    // Pantalla CRT encendida con líneas de código animadas
    c.fill_rect(dx + 49, dy + 5, 22, 15, Color::rgb(14, 34, 42));
    let tick = (elapsed * 4.0) as i32;
    for line in 0..5 {
        let lw = if w.is_working {
            8 + ((tick + line * 3) % 10)
        } else {
            6 + ((line * 5) % 10)
        };
        let col = if line == 0 {
            Color::rgb(245, 188, 66)
        } else {
            Color::rgb(64, 224, 198)
        };
        c.fill_rect(dx + 51, dy + 7 + line * 2, lw, 1, col);
    }
    // Teclado mecánico frente al CRT
    c.draw_box_shaded(
        dx + 44, dy + 26, 30, 7,
        Color::rgb(218, 212, 198), Color::rgb(238, 234, 224), Color::rgb(164, 158, 144), Color::rgb(32, 34, 40),
    );
    c.fill_rect(dx + 46, dy + 28, 26, 3, Color::rgb(122, 118, 110));

    // Gobodore 64 (microordenador compacto panera beige-marrón a la derecha del escritorio)
    c.draw_box_shaded(
        dx + 80, dy + 16, 26, 13,
        Color::rgb(168, 146, 118), Color::rgb(198, 178, 148), Color::rgb(126, 106, 82), Color::rgb(32, 28, 26),
    );
    c.fill_rect(dx + 83, dy + 22, 20, 4, Color::rgb(62, 48, 38)); // Teclado marrón Gobodore
    c.blend_px(dx + 102, dy + 18, Color::rgb(236, 62, 54)); // LED rojo clásico
    // Monitor secundario Gobodore / caja de disquetes
    c.draw_box_shaded(
        dx + 84, dy + 3, 18, 12,
        Color::rgb(176, 166, 150), Color::rgb(206, 196, 180), Color::rgb(128, 118, 104), Color::rgb(28, 28, 32),
    );
    c.fill_rect(dx + 86, dy + 5, 14, 8, Color::rgb(38, 44, 128)); // Pantalla azul Gobodore
    c.fill_rect(dx + 88, dy + 7, 9, 1, Color::rgb(138, 156, 246));

    // Borde sutil de resalte si el jugador está cerca de la PC
    if w.nearby_station == 0 {
        c.fill_rect(dx - 1, dy - 1, 114, 1, Color::rgb(245, 190, 68));
        c.fill_rect(dx - 1, dy + 38, 114, 1, Color::rgb(245, 190, 68));
    }

    // Silla giratoria frente al escritorio
    c.draw_box_shaded(
        104 - cx, 88 - cy, 16, 12,
        Color::rgb(46, 54, 72), Color::rgb(68, 80, 104), Color::rgb(28, 34, 46), Color::rgb(18, 20, 26),
    );

    // 5. ESTACIÓN CAFÉ Y MINI NEVERA (Estación 2)
    let cx_coffee = 374 - cx;
    let cy_coffee = 44 - cy;
    c.draw_box_shaded(
        cx_coffee, cy_coffee, 66, 36,
        Color::rgb(112, 118, 130), Color::rgb(148, 154, 168), Color::rgb(78, 84, 96), Color::rgb(24, 26, 32),
    );
    // Mini nevera (izq)
    c.draw_box_shaded(
        cx_coffee + 4, cy_coffee + 4, 24, 28,
        Color::rgb(218, 224, 232), Color::rgb(240, 244, 250), Color::rgb(172, 178, 190), Color::rgb(30, 34, 42),
    );
    c.fill_rect(cx_coffee + 22, cy_coffee + 12, 2, 8, Color::rgb(112, 120, 134));
    // Cafetera (der) con jarra y vapor animado
    c.draw_box_shaded(
        cx_coffee + 36, cy_coffee + 6, 22, 22,
        Color::rgb(52, 56, 66), Color::rgb(78, 84, 98), Color::rgb(32, 34, 42), Color::rgb(18, 20, 26),
    );
    c.fill_rect(cx_coffee + 41, cy_coffee + 15, 10, 9, Color::rgb(74, 42, 26)); // Café oscuro
    c.blend_px(cx_coffee + 54, cy_coffee + 9, Color::rgb(232, 74, 62)); // Luz roja cafetera
    let steam_y = ((elapsed * 3.0) as i32) % 4;
    c.blend_px(cx_coffee + 45, cy_coffee + 4 - steam_y, Color::rgba(220, 228, 240, 140));
    c.blend_px(cx_coffee + 47, cy_coffee + 2 - steam_y, Color::rgba(220, 228, 240, 100));
    if w.nearby_station == 2 {
        c.fill_rect(cx_coffee - 1, cy_coffee - 1, 68, 1, Color::rgb(245, 190, 68));
        c.fill_rect(cx_coffee - 1, cy_coffee + 36, 68, 1, Color::rgb(245, 190, 68));
    }

    // 6. ZONA SOFÁ Y DESCANSO (Estación 1)
    let sx_sofa = 38 - cx;
    let sy_sofa = 196 - cy;
    c.fill_ellipse_shadow(sx_sofa + 42, sy_sofa + 35, 42, 4, 95);
    c.draw_box_shaded(
        sx_sofa, sy_sofa, 84, 36,
        Color::rgb(138, 52, 56), Color::rgb(172, 74, 76), Color::rgb(98, 34, 38), Color::rgb(28, 16, 20),
    );
    // Cojines y respaldos del sofá
    c.fill_rect(sx_sofa + 8, sy_sofa + 10, 32, 18, Color::rgb(156, 64, 66));
    c.fill_rect(sx_sofa + 44, sy_sofa + 10, 32, 18, Color::rgb(156, 64, 66));
    c.fill_rect(sx_sofa + 4, sy_sofa + 2, 76, 7, Color::rgb(118, 42, 46));
    if w.nearby_station == 1 {
        c.fill_rect(sx_sofa - 1, sy_sofa - 1, 86, 1, Color::rgb(245, 190, 68));
        c.fill_rect(sx_sofa - 1, sy_sofa + 36, 86, 1, Color::rgb(245, 190, 68));
    }

    // Mesita baja con revistas de videojuegos
    let tx_tbl = 54 - cx;
    let ty_tbl = 242 - cy;
    c.draw_box_shaded(
        tx_tbl, ty_tbl, 50, 20,
        Color::rgb(122, 86, 54), Color::rgb(154, 112, 74), Color::rgb(84, 56, 34), Color::rgb(24, 18, 16),
    );
    c.fill_rect(tx_tbl + 8, ty_tbl + 5, 12, 9, Color::rgb(228, 224, 210));
    c.fill_rect(tx_tbl + 10, ty_tbl + 7, 8, 4, Color::rgb(68, 146, 188));
    c.fill_rect(tx_tbl + 28, ty_tbl + 6, 10, 7, Color::rgb(236, 178, 68));

    // 7. BANCO DE TRABAJO ELECTRÓNICO (Derecha abajo)
    let wbx = 344 - cx;
    let wby = 192 - cy;
    c.draw_box_shaded(
        wbx, wby, 98, 36,
        Color::rgb(96, 84, 72), Color::rgb(132, 118, 102), Color::rgb(64, 56, 48), Color::rgb(22, 20, 20),
    );
    // Osciloscopio con onda sinusoidal verde animada
    c.draw_box_shaded(
        wbx + 10, wby + 5, 28, 20,
        Color::rgb(78, 86, 98), Color::rgb(106, 116, 130), Color::rgb(52, 58, 68), Color::rgb(20, 22, 28),
    );
    c.fill_rect(wbx + 13, wby + 8, 16, 12, Color::rgb(14, 34, 24));
    for ox in 0..14 {
        let oy = (sin_approx((ox as f32) * 0.65 + elapsed * 6.0) * 3.5) as i32;
        c.blend_px(wbx + 14 + ox, wby + 14 + oy, Color::rgb(72, 242, 134));
    }
    // Piezas electrónicas y soldador
    c.fill_rect(wbx + 52, wby + 10, 18, 12, Color::rgb(42, 98, 62)); // Placa PCB verde
    c.fill_rect(wbx + 56, wby + 14, 6, 4, Color::rgb(28, 30, 36));   // Chip
    c.fill_rect(wbx + 78, wby + 8, 12, 18, Color::rgb(196, 72, 58)); // Caja herramientas roja

    // Cajas de cartón apiladas
    c.draw_box_shaded(
        382 - cx, 238 - cy, 26, 26,
        Color::rgb(168, 126, 82), Color::rgb(198, 154, 106), Color::rgb(124, 90, 56), Color::rgb(28, 22, 18),
    );
    c.fill_rect(384 - cx, 249 - cy, 22, 2, Color::rgb(124, 90, 56));
    c.draw_box_shaded(
        408 - cx, 244 - cy, 24, 22,
        Color::rgb(154, 114, 74), Color::rgb(184, 142, 98), Color::rgb(112, 80, 48), Color::rgb(28, 22, 18),
    );

    // 8. Puerta metálica segmentada del garaje en la parte inferior
    let gdx = -cx;
    let gdy = 278 - cy;
    c.fill_rect(gdx, gdy, WORLD_W, 26, Color::rgb(46, 52, 66));
    c.fill_rect(gdx + 80, gdy + 2, 320, 22, Color::rgb(68, 76, 94));
    for sy_line in 0..3 {
        c.fill_rect(gdx + 82, gdy + 6 + sy_line * 7, 316, 2, Color::rgb(44, 50, 64));
        c.fill_rect(gdx + 82, gdy + 8 + sy_line * 7, 316, 1, Color::rgb(88, 96, 116));
    }

    // 9. Jugador (si trabaja en PC, sentado centrado en la silla frente al monitor; si camina, posición libre)
    let (px, py, pdir) = if w.is_working {
        (112.0, 99.0, 1u8)
    } else {
        (w.player_x, w.player_y, w.player_dir)
    };
    let is_walking = !w.is_working && (w.player_vx.abs() > 1.0 || w.player_vy.abs() > 1.0);
    draw_character(
        c,
        (px as i32) - 8 - cx,
        (py as i32) - 20 - cy,
        w.appearance,
        pdir,
        w.walk_dist,
        is_walking,
        w.is_working,
        elapsed,
        1,
    );

    // 10. Iluminación atmosférica y partículas de polvo (16-bit warm lighting pass)
    let lamp_wx = 72 - cx;
    let lamp_wy = 54 - cy;
    let crt_wx = 114 - cx;
    let crt_wy = 60 - cy;

    // Motas de polvo flotando en el haz de la lámpara y ventana
    for m in w.motes.iter() {
        let mx = (m.x as i32) - cx;
        let my = (m.y as i32) - cy;
        let pulse = (sin_approx(elapsed * 2.2 + m.phase) * 0.5 + 0.5) * 110.0;
        c.blend_px(mx, my, Color::rgba(255, 232, 178, pulse as u8));
    }

    // Resplandor radial suave de lámpara cálida (alrededor del escritorio) y fósforo CRT
    for py_s in 0..(FB_H as i32) {
        let row_off = (py_s as usize) * FB_W * 4;
        for px_s in 0..(FB_W as i32) {
            let idx = row_off + (px_s as usize) * 4;
            let dx_l = px_s - lamp_wx;
            let dy_l = py_s - lamp_wy;
            let dist_l = dx_l * dx_l + dy_l * dy_l;

            let dx_c = px_s - crt_wx;
            let dy_c = py_s - crt_wy;
            let dist_c = dx_c * dx_c + dy_c * dy_c;

            // Viñeta suave en bordes extremos de la pantalla para foco cinematográfico
            let vx = (px_s - (FB_W as i32 / 2)).abs();
            let vy = (py_s - (FB_H as i32 / 2)).abs();
            let edge = ((vx * vx) / 480 + (vy * vy) / 160).min(28);

            let mut r_add: i32 = -edge;
            let mut g_add: i32 = -edge;
            let mut b_add: i32 = -(edge / 2);

            if dist_l < 4900 {
                let f = (4900 - dist_l) / 220;
                r_add += f;
                g_add += (f * 3) / 4;
                b_add += f / 5;
            }
            if dist_c < 2500 {
                let f = (2500 - dist_c) / 170;
                g_add += (f * 3) / 4;
                b_add += f;
            }

            c.buf[idx] = clamp_u8(c.buf[idx] as i32 + r_add);
            c.buf[idx + 1] = clamp_u8(c.buf[idx + 1] as i32 + g_add);
            c.buf[idx + 2] = clamp_u8(c.buf[idx + 2] as i32 + b_add);
        }
    }
}

fn overlaps_colliders(nx: f32, ny: f32) -> bool {
    // Caja del jugador centrada en pies (12x8 px)
    let pl = nx - 6.0;
    let pr = nx + 6.0;
    let pt = ny - 6.0;
    let pb = ny + 2.0;
    for r in COLLIDERS.iter() {
        if pl < r.x + r.w && pr > r.x && pt < r.y + r.h && pb > r.y {
            return true;
        }
    }
    false
}

fn compute_nearby_station(px: f32, py: f32) -> i32 {
    // 0: PC Desk (centro ~ 112, 92)
    if px >= 54.0 && px <= 172.0 && py >= 84.0 && py <= 118.0 {
        return 0;
    }
    // 1: Sofá (centro ~ 80, 232)
    if px >= 34.0 && px <= 128.0 && py >= 186.0 && py <= 246.0 {
        return 1;
    }
    // 2: Cafetera (centro ~ 407, 88)
    if px >= 366.0 && px <= 446.0 && py >= 76.0 && py <= 112.0 {
        return 2;
    }
    // 3: Pizarra del estudio (centro ~ 265, 52)
    if px >= 232.0 && px <= 296.0 && py >= 44.0 && py <= 76.0 {
        return 3;
    }
    -1
}

#[unsafe(no_mangle)]
pub extern "C" fn get_fb_ptr() -> *const u8 {
    unsafe { FRAMEBUFFER.as_ptr() }
}

#[unsafe(no_mangle)]
pub extern "C" fn get_fb_width() -> u32 {
    FB_W as u32
}

#[unsafe(no_mangle)]
pub extern "C" fn get_fb_height() -> u32 {
    FB_H as u32
}

#[unsafe(no_mangle)]
pub extern "C" fn get_preview_ptr() -> *const u8 {
    unsafe { PREVIEW_BUF.as_ptr() }
}

#[unsafe(no_mangle)]
pub extern "C" fn get_boxart_ptr() -> *const u8 {
    unsafe { BOXART_BUF.as_ptr() }
}

#[unsafe(no_mangle)]
pub extern "C" fn init_world(seed: u32) {
    unsafe {
        WORLD.player_x = 174.0;
        WORLD.player_y = 148.0;
        WORLD.player_vx = 0.0;
        WORLD.player_vy = 0.0;
        WORLD.player_dir = 1;
        WORLD.walk_dist = 0.0;
        WORLD.cam_x = 0.0;
        WORLD.cam_y = 28.0;
        WORLD.is_working = false;
        WORLD.nearby_station = -1;

        for (i, m) in WORLD.motes.iter_mut().enumerate() {
            let h = hash2d(i as i32 + seed as i32, i as i32 * 7);
            m.x = 40.0 + ((h % 400) as f32);
            m.y = 40.0 + (((h >> 8) % 210) as f32);
            m.vx = 2.0 + (((h >> 16) % 5) as f32);
            m.vy = -1.2 - (((h >> 20) % 3) as f32) * 0.4;
            m.phase = (i as f32) * 0.7;
        }
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn set_player_appearance(
    skin: u8,
    hair_style: u8,
    hair_color: u8,
    shirt_style: u8,
    shirt_color: u8,
    pants_color: u8,
    accessory: u8,
) {
    unsafe {
        WORLD.appearance = Appearance {
            skin,
            hair_style,
            hair_color,
            shirt_style,
            shirt_color,
            pants_color,
            accessory,
        };
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn set_input(up: u8, down: u8, left: u8, right: u8) {
    unsafe {
        WORLD.input_up = up != 0;
        WORLD.input_down = down != 0;
        WORLD.input_left = left != 0;
        WORLD.input_right = right != 0;
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn set_player_state(x: f32, y: f32, dir: u8, is_working: u8) {
    unsafe {
        if !overlaps_colliders(x, y) {
            WORLD.player_x = x;
            WORLD.player_y = y;
        }
        WORLD.player_dir = dir % 4;
        WORLD.is_working = is_working != 0;
        WORLD.nearby_station = compute_nearby_station(WORLD.player_x, WORLD.player_y);
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn get_player_x() -> f32 {
    unsafe { WORLD.player_x }
}

#[unsafe(no_mangle)]
pub extern "C" fn get_player_y() -> f32 {
    unsafe { WORLD.player_y }
}

#[unsafe(no_mangle)]
pub extern "C" fn get_player_dir() -> u8 {
    unsafe { WORLD.player_dir }
}

#[unsafe(no_mangle)]
pub extern "C" fn get_nearby_station() -> i32 {
    unsafe { WORLD.nearby_station }
}

#[unsafe(no_mangle)]
pub extern "C" fn step_world(dt: f32, elapsed: f32, is_title_tour: u8, is_working: u8) {
    let clamped_dt = if dt > 0.05 { 0.05 } else if dt < 0.0 { 0.0 } else { dt };
    unsafe {
        WORLD.is_working = is_working != 0;

        // Actualizar polvo ambiental
        for m in WORLD.motes.iter_mut() {
            m.x += m.vx * clamped_dt;
            m.y += m.vy * clamped_dt;
            if m.x > (WORLD_W as f32 - 20.0) { m.x = 24.0; }
            if m.y < 32.0 { m.y = 260.0; }
        }

        if is_title_tour != 0 {
            // Paneo cinematográfico suave por el garaje en el menú principal
            let max_cam_x = (WORLD_W - FB_W as i32) as f32;
            let max_cam_y = (WORLD_H - FB_H as i32) as f32;
            WORLD.cam_x = (sin_approx(elapsed * 0.28) * 0.5 + 0.5) * max_cam_x;
            WORLD.cam_y = (cos_approx(elapsed * 0.21) * 0.5 + 0.5) * max_cam_y;
            WORLD.player_vx = 0.0;
            WORLD.player_vy = 0.0;
            return;
        }

        if WORLD.is_working {
            WORLD.player_vx = 0.0;
            WORLD.player_vy = 0.0;
        } else {
            let mut dx: f32 = 0.0;
            let mut dy: f32 = 0.0;
            if WORLD.input_left { dx -= 1.0; }
            if WORLD.input_right { dx += 1.0; }
            if WORLD.input_up { dy -= 1.0; }
            if WORLD.input_down { dy += 1.0; }

            if dx != 0.0 && dy != 0.0 {
                let inv = 0.70710678;
                dx *= inv;
                dy *= inv;
            }

            let speed = 82.0;
            WORLD.player_vx = dx * speed;
            WORLD.player_vy = dy * speed;

            if dx.abs() > 0.1 || dy.abs() > 0.1 {
                if dy.abs() >= dx.abs() {
                    WORLD.player_dir = if dy < 0.0 { 1 } else { 0 };
                } else {
                    WORLD.player_dir = if dx < 0.0 { 2 } else { 3 };
                }
            }

            let step_x = WORLD.player_vx * clamped_dt;
            let step_y = WORLD.player_vy * clamped_dt;

            if step_x != 0.0 && !overlaps_colliders(WORLD.player_x + step_x, WORLD.player_y) {
                WORLD.player_x += step_x;
            }
            if step_y != 0.0 && !overlaps_colliders(WORLD.player_x, WORLD.player_y + step_y) {
                WORLD.player_y += step_y;
            }

            let dist = ((step_x * step_x + step_y * step_y) as f32).sqrt();
            WORLD.walk_dist += dist;
        }

        // Seguimiento suave de cámara
        let target_cx = (WORLD.player_x - (FB_W as f32) * 0.5)
            .max(0.0)
            .min((WORLD_W - FB_W as i32) as f32);
        let target_cy = (WORLD.player_y - (FB_H as f32) * 0.5)
            .max(0.0)
            .min((WORLD_H - FB_H as i32) as f32);

        let lerp = (clamped_dt * 7.5).min(1.0);
        WORLD.cam_x += (target_cx - WORLD.cam_x) * lerp;
        WORLD.cam_y += (target_cy - WORLD.cam_y) * lerp;

        WORLD.nearby_station = compute_nearby_station(WORLD.player_x, WORLD.player_y);
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn render_world(elapsed: f32, crt_scanlines: u8) {
    unsafe {
        let mut canvas = Canvas {
            buf: &mut FRAMEBUFFER,
            w: FB_W,
            h: FB_H,
        };
        draw_garage_world(&mut canvas, &WORLD, elapsed);

        if crt_scanlines != 0 {
            for py in (0..FB_H).step_by(2) {
                let row = py * FB_W * 4;
                for px in 0..FB_W {
                    let i = row + px * 4;
                    canvas.buf[i] = ((canvas.buf[i] as u16 * 226) >> 8) as u8;
                    canvas.buf[i + 1] = ((canvas.buf[i + 1] as u16 * 226) >> 8) as u8;
                    canvas.buf[i + 2] = ((canvas.buf[i + 2] as u16 * 230) >> 8) as u8;
                }
            }
        }
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn render_character_preview(elapsed: f32, dir: u8, walking: u8) {
    unsafe {
        let mut canvas = Canvas {
            buf: &mut PREVIEW_BUF,
            w: PREVIEW_W,
            h: PREVIEW_H,
        };
        // Fondo estudio cálido en cuadrícula sutil para el creador de personaje
        for py in 0..PREVIEW_H as i32 {
            for px in 0..PREVIEW_W as i32 {
                let grid = ((px / 8) + (py / 8)) & 1;
                let col = if grid == 0 {
                    Color::rgb(26, 30, 42)
                } else {
                    Color::rgb(31, 35, 48)
                };
                canvas.blend_px(px, py, col);
            }
        }
        // Pedestal sutil bajo el personaje
        canvas.fill_rect(14, 80, 68, 8, Color::rgb(46, 52, 70));
        canvas.fill_rect(14, 80, 68, 2, Color::rgb(78, 88, 114));

        draw_character(
            &mut canvas,
            16,
            4,
            WORLD.appearance,
            dir % 4,
            elapsed * 32.0,
            walking != 0,
            false,
            elapsed,
            4,
        );
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn render_box_art(genre_id: u8, theme_id: u8, platform_id: u8, score_x10: u8) {
    unsafe {
        let mut canvas = Canvas {
            buf: &mut BOXART_BUF,
            w: BOX_W,
            h: BOX_H,
        };
        // Paleta según tema
        let (bg_a, bg_b, accent) = match theme_id % 8 {
            0 => (Color::rgb(38, 56, 42), Color::rgb(64, 98, 62), Color::rgb(232, 184, 68)),   // Fantasía
            1 => (Color::rgb(18, 28, 62), Color::rgb(38, 64, 118), Color::rgb(78, 218, 232)),  // Sci-Fi
            2 => (Color::rgb(24, 18, 42), Color::rgb(52, 32, 86), Color::rgb(238, 92, 128)),   // Cibernética
            3 => (Color::rgb(32, 16, 24), Color::rgb(68, 26, 38), Color::rgb(218, 68, 58)),    // Terror
            4 => (Color::rgb(42, 46, 58), Color::rgb(82, 88, 108), Color::rgb(245, 164, 48)),  // Motor
            5 => (Color::rgb(28, 34, 44), Color::rgb(54, 66, 84), Color::rgb(228, 204, 124)),  // Misterio
            6 => (Color::rgb(48, 38, 28), Color::rgb(88, 68, 46), Color::rgb(148, 204, 86)),   // Supervivencia
            _ => (Color::rgb(32, 54, 72), Color::rgb(62, 102, 128), Color::rgb(244, 212, 102)), // Gestión
        };

        // Marco exterior de caja física de los 90
        canvas.draw_box_shaded(
            0, 0, BOX_W as i32, BOX_H as i32,
            bg_a, Color::rgb(216, 220, 228), Color::rgb(20, 22, 28), Color::rgb(12, 14, 18),
        );

        // Gradiente en bandas pixel art
        for y in 4..62 {
            let t = (y - 4) * 255 / 58;
            let r = ((bg_a.r as i32 * (255 - t) + bg_b.r as i32 * t) / 255) as u8;
            let g = ((bg_a.g as i32 * (255 - t) + bg_b.g as i32 * t) / 255) as u8;
            let b = ((bg_a.b as i32 * (255 - t) + bg_b.b as i32 * t) / 255) as u8;
            canvas.fill_rect(4, y, BOX_W as i32 - 8, 1, Color::rgb(r, g, b));
        }

        // Motivo central según género
        match genre_id % 6 {
            0 => {
                // Acción: Nave / Explosión pixel
                canvas.fill_rect(28, 24, 8, 18, Color::rgb(232, 236, 244));
                canvas.fill_rect(22, 34, 20, 6, accent);
                canvas.fill_rect(30, 42, 4, 8, Color::rgb(245, 132, 48));
            }
            1 => {
                // Aventura: Llave / Brújula / Montaña
                canvas.fill_rect(14, 38, 18, 14, Color::rgb(24, 28, 38));
                canvas.fill_rect(30, 32, 20, 20, Color::rgb(32, 36, 48));
                canvas.fill_rect(26, 20, 12, 12, accent);
            }
            2 => {
                // RPG: Espada y escudo
                canvas.fill_rect(30, 14, 4, 28, Color::rgb(226, 232, 244));
                canvas.fill_rect(24, 34, 16, 4, accent);
                canvas.fill_rect(26, 38, 12, 10, Color::rgb(172, 54, 54));
            }
            3 => {
                // Estrategia: Cuadrícula táctica
                for gx in 0..4 {
                    for gy in 0..3 {
                        let col = if (gx + gy) % 2 == 0 { accent } else { Color::rgb(220, 226, 238) };
                        canvas.fill_rect(16 + gx * 8, 20 + gy * 8, 6, 6, col);
                    }
                }
            }
            4 => {
                // Simulación: Horizonte de ciudad / edificios
                canvas.fill_rect(12, 30, 10, 22, Color::rgb(28, 34, 46));
                canvas.fill_rect(24, 20, 12, 32, Color::rgb(38, 46, 64));
                canvas.fill_rect(38, 26, 12, 26, Color::rgb(28, 34, 46));
                canvas.fill_rect(27, 24, 2, 2, accent);
                canvas.fill_rect(31, 28, 2, 2, accent);
                canvas.fill_rect(27, 34, 2, 2, accent);
            }
            _ => {
                // Plataformas: Bloques flotantes y bandera
                canvas.fill_rect(10, 42, 16, 6, accent);
                canvas.fill_rect(30, 32, 20, 6, accent);
                canvas.fill_rect(42, 18, 2, 14, Color::rgb(236, 240, 248));
                canvas.fill_rect(44, 18, 7, 5, Color::rgb(224, 68, 62));
            }
        }

        // Franja inferior de plataforma (PC-DOS vs Gobodore 64)
        let plat_col = if platform_id == 0 {
            Color::rgb(22, 118, 134) // PC-DOS Teal
        } else {
            Color::rgb(52, 66, 164)  // Gobodore 64 Azul
        };
        canvas.fill_rect(3, 62, BOX_W as i32 - 6, 15, plat_col);
        canvas.fill_rect(5, 65, 24, 3, Color::rgb(240, 244, 248));

        // Sello de calidad si nota >= 8.0
        if score_x10 >= 80 {
            canvas.fill_rect(46, 64, 12, 11, Color::rgb(245, 192, 54));
            canvas.fill_rect(48, 66, 8, 7, Color::rgb(214, 128, 32));
        }
    }
}
