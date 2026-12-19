import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Spawn the platform binary directly. Windows npm shims are .cmd files, not executables.
export function localAnvil(platform = process.platform, arch = process.arch) {
  const cpu = arch === 'x64' ? 'amd64' : arch
  const file = platform === 'win32' ? 'anvil.exe' : 'anvil'
  return fileURLToPath(
    new URL(`../node_modules/@foundry-rs/anvil-${platform}-${cpu}/bin/${file}`, import.meta.url),
  )
}

export function anvilCommand() {
  const bin = localAnvil()
  return existsSync(bin) ? bin : 'anvil'
}
