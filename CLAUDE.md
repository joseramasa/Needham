# Geometría Visual — notas para agentes

Recreación interactiva de *Visual Differential Geometry and Forms* (Needham, 2021), en español.
Sitio Astro estático desplegado en GitHub Pages: https://joseramasa.github.io/Needham/

## Stack
Astro 5 + Svelte 5 (runes) + Three.js + KaTeX. Deploy automático a Pages al hacer push a `main`
(`.github/workflows/deploy.yml`). `base: '/Needham'` en `astro.config.mjs`.

## Estructura
- `src/pages/index.astro` portada · `src/pages/prologo.astro` · `src/pages/glosario.astro`
- `src/pages/actos/*.astro` — los actos (I–V del libro; VI–VIII puente "más allá del libro")
- `src/components/viz/*.svelte` — ~40 visualizaciones interactivas
- `src/components/Math.astro` (KaTeX), `G.astro` (enlace inline al glosario)
- `src/data/actos.ts` (índice; campo `extra:true` = acto puente), `src/data/glosario.ts` (100 términos)
- `src/lib/motion.ts` — helper `autoMotion()` para `prefers-reduced-motion`

## Reglas que SÍ o SÍ hay que respetar (errores ya cometidos)

1. **KaTeX en `.astro`: usar `tex={String.raw\`...\`}`, NUNCA `tex="\..."` con comillas.**
   Astro compila el atributo a literal JS y se come las barras invertidas (`\r`,`\t`...). En
   `glosario.ts` las fórmulas también usan `String.raw`.
2. **Svelte 5: `$effect` NO puede ir dentro de `onMount`** (peta en runtime, el build no lo detecta).
   Patrón para Three.js: `let fn; onMount(()=>{...; fn=...; return ()=>cleanup}); $effect(()=>fn?.())`.
3. **Three.js**: `import { OrbitControls } from 'three/addons/controls/OrbitControls.js'`. Renderer
   `{antialias:true, alpha:true}`, `setPixelRatio(Math.min(devicePixelRatio,2))`. Limpieza completa
   en el return de `onMount` (cancelAnimationFrame, removeEventListener, controls.dispose,
   renderer.dispose, renderer.domElement.remove).
4. **Animación automática**: el booleano que la arranca se inicializa con `$state(autoMotion())`
   (de `../../lib/motion`), para respetar `prefers-reduced-motion`.
5. **Patrón visual de las viz**: copiar las clases `.viz/.canvas|.board/.readout/.metric(.hl)/
   .controls/.caption` de un componente existente (TransporteEsfera 3D, DiscoPoincare/UnaForma SVG).
   Paleta de variables CSS en `global.css`: `--geo` (#5fb6d6 azul), `--vec` (#ff7a59 naranja),
   `--brass`, `--curtain`, etc. Dentro de un `.svelte` NO se usa el componente Math (es de Astro):
   las fórmulas del caption van como texto/Unicode.
6. **Glosario**: slug = `termino.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')
   .replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'')`. Los `<G slug="...">` deben apuntar a un
   término existente. Las entradas se agrupan por la categoría `cat`.
7. El PDF del libro está en `.gitignore` (copyright); es un alias de macOS a OneDrive.

## Build y verificación
- `npm run build`. Si falla por esbuild/sharp tras un `npm install` nuevo:
  `npm approve-scripts esbuild sharp && npm rebuild esbuild sharp`.
- Barrido de coherencia útil: 0 `katex-error` en `dist/**/index.html`, 0 enlaces de glosario rotos
  (cruzar `glosario#<slug>` usados vs `id="<slug>"` de la página del glosario).

## Cómo escalar el trabajo (lección)
Para añadir varias viz a la vez: **un agente por archivo de artículo** (cada uno dueño de su `.astro`
y de viz con nombres únicos), y centralizar las entradas de `glosario.ts` en el orquestador, para que
no haya conflictos de edición. Los agentes NO deben correr `npm run build` en paralelo (compiten por
`dist/`).

Ver `ROADMAP.md` para las ideas de ampliación.
