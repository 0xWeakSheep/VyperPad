import { useEffect, useRef } from 'react'

const finishes = [
  { name: 'Arancio', color: '橙色', file: 'scene.webp' },
  { name: 'Blu', color: '蓝色', file: 'blue.webp' },
  { name: 'Verde', color: '绿色', file: 'green.webp' },
]

export function Scene({ finish, choose, moving }) {
  const frame = useRef(null)
  useEffect(() => {
    if (!moving) return
    const el = frame.current
    function follow(e) {
      if (e.pointerType === 'touch') return
      const rect = el.getBoundingClientRect()
      el.style.setProperty('--x', ((e.clientX - rect.left) / rect.width - 0.5) * 16 + 'px')
      el.style.setProperty('--y', ((e.clientY - rect.top) / rect.height - 0.5) * 12 + 'px')
    }
    function reset() {
      el.style.removeProperty('--x')
      el.style.removeProperty('--y')
    }
    el.addEventListener('pointermove', follow)
    el.addEventListener('pointerleave', reset)
    return () => {
      reset()
      el.removeEventListener('pointermove', follow)
      el.removeEventListener('pointerleave', reset)
    }
  }, [moving])
  return (
    <div className="studio" ref={frame}>
      <div className="speed" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="machine" aria-hidden="true">
        {finishes.map((f, i) => (
          <img
            key={f.file}
            src={'/' + f.file}
            alt=""
            draggable={false}
            width={1536}
            height={1024}
            className={i === finish ? 'selected' : ''}
            fetchPriority={i === 0 ? 'high' : 'low'}
          />
        ))}
      </div>
      <div className="paint" role="group" aria-label="选择飞行器涂装">
        <span lang="it">
          0{finish + 1}
          <em>/</em>
          {finishes[finish].name}
        </span>
        {finishes.map((f, i) => (
          <button
            type="button"
            key={f.file}
            aria-label={f.color + '涂装'}
            aria-pressed={i === finish}
            title={f.color + '涂装'}
            onClick={() => choose(i)}
          >
            <i />
          </button>
        ))}
      </div>
    </div>
  )
}
