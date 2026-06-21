# Geometría Visual

> Un drama matemático en cinco actos — recreación interactiva del libro de
> **Tristan Needham**, *Visual Differential Geometry and Forms* (Princeton UP, 2021).

El libro de Needham devuelve la *geometría* a la geometría diferencial: en lugar de manipular
símbolos, se **ven** las ideas. Este proyecto las pone en movimiento — arrastras, deslizas y la
intuición aparece sola.

## Estado

Proyecto en construcción, empezando por un *vertical slice* completo:

- ✅ **Acto IV — Transporte paralelo** (holonomía, transporte en la esfera, Gauss–Bonnet local)
- ⏳ Actos I, II, III y V — próximamente

La visualización estrella muestra el transporte paralelo de un vector por un triángulo geodésico
sobre la esfera, con la regla de oro **holonomía = área encerrada** comprobable en vivo. El
transporte es *exacto* (rotación sobre el eje de cada círculo máximo), sin aproximaciones.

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
