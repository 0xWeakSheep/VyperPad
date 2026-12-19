import { useLanguage } from './locale'
import { useState } from 'react'
import { marks, status, isLive } from './launch'
import { mount, Field, Action, Info, Copy, form, left } from './common'
import './theme.css'
function Create({ write, run }) {
  const { t } = useLanguage()
  const [logo, pick] = useState(1),
    [lots, setLots] = useState(10),
    [size, setSize] = useState(100)
  return (
    <form
      onSubmit={(e) => {
        const f = form(e)
        run(() => {
          if (!f.label.trim()) throw Error(t('Enter a token name.', '请填写代币名称。'))
          return write('launch', f.label.trim(), f.ticker.toUpperCase(), lots, size, +f.time, logo)
        })
      }}
    >
      <h2>{t('Create a token sale', '发起一轮预售')}</h2>
      <div className="pair">
        <Field
          label={t('Token name', '代币名称')}
          name="label"
          maxLength={18}
          defaultValue="Sprout"
        />
        <Field
          label={t('Symbol', '代币符号')}
          name="ticker"
          pattern="[a-zA-Z0-9]{1,10}"
          defaultValue="SPRT"
        />
      </div>
      <div className="pair">
        <Field
          label={t('Number of lots', '预售份数')}
          type="number"
          min="1"
          max="10000"
          value={lots}
          onChange={(e) => setLots(e.target.value)}
        />
        <Field
          label={t('Tokens per lot', '每份代币数量')}
          type="number"
          min="1"
          max="1000000000"
          value={size}
          onChange={(e) => setSize(e.target.value)}
        />
      </div>
      <div className="pair">
        <Field label={t('Token icon', '代币图标')}>
          <div className="marks">
            {marks.map((Icon, i) => (
              <button
                type="button"
                aria-label={t('Icon ', '图标 ') + (i + 1)}
                aria-pressed={i === logo}
                onClick={() => pick(i)}
                key={i}
              >
                <Icon />
              </button>
            ))}
          </div>
        </Field>
        <Field label={t('Sale duration', '募集期限')}>
          <select name="time" defaultValue="600">
            <option value="60">{t('1 minute', '1 分钟')}</option>
            <option value="600">{t('10 minutes', '10 分钟')}</option>
            <option value="86400">{t('24 hours', '24 小时')}</option>
          </select>
        </Field>
      </div>
      <div className="row hint summary">
        <span>
          {t('Supply', '发行')} {(lots * size).toLocaleString()} {t('tokens', '枚')}
        </span>
        <span>
          {t('Target', '目标')} {(lots / 100).toFixed(2)} {t('test ETH', '测试 ETH')}
        </span>
      </div>
      <Action>{t('Deploy token and start sale', '部署代币并开启预售')}</Action>
    </form>
  )
}
function Detail({ row: r, now, user, run, write }) {
  const { t } = useLanguage()
  const active = isLive(r, now),
    ok = r.sold === r.lots,
    issuer = user === r.issuer,
    Icon = marks[r.logo]
  const [qty, set] = useState(1)
  return (
    <>
      <h2 className="token">
        <Icon size={26} /> {r.label} <small>{r.ticker}</small>
      </h2>
      <div className="panel">
        <div className="row">
          <b>
            {r.sold} / {r.lots} {t('lots', '份')}
          </b>
          <strong>{status(r, now, t)}</strong>
        </div>
        <progress aria-label={t('Lots sold', '已售份数')} max={r.lots} value={r.sold} />
        <p className="hint">
          {t('Per lot', '每份')} {r.per_lot} {r.ticker} · 0.01 ETH
          {active ? t(' · Time left ', ' · 剩余 ') + left(r.deadline - now, t) : ''}
        </p>
      </div>
      <Info
        items={[
          [t('Token contract', '代币合约'), <Copy value={r.token} />],
          [
            t('Unclaimed lots', '我的待领份数'),
            r.shares + t(Number(r.shares) === 1 ? ' lot' : ' lots', ' 份'),
          ],
          [t('Token balance', '我的代币余额'), r.tokens + ' ' + r.ticker],
        ]}
      />
      {active ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            run(
              async () => {
                await write('subscribe', r.id, +qty)
                set(1)
              },
              t('Purchase confirmed', '认购成功'),
            )
          }}
        >
          <div className="pair">
            <Field
              label={t('Lots to buy', '认购份数')}
              type="number"
              min="1"
              max={r.lots - r.sold}
              value={qty}
              onChange={(e) => set(e.target.value)}
            />
            <div className="pay">
              <Action>
                {t('Pay', '支付')} {(+qty / 100).toFixed(2)} ETH
              </Action>
            </div>
          </div>
          <button className="text" type="button" onClick={() => run(() => write('skip', r.id))}>
            {t('Advance the test chain to the deadline', '本地演示 · 将整条链快进至截止')}
          </button>
        </form>
      ) : (
        <>
          {+r.shares > 0 && (
            <button className="primary" onClick={() => run(() => write('claim', r.id))}>
              {ok
                ? t('Claim ', '领取 ') + +r.shares * +r.per_lot + ' ' + r.ticker
                : t('Refund ', '取回 ') + (+r.shares / 100).toFixed(2) + ' ETH'}
            </button>
          )}
          {issuer && ok && !r.paid && (
            <button className="secondary" onClick={() => run(() => write('collect', r.id))}>
              {t('Withdraw', '提取募集款')} {(+r.lots / 100).toFixed(2)} ETH
            </button>
          )}
          <p className="hint">
            {ok
              ? r.paid
                ? t('The issuer has withdrawn the proceeds.', '发起人已提取募集款。')
                : t(
                    'Sold out. Buyers can claim tokens and the issuer can withdraw the proceeds.',
                    '已售完，参与者可领币，发起人可提取募集款。',
                  )
              : t(
                  'The sale did not sell out. Buyers can now claim a full refund.',
                  '募集结束，参与者可取回全部认购款。',
                )}
          </p>
        </>
      )}
    </>
  )
}
mount(
  (t) => ({
    name: 'VyperPad',
    nav: t('Launch sale', '发起预售'),
    list: t('Market', '预售市场'),
    sub: t('Token sale', '代币发行'),
    duration: '00:57',
    create: 'launch',
    help: [
      t(
        'Set the number of lots and tokens per lot. The contract deploys a new ERC-20 token. Each lot costs 0.01 test ETH.',
        '设置份数和每份数量，合约会部署一个独立的 ERC-20 代币。每份固定为 0.01 测试 ETH。',
      ),
      t(
        'Switch accounts to buy lots. If all lots sell, buyers claim tokens and the issuer withdraws the proceeds. Otherwise buyers can claim a full refund after the deadline.',
        '切换到另一个账户认购。售罄即可领币，发起人另行提款。截止时没卖完，参与者可主动退款。',
      ),
      t(
        'Advancing time affects every sale on this test chain.',
        '快进会同时影响本项目的所有预售。',
      ),
    ],
  }),
  Create,
  Detail,
)
