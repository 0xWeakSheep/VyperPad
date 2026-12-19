import { createServer } from 'node:http'
import fs from 'node:fs'
import { formatEther } from 'viem'
import { startChain } from './chain.mjs'
import { project } from './project.mjs'
const port = Number(process.env.PORT || project.port)
const chain = await startChain(process.env.DATA_DIR || '.local')
let queue = Promise.resolve()
const files = {
  '/scene.webp': ['scene.webp', 'image/webp'],
  '/bloom.webp': ['bloom.webp', 'image/webp'],
  '/return.webp': ['return.webp', 'image/webp'],
  '/display.woff2': ['display.woff2', 'font/woff2'],
  '/latin.woff2': ['latin.woff2', 'font/woff2'],
  '/mark.svg': ['mark.svg', 'image/svg+xml'],
  '/': ['index.html', 'text/html'],
  '/app.js': ['app.js', 'text/javascript'],
  '/app.css': ['app.css', 'text/css'],
}
async function state(actor) {
  const { accounts, read, client, address, now } = chain
  const user = accounts[actor]
  const [count, balance, block] = await Promise.all([
    read('count'),
    client.getBalance({ address: user }),
    client.getBlockNumber(),
  ])
  const rows = await Promise.all(
    Array.from({ length: Number(count) }, async (_, idx) => {
      const id = Number(count) - idx
      const row = await read(project.table, id)
      return { id, ...row, ...(await project.detail(chain, id, row, user)) }
    }),
  )
  return { rows, accounts, actor, balance: formatEther(balance), block, address, now: now() }
}
export const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; connect-src 'self' https://api.drand.sh; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  )
  const host = req.headers.host
  if (
    !['127.0.0.1:' + port, 'localhost:' + port].includes(host) ||
    (req.headers.origin && req.headers.origin !== 'http://' + host)
  ) {
    res.writeHead(403).end()
    return
  }
  const path = req.url.split('?')[0]
  if (path === '/demo.mp4' && (req.method === 'GET' || req.method === 'HEAD')) {
    const file = 'docs/demo.mp4'
    const size = fs.statSync(file).size
    const range = req.headers.range
    let start = 0,
      end = size - 1
    res.setHeader('Accept-Ranges', 'bytes')
    if (range) {
      const parts = /^bytes=(\d*)-(\d*)$/.exec(range)
      if (!parts || (!parts[1] && !parts[2]))
        return res.writeHead(416, { 'Content-Range': 'bytes */' + size }).end()
      start = parts[1] ? Number(parts[1]) : Math.max(0, size - Number(parts[2]))
      if (parts[1] && parts[2]) end = Math.min(end, Number(parts[2]))
      if (start > end) return res.writeHead(416, { 'Content-Range': 'bytes */' + size }).end()
      res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
    }
    res.writeHead(range ? 206 : 200, {
      'Content-Type': 'video/mp4',
      'Content-Length': end - start + 1,
    })
    if (req.method === 'HEAD') return res.end()
    const clip = fs.createReadStream(file, { start, end })
    res.on('close', () => clip.destroy())
    clip.on('error', () => res.destroy())
    clip.pipe(res)
    return
  }
  if (req.method === 'GET' && Object.hasOwn(files, path)) {
    const [file, type] = files[path]
    res
      .writeHead(200, {
        'Content-Type': type.startsWith('text/') ? type + '; charset=utf-8' : type,
      })
      .end(fs.readFileSync('dist/' + file))
    return
  }
  if (
    req.method !== 'POST' ||
    path !== '/api' ||
    req.headers['content-type'] !== 'application/json'
  ) {
    res.writeHead(404).end()
    return
  }
  res.setHeader('Content-Type', 'application/json')
  try {
    let body = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      body += chunk
      if (body.length > 20000) throw Error('size')
    }
    const { actor, action, args } = JSON.parse(body)
    if (!Number.isInteger(actor) || !chain.accounts[actor] || !Array.isArray(args))
      throw Error('actor')
    const pending = queue.then(async () => {
      if (action === 'state') return state(actor)
      if (!Object.hasOwn(project.actions, action)) throw Error('action')
      return project.actions[action](chain, actor, ...args)
    })
    queue = pending.catch(() => {})
    res.end(JSON.stringify(await pending, (_, v) => (typeof v === 'bigint' ? v.toString() : v)))
  } catch (e) {
    if (process.env.DEBUG) console.error(e.shortMessage || e.message)
    res
      .writeHead(400)
      .end(JSON.stringify({ error: '操作未通过，请检查参数、账户、余额和当前阶段，再刷新重试。' }))
  }
})
server.listen(port, '127.0.0.1', () => console.log(project.name + '  http://127.0.0.1:' + port))
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () =>
    server.close(() => {
      chain.stop()
      process.exit(0)
    }),
  )
