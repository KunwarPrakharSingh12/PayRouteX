import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath } from 'node:url'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      // Same-origin /api requests are proxied to the Spring Boot backend in dev.
      proxy: env.VITE_API_BASE_URL ? undefined : { '/api': { target: 'http://localhost:8080', changeOrigin: true } },
    },
  }
})
