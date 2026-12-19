// Tiny moving fibres and paper fragments drift on a breeze. Each one turns independently.
export function ambience(c, t, flecks, cursor) {
  for (const [a, b, d, k] of flecks) {
    const progress = (b + t * (0.03 + d * 0.037)) % 1
    let x = 340 + progress * 1320
    let y = 838 - a * 520 - progress * 267 + Math.sin(t * 0.58 + k * 27) * 51
    const angle = t * (0.75 + k) + d * 32
    const distance = Math.hypot(x - cursor.x, y - cursor.y)
    const wind = Math.max(0, 1 - distance / 185) ** 2
    x += (x - cursor.x) * wind * 1.3
    y -= wind * 45
    const size = 2 + k ** 4 * 10
    c.save()
    c.translate(x, y)
    c.rotate(angle * 0.5 + wind * 0.9)
    c.scale(size, size * Math.cos(angle))
    c.globalAlpha = (0.19 + 0.53 * k) * Math.sin(progress * Math.PI)
    c.fillStyle = d < 0.48 ? '#bd2417' : '#34312c'
    c.beginPath()
    c.moveTo(-0.6, 0.07)
    c.lineTo(0.68, -0.26)
    c.lineTo(0.04, 0.27)
    c.fill()
    c.restore()
  }
}
