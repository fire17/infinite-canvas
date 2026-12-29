// Public example built only from named source files in this checkout.
// No user-selected projection, environment value, file content or path is embedded.
import { readFile } from 'node:fs/promises'
import { posix } from 'node:path'
const groups = [
  ['Engine', 'core neural paths boards'],
  ['Agents', 'agents probe'],
  ['Navigation', 'navigation atlas tunnel depth motion path-editor'],
  ['Sync', 'connection'],
  ['API', 'start providers routes research'],
  ['Instruments', 'instruments lab'],
  ['Interface', 'ui mind-ui icons board-ui explorer'],
  ['Studio', 'studio input story story-model stage documents'],
  ['Renderer', 'paint synapse cosmos sheet orbits network'],
]
export async function modules() {
  const nodes = [],
    edges = [],
    sources = [],
    names = groups.map(([name]) => name)
  for (const [i, [group, files]] of groups.entries()) {
    for (const id of files.split(' ')) {
      const source = i === 4 ? 'server/' + id + '.mjs' : 'public/' + id + '.js'
      const text = (await readFile(new URL('../' + source, import.meta.url), 'utf-8')).replaceAll(
        '\r',
        ''
      )
      const functions = [
        ...text.matchAll(/^export (?:async )?(?:function|class|const|let) (\w+)/gm),
      ]
        .map((m) => m[1])
        .slice(0, 16)
      const lines = text.trimEnd().split('\n').length
      nodes.push({
        id,
        label: posix.basename(source),
        source,
        lane: 'area' + i,
        group: group + ' modules',
        state: lines + ' lines',
        detail: functions.length ? 'Exports · ' + functions.join(', ') : 'Module initialization',
      })
      sources.push(text)
    }
  }
  for (const [i, src] of sources.entries()) {
    for (const match of src.matchAll(/\bfrom\s+['"](\.{1,2}\/[^'"]+\.m?js)['"]/g)) {
      const path = posix.join(posix.dirname(nodes[i].source), match[1])
      const j = nodes.findIndex((n) => n.source === path)
      if (j >= 0 && !edges.some(([a, b]) => a === i && b === j))
        edges.push([i, j, 'imports', nodes[i].label + ' imports ' + nodes[j].label])
    }
  }
  return { names, nodes, edges, date: 'Source tree' }
}
