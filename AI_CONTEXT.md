# AI_CONTEXT · Contexto Técnico para Asistentes y Desarrolladores

Documento de referencia rápida para comprender el estado interno, invariantes críticos y decisiones de diseño de **Hard Times of a Coder**.

## Propósito del Proyecto

Simulador hardcore de desarrollo de videojuegos ambientado en **1993+** (PC MS-DOS 386 y Gobodore 64, con la Web como tecnología emergente *Próximamente*). Todo el texto visible para el usuario está en **español**.

## Invariantes Técnicos Críticos

1. **Separación de Motores**:
   - **Rust WASM (`rust-engine/src/lib.rs`)**: Dibuja todo el mundo 2D pixel art (`384x216`), el creador de personaje (`96x96`) y las carátulas (`64x80`), además de resolver colisiones AABB y `getNearbyStation`. Al trabajar (`is_working == true`), el sprite del desarrollador se ubica sentado en la silla giratoria en `(112.0, 99.0)` mirando hacia arriba (`dir = 1`).
   - **Lua 5.4 WASM (`src/lua/tycoonRules.lua.ts`)**: Contiene las fórmulas de evaluación (`evaluate_game`) y simulación diaria de ventas (`simulate_sales_day`). En Lua 5.4 no existe `math.pow`; usar siempre `^`.
   - **Lógica Pura (`src/engine/gameLogic.ts`, `src/engine/competitors.ts`, `src/engine/marketShare.ts` y `src/engine/mobileViewport.ts`)**: Funciones puras testeables sin DOM en `node:test`.

2. **Cinemática de Lore e Identidad en 2 Pasos**:
   - Tras completar el creador en 2 pasos (`CharacterCreator.tsx`), toda partida nueva pasa por `INTRO_CUTSCENE` (`src/components/IntroCutscene.tsx`), una cinemática pixel art en 4 escenas (`240x135`) protagonizada por el propio avatar del jugador antes de entrar al garaje.
   - `StudioSkills` incluye 7 estadísticas (`design`, `tech`, `coding`, `speed`, `bugFixing`, `art`, `marketing`), personalizables con `INITIAL_SKILL_POINTS = 8`.
   - Las fases (`STAGE_1`, `STAGE_2`, `STAGE_3`) **no duran 1 semana fija**. Su duración en días (`stageEstimatedDays`) se calcula dinámicamente combinando `GAME_SCOPES` (`indie` vs `small`), `ENGINES[id].speedMultiplier`, módulos seleccionados y `skills.speed` (Velocidad).

3. **Cuota de Mercado Dinámica y Realista (`src/engine/marketShare.ts`)**:
   - Cada partida genera un `marketSeed` único para que las cuotas iniciales (`pc_dos` vs `gobodore_64`) y sus oscilaciones mensuales nunca sean idénticas entre partidas.
   - A medida que avanzan los meses desde 1993, la adopción de PC-DOS 386 crece de forma orgánica y no lineal, modulada por ciclos propios de la semilla y por golpes de mercado provocados por éxitos históricos/rivales y lanzamientos notables del jugador.
   - Las cuotas siempre suman `100.0%` dentro de `[10.0%, 90.0%]`, alimentan la economía en Lua (`platformSharePct` / `marketMult`) y se grafican en la pestaña **Mercado**.

4. **Calendario Real, Ventas Progresivas y Competencia Ficticia**:
   - Al publicar (`finalizeGameRelease`), `cash` no sube de golpe: cada día sube `salesCycleDay` (`0..7`) acumulando `pendingWeeklyUnits` y `pendingWeeklyRevenue`, y cada **7 días** se liquida el dinero al estudio.
   - `DISTRIBUTION_CHANNELS` prepara huecos extensibles (`disquete_tienda`, `shareware_bbs`, `catalogo_correo`).
   - `src/engine/competitors.ts` define 6 estudios ficticios y `HISTORIC_MILESTONES` por fecha real sin marcas registradas reales, con logotipos SVG en `src/components/CompetitorLogo.tsx`.

5. **Guardado y Compatibilidad**:
   - `src/engine/storage.ts` guarda con `version: 5` y migra automáticamente partidas `v4` hidratando cuotas de mercado dinámicas.
   - Parámetro `?autostart=1` en la URL permite saltar directo al garaje para pruebas automatizadas.

6. **Experiencia Móvil, Sub-Modales y Despliegue Manual**:
   - `src/engine/mobileViewport.ts` detecta teléfonos en vertical y horizontal (`detectPhoneViewport`) sin afectar escritorios o tabletas grandes, y provee `resolveTouchPadDirections` / `clampTouchKnobOffset` para la cruceta circular continua de 8 direcciones en `GarageHud.tsx`.
   - En vertical muestra `MobileOrientationModal.tsx` con botón para activar pantalla completa (`navigationUI: 'hide'`) y orientación `landscape`, además de acceso rápido en `GarageHud.tsx` y `SettingsModal.tsx`.
   - Todos los modales y overlays (`PcWorkstationModal`, `ProjectPickerModal`, `ActiveDevOverlay`, `IntroCutscene`, `CharacterCreator`, `StageConfigModal`, `ReviewResultsModal`, `SettingsModal`, `StationModals`) usan `max-h-[94dvh]` y breakpoints de altura (`[@media(max-height:520px)]`) para evitar solapamientos en teléfonos horizontales (`844x390`) y verticales (`390x844`).
   - La creación de juegos en `PcWorkstationModal.tsx` delega la elección de cada categoría (`scope`, `platform`, `genre`, `theme`, `engine`, `channel`) a `ProjectPickerModal.tsx` (`z-50`), con captura propia de `Escape` para cerrar solo el selector sin cerrar la PC.
   - `.github/workflows/deploy-cloudflare-pages.yml` está configurado exclusivamente con `workflow_dispatch` (activación manual obligatoria): instala Rust `1.100.1` + Lua `5.5` + Bun/Node 22, recompila `garage_engine.wasm`, valida el script Lua, sincroniza `glue.wasm`, corre tests y `lint`, compila `dist/`, crea/usa `hard-times-of-a-coder` por defecto y despliega en Cloudflare Pages.
