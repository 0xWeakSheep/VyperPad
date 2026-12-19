import { useState } from 'react'
import {
  IconArrowUpRight,
  IconArrowRight,
  IconMinus,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconBolt,
  IconLeaf,
  IconMoon,
  IconPlanet,
  IconBox,
} from '@tabler/icons-react'
import { Scene } from './scene.jsx'

export const marks = [IconBolt, IconLeaf, IconPlanet, IconMoon]
export function status(row, now) {
  if (row.sold === row.lots) return '已售罄'
  return row.deadline <= now ? '未售罄' : '认购中'
}

function TokenName({ row }) {
  const Mark = marks[row.logo]
  return (
    <span className="token-name">
      <i className={'coin coin' + row.logo}>
        <Mark size={24} stroke={1.8} />
      </i>
      <span>
        <strong>{row.label}</strong>
        <small>{row.ticker}</small>
      </span>
    </span>
  )
}

function SaleRow({ row, now, go }) {
  const stage = status(row, now)
  const seconds = Math.max(0, row.deadline - now)
  const clock = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    Math.floor(seconds % 60),
  ]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
  return (
    <button className="sale-row" onClick={() => go(row.id)}>
      <TokenName row={row} />
      <span className="sale-data">
        <small>募集目标</small>
        <b>{(row.lots / 100).toFixed(2)} ETH</b>
      </span>
      <span className="sold">
        <span>
          已售 {row.sold} / {row.lots} 份
        </span>
        <progress aria-label="认购进度" value={row.sold} max={row.lots} />
      </span>
      <span className="sale-data time">
        <small>{stage === '认购中' ? '剩余时间' : '结算方式'}</small>
        <b>{stage === '认购中' ? clock : stage === '已售罄' ? '按份领币' : '取回认购款'}</b>
      </span>
      <span className="sale-state" data-active={stage === '认购中'}>
        {stage}
      </span>
      <IconArrowUpRight size={20} />
    </button>
  )
}

function Simulator() {
  const [qty, setQty] = useState(4)
  return (
    <div className="sim">
      <div className="block-heading">
        <h2>预售试算</h2>
        <span>示例数据 · 不上链</span>
      </div>
      <div className="sim-body">
        <TokenName row={{ label: 'Sprout', ticker: 'SPRT', logo: 1 }} />
        <div className="sale-data">
          <small>每份价格</small>
          <b>0.01 ETH</b>
        </div>
        <div className="sale-data">
          <small>每份代币</small>
          <b>100 SPRT</b>
        </div>
        <div className="test-qty">
          <div>
            <span>模拟认购</span>
            <b>{qty} / 10 份</b>
          </div>
          <div className="steps">
            <button
              type="button"
              disabled={qty === 1}
              aria-label="减少一份"
              onClick={() => setQty(qty - 1)}
            >
              <IconMinus size={14} />
            </button>
            <div className="track">
              {Array.from({ length: 10 }, (_, i) => (
                <i className={i < qty ? 'sold-lot' : ''} key={i} />
              ))}
              <input
                type="range"
                aria-label="模拟认购份数"
                min="1"
                max="10"
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
              />
            </div>
            <button
              type="button"
              disabled={qty === 10}
              aria-label="增加一份"
              onClick={() => setQty(qty + 1)}
            >
              <IconPlus size={14} />
            </button>
          </div>
        </div>
        <div className="result" aria-live="polite">
          <div>
            <small>售罄可领</small>
            <b>{qty * 100} SPRT</b>
          </div>
          <div>
            <small>到期未售罄可退</small>
            <b>{qty === 10 ? '已售罄' : (qty / 100).toFixed(2) + ' ETH'}</b>
          </div>
        </div>
      </div>
    </div>
  )
}

export function Market({ state, go, now, busy, reload, launch, error }) {
  const [filter, filterBy] = useState('全部')
  const [query, search] = useState('')
  const keyword = query.toLowerCase().trim()
  const matches = state.rows.filter((r) => {
    const live = status(r, now) === '认购中'
    if ((filter === '认购中' && !live) || (filter === '已结束' && live)) return false
    return (r.label + ' ' + r.ticker).toLowerCase().includes(keyword)
  })
  return (
    <main className="market">
      <div className="market-heading">
        <h1>预售市场</h1>
        <button className="new-sale" onClick={launch}>
          发起预售 <IconPlus size={18} />
        </button>
      </div>
      <div className="filters">
        <div role="group" aria-label="预售状态">
          {['全部', '认购中', '已结束'].map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => filterBy(f)}>
              {f}
            </button>
          ))}
        </div>
        <label className="search">
          <IconSearch size={17} />
          <input
            aria-label="搜索预售"
            type="search"
            placeholder="搜索名称或代币符号"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <button aria-label="刷新市场" className="reload" disabled={busy} onClick={reload}>
          <IconRefresh size={18} />
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {matches.length > 0 ? (
        <div className="rows">
          {matches.map((r) => (
            <SaleRow key={r.id} row={r} go={go} now={now} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <IconBox size={40} stroke={1.4} />
          {state.rows.length ? '没有匹配的预售' : '还没有预售，创建后会显示在这里。'}
          {state.rows.length > 0 && (
            <button
              onClick={() => {
                search('')
                filterBy('全部')
              }}
            >
              清除筛选
            </button>
          )}
        </div>
      )}
      <Simulator />
    </main>
  )
}

export function Home({ launch, market, error, state, now, go, finish, choose, moving }) {
  const live = state.rows.find((r) => status(r, now) === '认购中')
  const featured = live || state.rows[0]
  return (
    <main className="landing">
      <div className="hero">
        <div className="caption">
          <div className="kicker" lang="en">
            <i />
            TOKEN LAUNCHPAD
          </div>
          <h1>
            VyperPad<span>.</span>
          </h1>
          <p>
            一键发起 ERC-20 代币预售。
            <br />
            售罄即可领币，到期未售完可退款。
          </p>
          <div className="actions">
            <button type="button" className="start" onClick={launch}>
              发起预售 <IconArrowUpRight size={21} stroke={1.9} />
            </button>
            <button type="button" className="explore" onClick={market}>
              浏览市场 <IconArrowRight size={19} />
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
        </div>
        <Scene finish={finish} choose={choose} moving={moving} />
      </div>
      <div className="overview">
        {featured ? (
          <div>
            <div className="block-heading">
              <h2>{live ? '正在认购' : '最近预售'}</h2>
              <button onClick={market}>
                全部预售 <IconArrowRight size={16} />
              </button>
            </div>
            <SaleRow row={featured} go={go} now={now} />
          </div>
        ) : (
          <Simulator />
        )}
      </div>
    </main>
  )
}
