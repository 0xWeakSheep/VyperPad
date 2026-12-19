import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  IconArrowRight,
  IconPlayerPlayFilled,
  IconPlayerPause,
  IconListDetails,
  IconPlus,
  IconChevronDown,
  IconCopy,
  IconWallet,
  IconRefresh,
  IconX,
  IconCircleCheck,
  IconHelpCircle,
  IconLink,
  IconCube,
} from '@tabler/icons-react'
import { Scene } from './scene.jsx'
import { Story, plates } from './story.jsx'
import './style.css'
export const people = ['林舟', '小满', '阿岚']
export const short = (x) => x.slice(0, 6) + '…' + x.slice(-4)
export const fmtTime = (t) => new Date(+t * 1000).toLocaleString('zh-CN', { hour12: false })
export const left = (s) =>
  s > 86400
    ? Math.floor(s / 86400) + ' 天 ' + Math.floor((s / 3600) % 24) + ' 小时'
    : [Math.floor(s / 3600), Math.floor((s / 60) % 60), Math.floor(s % 60)]
        .map((x) => String(x).padStart(2, '0'))
        .join(' : ')
export const form = (event) => {
  event.preventDefault()
  return Object.fromEntries(new FormData(event.currentTarget))
}
export const hex = (a) => '0x' + Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('')
export function Field({ label, children, tip, ...props }) {
  return (
    <label>
      <span>
        {label} {tip && <small>{tip}</small>}
      </span>
      {children || <input required autoComplete="off" {...props} />}
    </label>
  )
}
export function Action({ children, disabled = false }) {
  return (
    <button className="primary" disabled={disabled}>
      {children}
      <IconArrowRight size={19} />
    </button>
  )
}
export function Info({ items }) {
  return (
    <dl>
      {items.map(([name, v]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}
export function Copy({ value, children }) {
  const [ok, set] = useState(false)
  return (
    <button
      type="button"
      className="text"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          set(true)
          setTimeout(() => set(false), 1800)
        } catch {
          prompt('复制内容', value)
        }
      }}
    >
      {ok ? '已复制' : children || short(value)} <IconCopy size={14} />
    </button>
  )
}
export function download(name, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
function useMotion() {
  const [system, setSystem] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [paused, setPaused] = useState(() => localStorage.getItem('pauseMotion') === 'yes')
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    function sync() {
      setSystem(query.matches)
    }
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])
  return {
    moving: !paused && !system,
    system,
    toggle() {
      localStorage.setItem('pauseMotion', paused ? 'no' : 'yes')
      setPaused(!paused)
    },
  }
}

