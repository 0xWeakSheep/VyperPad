import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { project } from '../server/project.mjs'
test(
  'local HTTP service serves the built app and rejects cross-origin writes',
  { timeout: 15000 },
  async (t) => {
    const socket = createServer().listen(0, '127.0.0.1')
    await once(socket, 'listening')
    const port = socket.address().port
    socket.close()
    const dir = mkdtempSync(join(tmpdir(), project.name + '-api'))
    const proc = spawn(process.execPath, ['server/index.mjs'], {
      env: { ...process.env, PORT: String(port), DATA_DIR: dir },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    t.after(async () => {
      if (proc.exitCode === null) {
        const exit = once(proc, 'exit')
        proc.kill()
        await exit
      }
      rmSync(dir, { recursive: true, force: true })
    })
    await Promise.race([
      once(proc.stdout, 'data'),
      once(proc, 'exit').then(() => {
        if (proc.exitCode) throw Error('Server failed')
      }),
    ])
    const url = 'http://127.0.0.1:' + port
    const html = await (await fetch(url)).text()
    assert.match(html, new RegExp(project.name))
    assert.match(html, /<html lang="en">/)
    // The landing page and the Chinese walkthrough must work offline, including seeking.
    for (const [file, type] of Object.entries({
      'scene.webp': 'image/webp',
      'blue.webp': 'image/webp',
      'green.webp': 'image/webp',
      'display.woff2': 'font/woff2',
      'latin.woff2': 'font/woff2',
      'mark.svg': 'image/svg+xml',
    })) {
      const asset = await fetch(url + '/' + file)
      assert.equal(asset.status, 200)
      assert.equal(asset.headers.get('content-type'), type)
      assert.ok((await asset.arrayBuffer()).byteLength > 0)
    }
    const clip = await fetch(url + '/demo.mp4', { headers: { Range: 'bytes=0-15' } })
    assert.equal(clip.status, 206)
    assert.equal(clip.headers.get('content-type'), 'video/mp4')
    assert.equal((await clip.arrayBuffer()).byteLength, 16)
    assert.equal(
      (await fetch(url + '/demo.mp4', { headers: { Range: 'bytes=50-10' } })).status,
      416,
    )
    const post = (action, origin = url) =>
      fetch(url + '/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: origin },
        body: JSON.stringify({ actor: 0, action, args: [] }),
      })
    const state = await (await post('state')).json()
    assert.equal(state.accounts.length, 3)
    assert.match(state.address, /^0x[0-9a-fA-F]{40}$/)
    assert.equal((await post(Object.keys(project.actions)[0], 'https://other.invalid')).status, 403)
    assert.equal((await post('unlisted')).status, 400)
    assert.equal((await fetch(url + '/.local/snapshot.json')).status, 404)
  },
)
