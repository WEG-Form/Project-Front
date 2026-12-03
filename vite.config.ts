import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwind()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api/cad': 'http://127.0.0.1:' + (process.env.FORM_API_PORT ?? '18080'),
      '/api/v1': 'http://127.0.0.1:' + (process.env.FORM_API_PORT ?? '18080'),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts?(x)'],
    environment: 'jsdom',
    setupFiles: ['./tests/unit/setup.ts'],
  },
})
