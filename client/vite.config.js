import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // A hosted build without the API address would call its own origin and fail only when used.
  if (process.env.VERCEL && !env.VITE_API_BASE_URL) throw new Error('Set VITE_API_BASE_URL for this Vercel environment.')
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: { '/api': { target: env.VOXERA_DEV_API_TARGET || 'http://127.0.0.1:8000', changeOrigin: true } },
    },
  }
})
