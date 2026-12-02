# Hard Times of a Coder

Simulador 2D top-down en pixel art ambientado en **1993+** donde fundas tu propio estudio independiente en un garaje para desarrollar videojuegos en **PC (MS-DOS 386)** y **Gobodore 64**, mientras la Web gráfica comienza a emerger.

El núcleo gráfico, la física de colisiones del garaje y las carátulas pixel art corren en **Rust WebAssembly** (`rustc 1.100.1`, edición 2024), mientras que las reglas económicas, restricciones reales de hardware, ventas diarias y críticas deterministas del 1 al 10 se ejecutan en **Lua 5.4 WebAssembly** (`wasmoon 1.16.0`), con interfaz construida en **React 19 + TypeScript + Tailwind CSS v4**.

## Stack Tecnológico

| Capa | Tecnología | Función en Hard Times of a Coder |
| :--- | :--- | :--- |
| Interfaz y estado | React 19, TypeScript, Tailwind CSS v4, Lucide Icons | Menús, cinemática pixel art, HUD, modales, competencia y mercado |
| Motor gráfico 2D | Rust (`1.100.1`, `wasm32-unknown-unknown`) | Framebuffer `384x216`, sprites 24x32, iluminación y colisión AABB |
| Motor de reglas | Lua 5.4 sobre WASM (`wasmoon 1.16.0`) | Críticas 1-10 deterministas, sinergia Género-Tema y ventas diarias |
| Audio retro | Web Audio API (`audioSynth.ts`) | Efectos procedurales chiptune sin dependencias externas |
| Empaquetador | Vite 8 + `tsx` para tests (`node:test`) | Servidor de desarrollo en puerto `3000` y build estático |

## Flujo de Juego Implementado

1. **Menú Principal y Pantalla de Carga**: Arranque con carga real de los binarios `/wasm/garage_engine.wasm` y `/wasm/glue.wasm`, soporte de **Continuar partida** (`localStorage` v5 retrocompatible con v4), **Nueva partida** y **Configuraciones**.
2. **Identidad, Puntos de Habilidad y Creador Pixel Art (2 pasos)**:
   - Paso 1: Solicita **nombre de la empresa**, **nombre del jugador**, especialidad inicial y permite repartir **8 puntos de habilidad libres** entre **Diseño**, **Tecnología**, **Programación**, **Velocidad**, **Arreglo de bugs**, **Arte y Audio** y **Marketing**.
   - Paso 2: Personalización en vivo del avatar pixel art renderizado por Rust WASM (piel, peinado, prenda, pantalón, accesorios y rotación en 4 direcciones).
3. **Cinemática Pixel Art de Introducción (Lore)**:
   - Al confirmar una nueva partida se reproduce una cinemática animada en 4 escenas pixel art protagonizada por tu propio avatar: el sueño nocturno aprendiendo a programar, el sacrificio para reunir los `$2.400` iniciales, los gigantes rivales del sector y la apertura de tu garaje en 1993.
4. **Calendario Real en Tiempo Real, Garaje Vivo y Cuota de Mercado Dinámica**:
   - El tiempo avanza continuamente en tiempo real mostrando **día de la semana, fecha, mes, año y hora** (`Lun 01 Mar 1993 · 09:00`).
   - Cada partida genera una **cuota de mercado única y evolutiva** entre **PC (MS-DOS 386)** y **Gobodore 64** (`src/engine/marketShare.ts`), influida por la transición tecnológica de los años 90, ciclos propios de cada partida y el impacto de lanzamientos exitosos, con gráfica histórica mensual en la pestaña **Mercado**.
   - Movimiento libre con `WASD` / `Flechas` (o **cruceta circular continua de 8 direcciones** con seguimiento táctil en móvil) y colisión deslizante sobre 4 estaciones (`E`): **PC**, **Sofá**, **Cafetera** y **Pizarra**. Al programar, el desarrollador se sienta centrado directamente en la silla giratoria frente al monitor.
5. **Navegación dentro de la PC · Descarga de Motores (Red 93)**:
   - Catálogo estilo BBS 1993 (`bbs://silicio.93/repositorio-motores`) para **descargar motores de desarrollo** gratuitos y comerciales (*Núcleo Garaje 1.0*, *SidCore 64 SceneKit*, *ModoX Turbo 2D*, *QuestScript 93*, *VektorLab Pro 93*).
6. **Creación Modular de Proyectos (`ProjectPickerModal`) y Fases por Complejidad y Velocidad**:
   - En **Crear juego**, cada parámetro (**Alcance**, **Plataforma**, **Género**, **Temática**, **Motor** y **Distribución**) se muestra como una tarjeta compacta que abre su **sub-modal dedicado** (`ProjectPickerModal.tsx`), al estilo de editores de motores clásicos, facilitando elegir con comodidad tanto en PC como en teléfonos. **Crear web** sigue marcado como *Próximamente*.
   - **Fase 1 (Núcleo y Código)**, **Fase 2 (Mundo y Sistemas)** y **Fase 3 (Visual y Pulido)** **no dependen de semanas fijas**: su duración en días depende de la complejidad del alcance (`Indie` / `Pequeño`), el motor elegido, las tecnologías de 1993 añadidas y tu estadística de **Velocidad**.
   - **Fase QA**: Depura errores en tiempo real a un ritmo marcado por **Arreglo de bugs** y **Programación**.
