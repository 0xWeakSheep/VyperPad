import { anvilCommand } from '../scripts/anvil.mjs'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import { createPublicClient, createWalletClient, http, getAddress } from 'viem'
import { foundry } from 'viem/chains'
import { project } from './project.mjs'

export const artifact = (name) => JSON.parse(fs.readFileSync('artifacts/' + name + '.json'))
export async function startChain(dir) {
  // Use an OS-assigned RPC port. Never attach to an existing wallet or public RPC.
  const proc = spawn(
    anvilCommand(),
    ['--port', '0', '--host', '127.0.0.1', '--no-cors', '--hardfork', 'cancun'],
    { stdio: ['ignore', 'pipe', 'inherit'] },
  )
  const stop = () => proc.kill()
  process.once('exit', stop)
  try {
    const port = await new Promise((resolve, reject) => {
      let output = ''
      const timeout = setTimeout(() => reject(Error('Anvil startup timed out')), 10000)
      proc.on('error', reject)
      proc.on('exit', () => reject(Error('Anvil stopped')))
      proc.stdout.on('data', (chunk) => {
        output = (output + chunk).slice(-8000)
        const match = output.match(/Listening on 127\.0\.0\.1:(\d+)/)
        if (match) {
          clearTimeout(timeout)
          resolve(match[1])
        }
      })
    })
    const config = {
      chain: foundry,
      transport: http('http://127.0.0.1:' + port, { retryCount: 0, batch: true }),
      cacheTime: 0,
      pollingInterval: 60,
    }
    const client = createPublicClient(config),
      wallet = createWalletClient(config)
    const accounts = (await wallet.getAddresses()).slice(0, 3).map((x) => getAddress(x))
    const rpc = (method, ...params) => client.request({ method, params })
    const receipt = async (hash) => {
      const res = await client.waitForTransactionReceipt({ hash, timeout: 8000 })
      if (res.status !== 'success') throw Error('reverted')
      return res
    }
    const deploy = async (name, args = []) =>
      (
        await receipt(
          await wallet.deployContract({ ...artifact(name), account: accounts[0], args }),
        )
      ).contractAddress
    const { abi } = artifact(project.name)
    const file = dir + '/snapshot.json'
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
    let address,
      offset = 0
    const save = async () => {
      const state = await rpc('anvil_dumpState')
      fs.writeFileSync(file + '.tmp', JSON.stringify({ state, address, offset }), { mode: 0o600 })
      fs.renameSync(file + '.tmp', file)
    }
    if (fs.existsSync(file)) {
      const old = JSON.parse(fs.readFileSync(file))
      if (!(await rpc('anvil_loadState', old.state))) throw Error('Cannot restore chain')
      address = old.address
      offset = old.offset
    } else {
      address = await deploy(project.name, project.template ? [await deploy(project.template)] : [])
      await save()
    }
    const now = () => Math.floor(Date.now() / 1000) + offset
    async function advance(target) {
      offset += Math.max(0, Number(target) - now())
      await rpc('evm_setNextBlockTimestamp', now())
      await rpc('evm_mine')
      await save()
    }
    // Restore the clock after an offline interval or an intentional local fast-forward.
    const sync = async () => {
      const last = Number((await client.getBlock()).timestamp)
      if (last < now()) {
        await rpc('evm_setNextBlockTimestamp', now())
        await rpc('evm_mine')
      }
    }
    await sync()
    const read = (functionName, ...args) =>
      client.readContract({ address, abi, functionName, args })
    async function write(actor, functionName, args, value = 0n) {
      await sync()
      const { request } = await client.simulateContract({
        address,
        abi,
        functionName,
        args,
        account: accounts[actor],
        value,
      })
      const tx = await receipt(await wallet.writeContract(request))
      await save()
      return { hash: tx.transactionHash, block: tx.blockNumber }
    }
    return {
      read,
      write,
      now,
      client,
      wallet,
      address,
      accounts,
      advance,
      dir,
      stop,
      artifact,
      abi,
    }
  } catch (e) {
    stop()
    throw e
  }
}
