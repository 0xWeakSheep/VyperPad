// Original high-DPI canvas artwork in a 550 × 370 design space.
export function draw(c) {
  c.scale(2, 2)
  const pi = Math.PI
  const grad = (x, y, u, v, colors) => {
    const g = c.createLinearGradient(x, y, u, v)
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
    return g
  }
  function oval(x, y, w, h, color, stroke = false, width = 1) {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, pi * 2)
    if (stroke) {
      c.strokeStyle = color
      c.lineWidth = width
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  function poly(color, ...pts) {
    c.beginPath()
    pts.forEach(([x, y]) => c.lineTo(x, y))
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  function rect(x, y, w, h, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  let seed = 36
  function rnd() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function star(x, y, r, col) {
    c.fillStyle = col
    c.beginPath()
    c.moveTo(x, y - r)
    c.quadraticCurveTo(x, y, x + r * 0.72, y)
    c.quadraticCurveTo(x, y, x, y + r)
    c.quadraticCurveTo(x, y, x - r * 0.72, y)
    c.quadraticCurveTo(x, y, x, y - r)
    c.fill()
  }
  c.save()
  c.translate(295, 220)
  c.rotate(-0.24)
  for (let i = 0; i < 6; i++) oval(0, 0, 182 + i * 45, 64 + i * 19, '#ccff8e32', true)
  c.restore()
  for (let i = 0; i < 65; i++) oval(rnd() * 550, rnd() * 360, 1, 1, '#edffc871')
  function coin(x, y, r, a) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.scale(r, r)
    const metal = grad(-112, 0, 112, 0, [
      '#416023',
      '#c4f646',
      '#749b22',
      '#2a4613',
      '#c3fc3d',
      '#e4ff93',
      '#5e8224',
    ])
    for (let j = 24; j > 0; j--) oval(0, j, 112, 56, metal)
    for (let i = 0; i < 88; i++) {
      let t = (i * pi) / 88
      rect(Math.cos(t) * 111, Math.sin(t) * 56, 1, 22, 0.3, '#181f1559')
    }
    oval(0, 0, 112, 56, grad(-65, -48, 60, 52, ['#faffb1', '#cfff52', '#8dba26']))
    oval(0, 0, 100, 48, '#638d20', true, 2)
    oval(1, 2, 99, 48, '#edff98', true, 1.5)
    c.scale(1, 0.52)
    poly('#213621', [-63, -44], [-18, -44], [0, 0], [40, -44], [71, -44], [0, 57], [-17, 57])
    c.restore()
  }
  coin(298, 256, 1.12, 0)
  coin(298, 225, 1.12, 0)
  coin(298, 194, 1.12, 0)
  coin(264, 87, 1.12, -0.36)
  coin(458, 189, 0.42, 0.72)
  coin(96, 184, 0.35, -0.68)
  star(106, 81, 25, '#edffae')
  star(427, 40, 15, '#edffae')
  star(145, 267, 12, '#edffae')
}
