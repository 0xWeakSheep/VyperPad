import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { anvilCommand, localAnvil } from './anvil.mjs'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const windows = process.platform === 'win32'
const stamp = 'node_modules/.demo-install'
const read = (path) => readFileSync(path, 'utf8')

function prepare() {
  if (Number(process.versions.node.split('.')[0]) < 22) throw Error('需要 Node.js 22 或更高版本。')
  const lock = read('package-lock.json')
  const fingerprint = createHash('sha256')
    .update(lock + process.platform + process.arch + process.versions.modules)
    .digest('hex')
  const dependencies = Object.keys(JSON.parse(lock).packages[''].dependencies)
  const ready = existsSync(stamp) && read(stamp) === fingerprint &&
    dependencies.every((dep) => existsSync('node_modules/' + dep + '/package.json'))
  if (!ready || (!existsSync(localAnvil()) && !hasAnvil())) {
    console.log('正在准备项目依赖和本地链，首次下载需要联网…')
    const args = ['ci', '--prefer-offline', '--include=optional', '--no-fund', '--no-audit']
    const result = windows
      ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/c', 'npm.cmd', ...args], { stdio: 'inherit' })
      : spawnSync('npm', args, { stdio: 'inherit' })
    if (result.error || result.status !== 0) throw Error('依赖安装失败，请检查网络及 npm 设置后重试。')
  }
  if (!hasAnvil()) throw Error('Anvil 不可用。请检查网络并重新启动，或安装 Foundry。')
  if (!ready) writeFileSync(stamp, fingerprint)
}

function hasAnvil() {
  return spawnSync(anvilCommand(), ['--version'], { stdio: 'ignore', timeout: 12000 }).status === 0
}

function openPage(url) {
  if (process.env.DEMO_OPEN === '0') return
  const command = windows ? 'rundll32.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open'
  const args = windows ? ['url.dll,FileProtocolHandler', url] : [url]
  const browser = spawn(command, args, { stdio: 'ignore', windowsHide: true })
  browser.on('error', () => console.log('请在浏览器打开 ' + url))
  browser.unref()
}

async function launch() {
  prepare()
  const { project } = await import('../server/project.mjs')
  const port = Number(process.env.PORT || project.port)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('端口号无效。')
  const url = 'http://127.0.0.1:' + port
  let running
  try {
    running = await fetch(url, { signal: AbortSignal.timeout(1500), redirect: 'manual' })
  } catch (error) {
    if (error.cause?.code !== 'ECONNREFUSED') throw Error('请检查本机端口 ' + port + ' 是否可用。')
  }
  if (running) {
    if (!running.ok || !(await running.text()).includes('<title>' + project.name + ' · Vyper</title>')) {
      throw Error('端口 ' + port + ' 已被其他程序占用，请设置 PORT 后重试。')
    }
    console.log(project.name + ' 已在运行，复用 ' + url)
    openPage(url)
    return
  }
  console.log('正在构建 ' + project.name + ' 并启动本地开发链…')
  await import('./build.mjs')
  const { server } = await import('../server/index.mjs')
  if (!server.listening) await once(server, 'listening')
  console.log('请保持窗口开启。按 Ctrl+C 停止服务。')
  openPage(url)
}

launch().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
