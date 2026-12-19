import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  IconArrowRight,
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
import { draw } from './art.js'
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
function Art() {
  const ref = useRef(null)
  useEffect(() => {
    draw(ref.current.getContext('2d'))
  }, [])
  return <canvas ref={ref} width="1100" height="740" aria-hidden="true" />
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
    const [screen, setScreen] = useState(location.hash.slice(1) || 'new'),
      [clock, setClock] = useState(0)
    const dialog = useRef(null),
      actor = state?.actor ?? +(sessionStorage.getItem('actor') || 0)
    function go(v) {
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
        setScreen(location.hash.slice(1) || 'new')
        setError('')
        setNotice('')
      }
      window.addEventListener('hashchange', hash)
      const timer = setInterval(() => setClock(Date.now()), 500)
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
    return (
      <>
        <header>
          <nav>
            <button className="brand" onClick={() => go('new')}>
              <i>
                <Logo size={24} stroke={2.2} />
              </i>
              {cfg.name}
            </button>
            <div className="menu">
              <button className={screen === 'new' ? 'active' : ''} onClick={() => go('new')}>
                {cfg.nav}
              </button>
              <button
                className={screen !== 'new' ? 'active' : ''}
                onClick={() =>
                  run(async () => {
                    await refresh()
                    go('list')
                  })
                }
              >
                {cfg.list} <b>{state.rows.length}</b>
              </button>
            </div>
            <div className="grow" />
            <button className="guide" onClick={() => dialog.current.showModal()}>
              <IconHelpCircle size={18} />
              使用说明
            </button>
            <div className="wallet">
              <IconWallet size={18} />
              <strong>{people[actor]}</strong>
              <span>{Number(state.balance).toFixed(3)} ETH</span>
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
          </nav>
        </header>
        <main>
          <div className="hero">
            <div className="caption">
              <div className="kicker">{cfg.eyebrow}</div>
              <h1>{cfg.title}</h1>
              <p>{cfg.intro}</p>
            </div>
            <Art />
            <div className="stamp">{cfg.stamp}</div>
          </div>
          <section>
            <div className="sectionTop">
              <span className="tag">
                {screen === 'new'
                  ? cfg.sub
                  : isList
                    ? cfg.list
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
                <button onClick={() => go('new')}>+ {cfg.nav}</button>
              ) : (
                <button onClick={() => go('list')}>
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
                      {isList ? '这里还没有记录。' : '未找到这条记录。'}
                      <button onClick={() => go('new')}>
                        {cfg.nav} <IconArrowRight size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="rows">
                      {state.rows.map((r) => (
                        <button key={r.id} onClick={() => go(r.id)}>
                          <span>#{r.id}</span>
                          <strong>{r.label || r.title}</strong>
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
        <footer>
          <span>
            <i /> 本地开发链 <em>·</em> Anvil 31337
          </span>
          <span>
            <IconCube size={15} /> 合约 <Copy value={state.address} />
          </span>
          {tx ? (
            <span className="receipt">
              <IconCircleCheck size={16} />
              交易已确认 <Copy value={tx.hash} />
            </span>
          ) : (
            <span>仅使用测试资产</span>
          )}
        </footer>
        {notice && (
          <div className="toast" role="status">
            {notice}
          </div>
        )}
        <dialog ref={dialog}>
          <button className="close" aria-label="关闭" onClick={() => dialog.current.close()}>
            <IconX size={20} />
          </button>
          <h2>如何使用 {cfg.name}</h2>
          {cfg.help.map((t) => (
            <p key={t}>{t}</p>
          ))}
          <p>右上角可切换三个演示账户。操作只在本机有效，请勿使用真实资金或敏感信息。</p>
          <Info
            items={[
              ['当前地址', <Copy value={user} />],
              ['合约地址', <Copy value={state.address} />],
              ['最近读取的区块', state.block],
            ]}
          />
        </dialog>
      </>
    )
  }
  createRoot(document.querySelector('#root')).render(<App />)
}
