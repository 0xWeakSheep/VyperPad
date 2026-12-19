import { useLanguage } from './locale'
import { useState } from 'react'
import {
  IconArrowDown,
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
export const isLive = (row, now) => row.sold !== row.lots && row.deadline > now
export function status(row, now, t) {
  if (row.sold === row.lots) return t('Sold out', '已售罄')
  return row.deadline <= now ? t('Expired', '未售罄') : t('Live', '认购中')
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
  const { t } = useLanguage()
  const stage = status(row, now, t)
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
        <small>{t('Target', '募集目标')}</small>
        <b>{(row.lots / 100).toFixed(2)} ETH</b>
      </span>
      <span className="sold">
        <span>
          {t('Sold', '已售')} {row.sold} / {row.lots} {t('lots', '份')}
        </span>
        <progress aria-label={t('Sale progress', '认购进度')} value={row.sold} max={row.lots} />
      </span>
      <span className="sale-data time">
        <small>{isLive(row, now) ? t('Time left', '剩余时间') : t('Settlement', '结算方式')}</small>
        <b>
          {isLive(row, now)
            ? clock
            : row.sold === row.lots
              ? t('Claim tokens', '按份领币')
              : t('Refund', '取回认购款')}
        </b>
      </span>
      <span className="sale-state" data-active={isLive(row, now)}>
        {stage}
      </span>
      <IconArrowUpRight size={20} />
    </button>
  )
}

function Simulator() {
  const { t } = useLanguage()
  const [qty, setQty] = useState(4)
  return (
    <div className="sim">
      <div className="block-heading">
        <h2>{t('Sale simulator', '预售试算')}</h2>
        <span>{t('Off-chain example', '示例数据 · 不上链')}</span>
      </div>
      <div className="sim-body">
        <TokenName row={{ label: 'Sprout', ticker: 'SPRT', logo: 1 }} />
        <div className="sale-data">
          <small>{t('Lot price', '每份价格')}</small>
          <b>0.01 ETH</b>
        </div>
        <div className="sale-data">
          <small>{t('Tokens per lot', '每份代币')}</small>
          <b>100 SPRT</b>
        </div>
        <div className="test-qty">
          <div>
            <span>{t('Your lots', '模拟认购')}</span>
            <b>
              {qty} {t('/ 10 lots', '/ 10 份')}
            </b>
          </div>
          <div className="steps">
            <button
              type="button"
              disabled={qty === 1}
              aria-label={t('Remove a lot', '减少一份')}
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
                aria-label={t('Number of lots', '模拟认购份数')}
                min="1"
                max="10"
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
              />
            </div>
            <button
              type="button"
              disabled={qty === 10}
              aria-label={t('Add a lot', '增加一份')}
              onClick={() => setQty(qty + 1)}
            >
              <IconPlus size={14} />
            </button>
          </div>
        </div>
        <div className="result" aria-live="polite">
          <div>
            <small>{t('If sold out', '售罄可领')}</small>
            <b>{qty * 100} SPRT</b>
          </div>
          <div>
            <small>{t('If not sold out', '到期未售罄可退')}</small>
            <b>{qty === 10 ? t('Sold out', '已售罄') : (qty / 100).toFixed(2) + ' ETH'}</b>
          </div>
        </div>
      </div>
    </div>
  )
}

export function Market({ state, go, now, busy, reload, launch, error }) {
  const { t } = useLanguage()
  const [filter, filterBy] = useState('all')
  const [query, search] = useState('')
  const keyword = query.toLowerCase().trim()
  const matches = state.rows.filter((r) => {
    const live = isLive(r, now)
    if ((filter === 'live' && !live) || (filter === 'ended' && live)) return false
    return (r.label + ' ' + r.ticker).toLowerCase().includes(keyword)
  })
  return (
    <main className="market">
      <div className="market-heading">
        <h1>{t('Market', '预售市场')}</h1>
        <button className="new-sale" onClick={launch}>
          {t('Launch sale', '发起预售')} <IconPlus size={18} />
        </button>
      </div>
      <div className="filters">
        <div role="group" aria-label={t('Filter sales', '预售状态')}>
          {[
            ['all', t('All', '全部')],
            ['live', t('Live', '认购中')],
            ['ended', t('Ended', '已结束')],
          ].map(([f, label]) => (
            <button key={f} aria-pressed={filter === f} onClick={() => filterBy(f)}>
              {label}
            </button>
          ))}
        </div>
        <label className="search">
          <IconSearch size={17} />
          <input
            aria-label={t('Search sales', '搜索预售')}
            type="search"
            placeholder={t('Name or symbol', '搜索名称或代币符号')}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <button
          aria-label={t('Refresh market', '刷新市场')}
          className="reload"
          disabled={busy}
          onClick={reload}
        >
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
          {state.rows.length
            ? t('No matching sales', '没有匹配的预售')
            : t('No sales yet. Launch one to see it here.', '还没有预售，创建后会显示在这里。')}
          {state.rows.length > 0 && (
            <button
              onClick={() => {
                search('')
                filterBy('all')
              }}
            >
              {t('Clear filters', '清除筛选')}
            </button>
          )}
        </div>
      )}
      <Simulator />
    </main>
  )
}

export function Home({ launch, market, error, state, now, go, finish, choose, moving }) {
  const { t } = useLanguage()
  const live = state.rows.find((r) => isLive(r, now))
  const featured = live || state.rows[0]
  return (
    <main className="landing">
      <div className="hero">
        <div className="caption">
          <h1>
            VyperPad<span>.</span>
          </h1>
          <p>{t('All-or-nothing token sales.', '售罄即可领币，到期未售完可退款。')}</p>
          <div className="actions">
            <button type="button" className="start" onClick={launch}>
              {t('Launch sale', '发起预售')} <IconArrowUpRight size={21} stroke={1.9} />
            </button>
            <button type="button" className="explore" onClick={market}>
              {t('Explore market', '浏览市场')} <IconArrowRight size={19} />
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
        </div>
        <Scene finish={finish} choose={choose} moving={moving} />
      </div>
      <button
        type="button"
        className="jump"
        aria-controls="overview"
        onClick={() =>
          document
            .getElementById('overview')
            .scrollIntoView({ behavior: moving ? 'smooth' : 'instant' })
        }
      >
        <IconArrowDown size={17} />
        {featured
          ? live
            ? t('Live sale', '正在认购')
            : t('Latest sale', '最近预售')
          : t('Sale simulator', '预售试算')}
      </button>
      <div className="overview" id="overview">
        {featured ? (
          <div>
            <div className="block-heading">
              <h2>{live ? t('Live sale', '正在认购') : t('Latest sale', '最近预售')}</h2>
              <button onClick={market}>
                {t('All sales', '全部预售')} <IconArrowRight size={16} />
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
