import path from 'node:path'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const here = path.dirname(fileURLToPath(import.meta.url))

// The commit this build serves, shown small at the bottom of every screen.
function commit() {
  const fromHost = process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA
  if (fromHost) return fromHost.slice(0, 7)
  try { return execSync('git rev-parse --short HEAD', { cwd: here }).toString().trim() } catch { return 'local' }
}

// https://vite.dev/config/
export default defineConfig({
  // Relative base: the same build works on Vercel (/) and on GitHub Pages (/MOMCHIM/)
  base: './',
  logLevel: 'error',
  define: {
    __BUILD_ID__: JSON.stringify(`${commit()} · ${new Date().toISOString().slice(0, 10)}`),
  },
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(here, 'src') },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: { react: ['react', 'react-dom', 'react-router-dom'], data: ['@supabase/supabase-js', '@tanstack/react-query'] },
      },
    },
  },
});
