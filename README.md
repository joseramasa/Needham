# Geometría Visual

> Un drama matemático en cinco actos — recreación interactiva del libro de
> **Tristan Needham**, *Visual Differential Geometry and Forms* (Princeton UP, 2021).

El libro de Needham devuelve la *geometría* a la geometría diferencial: en lugar de manipular
símbolos, se **ven** las ideas. Este proyecto las pone en movimiento — arrastras, deslizas y la
intuición aparece sola.

## Estado

**Los cinco actos del libro**, cada uno con varias visualizaciones interactivas:

- ✅ **Acto I — La naturaleza del espacio**: círculo intrínseco · triángulo esférico (Girard)
- ✅ **Acto II — La métrica**: disco de Poincaré · estereográfica · pseudoesfera · Möbius · semiplano
- ✅ **Acto III — Curvatura**: curvaturas principales · Theorema Egregium · mapa de Gauss · toro de Gauss–Bonnet · bola peluda (Poincaré–Hopf) · operador de forma · Clairaut · Umlaufsatz
- ✅ **Acto IV — Transporte paralelo**: transporte en la esfera · cono que se despliega · desviación geodésica · derivada covariante · relatividad general · corchete de Lie
- ✅ **Acto V — Formas**: 1-formas como láminas · producto cuña · operador de Hodge · campo vórtice (De Rham) · tensor métrico · marco de Cartan

**Tres actos puente, más allá del libro** (claramente etiquetados como extensión):

- ✅ **Acto VI — De la geometría a la cuántica**: esfera de Bloch · fase de Berry · truco del cinturón · fibración de Hopf · precesión/Rabi · entrelazamiento · trenzas/aniones
- ✅ **Acto VII — Grupos de Lie**: mapa exponencial · boost de Lorentz · esfera celeste
- ✅ **Acto VIII — Fibrados y gauge**: SO(3) como variedad · cilindro vs Möbius · Aharonov–Bohm

Más un **glosario** de ~100 términos (8 categorías, con buscador y filtro). **~40 visualizaciones
interactivas** en total.

Las visualizaciones son matemáticamente exactas cuando hay fórmula cerrada (p. ej., el transporte
paralelo es la rotación sobre el eje de cada círculo máximo; el doblado del *Theorema Egregium* es una
isometría exacta) y numéricas declaradas cuando hace falta integrar (geodésica del embudo de Flamm,
etc.). Las animaciones respetan `prefers-reduced-motion`.

## Tecnología

- [Astro 5](https://astro.build/) — sitio estático
- [Svelte 5](https://svelte.dev/) — islas interactivas (runes)
- [Three.js](https://threejs.org/) — geometría 3D sobre superficies
- [KaTeX](https://katex.org/) — ecuaciones renderizadas en build

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:4321/Needham/
npm run build    # genera dist/
npm run preview  # sirve dist/
```

> Nota: el primer `npm install` puede dejar pendientes los *install scripts* de `esbuild`/`sharp`.
> Si el build falla por esbuild, ejecuta `npm approve-scripts esbuild sharp && npm rebuild esbuild sharp`.

## Despliegue

Se publica en GitHub Pages automáticamente al hacer *push* a `main` (ver
`.github/workflows/deploy.yml`). La ruta base está fijada a `/Needham` en `astro.config.mjs`; si
renombras el repositorio o usas un dominio propio, ajusta `base` allí.

## Estructura

```
src/
  layouts/Base.astro              layout + tema "teatro" + KaTeX
  components/
    Math.astro                    LaTeX → KaTeX en build
    viz/TransporteEsfera.svelte   visualización Three.js del transporte paralelo
  pages/
    index.astro                   portada de los cinco actos
    actos/transporte-paralelo.astro   Acto IV
  data/actos.ts                   índice de los actos
```

## Créditos y licencia

Las ideas, el texto original y la estructura en cinco actos son de **Tristan Needham**. Este es un
proyecto educativo, sin ánimo de lucro, que recrea sus intuiciones geométricas de forma animada. No
reproduce el texto del libro ni sustituye su lectura — al contrario, invita a ella.
