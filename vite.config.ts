import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // SPA fallback: all routes return index.html (fixes /gasto/:id reload in CodeSandbox)
    historyApiFallback: true,
  },
})
