import { memo, useEffect, useRef } from 'react'
import { ambience } from './art.js'

// Use the artwork's own coordinate system, so highlights stay attached through responsive crops.
const W = 1672,
  H = 941
const tau = Math.PI * 2
export const Scene = memo(function Scene({ moving }) {
  const plane = useRef(null),
    canvas = useRef(null)
  useEffect(() => {
    if (!moving) return
    const target = plane.current,
      surface = canvas.current
    const ctx = surface.getContext('2d')
    if (!ctx) return
    let id,
      start = performance.now(),
      last = -100,
      px = 0,
      py = 0,
      dx = 0,
      dy = 0,
      age = 0
    const cursor = { x: -1000, y: -1000 }
    const rings = []
    const dots = Array.from({ length: 125 }, () => [
      Math.random(),
      Math.random(),
      Math.random(),
      Math.random(),
    ])
    function move(e) {
      if (e.pointerType === 'touch') return
      dx = e.clientX / innerWidth - 0.5
      dy = e.clientY / innerHeight - 0.5
      const bounds = surface.getBoundingClientRect()
      cursor.x = (W * (e.clientX - bounds.x)) / bounds.width
      cursor.y = (H * (e.clientY - bounds.y)) / bounds.height
    }
    function reset() {
      dx = dy = 0
      cursor.x = cursor.y = -1000
    }
    function pulse(e) {
      if (e.target.closest('button,a,dialog,select,section,input,textarea')) return
      const b = surface.getBoundingClientRect()
      if (rings.length > 4) rings.shift()
      rings.push([(W * (e.clientX - b.x)) / b.width, (H * (e.clientY - b.y)) / b.height, age])
    }
    function glow(x, y, r, col, k = 1) {
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(1, k)
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
      g.addColorStop(0, col)
      g.addColorStop(1, 'transparent')
      ctx.fillStyle = g
      ctx.fillRect(-r, -r, 2 * r, 2 * r)
      ctx.restore()
    }
    function frame(ms) {
      id = requestAnimationFrame(frame)
      if (ms - last < 30) return
      last = ms
      const t = (ms - start) / 1000
      age = t
      px += (dx - px) * 0.08
      py += (dy - py) * 0.08
      target.style.setProperty('--mx', (px * 24).toFixed(2) + 'px')
      target.style.setProperty('--my', (py * 15).toFixed(2) + 'px')
      ctx.clearRect(0, 0, W, H)
      ctx.save()
      ambience({ c: ctx, t, dots, px, py, cursor, glow, tau })
      ctx.restore()
      while (rings.length && t - rings[0][2] > 1.4) rings.shift()
      for (const [x, y, when] of rings) {
        const f = Math.max(0.001, (t - when) / 1.4)
        ctx.globalAlpha = 0.52 * (1 - f) ** 2
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(x, y, 150 * Math.sqrt(f), 0, tau)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
    function visibility() {
      cancelAnimationFrame(id)
      if (!document.hidden) {
        start = performance.now() - age * 1000
        id = requestAnimationFrame(frame)
      }
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', pulse, { passive: true })
    document.addEventListener('pointerleave', reset)
    visibility()
    return () => {
      cancelAnimationFrame(id)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', pulse)
      document.removeEventListener('pointerleave', reset)
      target.style.removeProperty('--mx')
      target.style.removeProperty('--my')
      ctx.clearRect(0, 0, W, H)
    }
  }, [moving])
  return (
    <div className="scenery" aria-hidden="true">
      <div className="plane" ref={plane}>
        <img alt="" src="/scene.webp" fetchPriority="high" width={W} height={H} draggable={false} />
        <canvas ref={canvas} width={W} height={H} />
      </div>
    </div>
  )
})
