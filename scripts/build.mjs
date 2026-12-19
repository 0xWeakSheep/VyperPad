import { build } from 'esbuild'
import fs from 'node:fs'
await build({
  entryPoints: ['web/app.jsx'],
  bundle: true,
  target: 'es2022',
  format: 'esm',
  minify: true,
  outdir: 'dist',
  jsx: 'automatic',
  inject: fs.existsSync('web/buffer.js') ? ['web/buffer.js'] : [],
})
fs.copyFileSync('web/index.html', 'dist/index.html')