7. **Competencia con Logotipos Propios y Noticias Históricas**:
   - 6 estudios rivales ficticios inspirados en la era (*Idéntico Software*, *Brújula Studio*, *Ventisca Digital*, *Rana Cibernética*, *Mente Maestra 64* y *Simulacro Labs*), cada uno con logotipo SVG propio, lanzamientos periódicos y **sucesos históricos por fecha real** (ej. *Asalto en Marte 3D* en Dic 1993) que generan tendencias de mercado.
8. **Ventas Progresivas por Barra Diaria y Cobro Semanal**:
   - Al publicar, el dinero no entra de golpe: **cada día sube una barra de ventas (Día 0..7)** y **cada 7 días recibes la liquidación semanal** con estadísticas detalladas en barras, escaladas por la cuota real vigente de la plataforma.

## Requisitos e Instalación

- **Bun** `1.x` (gestor principal definido por `bun.lock`) y **Node.js** `22+`
- **Rust** (`rustup` + target `wasm32-unknown-unknown`, opcional si solo modificas TypeScript)

```bash
bun install
npm run dev
```

*(Si prefieres usar `npm`, ejecuta `npm install --legacy-peer-deps` por la diferencia de `peerOptional` entre `vite` 8 y `esbuild` 0.25).*

La aplicación queda disponible en `http://localhost:3000`.

## Comandos Útiles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia Vite en el puerto `3000` |
| `npm run lint` | Verifica tipos con `tsc --noEmit` |
| `npm run build` | Genera la compilación de producción en `dist/` |
| `npx tsx --test src/engine/gameLogic.test.ts src/engine/luaVm.test.ts src/engine/mobileViewport.test.ts` | Ejecuta la suite de pruebas unitarias de lógica, competencia, Lua WASM y detección móvil |

## Experiencia Móvil (Modo Horizontal, Interfaz Compacta y Control Táctil)

- Al abrir el juego desde un teléfono en vertical, se muestra una recomendación automática (**Modo horizontal recomendado**) con un botón para activar **pantalla completa** (ocultando la barra de navegación mediante `navigationUI: 'hide'`) y solicitar **orientación horizontal (`landscape`)**.
- Toda la interfaz (HUD, `ActiveDevOverlay`, cinemática `IntroCutscene` en 2 columnas horizontales, creador de personaje, modales de estación y editor de juego) está adaptada con escalado compacto tanto para **móvil horizontal** como para **móvil vertical**, evitando solapamientos y recortes.
- La cruceta táctil usa un pad circular continuo de **8 direcciones** (`resolveTouchPadDirections`) con seguimiento suave del dedo y botón de acción contextual `[E]` separado para jugar cómodamente sin teclado físico.
- También puedes alternar pantalla completa y modo horizontal en cualquier momento desde **Configuraciones** o mediante el botón superior del HUD en teléfonos.

## Despliegue Manual en Cloudflare Pages (GitHub Actions)

El repositorio incluye el workflow **estrictamente manual** `.github/workflows/deploy-cloudflare-pages.yml` (`workflow_dispatch`):

1. Descarga todo el repositorio, instala **Rust `1.100.1`** (`wasm32-unknown-unknown`), **Lua `5.5`** (última versión estable), **Node.js 22** y **Bun** (`bun install --frozen-lockfile` usando `bun.lock`).
2. Compila `rust-engine/src/lib.rs` -> `public/wasm/garage_engine.wasm`, valida el script Lua con Lua 5.5 y sincroniza `glue.wasm` desde `wasmoon`.
3. Ejecuta las pruebas unitarias, `npm run lint` y `npm run build`.
4. Crea automáticamente el proyecto `hard-times-of-a-coder` en Cloudflare Pages (si no existe todavía) y publica `dist/` mediante `cloudflare/wrangler-action@v4`.

Solo necesitas configurar en **GitHub Secrets** (`Settings -> Secrets and variables -> Actions`):
- `CLOUDFLARE_API_TOKEN` (permiso *Account -> Cloudflare Pages -> Edit*). Puedes generarlo en 1 clic usando esta [plantilla pre-rellenada de token en Cloudflare](https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22pages%22%2C%22type%22%3A%22edit%22%7D%5D&accountId=%2A&zoneId=all&name=Hard%20Times%20Pages%20Deploy).
- `CLOUDFLARE_ACCOUNT_ID`
- *(Opcional)* `CLOUDFLARE_PROJECT_NAME`: si no existe, el workflow usa automáticamente `hard-times-of-a-coder`.
