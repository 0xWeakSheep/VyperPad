import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
for (const file of fs.readdirSync('contracts').filter((f) => f.endsWith('.vy'))) {
  const source = 'contracts/' + file
  const [abi, bytecode] = execFileSync(
    process.env.VYPER || 'vyper',
    ['-f', 'abi,bytecode', source],
    { encoding: 'utf8' },
  )
    .trim()
    .split('\n')
  const data = JSON.stringify({ abi: JSON.parse(abi), bytecode }, null, 2) + '\n'
  const output = 'artifacts/' + file.replace('.vy', '.json')
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(output, 'utf8') !== data) throw Error('Recompile ' + file)
  } else fs.writeFileSync(output, data)
}
