import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    // The OCR library (ticket 17) asks for the full onnxruntime-web, which
    // needs a 29 MB engine. The "wasm" version needs only 15 MB and does
    // everything we use. The ^ and $ mean: only this exact name.
    alias: [{ find: /^onnxruntime-web$/, replacement: 'onnxruntime-web/wasm' }],
  },
  // The OCR runs in a Web Worker that loads parts of itself when needed
  worker: { format: 'es' },
})
