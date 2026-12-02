import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import svgr from 'vite-plugin-svgr'

import packageJson from '../package.json' with { type: 'json' }

const __dirname = import.meta.dirname

export default defineConfig(({ mode }) => ({
  base: loadEnv(mode, process.cwd(), '').BASE_PATH ?? '/',
  build: {
    outDir: resolve(import.meta.dirname, '../.gh-pages'),
    rollupOptions: {
      treeshake: true,
    },
    target: 'esnext',
  },
  define: {
    'import.meta.env.VERSION': JSON.stringify(packageJson.version),
  },
  plugins: [
    tailwind(),
    react({
      exclude: [/\/node_modules\//, resolve(__dirname, '../src/**')],
    }),
    svgr(),
  ],
  resolve: {
    alias: {
      etudes: resolve(__dirname, '../src/index.ts'),
    },
  },
  root: __dirname,
}))
