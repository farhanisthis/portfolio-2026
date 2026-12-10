import { Server } from 'node:net'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [checkout, publicPort = '5174', upstreamPort = '10400'] = process.argv.slice(2)
if (!checkout || ![publicPort, upstreamPort].every(value => /^\d+$/.test(value) && +value > 0 && +value <= 65535) || publicPort === upstreamPort) {
  throw new Error('Usage: node portfolio-preview/smartcollege-gateway.mjs <SmartCollege checkout> [Vite port] [gateway port]')
}
process.env.PORTFOLIO_PORT = publicPort
process.env.PORTFOLIO_ORIGIN = `http://localhost:${publicPort}`

// Preserve the gateway's exact HTTP Origin check while binding the upstream on a separate loopback port.
const listen = Server.prototype.listen
Server.prototype.listen = function (port, host, ...args) {
  return listen.call(this, port === +publicPort && host === '127.0.0.1' ? +upstreamPort : port, host, ...args)
}
try {
  await import(pathToFileURL(resolve(checkout, 'server/demo/portfolio.mjs')).href)
} finally {
  Server.prototype.listen = listen
}
