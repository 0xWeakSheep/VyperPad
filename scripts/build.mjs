import { build } from 'esbuild'
import fs from 'node:fs'
await build({
  entryPoints: ['web/app.jsx'],
  bundle: true,
  external: ['/*.woff2', '/mark.svg'],
  target: 'es2022',
  format: 'esm',
  minify: true,
  outdir: 'dist',
  jsx: 'automatic',
  inject: fs.existsSync('web/buffer.js') ? ['web/buffer.js'] : [],
})
fs.copyFileSync('web/index.html', 'dist/index.html')

for (const file of [
  'mark.svg',
  'scene.webp',
  'blue.webp',
  'green.webp',
  'display.woff2',
  'latin.woff2',
])
  fs.copyFileSync('web/assets/' + file, 'dist/' + file)
