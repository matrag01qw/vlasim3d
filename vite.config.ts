import { defineConfig } from 'vite';

// Aplikace běží na GitHub Pages pod podadresářem repozitáře:
// https://matrag01qw.github.io/vlasim3d/
// Cesty k datům v public/ proto skládat přes import.meta.env.BASE_URL.
export default defineConfig({
  base: '/vlasim3d/',
});
