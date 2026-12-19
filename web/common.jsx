import { LanguageProvider, LanguageSwitch, useLanguage } from './locale'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  IconArrowRight,
  IconPlayerPlayFilled,
  IconPlayerPause,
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
import { Home, Market } from './launch.jsx'
import './style.css'
export const accountNames = (t) => [t('Lin Zhou', '林舟'), t('Xiaoman', '小满'), t('Lan', '阿岚')]
export const short = (x) => x.slice(0, 6) + '…' + x.slice(-4)
export const left = (s, t) =>
  s > 86400
    ? Math.floor(s / 86400) + t('d ', ' 天 ') + Math.floor((s / 3600) % 24) + t('h', ' 小时')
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
  const { t } = useLanguage()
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
          prompt(t('Copy', '复制内容'), value)
        }
      }}
    >
      {ok ? t('Copied', '已复制') : children || short(value)} <IconCopy size={14} />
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
  const { t } = useLanguage()
  const video = useRef(null)
  return (
    <dialog
      className="trailer"
      ref={dialog}
      aria-label={t('Demo with Mandarin narration', '操作演示，普通话配音，中英字幕')}
      onClose={() => video.current.pause()}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close()
      }}
    >
      <button
        className="close"
        aria-label={t('Close demo', '关闭演示')}
        onClick={() => dialog.current.close()}
      >
        <IconX size={22} />
      </button>
      <video controls playsInline preload="none" ref={video} src="/demo.mp4" />
    </dialog>
  )
}
async function rpc(t, actor, action = 'state', args = []) {
  const r = await fetch('/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ actor, action, args }),
  })
  const data = await r.json()
  if (!r.ok)
    throw Error(
      t('Check the inputs, account balance and current stage, then try again.', data.error),
    )
  return data
}
export function mount(config, Create, Detail) {
  function App() {
    const { t, lang } = useLanguage()
    const cfg = config(t)
    const people = accountNames(t)
    const [state, setState] = useState(null),
      [busy, setBusy] = useState(false),
      [error, setError] = useState(''),
      [notice, setNotice] = useState(''),
      [tx, setTx] = useState(null)
    const [screen, setScreen] = useState(location.hash.slice(1) || 'home'),
      [clock, setClock] = useState(0)
    const [finish, paint] = useState(() => {
      const saved = Number(localStorage.getItem('finish'))
      return [0, 1, 2].includes(saved) ? saved : 0
    })
    function choose(value) {
      paint(value)
      localStorage.setItem('finish', String(value))
    }
    useEffect(() => {
      setNotice('')
      setError('')
    }, [lang])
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
      setClock(Date.now())
      location.hash = String(v)
      setScreen(String(v))
      setError('')
    }
    async function refresh(a = actor) {
      const next = await rpc(t, a)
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
        setError(e.message || t('Please refresh and try again.', '操作失败，请刷新后重试。'))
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
        if (!document.hidden && location.hash !== '#new') setClock(Date.now())
      }, 1000)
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
    const api = (action, ...args) => rpc(t, actor, action, args)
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
          {error || t('Connecting to the local contract…', '正在连接本地合约…')}
          {error && <button onClick={() => location.reload()}>{t('Reload', '重新加载')}</button>}
        </div>
      )
    const user = state.accounts[actor],
      now = state.now + Math.max(0, Math.floor((clock - state.received) / 1000))
    const row = state.rows.find((r) => String(r.id) === screen),
      isList = screen === 'list'
    const props = { state, actor, now, api, user, run, go, write, row, busy }
    const artwork = { finish, choose, moving }
    const launch = () => go('new')
    function market() {
      run(async () => {
        await refresh()
        go('list')
      })
    }
    return (
      <div
        data-finish={finish}
        className={'app ' + (home ? 'home' : 'work') + (moving ? ' moving' : ' still')}
      >
        <header>
          <nav>
            <button
              className="brand"
              aria-label={cfg.name + ' ' + t('Home', '首页')}
              onClick={() => go('home')}
            >
              <i aria-hidden="true" />
              {cfg.name}
            </button>
            {!home && (
              <div className="menu">
                <button onClick={() => go('home')}>{t('Home', '首页')}</button>
                <button className={screen === 'new' ? 'active' : ''} onClick={() => go('new')}>
                  {cfg.nav}
                </button>
                <button className={row || isList ? 'active' : ''} onClick={market}>
                  {cfg.list} {state.rows.length > 0 && <b>{state.rows.length}</b>}
                </button>
              </div>
            )}
            <div className="account">
              <button
                className="watch"
                title={t('Mandarin audio · English and Chinese subtitles', '普通话配音 · 中英字幕')}
                onClick={play}
                aria-label={t('Watch demo', '观看中文演示')}
              >
                <i>
                  <IconPlayerPlayFilled size={11} />
                </i>
                {t('Watch demo', '中文演示')} <small>{cfg.duration}</small>
              </button>
              <button
                className="guide"
                aria-label={t('Guide', '使用说明')}
                title={t('Guide', '使用说明')}
                onClick={() => dialog.current.showModal()}
              >
                <IconHelpCircle size={20} />
              </button>
              <LanguageSwitch />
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
                  aria-label={t('Demo account', '演示账户')}
                  disabled={busy}
                  value={actor}
                  onChange={(e) => {
                    const a = +e.target.value
                    run(() => refresh(a), t('Switched to ', '已切换到') + people[a])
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
          <Home
            {...artwork}
            launch={launch}
            market={market}
            state={state}
            now={now}
            go={go}
            error={error}
          />
        ) : isList ? (
          <Market
            state={state}
            now={now}
            go={go}
            busy={busy}
            launch={launch}
            error={error}
            reload={() => run(() => refresh(), t('Refreshed', '数据已刷新'))}
          />
        ) : (
          <main className="workspace">
            <section key={screen} aria-busy={busy}>
              <div className="sectionTop">
                <span className="tag">
                  {screen === 'new'
                    ? cfg.sub
                    : t('Sale #', '预售 #') + String(screen).padStart(3, '0')}
                </span>
                {row ? (
                  <div className="tools">
                    <Copy value={location.origin + '/#' + row.id}>
                      <IconLink size={15} />
                      {t('Copy link', '复制链接')}
                    </Copy>
                    <button
                      aria-label={t('Refresh', '刷新')}
                      onClick={() => run(() => refresh(), t('Refreshed', '数据已刷新'))}
                    >
                      <IconRefresh size={17} />
                    </button>
                  </div>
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
                  <div className="empty">
                    <IconListDetails size={38} stroke={1.2} />
                    {t('Sale not found', '找不到这轮预售')}
                    <button onClick={market}>
                      {t('Back to market', '返回市场')}
                      <IconArrowRight size={16} />
                    </button>
                  </div>
                )}
              </fieldset>
              {busy && <div className="pending" />}
              {error && <p role="alert">{error}</p>}
            </section>
            <Scene {...artwork} />
          </main>
        )}
        <footer>
          <span>
            <i />{' '}
            {home ? (
              t('Local demo', '本地演示')
            ) : (
              <>
                {t('Local testnet', '本地开发链')} <em>·</em> Anvil 31337
              </>
            )}
          </span>
          {!home && (
            <span>
              <IconCube size={15} /> {t('Contract', '合约')} <Copy value={state.address} />
            </span>
          )}
          {tx && !home && (
            <span key={tx.hash} role="status" className="receipt">
              <IconCircleCheck size={16} />
              {t('Confirmed', '交易已确认')} <Copy value={tx.hash} />
            </span>
          )}
          <div className="motionGroup">
            {!home && <span className="testLabel">{t('Test assets only', '仅使用测试资产')}</span>}
            {system ? (
              !home && <span>{t('Reduced motion', '已减少动态效果')}</span>
            ) : (
              <button
                className="motion"
                title={moving ? t('Pause motion', '暂停动效') : t('Enable motion', '开启动效')}
                onClick={toggle}
                aria-label={moving ? t('Pause motion', '暂停动效') : t('Enable motion', '开启动效')}
              >
                <span className="wave" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                {!home && (moving ? t('Motion on', '动效开启') : t('Motion off', '动效关闭'))}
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
        <dialog ref={dialog} aria-label={t('Guide', '使用说明')}>
          <button
            className="close"
            aria-label={t('Close', '关闭')}
            onClick={() => dialog.current.close()}
          >
            <IconX size={20} />
          </button>
          <h2>
            {t('Using', '如何使用')} {cfg.name}
          </h2>
          <ol>
            {cfg.help.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p>
            {t(
              'Use the account menu to try three roles on the local testnet. Keep real funds and sensitive information out of this demo.',
              '右上角可切换三个演示账户。操作只在本机有效，请勿使用真实资金或敏感信息。',
            )}
          </p>
          <Info
            items={[
              [t('Account', '当前地址'), <Copy value={user} />],
              [t('Test balance', '测试余额'), Number(state.balance).toFixed(3) + ' ETH'],
              [t('Contract', '合约地址'), <Copy value={state.address} />],
              [t('Latest block', '最近读取的区块'), state.block],
            ]}
          />
        </dialog>
      </div>
    )
  }
  createRoot(document.querySelector('#root')).render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  )
}
