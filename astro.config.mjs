// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

// Para GitHub Pages: el sitio se sirve bajo /Needham/.
// Si renombras el repo, ajusta `base` (o ponlo a '/' para dominio propio).
export default defineConfig({
  site: 'https://joseramasa.github.io',
  base: '/Needham',
  integrations: [svelte()],
});
