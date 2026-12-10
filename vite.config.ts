import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode, command, isPreview }) => {
  const collegePort = loadEnv(mode, '.', 'SMARTCOLLEGE_').SMARTCOLLEGE_GATEWAY_PORT ||
    (command === 'serve' && !isPreview ? '10428' : '')
  const collegeProxy = collegePort && /^\d+$/.test(collegePort) ? `http://127.0.0.1:${collegePort}` : undefined
  return {
    plugins: [react(), {
      name: 'creative-motion-lab',
      apply: 'serve',
      configureServer(server) {
        server.middlewares.use((request, _response, next) => {
          if ('url' in request && typeof request.url === 'string') {
            const [path, query] = request.url.split('?')
            const params = new URLSearchParams(query)
            if (collegeProxy && (path === '/' && (params.get('embed') === '1' || params.get('smartcollege') === '1' || params.has('view'))
              || path === '/admin' || path === '/login')) {
              request.url = `/__sc${request.url}`
            }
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
      proxy: collegeProxy ? {
        '/__sc/': { target: collegeProxy, rewrite: path => path.slice('/__sc'.length) },
        '/api/': collegeProxy,
        '/assets/': collegeProxy,
        '/socket.io/': { target: collegeProxy, ws: true },
      } : undefined,
    },
  }
})
