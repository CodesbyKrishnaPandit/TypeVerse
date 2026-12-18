import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // The GitHub Pages workflow sets VITE_BASE_PATH to "/<repo-name>/" so assets resolve
  // under the project sub-path. Local dev/build/preview stay at the site root.
  base: process.env.VITE_BASE_PATH ?? '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    open: false,
  },
})
