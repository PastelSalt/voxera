import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { linkTags } from './scripts/link-tags.mjs'
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // A hosted build without the API address would call its own origin and fail only when used.
  if (process.env.VERCEL && !env.VITE_API_BASE_URL) throw new Error('Set VITE_API_BASE_URL for this Vercel environment.')
  return {
    // og:url needs the public address; set VITE_SITE_URL once there is one.
    plugins: [react(), { name: 'link-tags', transformIndexHtml: () => linkTags(env.VITE_SITE_URL) }],
    server: {
      port: 5173,
      proxy: { '/api': { target: env.VOXERA_DEV_API_TARGET || 'http://127.0.0.1:8000', changeOrigin: true } },
    },
  }
})
