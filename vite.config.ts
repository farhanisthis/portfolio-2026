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
          if (path === '/liquid' || path === '/liquid/') {
            request.url = query ? `/lab/liquid/index.html?${query}` : '/lab/liquid/index.html'
          }
          if (path === '/water-lab' || path === '/water-lab/') {
            request.url = query ? `/lab/water/index.html?${query}` : '/lab/water/index.html'
          }
        }
        next()
      })
    },
  }],
  build: {
    rolldownOptions: {
      input: {
        portfolio: 'index.html',
        portfolioPreview: 'portfolio-preview/index.html',
        classicPortfolio: 'classic/index.html',
        interactionLab: 'interaction-lab/index.html',
      },
    },
  },
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
  },
})
