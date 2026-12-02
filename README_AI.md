# README_AI · Guía Rápida de Arranque y Mantenimiento (IA)

Resumen operativo para arrancar, entender y modificar **Hard Times of a Coder** en menos de 60 segundos.

## Puesta en Marcha Inmediata

```bash
bun install
npm run dev
```

- URL local: `http://localhost:3000`
- Modo de prueba rápida sin menú: `http://localhost:3000/?autostart=1`
- Tests unitarios: `npx tsx --test src/engine/gameLogic.test.ts src/engine/luaVm.test.ts src/engine/mobileViewport.test.ts`
- Validación de tipos y build: `npm run lint && npm run build`

## Puntos de Entrada Clave

| Si necesitas cambiar... | Edita este archivo |
| :--- | :--- |
| Gráficos pixel art, sprites, iluminación o mapa del garaje | `rust-engine/src/lib.rs` (y recompila `public/wasm/garage_engine.wasm`) |
| Catálogo de motores, alcances Indie/Pequeño, canales y habilidades | `src/types/game.ts` (`ENGINES`, `GAME_SCOPES`, `DISTRIBUTION_CHANNELS`, `SKILL_META`) |
| Fórmula de notas (1-10), longevidad o ventas diarias | `src/lua/tycoonRules.lua.ts` (`evaluate_game`, `simulate_sales_day`) |
| Cuota dinámica de mercado PC vs Gobodore 64 | `src/engine/marketShare.ts` |
| Estudios competidores, hitos históricos y lanzamientos | `src/engine/competitors.ts` |
| Logotipos SVG de los competidores | `src/components/CompetitorLogo.tsx` |
| Habilidades, duración de fases por Velocidad, calendario real y cobro semanal | `src/engine/gameLogic.ts` |
| Detección de teléfono, pantalla completa y pad táctil continuo | `src/engine/mobileViewport.ts`, `src/components/GarageHud.tsx` y `src/components/MobileOrientationModal.tsx` |
| Reparto de puntos de habilidad o creador pixel art | `src/components/CharacterCreator.tsx` |
| Cinemática pixel art de introducción (lore) | `src/components/IntroCutscene.tsx` |
| Editor principal de PC, Red 93, competencia, historial y mercado | `src/components/PcWorkstationModal.tsx` y `src/components/CompetitionPanel.tsx` |
| Sub-modales dedicados (Alcance, Plataforma, Género, Tema, Motor, Canal) | `src/components/ProjectPickerModal.tsx` |
| Selección de porcentajes y tecnologías por fase | `src/components/StageConfigModal.tsx` |
| Panel en vivo frente a la PC | `src/components/ActiveDevOverlay.tsx` |
| Orquestación general y bucles `rAF` / tiempo real | `src/App.tsx` |
| Compilación y despliegue manual en Cloudflare Pages | `.github/workflows/deploy-cloudflare-pages.yml` |

## Detalles que Suelen Causar Errores

- **Lua WASM en Node vs Navegador**: En navegador `TycoonLuaVm.init('/wasm/glue.wasm')` requiere la ruta pública explícita; en tests Node (`luaVm.test.ts`), `new LuaFactory()` sin argumentos carga el WASM interno de `wasmoon`.
- **Sincronización de `StageConfigModal`**: Debe llevar `key` único por proyecto y número de fase (`stage-${id}-${pendingStage}`) en `App.tsx`.
- **Compatibilidad de Guardado**: `storage.ts` guarda `version: 5` y migra partidas `v4` hidratando `marketSeed`, `platformShares` y `platformShareHistory`. Si agregas campos obligatorios al estado guardado, incrementa la versión o provee valores por defecto al cargar.
- **Dependencias en GitHub Actions**: El repositorio usa `bun.lock` y no `package-lock.json` (`npm install` falla con `ERESOLVE` entre `vite@8` y `esbuild@0.25`); por eso el workflow usa `oven-sh/setup-bun@v2` + `bun install --frozen-lockfile` y se mantiene exclusivamente bajo `workflow_dispatch`.
