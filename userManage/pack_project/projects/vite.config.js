import { defineConfig } from 'vite'
import { createVuePlugin } from 'vite-plugin-vue2'

export default defineConfig({
  plugins: [createVuePlugin()],
  resolve: {
    alias: {
      '@': '/src'
    }
  },
  server: {
    port: 5000,
    host: '0.0.0.0'
  }
})
