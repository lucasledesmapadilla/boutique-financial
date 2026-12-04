import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // GitHub Pages publica el sitio bajo el nombre del repositorio.
  base: '/boutique-financial/',
  plugins: [react(), tailwindcss()],
})
