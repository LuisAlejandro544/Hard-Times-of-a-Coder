# AGENTS · Reglas Operativas para Agentes de Código

Instrucciones obligatorias para cualquier agente o colaborador automatizado que trabaje en este repositorio.

## 1. Idioma y Nomenclatura

- Toda la interfaz de usuario, mensajes de error, críticas de prensa y documentación deben redactarse en **español natural**.
- Mantener los nombres propios ficticios del universo del juego (`Hard Times of a Coder`, `Gobodore 64`, `PC-DOS 386`, y estudios competidores ficticios como `Idéntico Software`, `Brújula Studio`, `Ventisca Digital`, `Rana Cibernética`, `Mente Maestra 64` y `Simulacro Labs`). Nunca introducir marcas registradas reales.
- Incluir comentarios explicativos en la cabecera de cada archivo de código fuente describiendo su lógica y propósito.

## 2. Reglas de Arquitectura

- **Modularidad**: No concentrar lógica de negocio o matemática de juego dentro de `App.tsx` ni dentro de componentes visuales. Mantener las reglas puras en `src/engine/gameLogic.ts`, `src/engine/competitors.ts` y `src/engine/marketShare.ts`, y las fórmulas de crítica/ventas diarias en `src/lua/tycoonRules.lua.ts`.
- **Respeto al Motor WASM**: El renderizado pixel art y las colisiones del garaje pertenecen a `rust-engine/src/lib.rs`. Si se edita `lib.rs`, es obligatorio recompilar `public/wasm/garage_engine.wasm`.
- **No simplificar ni degradar mecánicas existentes**: Conservar el creador en 2 pasos (empresa + jugador + reparto de puntos de habilidad -> avatar pixel art), la cinemática pixel art de introducción al iniciar partida nueva (`IntroCutscene.tsx`), el navegador interno de la PC exclusivo para descargar motores (`ENGINES`), la opción `Crear web` marcada como `Próximamente`, el flujo modular por sub-modales (`ProjectPickerModal.tsx`) para Alcance (`Indie` / `Pequeño`), Plataforma, Género, Temática, Motor y Canal, las 3 fases independientes de semanas cuya duración depende de complejidad y `Velocidad`, el calendario real por días/fecha/mes/año, la cuota de mercado dinámica entre PC-DOS y Gobodore 64, la competencia con logotipos SVG y noticias históricas, la barra diaria de ventas con cobro semanal cada 7 días, la fase QA y el descanso, además de mantener al avatar sentado en su silla `(112, 99)` al programar.
- **No alterar el diseño visual ni los iconos** sin petición explícita del usuario. Evitar filtros `backdrop-blur` sobre el `<canvas>`.

## 3. Verificación Obligatoria Antes de Entregar Cambios

1. Ejecutar pruebas unitarias:
   ```bash
   npx tsx --test src/engine/gameLogic.test.ts src/engine/luaVm.test.ts src/engine/mobileViewport.test.ts
   ```
2. Verificar compilación TypeScript y bundle Vite:
   ```bash
   npm run lint && npm run build
   ```
3. Si se modificaron flujos de interfaz, validar en navegador real (`http://localhost:3000`) que no existan errores en consola ni solapamientos en escritorio (`1440x900`), móvil horizontal (`844x390`) y móvil vertical (`390x844`).
