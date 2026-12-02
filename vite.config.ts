import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react(), {
    name: 'creative-motion-lab',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        if ('url' in request && typeof request.url === 'string') {
          const [path, query] = request.url.split('?')
          if (path === '/lab' || path === '/lab/') {
            request.url = query ? `/lab/index.html?${query}` : '/lab/index.html'
          }
        }
        next()
      })
    },
  }],
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
  },
})
