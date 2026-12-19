// Path lights travel down the edges of the different glass layers.
const seams = [
  [763, 180, 1187, 366, 1611, 178],
  [835, 357, 1193, 490, 1544, 349],
  [897, 470, 1193, 604, 1475, 464],
  [966, 608, 1180, 706, 1400, 605],
]
export function ambience({ c, t, dots, px, py, cursor, glow }) {
  c.globalCompositeOperation = 'lighter'
  for (const [a, b, d, f] of dots) {
    const y = 941 - ((b * 941 + t * (10 + 34 * d)) % 941)
    const x = 521 + 1151 * a + Math.sin(t * f + f * 129) * 14 + px * d * 75
    c.fillStyle = 'rgba(212,255,63,' + (0.2 + 0.36 * Math.sin(t * 2 + f * 80) ** 2) + ')'
    c.fillRect(x, y, 1.2 + d, d * 5 + 1)
  }
  for (let i = 0; i < seams.length; i++) {
    const [x0, y0, x1, y1, x2, y2] = seams[i]
    const f = (t * 0.25 + i * 0.24) % 1
    if (f > 0.78) continue
    for (const side of [-1, 1]) {
      const ratio = f / 0.78
      const x = x1 + ((side === 1 ? x2 : x0) - x1) * ratio,
        y = y1 + ((side === 1 ? y2 : y0) - y1) * ratio
      c.globalAlpha = Math.sin(Math.PI * ratio) ** 2
      glow(x, y, 39, '#ceff3860', 0.52)
      glow(x, y, 10, '#f4ff9bbe')
    }
  }
  c.globalAlpha = 1
  glow(1176, 828 + py * 5, 143 + 20 * Math.sin(t * 2), '#c5fe3491', 0.085)
  glow(cursor.x, cursor.y, 245, '#dcff681e')
}
