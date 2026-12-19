import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { startChain } from '../server/chain.mjs'
import { project } from '../server/project.mjs'
export async function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), project.name))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const c = await startChain(dir)
  t.after(c.stop)
  const call = (fn, a, ...args) => project.actions[fn](c, a, ...args)
  return { ...c, call }
}
