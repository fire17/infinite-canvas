import { readFile } from 'node:fs/promises'
import { modules } from '../scripts/modules.mjs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { buildMind } from '../public/neural.js'
import { Graph } from '../public/core.js'
import { createHash } from 'node:crypto'
async function project() {
  if (process.env.IC_PROJECTION) return readFile(process.env.IC_PROJECTION, 'utf8')
  if (process.env.IC_MODULES) return JSON.stringify(await modules())
  const { stdout } = await promisify(execFile)(
    'python3',
    ['-I', '-B', fileURLToPath(new URL('./research.py', import.meta.url))],
    { timeout: 40000, maxBuffer: 12e6 }
  )
  return stdout
}
export async function readResearch() {
  const stdout = await project()
  const seed = buildMind(JSON.parse(stdout))
  const digest = createHash('sha256').update(stdout).digest('hex')
  return { seed, digest }
}
export function compose(seed, rows, rev) {
  const ids = new Set(seed.nodes.map((n) => n.id))
  for (const row of rows) ids.add(row.id)
  const orphaned = rows.map((n) =>
    ids.has(n.parent) ? n : { ...n, parent: 'sea', displacedFrom: n.parent }
  )
  return new Graph({ rev, nodes: [...seed.nodes, ...orphaned] })
}
