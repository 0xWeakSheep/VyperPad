import { build } from 'esbuild'
import fs from 'node:fs'
await build({
  entryPoints: ['web/app.jsx'],
  bundle: true,
  external: ['/*.woff2'],
  target: 'es2022',
  format: 'esm',
  minify: true,
  outdir: 'dist',
  jsx: 'automatic',
  inject: fs.existsSync('web/buffer.js') ? ['web/buffer.js'] : [],
})
fs.copyFileSync('web/index.html', 'dist/index.html')

// Use the same Tabler mark as the header for the local favicon.
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { IconStack2 } from '@tabler/icons-react'
fs.writeFileSync(
  'dist/mark.svg',
  renderToStaticMarkup(React.createElement(IconStack2, { size: 40, color: '#bd3527', stroke: 2 })),
)
for (const file of ['scene.webp', 'bloom.webp', 'return.webp', 'display.woff2', 'latin.woff2'])
  fs.copyFileSync('web/assets/' + file, 'dist/' + file)
