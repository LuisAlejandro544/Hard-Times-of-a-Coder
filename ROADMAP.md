# ROADMAP · Hard Times of a Coder

Hoja de ruta técnica y de diseño para la evolución de **Hard Times of a Coder**.

## Estado Actual (v0.5 · Cinemática Lore, Cuota Dinámica, Competencia y Ventas Progresivas)

- [x] Motor pixel art 2D en Rust WebAssembly (`384x216`, sprite 24x32, iluminación cálida y scanlines CRT).
- [x] Creador de personaje en 2 pasos con reparto de puntos de habilidad (**Diseño, Tecnología, Programación, Velocidad, Arreglo de bugs, Arte y Audio, Marketing**).
- [x] Cinemática pixel art de introducción en 4 escenas animadas (`IntroCutscene.tsx`) con tu avatar personalizado explicando el lore inicial.
- [x] Navegador Red 93 dentro de la PC para descargar motores gratuitos y comerciales (*Núcleo Garaje 1.0*, *SidCore 64*, *ModoX Turbo 2D*, *QuestScript 93*, *VektorLab Pro 93*).
- [x] Selección de alcance del proyecto (**Juego Indie** vs **Juego Pequeño**) y huecos extensibles de canales de distribución (`Disquetes en Tiendas`, con espacio para `Shareware BBS` y `Catálogo / Revista`).
- [x] Fases 1, 2 y 3 independientes de semanas fijas: duración dinámica en días según alcance, motor, tecnologías de 1993 y estadística de **Velocidad**.
- [x] Calendario continuo en tiempo real mostrando día de la semana, fecha, mes, año y hora.
- [x] Cuota de mercado dinámica, orgánica e irrepetible en cada partida entre **PC (MS-DOS 386)** y **Gobodore 64** (`src/engine/marketShare.ts`), con gráfica histórica y noticias de liderazgo.
- [x] Competencia viva de 6 estudios ficticios con logotipos SVG propios, lanzamientos periódicos e hitos históricos por año/mes real.
- [x] Ventas día a día con barra semanal (0..7 días), liquidación económica cada 7 días, historial estadístico y permanencia en tiendas proporcional a la puntuación.
- [x] Detección automática de teléfonos en vertical con aviso de modo horizontal, botón de pantalla completa (`navigationUI: 'hide'`) y rotación horizontal automática.
- [x] Pipeline manual en GitHub Actions (`.github/workflows/deploy-cloudflare-pages.yml`) que compila Rust WASM + Vite y despliega en Cloudflare Pages.

## Fase 1 · Profundidad del Estudio y Distribución de Época (Corto Plazo)

- [ ] **Activar Canales de Distribución Shareware BBS y Editoriales**: Aprovechar los huecos ya integrados en `DISTRIBUTION_CHANNELS` para publicar episodios gratuitos por BBS o firmar contratos de catálogo con adelantos y regalías.
- [ ] **Motores Propios Personalizados**: Invertir los Puntos de Tecnología y Diseño acumulados para crear tu propio motor interno combinando módulos desbloqueados.
- [ ] **Contratos por Encargo**: Trabajos rápidos de programación/porting entre lanzamientos para evitar la bancarrota cuando el alquiler apremia.

## Fase 2 · Expansión "Crear Web" (Mediano Plazo)

- [ ] **Desbloqueo del Módulo Web (1994-1995)**: Activar la opción actualmente marcada como *Próximamente* en la PC del garaje.
- [ ] **Desarrollo de Portales y Servicios HTML**: Elegir tipo de sitio (buscador, catálogo, comunidad, prensa), servidor y ancho de banda, equilibrando carga de gráficos vs. velocidad en módem 14.4k.
- [ ] **Economía por Tráfico y Suscripciones**: Ingresos recurrentes por visitas frente a costes de alojamiento y caída de servidores.

## Fase 3 · Crecimiento a Oficina, Equipo y Offline Móvil (Largo Plazo)

- [ ] **Mudanza del Garaje a Oficina Independiente**: Nuevo mapa pixel art en Rust WASM con múltiples escritorios.
- [ ] **Contratación de Especialistas**: Asignar programadores, artistas y diseñadores con barras individuales de energía y estadísticas propias.
- [ ] **Soporte PWA Offline / Empaquetado Móvil**: Caché de binarios `.wasm` mediante Service Worker para juego sin conexión desde el teléfono.
