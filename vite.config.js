import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import { defineConfig } from 'vite'

export default defineConfig({
  base: process.env.GITHUB_ACTIONS === 'true' ? '/landing-page-caina/' : '/',
  plugins: [vue(), vuetify({ autoImport: true })],
})