function Trailer({ dialog }) {
  const video = useRef(null)
  return (
    <dialog
      className="trailer"
      ref={dialog}
      aria-label="中文操作演示"
      onClose={() => video.current.pause()}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close()
      }}
    >
      <button className="close" aria-label="关闭演示" onClick={() => dialog.current.close()}>
        <IconX size={22} />
      </button>
      <video controls playsInline preload="none" ref={video} src="/demo.mp4" />
    </dialog>
  )
}
async function rpc(actor, action = 'state', args = []) {
  const r = await fetch('/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ actor, action, args }),
  })
  const data = await r.json()
  if (!r.ok) throw Error(data.error)
  return data
}
export function mount(cfg, Create, Detail) {
  function App() {
    const [state, setState] = useState(null),
      [busy, setBusy] = useState(false),
      [error, setError] = useState(''),
      [notice, setNotice] = useState(''),
      [tx, setTx] = useState(null)
    const [screen, setScreen] = useState(location.hash.slice(1) || 'home'),
      [clock, setClock] = useState(0)
    const [chapter, selectChapter] = useState(0)
    const trailer = useRef(null)
    const { moving, system, toggle } = useMotion()
    const home = screen === 'home'
    useEffect(() => {
      window.scrollTo(0, 0)
    }, [screen])
    function play() {
      const modal = trailer.current
      modal.showModal()
      modal
        .querySelector('video')
        .play()
        .catch(() => {})
    }
    const dialog = useRef(null),
      actor = state?.actor ?? +(sessionStorage.getItem('actor') || 0)
    function go(v) {
      if (v === 'home') selectChapter(0)
      setClock(Date.now())
      location.hash = String(v)
      setScreen(String(v))
      setError('')
    }
    async function refresh(a = actor) {
      const next = await rpc(a)
      sessionStorage.setItem('actor', a)
      setState({ ...next, received: Date.now() })
      return next
    }
    async function run(fn, msg) {
      if (busy) return
      setBusy(true)
      setError('')
      setNotice('')
      try {
        await fn()
        if (msg) setNotice(msg)
      } catch (e) {
        setError(e.message || '操作失败，请刷新后重试。')
      } finally {
        setBusy(false)
      }
    }
    useEffect(() => {
      run(() => refresh())
      const hash = () => {
        setClock(Date.now())
        setScreen(location.hash.slice(1) || 'home')
        setError('')
        setNotice('')
      }
      window.addEventListener('hashchange', hash)
      const timer = setInterval(() => {
        if (!document.hidden && /^#(list|\d+)$/.test(location.hash)) setClock(Date.now())
      }, 500)
      return () => {
        clearInterval(timer)
        window.removeEventListener('hashchange', hash)
      }
    }, [])
    useEffect(() => {
      if (notice) {
        const id = setTimeout(() => setNotice(''), 3500)
        return () => clearTimeout(id)
      }
    }, [notice])
    const api = (action, ...args) => rpc(actor, action, args)
    async function write(action, ...args) {
      const result = await api(action, ...args)
      if (result.hash) setTx(result)
      const updated = await refresh()
      if (action === cfg.create) go(updated.rows[0].id)
      return updated
    }
    if (!state)
      return (
        <div className="loading">
          {error || '正在连接本地合约…'}
          {error && <button onClick={() => location.reload()}>重新加载</button>}
        </div>
      )
    const user = state.accounts[actor],
      now = state.now + Math.max(0, Math.floor((clock - state.received) / 1000))
    const row = state.rows.find((r) => String(r.id) === screen),
      isList = screen === 'list'
    const props = { state, actor, now, api, user, run, go, write, row, busy }
    const Logo = cfg.icon
    const scene = home ? chapter : row ? cfg.illustration(row, now) : 0
    function market() {
      run(async () => {
        await refresh()
        go('list')
      })
    }
    return (
      <div className={'app ' + (home ? 'home' : 'work') + (moving ? ' moving' : ' still')}>
        <Scene moving={moving} file={plates[scene].file} />
        <header>
          <nav>
            <button className="brand" aria-label={cfg.name + ' 首页'} onClick={() => go('home')}>
              <i>
                <Logo size={24} stroke={2.2} />
              </i>
              {cfg.name}
            </button>
            <div className="menu">
              <button className={home ? 'active' : ''} onClick={() => go('home')}>
                首页
              </button>
              <button className={screen === 'new' ? 'active' : ''} onClick={() => go('new')}>
                {cfg.nav}
              </button>
              <button className={row || isList ? 'active' : ''} onClick={market}>
                {cfg.list} {state.rows.length > 0 && <b>{state.rows.length}</b>}
              </button>
            </div>
            <div className="account">
              <button
                className="guide"
                aria-label="使用说明"
                onClick={() => dialog.current.showModal()}
              >
                <IconHelpCircle size={18} />
                使用说明
              </button>
              <div className="wallet">
                <IconWallet size={18} />
                <strong>{people[actor]}</strong>
                <span>
                  {Number(state.balance).toLocaleString('en-US', {
                    minimumFractionDigits: 3,
                    maximumFractionDigits: 3,
                  })}{' '}
                  ETH
                </span>
                <IconChevronDown size={15} />
                <select
                  aria-label="演示账户"
                  disabled={busy}
                  value={actor}
                  onChange={(e) => {
                    const a = +e.target.value
                    run(() => refresh(a), '已切换到' + people[a])
                  }}
                >
                  {people.map((p, i) => (
                    <option key={p} value={i}>
                      {p} · {short(state.accounts[i])}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </nav>
        </header>

        {home ? (
          <Story
            index={chapter}
            select={selectChapter}
            launch={() => go('new')}
            market={market}
            play={play}
            duration={cfg.duration}
            error={error}
          />
        ) : (
          <main className="workspace">
            <section key={screen} aria-busy={busy}>
              <div className="sectionTop">
                <span className="tag">
                  <img src={'/' + plates[scene].file} alt="" />
                  {screen === 'new'
                    ? cfg.sub
                    : isList
                      ? state.rows.length + ' 轮预售'
                      : '#' + String(screen).padStart(3, '0')}
                </span>
                {row ? (
                  <div className="tools">
                    <Copy value={location.origin + '/#' + row.id}>
                      <IconLink size={15} />
                      复制链接
                    </Copy>
                    <button aria-label="刷新" onClick={() => run(() => refresh(), '数据已刷新')}>
                      <IconRefresh size={17} />
                    </button>
                  </div>
                ) : isList ? (
                  <button onClick={() => go('new')}>
                    <IconPlus size={16} />
                    {cfg.nav}
                  </button>
                ) : (
                  <button onClick={market}>
                    {cfg.list} <IconArrowRight size={16} />
                  </button>
                )}
              </div>
              <fieldset disabled={busy}>
                {screen === 'new' ? (
                  <Create {...props} />
                ) : row ? (
                  <Detail key={screen + '-' + actor} {...props} />
                ) : (
                  <>
                    <h2>{cfg.list}</h2>
                    {!state.rows.length ? (
                      <div className="empty">
                        <IconListDetails size={38} stroke={1.2} />
                        {isList ? '还没有预售，发起第一轮吧。' : '未找到这轮预售。'}
                        <button onClick={() => go('new')}>
                          {cfg.nav} <IconArrowRight size={16} />
                        </button>
                      </div>
                    ) : (
                      <div className="rows">
                        {state.rows.map((r) => (
                          <button key={r.id} onClick={() => go(r.id)}>
                            <span>{String(r.id).padStart(2, '0')}</span>
                            <strong>
                              {r.label} <small>{r.ticker}</small>
                            </strong>
                            <span className="marketLots">
                              {r.sold} / {r.lots} 份
                            </span>
                            <small>{cfg.status(r, now)}</small>
                            <IconArrowRight size={18} />
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </fieldset>
              {busy && <div className="pending" />}
              {error && <p role="alert">{error}</p>}
            </section>
          </main>
        )}
        <footer>
          <span>
            <i /> 本地开发链 <em>·</em> Anvil 31337
          </span>
          <span>
            <IconCube size={15} /> 合约 <Copy value={state.address} />
          </span>
          {tx && !home && (
            <span key={tx.hash} role="status" className="receipt">
              <IconCircleCheck size={16} />
              交易已确认 <Copy value={tx.hash} />
            </span>
          )}
          <div className="motionGroup">
            <span className="testLabel">仅使用测试资产</span>
            {system ? (
              <span>已减少动态效果</span>
            ) : (
              <button
                className="motion"
                onClick={toggle}
                aria-label={moving ? '暂停动效' : '开启动效'}
              >
                <span className="wave" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                {moving ? '动效开启' : '动效关闭'}
                {moving ? <IconPlayerPause size={13} /> : <IconPlayerPlayFilled size={12} />}
              </button>
            )}
          </div>
        </footer>
        {notice && (
          <div className="toast" role="status">
            {notice}
          </div>
        )}
        <Trailer dialog={trailer} />
        <dialog ref={dialog} aria-label="使用说明">
          <button className="close" aria-label="关闭" onClick={() => dialog.current.close()}>
            <IconX size={20} />
          </button>
          <h2>如何使用 {cfg.name}</h2>
          <ol>
            {cfg.help.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
          <p>右上角可切换三个演示账户。操作只在本机有效，请勿使用真实资金或敏感信息。</p>
          <Info
            items={[
              ['当前地址', <Copy value={user} />],
              ['测试余额', Number(state.balance).toFixed(3) + ' ETH'],
              ['合约地址', <Copy value={state.address} />],
              ['最近读取的区块', state.block],
            ]}
          />
        </dialog>
      </div>
    )
  }
  createRoot(document.querySelector('#root')).render(<App />)
}
