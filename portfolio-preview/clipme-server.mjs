import { randomBytes, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const checkout = process.argv[2]
if (!checkout) throw new Error('Pass the path to a local ClipMe checkout.')
const { storage } = await import(pathToFileURL(resolve(checkout, 'server/storage.ts')).href)
const sessions = new Map()
const lifetime = 15 * 60 * 1000
const sampleName = 'clipme-sample.txt'
const prefix = '/api/portfolio-demo/clipme'
const port = 4318
let pendingRooms = 0

function expire() {
  for (const [key, room] of sessions) {
    if (room.expiresAt > Date.now()) continue
    sessions.delete(key)
    void storage.deleteRoom(room.tag)
  }
}

setInterval(expire, 30_000).unref()

async function readBody(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > 4_096) return null
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  catch { return null }
}

async function createRoom() {
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      return await storage.createRoom({
        tag: randomBytes(2).toString('hex').toUpperCase(),
        expiresAt: new Date(Date.now() + lifetime),
        maxUsers: 2,
      })
    } catch (error) {
      if (error.status !== 409) throw error
    }
  }
  throw new Error('Could not allocate a room.')
}

createServer(async (request, response) => {
  const send = (status, value) => {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    response.end(JSON.stringify(value))
  }
  const path = request.url
  const method = request.method
  if (!path?.startsWith(prefix)) return send(404, {})
  if (request.headers['x-portfolio-demo'] !== 'local-preview') return send(403, {})
  const key = request.headers['x-demo-session']
  const room = sessions.get(key)
  try {
    if (path === prefix && method === 'POST') {
      expire()
      if (sessions.size + pendingRooms >= 40) return send(503, {})
      pendingRooms++
      try {
        const token = randomUUID()
        sessions.set(token, await createRoom())
        return send(201, { token })
      } finally {
        pendingRooms--
      }
    }
    if (!room || room.expiresAt <= Date.now()) return send(410, {})
    if (path === prefix && method === 'DELETE') {
      sessions.delete(key)
      await storage.deleteRoom(room.tag)
      return send(200, {})
    }
    if (path === prefix + '/text' && method === 'POST') {
      const body = await readBody(request)
      if (typeof body?.text !== 'string' || !body.text.trim() || body.text.length > 300) return send(400, {})
      if (!sessions.has(key) || room.expiresAt <= Date.now()) return send(410, {})
      await storage.createOrUpdateClipboard({ tag: room.tag, content: body.text })
      return send(200, {})
    }
    if (path === prefix + '/text' && method === 'GET') {
      const received = await storage.getClipboard(room.tag)
      return send(200, { text: received?.content ?? '' })
    }
    if (path === prefix + '/file' && method === 'POST') {
      const previous = await storage.getFiles(room.tag)
      for (const file of previous) await storage.deleteFileById(room.tag, file.id)
      const buffer = Buffer.from('This sample file was shared through the ClipMe portfolio demo.\n')
      const file = await storage.storeFile(room.tag, {
        originalname: sampleName,
        mimetype: 'text/plain',
        size: buffer.length,
        buffer,
      })
      return send(200, { id: file.id, name: file.originalName, bytes: file.size })
    }
    if (path?.startsWith(prefix + '/file/') && method === 'GET') {
      const id = path.slice((prefix + '/file/').length)
      const file = (await storage.getFiles(room.tag)).find(item => item.id === id)
      if (!file) return send(404, {})
      response.writeHead(200, {
        'Content-Type': 'text/plain',
        'Content-Disposition': `attachment; filename="${sampleName}"`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      return response.end(file.buffer)
    }
    send(404, {})
  } catch {
    send(503, {})
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`ClipMe storage demo listening on 127.0.0.1:${port}`)
})
