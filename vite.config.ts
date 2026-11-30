import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `--mode demo` arma un solo index.html (todo en línea) para cifrarlo con contraseña.
export default defineConfig(({ mode }) => ({
  plugins: mode === 'demo' ? [react(), viteSingleFile()] : [react()],
  server: { port: 5178 },
  build: mode === 'demo' ? { outDir: 'dist-demo' } : {},
}))
