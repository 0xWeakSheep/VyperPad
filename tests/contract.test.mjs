import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.mjs'
import { startChain } from '../server/chain.mjs'
test('sold out: token, collection and claims are isolated and non-repeatable', async (t) => {
  const c = await fixture(t),
    { call, read, accounts } = c
  await call('launch', 0, 'Sprout', 'SPRT', 10, 100, 600, 1)
  await call('subscribe', 1, 1, 4)
  await assert.rejects(call('claim', 1, 1))
  await assert.rejects(call('collect', 0, 1))
  await assert.rejects(call('subscribe', 2, 1, 7))
  await call('subscribe', 2, 1, 6)
  const { token } = await read('sales', 1)
  const opts = { abi: c.artifact('Token').abi, address: token }
  assert.equal(
    await c.client.readContract({ ...opts, functionName: 'totalSupply' }),
    1000n * 10n ** 18n,
  )
  await call('claim', 1, 1)
  await assert.rejects(call('claim', 1, 1))
  assert.equal(
    await c.client.readContract({ ...opts, functionName: 'balanceOf', args: [accounts[1]] }),
    400n * 10n ** 18n,
  )
  await assert.rejects(call('collect', 1, 1))
  await call('collect', 0, 1)
  await assert.rejects(call('collect', 0, 1))
  await call('claim', 2, 1)
  assert.equal(await c.client.getBalance({ address: c.address }), 0n)
  const reload = await startChain(c.dir)
  t.after(reload.stop)
  assert.equal((await reload.read('sales', 1)).paid, true)
})
test('deadline blocks new orders and allows a single refund', async (t) => {
  const { call, write, read, accounts } = await fixture(t)
  await call('launch', 0, 'Test', 'TRY', 10, 100, 600, 1)
  await assert.rejects(write(1, 'subscribe', [1], 10n))
  await call('subscribe', 1, 1, 2)
  await call('skip', 0, 1)
  await assert.rejects(call('subscribe', 1, 1, 1))
  await assert.rejects(call('collect', 0, 1))
  await call('claim', 1, 1)
  assert.equal(await read('shares', 1, accounts[1]), 0n)
  await assert.rejects(call('claim', 1, 1))
})
