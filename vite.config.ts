import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Dev serves at root ('/'); the production build is based at '/lumen/' to match
// the GitHub Pages project URL (https://lyonecho.github.io/lumen/).
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/lumen/' : '/',
  plugins: [react()],
  server: { port: 5193, host: true },
  build: { target: 'es2020' },
}))
