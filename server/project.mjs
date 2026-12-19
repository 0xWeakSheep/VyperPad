export const project = {
  name: 'VyperPad',
  port: 4311,
  template: 'Token',
  table: 'sales',
  async detail(c, id, row, user) {
    const [shares, tokens] = await Promise.all([
      c.read('shares', id, user),
      c.client.readContract({
        abi: c.artifact('Token').abi,
        address: row.token,
        functionName: 'balanceOf',
        args: [user],
      }),
    ])
    return { shares, tokens: tokens / 10n ** 18n }
  },
  actions: {
    launch: (c, a, label, ticker, lots, per, seconds, logo) =>
      c.write(a, 'launch', [label, ticker, lots, per, seconds, logo]),
    subscribe: (c, a, id, lots) => c.write(a, 'subscribe', [id], BigInt(lots) * 10n ** 16n),
    claim: (c, a, id) => c.write(a, 'claim', [id]),
    collect: (c, a, id) => c.write(a, 'collect', [id]),
    async skip(c, a, id) {
      const s = await c.read('sales', id)
      if (s.deadline <= c.now()) throw Error('expired')
      await c.advance(s.deadline)
      return {}
    },
  },
}
