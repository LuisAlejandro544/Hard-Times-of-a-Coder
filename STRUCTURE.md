# STRUCTURE · Arquitectura de Archivos de Hard Times of a Coder

Descripción completa del árbol de archivos del proyecto y la responsabilidad de cada módulo.

```text
/
├── .github/
│   └── workflows/
│       └── deploy-cloudflare-pages.yml  # Action manual (workflow_dispatch): compila Rust WASM + Vite y sube dist/ a Cloudflare Pages
├── index.html                  # Entrada HTML, fuentes, viewport-fit=cover y metadatos SEO de Hard Times of a Coder
├── metadata.json               # Manifiesto de metadatos del entorno
├── package.json                # Scripts (dev, build, lint) y dependencias (react, wasmoon, lucide-react)
├── vite.config.ts              # Configuración Vite + Tailwind v4
├── tsconfig.json               # Configuración TypeScript
│
├── public/
│   └── wasm/
│       ├── garage_engine.wasm  # Binario compilado del motor gráfico y física en Rust
│       └── glue.wasm           # Binario de la máquina virtual Lua 5.4 (wasmoon)
│
├── rust-engine/
│   └── src/
│       └── lib.rs              # Motor pixel art 2D en Rust (framebuffer 384x216, avatar 96x96, box art 64x80, silla sentada (112,99) y AABB)
│
└── src/
    ├── main.tsx                # Montaje raíz de React
    ├── index.css               # Estilos globales Tailwind v4, clases retro (`retro-panel`, `pixelated`) y `.no-scrollbar`
    ├── App.tsx                 # Orquestador de pantallas, cinemática, bucle 60 Hz sobre canvas WASM y reloj en tiempo real
    │
    ├── types/
    │   └── game.ts             # Tipos de dominio, habilidades (7 stats), alcances Indie/Pequeño, cuotas dinámicas, competencia y guardado v5
    │
    ├── lua/
    │   └── tycoonRules.lua.ts  # Reglas hardcore en Lua 5.4: matriz género-tema, notas 1-10, longevidad y ventas diarias (`simulate_sales_day`)
    │
    ├── engine/
    │   ├── rustEngine.ts       # Puente JS <-> memoria lineal WASM de Rust (`garage_engine.wasm`)
    │   ├── luaVm.ts            # Puente TypeScript <-> Wasmoon Lua WASM (`evaluateGame`, `simulateSalesDay`)
    │   ├── marketShare.ts      # Simulación orgánica por semilla de cuota de mercado entre PC-DOS 386 y Gobodore 64
    │   ├── competitors.ts      # 6 estudios rivales ficticios, eventos históricos por fecha real y lanzamientos periódicos
    │   ├── gameLogic.ts        # Lógica pura: reparto de habilidades, duración de fases por complejidad/Velocidad, calendario real y cobro semanal
    │   ├── mobileViewport.ts   # Detección móvil, pantalla completa/horizontal y matemática del pad táctil continuo (`resolveTouchPadDirections`)
    │   ├── storage.ts          # Lectura/escritura de partidas (v5 retrocompatible con v4) y ajustes en `localStorage`
    │   ├── audioSynth.ts       # Sintetizador Web Audio para tecleo, café, descanso, confirmaciones y fanfarrias
    │   ├── gameLogic.test.ts   # Pruebas unitarias de habilidades, fases, calendario real, cuotas dinámicas, ventas y competencia
    │   ├── luaVm.test.ts       # Pruebas unitarias de determinismo, longevidad, cuotas dinámicas y ventas diarias en Lua WASM
    │   └── mobileViewport.test.ts # Pruebas unitarias de detección móvil y dirección/zona muerta del pad táctil
    │
    └── components/
        ├── LoadingScreen.tsx       # Pantalla de carga inicial y transición al garaje
        ├── TitleScreen.tsx         # Menú principal compacto (Continuar partida, Nueva partida, Configuraciones)
        ├── MobileOrientationModal.tsx # Aviso en teléfonos verticales con botón de giro a horizontal y pantalla completa
        ├── CharacterCreator.tsx    # Paso 1: nombres, especialidad y 8 puntos; Paso 2: avatar Rust WASM adaptado a móvil y escritorio
        ├── IntroCutscene.tsx       # Cinemática pixel art de 4 escenas (2 columnas en móvil horizontal) narrando el lore inicial
        ├── GarageHud.tsx           # HUD superior compacto, barra diaria de ventas, `[E]` y pad táctil circular continuo de 8 direcciones
        ├── CompetitorLogo.tsx      # Logotipos SVG propios para los 6 estudios competidores ficticios
        ├── CompetitionPanel.tsx    # Pestaña modular de Competencia, rankings, hitos históricos y boletín de noticias
        ├── ProjectPickerModal.tsx  # Sub-modales dedicados para elegir Alcance, Plataforma, Género, Temática, Motor y Canal
        ├── PcWorkstationModal.tsx  # Estación de PC: selector modular de juegos, Motores Red 93, Competencia, Historial y Mercado
        ├── StageConfigModal.tsx    # Asignación de porcentajes por fase (100%), módulos y estimación dinámica en días
        ├── ActiveDevOverlay.tsx    # Panel en vivo compacto (no solapa HUD ni personaje sentado): fase, Velocidad, Diseño/Tec, descanso y velocidades
        ├── ReviewResultsModal.tsx  # Informe de estreno en tiendas con carátula Rust WASM, potencial diario, vida estimada y 4 críticas
        ├── SettingsModal.tsx       # Ajustes de volumen, silencio, scanlines CRT, pantalla completa, controles táctiles y borrado de guardado
        └── StationModals.tsx       # Modales de Sofá (siesta 1 día / descanso 3 días), Pizarra, Pausa y Bancarrota
```

## Flujo de Datos Entre Motores

1. **Renderizado (60 Hz)**: `App.tsx` invoca `sharedRustEngine.stepAndBlitWorld(...)` dentro de `requestAnimationFrame`. Rust resuelve colisiones AABB y escribe los píxeles RGBA directamente en memoria WASM.
2. **Simulación Continua en Tiempo Real**: Un temporizador en `App.tsx` llama a `tickRealTimeDevelopment(...)` en `gameLogic.ts`. El calendario real (días, fecha, mes, año), las barras diarias de ventas (`salesCycleDay` 0..7), la cuota mensual entre PC y Gobodore 64 (`marketShare.ts`) y los lanzamientos de competidores (`competitors.ts`) avanzan de forma continua; cuando el jugador trabaja sentado en la PC, también avanza la fase activa según su complejidad y `Velocidad`.
3. **Evaluación y Ventas Diarias en Lua WASM**: Al publicar, `sharedLuaVm.evaluateGame(...)` calcula notas, `dailyPotentialUnits` (escalado por la cuota dinámica vigente de la plataforma) y `maxMarketDays`. Cada día que cierra en tiendas llama a `sharedLuaVm.simulateSalesDay(...)`, acumulando copias/dinero hasta liquidar cada 7 días.
