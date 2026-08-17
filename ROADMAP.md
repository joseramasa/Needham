# Mapa de ampliaciones

Ideas de expansión para *Geometría Visual*, ordenadas por valor real. No es una lista de tareas
comprometidas: es el mapa para cuando se quiera tirar de un hilo. El proyecto está en un punto de
cierre coherente (8 actos, ~40 visualizaciones, glosario de 100 términos).

## 1. Contenido que *converge* el hilo (no es sprawl)

- **Chern–Weil / clases características** — la guinda conceptual. ∫(curvatura) = invariante
  topológico; unifica literalmente Gauss–Bonnet (Actos III/IV) con la curvatura gauge (Acto VIII).
  Números de Chern, Euler, Pontryagin. Sería el verdadero telón, no un acto más.
- **Yang–Mills no abeliano** — `F = dA + A∧A` con `A∧A ≠ 0` (SU(2), SU(3)); el Modelo Estándar.
- **Relatividad general en serio** — órbitas y deflexión de la luz en Schwarzschild (cuantitativo),
  diagramas de Penrose, agujeros negros, FLRW.
- **Twistores** (Penrose) — puente espinor↔espaciotiempo. Difícil de visualizar bien.

## 2. Ramas nuevas (en realidad, otro proyecto)

- **Análisis Complejo Visual** — el otro libro de Needham. Proyecto hermano enorme.
- Mecánica simpléctica / espacio de fases, teoría de nudos, teoría de representaciones.

## 3. Producto — convertir la galería en un curso

Hecho (2026-08), en **Beyond Needham** (`/beyond`):
- Ruta guiada (prev/siguiente) en prólogo + 8 actos + hub.
- Ejercicios predice-y-revela en los actos VI–VIII (ES/EN).
- Hub bilingüe (`/beyond` y `/en/beyond`). Los artículos I–VIII siguen en español.

Pendiente:
- **Enlaces profundos**: parámetros de una viz en la URL.
- **Buscador global** y descripciones accesibles de cada animación.
- i18n de los ocho artículos (no del hub).

## 4. Deuda técnica

Hecho (2026-08):
- Chrome de viz en `global.css` + `<Viz>` opcional. Cada `.svelte` solo guarda estilos únicos.
- Fórmulas exactas en `src/lib/geom.ts` con `npm test` (vitest).

Pendiente:
- **Content collections / MDX** para los artículos — reescritura grande, no es deuda urgente.
- **Screenshots de regresión** — otro stack (Playwright); no vale la pena hasta que el chrome se mueva otra vez.

## Recomendaciones

- **Guinda conceptual + parar**: un único acto de **Chern–Weil** que ate todo lo construido.
- **Que esto lo use gente**: nada de mates nuevas → **ruta guiada + ejercicios + inglés**.
- **Meta-jugada**: `fotonica`, `Needham` y `spinors` comparten stack (Astro + Svelte + KaTeX +
  Three.js). La ampliación más ambiciosa es **extraer un motor común** —una plantilla de "libro
  visual interactivo"— y que los tres sean instancias. Dejar de construir libros y construir la
  *fábrica* de libros.
