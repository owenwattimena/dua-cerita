import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

// Tayang di https://owenwattimena.github.io/dua-cerita/
export default defineConfig({
  base: '/dua-cerita/',
  plugins: [svelte()],
})
