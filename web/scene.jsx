import { memo, useEffect, useRef } from 'react'
import { ambience } from './art.js'
import { plates } from './story.jsx'

const W = 1672,
  H = 941
export const Scene = memo(function Scene({ moving, file }) {
  const plane = useRef(null),
    canvas = useRef(null)
  useEffect(() => {
    if (!moving) return
    const target = plane.current,
      surface = canvas.current
    const c = surface.getContext('2d')
    if (!c) return
    const flecks = Array.from({ length: 41 }, () => [
      Math.random(),
      Math.random(),
      Math.random(),
      Math.random(),
    ])
    const cursor = { x: -1e3, y: -1e3 }
    let id,
      last = 0,
      t = 0,
      x = 0,
      y = 0,
      dx = 0,
      dy = 0
    function move(e) {
      if (e.pointerType === 'touch') return
      dx = e.clientX / innerWidth - 0.5
      dy = e.clientY / innerHeight - 0.5
      const b = surface.getBoundingClientRect()
      cursor.x = ((e.clientX - b.x) / b.width) * W
      cursor.y = ((e.clientY - b.y) / b.height) * H
    }
    function reset() {
      dx = dy = 0
      cursor.x = cursor.y = -1e3
    }
    function frame(ms) {
      id = requestAnimationFrame(frame)
      if (ms - last < 32) return
      t += Math.min(0.075, (ms - last) * 0.001)
      last = ms
      x += (dx - x) * 0.085
      y += (dy - y) * 0.085
      target.style.setProperty('--mx', (x * 17).toFixed(2) + 'px')
      target.style.setProperty('--my', (y * 12).toFixed(2) + 'px')
      c.clearRect(0, 0, W, H)
      ambience(c, t, flecks, cursor)
    }
    function visibility() {
      cancelAnimationFrame(id)
      if (!document.hidden) id = requestAnimationFrame(frame)
    }
    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', reset)
    document.addEventListener('visibilitychange', visibility)
    visibility()
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', reset)
      document.removeEventListener('visibilitychange', visibility)
      target.style.removeProperty('--mx')
      target.style.removeProperty('--my')
      c.clearRect(0, 0, W, H)
    }
  }, [moving])
  return (
    <div className="scenery" aria-hidden="true">
      <div className="plane" ref={plane}>
        {plates.map((item, i) => (
          <img
            alt=""
            key={item.file}
            src={'/' + item.file}
            className={file === item.file ? 'current' : ''}
            fetchPriority={i === 0 ? 'high' : 'low'}
            width={W}
            height={H}
            draggable={false}
          />
        ))}
        <canvas ref={canvas} width={W} height={H} />
      </div>
      <svg className="grain" width="100%" height="100%">
        <defs>
          <filter id="fibre">
            <feTurbulence
              type="fractalNoise"
              baseFrequency=".71"
              numOctaves="3"
              stitchTiles="stitch"
            />
          </filter>
          <pattern id="paper" width="164" height="164" patternUnits="userSpaceOnUse">
            <rect width="164" height="164" filter="url(#fibre)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#paper)" />
      </svg>
    </div>
  )
})
