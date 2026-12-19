import { useRef } from 'react'
import { IconArrowUpRight, IconPlayerPlayFilled } from '@tabler/icons-react'

// The two outcomes are alternatives. Only the actual sale can change the on-chain state.
export const plates = [
  {
    file: 'scene.webp',
    seal: '壹',
    title: '代币预售',
    subtitle: 'Token Launchpad',
    label: '发行规则',
    lines: ['设定份数与期限，发行你的 ERC-20 代币。', '售罄即可领币，到期未售完可取回认购款。'],
  },
  {
    file: 'bloom.webp',
    seal: '贰',
    title: '售罄领币',
    subtitle: 'Token Claim',
    label: '售罄领币',
    lines: ['最后一份售出后，参与者就能按份领币。', '发起人可提取募集款，双方无需互相等待。'],
  },
  {
    file: 'return.webp',
    seal: '叁',
    title: '到期退款',
    subtitle: 'Refund',
    label: '到期退款',
    lines: ['到期时若未售罄，发起人不能提款。', '参与者可从合约取回自己支付的认购款。'],
  },
]

export function Story({ index, select, launch, market, play, duration, error }) {
  const plate = plates[index]
  const origin = useRef(null)
  const tabs = useRef(null)
  function step(delta, focus = false) {
    const next = (index + delta + plates.length) % plates.length
    select(next)
    if (focus) tabs.current.children[next].focus()
  }
  function swipe(e) {
    const start = origin.current
    origin.current = null
    if (!start || e.changedTouches.length !== 1) return
    const dx = e.changedTouches[0].clientX - start.x
    const dy = e.changedTouches[0].clientY - start.y
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) step(dx < 0 ? 1 : -1)
  }
  return (
    <main
      className="hero"
      aria-label="预售规则图解"
      onTouchStart={(e) => {
        origin.current =
          e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
      }}
      onTouchEnd={swipe}
      onTouchCancel={() => {
        origin.current = null
      }}
      onKeyDown={(e) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || e.altKey || e.metaKey || e.ctrlKey)
          return
        e.preventDefault()
        step(e.key === 'ArrowRight' ? 1 : -1, tabs.current.contains(e.target))
      }}
    >
      <div className="caption">
        <div aria-live="polite" aria-atomic="true">
          <div className="verse" key={plate.title} id="plate">
            <div className="kicker" lang="en">
              <i />
              {plate.subtitle}
            </div>
            <h1>
              {plate.title}
              <span className="seal" aria-hidden="true">
                {plate.seal}
              </span>
            </h1>
            <p>
              {plate.lines[0]}
              <br />
              {plate.lines[1]}
            </p>
          </div>
        </div>
        <div className="actions">
          <button className="start" onClick={index === 0 ? launch : market}>
            {index === 0 ? '发起预售' : '预售市场'}
            <IconArrowUpRight size={22} stroke={1.65} />
          </button>
          <button className="watch" onClick={play}>
            <i>
              <IconPlayerPlayFilled size={12} />
            </i>
            观看演示 <small>{duration}</small>
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
      <div className="folio" role="group" aria-label="切换预售图解" ref={tabs}>
        {plates.map((p, i) => (
          <button
            type="button"
            key={p.file}
            onClick={() => select(i)}
            aria-controls="plate"
            aria-pressed={index === i}
            aria-label={'图解 ' + (i + 1) + ' ' + p.label}
          >
            <span aria-hidden="true">0{i + 1}</span>
            {p.label}
          </button>
        ))}
      </div>
    </main>
  )
}
