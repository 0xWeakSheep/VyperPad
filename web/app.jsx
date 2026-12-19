import { useState } from 'react'
import { IconStack2, IconBolt, IconMoon, IconPlanet, IconLeaf } from '@tabler/icons-react'
import { mount, Field, Action, Info, Copy, form, left } from './common'
import './theme.css'
const marks = [IconBolt, IconLeaf, IconPlanet, IconMoon]
const illustration = (r, t) => (r.sold === r.lots ? 1 : r.deadline <= t ? 2 : 0)
const status = (r, t) => ['认购中', '已达标', '未达标'][illustration(r, t)]
function Create({ write, run }) {
  const [logo, pick] = useState(1),
    [lots, setLots] = useState(10),
    [size, setSize] = useState(100)
  return (
    <form
      onSubmit={(e) => {
        const f = form(e)
        run(() => {
          if (!f.label.trim()) throw Error('请填写代币名称。')
          return write('launch', f.label.trim(), f.ticker.toUpperCase(), lots, size, +f.time, logo)
        })
      }}
    >
      <h2>发起一轮预售</h2>
      <div className="pair">
        <Field label="代币名称" name="label" maxLength={18} defaultValue="Sprout" />
        <Field label="代币符号" name="ticker" pattern="[a-zA-Z0-9]{1,10}" defaultValue="SPRT" />
      </div>
      <div className="pair">
        <Field
          label="预售份数"
          type="number"
          min="1"
          max="10000"
          value={lots}
          onChange={(e) => setLots(e.target.value)}
        />
        <Field
          label="每份代币数量"
          type="number"
          min="1"
          max="1000000000"
          value={size}
          onChange={(e) => setSize(e.target.value)}
        />
      </div>
      <div className="pair">
        <Field label="代币图标">
          <div className="marks">
            {marks.map((Icon, i) => (
              <button
                type="button"
                aria-label={'图标 ' + (i + 1)}
                aria-pressed={i === logo}
                onClick={() => pick(i)}
                key={i}
              >
                <Icon />
              </button>
            ))}
          </div>
        </Field>
        <Field label="募集期限">
          <select name="time" defaultValue="600">
            <option value="60">1 分钟</option>
            <option value="600">10 分钟</option>
            <option value="86400">24 小时</option>
          </select>
        </Field>
      </div>
      <div className="row hint summary">
        <span>发行 {(lots * size).toLocaleString()} 枚</span>
        <span>目标 {(lots / 100).toFixed(2)} 测试 ETH</span>
      </div>
      <Action>部署代币并开启预售</Action>
    </form>
  )
}
function Detail({ row: r, now, user, run, write }) {
  const active = status(r, now) === '认购中',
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
            {r.sold} / {r.lots} 份
          </b>
          <strong>{status(r, now)}</strong>
        </div>
        <progress aria-label="已售份数" max={r.lots} value={r.sold} />
        <p className="hint">
          每份 {r.per_lot} {r.ticker} · 0.01 ETH{active ? ' · 剩余 ' + left(r.deadline - now) : ''}
        </p>
      </div>
      <Info
        items={[
          ['代币合约', <Copy value={r.token} />],
          ['我的待领份数', r.shares + ' 份'],
          ['我的代币余额', r.tokens + ' ' + r.ticker],
        ]}
      />
      {active ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            run(async () => {
              await write('subscribe', r.id, +qty)
              set(1)
            }, '认购成功')
          }}
        >
          <div className="pair">
            <Field
              label="认购份数"
              type="number"
              min="1"
              max={r.lots - r.sold}
              value={qty}
              onChange={(e) => set(e.target.value)}
            />
            <div className="pay">
              <Action>支付 {(+qty / 100).toFixed(2)} ETH</Action>
            </div>
          </div>
          <button className="text" type="button" onClick={() => run(() => write('skip', r.id))}>
            本地演示 · 将整条链快进至截止
          </button>
        </form>
      ) : (
        <>
          {+r.shares > 0 && (
            <button className="primary" onClick={() => run(() => write('claim', r.id))}>
              {ok
                ? '领取 ' + +r.shares * +r.per_lot + ' ' + r.ticker
                : '取回 ' + (+r.shares / 100).toFixed(2) + ' ETH'}
            </button>
          )}
          {issuer && ok && !r.paid && (
            <button className="secondary" onClick={() => run(() => write('collect', r.id))}>
              提取募集款 {(+r.lots / 100).toFixed(2)} ETH
            </button>
          )}
          <p className="hint">
            {ok
              ? r.paid
                ? '发起人已提取募集款。'
                : '已售完，参与者可领币，发起人可提取募集款。'
              : '募集结束，参与者可取回全部认购款。'}
          </p>
        </>
      )}
    </>
  )
}
mount(
  {
    name: 'VyperPad',
    icon: IconStack2,
    nav: '发起预售',
    list: '预售市场',
    sub: '代币发行',
    illustration,
    duration: '00:40',
    status,
    create: 'launch',
    help: [
      '设置份数和每份数量，合约会部署一个独立的 ERC-20 代币。每份固定为 0.01 测试 ETH。',
      '切换到另一个账户认购。售罄即可领币，发起人另行提款。截止时没卖完，参与者可主动退款。',
      '快进会同时影响本项目的所有预售。',
    ],
  },
  Create,
  Detail,
)
