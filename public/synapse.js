import { portalInfo, routeOf, stepNode, via } from './paths.js'
import { sheet, marker } from './sheet.js'
import { isThought } from './neural.js'
import { convert } from './core.js'

import { root, region, captions, label, smallRecord, type as display } from './orbits.js'
export { statusInk } from './orbits.js'

function returnMark(g, info) {
  g.fillStyle = '#201c35'
  g.beginPath()
  g.roundRect(-716, -292, 1432, 584, 98)
  g.fill()
  g.strokeStyle = '#c9b6ff'
  g.lineWidth = 12
  g.stroke()
  label(
    g,
    '↶  BACK ' + info.levels + ' LEVEL' + (info.levels === 1 ? '' : 'S'),
    0,
    -135,
    87,
    '#c9b6ff',
    620
  )
  label(g, info.target.name, 0, 65, 158, '#f4f2ff', 560, 1210, display)
}
export function drawMind(g, graph, view, env, content, drawObject, drawArt) {
  const { W, H, scale } = env
  const path = routeOf(graph, view)
  if (path[1]?.kind === 'canvas' && !path[1].via) path.shift()
  function ground(n, c) {
    if (n.kind === 'canvas' || n.value?.frozen) sheet(g, n, c, env, graph)
    else if (graph.get('sea').theme === 'mind') root(g, c, scale, W, H, content('sea'), graph, view)
    else drawArt(g, c)
  }
  const cams = []
  let start = path.length - 1
  cams[start] = view.camera
  // Multi-stop flights may still report the common ancestor while the whole
  // viewport is already inside a descendant. Narrow the paint work first.
  for (let hop = 0; hop < 24 && cams[start].z > 1; hop++) {
    const c = cams[start]
    const r = Math.hypot(W, H) / (2 * scale * c.z)
    const inside = content(path[start].id).find(
      (n) =>
        isThought(n) &&
        !(n.kind === 'gateway' && !view.loops && portalInfo(graph, n, path)?.index >= 0) &&
        Math.hypot(c.x - n.x, c.y - n.y) + r < n.w * 0.38
    )
    if (!inside) break
    const gate = stepNode(graph, inside)
    path.push(gate)
    cams[++start] = convert(c, gate, true)
  }
  // Rebase at the innermost opaque region covering the viewport. Ancestors
  // contribute no pixels there. Keep overlays in normal painter's order.
  let top = 0
  for (let i = start; i > 0; i--) {
    const c = cams[i]
    if (
      (Math.hypot(c.x, c.y) + Math.hypot(W, H) / 2 / c.z / scale < 610 && isThought(path[i])) ||
      c.z > 1e11
    ) {
      top = i
      break
    }
    cams[i - 1] = convert(c, path[i], false)
  }
  if (!top) ground(path[0], cams[0])
  else {
    g.fillStyle = '#090d18'
    g.fillRect(0, 0, W, H)
  }
  if (!view.focus) view.dials = []
  const tasks = [],
    labels = []
  const descend = (parent, c, i, level, lineage) => {
    const list = content(parent)
    if (view.preview?.parent === parent) tasks.push([view.preview, c, -1, level])
    for (let k = list.length - 1; k >= 0; k--) {
      const n = list[k]
      if (view.preview?.id === n.id) continue
      const a = i >= 0 && i < start && via(path[i + 1]) === n.id ? i + 1 : -1
      tasks.push([n, c, a, level, lineage])
    }
  }
  if (top) {
    // A pen mark placed on top of a parent remains in front at deeper scales.
    // Skip only the already occluded backdrop and its geometry.
    let earliest = top
    for (let i = top; i > 0 && cams[i].z < 1e9; i--) {
      cams[i - 1] = convert(cams[i], path[i], false)
      earliest = i - 1
    }
    for (let j = earliest; j < top; j++) {
      const list = content(path[j].id)
      const border = list.findIndex((n) => n.id === via(path[j + 1]))
      if (view.preview?.parent === path[j].id) tasks.push([view.preview, cams[j], -1, 0])
      for (let k = list.length - 1; k > border; k--) {
        const n = list[k]
        if (!n.generated && view.preview?.id !== n.id) tasks.push([n, cams[j], -1, 0])
      }
    }
    tasks.push([path[top], cams[top - 1], top, 0, path.slice(0, top)])
  } else descend(path[0].id, cams[0], 0, 0, [path[0]])
  let rendered = 0
  while (tasks.length) {
    const task = tasks.pop()
    if (!task) {
      g.restore()
      continue
    }
    const [raw, parent, i, level, lineage = []] = task
    const n = stepNode(graph, raw)
    if (!n) continue
    const c = i >= 0 ? cams[i] : convert(parent, n, true)
    const s = c.z * scale,
      w = 1600 * s,
      x = W / 2 - c.x * s,
      y = H / 2 - c.y * s
    const r = w * (n.value?.role === 'sphere' ? 0.89 : 0.62)
    if (i < 0 && (w < 0.8 || level > 64 || x + r < 0 || x - r > W || y + r < 0 || y - r > H)) {
      if (isThought(n) || w < 0.8 || level > 64) continue
    }
    const ref = graph.get(n.via || raw.id)
    const linked = ref?.kind === 'reference'
    const selected = raw.id === view.selected && !view.focus
    if (
      linked &&
      i < 0 &&
      lineage.some((a) => a.id === n.id) &&
      !view.expanding?.has(ref.id) &&
      (!view.loops || level > 8)
    ) {
      g.save()
      g.translate(x, y)
      g.scale(s, s)
      returnMark(g, portalInfo(graph, ref, lineage))
      g.restore()
      continue
    }
    if (linked || raw.copiedFrom || (selected && n.kind === 'imprint'))
      marker(
        g,
        raw,
        n,
        x,
        y,
        w,
        selected,
        ref?.value?.slot != null || (selected && !raw.copiedFrom && !linked)
      )
    if (n.kind === 'reference') continue
    if (
      (linked && (n.kind === 'canvas' || n.id === 'sea')) ||
      (n.kind === 'space' && n.value?.frozen)
    ) {
      g.save()
      g.beginPath()
      g.rect(x - w / 2, y - (w * 9) / 32, w, (w * 9) / 16)
      g.clip()
      tasks.push(null)
      ground(n, c)
    } else if (isThought(n) && n.value) {
      if (w < 2.85 && i < 0) continue
      if (w < 17 && i < 0 && raw.kind !== 'gateway') {
        smallRecord(g, n, x, y, w)
        rendered++
        continue
      }
      g.save()
      g.translate(x, y)
      g.scale(s, s)
      const info = portalInfo(graph, raw, lineage)
      const folded =
        raw.kind === 'gateway' &&
        info?.index >= 0 &&
        i < 0 &&
        !view.loops &&
        !view.expanding?.has(raw.id)
      if (folded) returnMark(g, info)
      else {
        if (
          !view.focus &&
          w >= 125 &&
          ['sphere', 'lane'].includes(n.value.role) &&
          lineage[0]?.id === 'sea' &&
          !lineage.some((a) => a.via) &&
          !n.via
        )
          view.dials.push({ n, x, y, w })
        region(
          g,
          n,
          w >= 240 ? content(n.id) : [],
          w,
          info,
          graph,
          !view.focus && [view.hotGroup, view.hotObject].includes(n.id),
          !view.focus && view.hotObject
        )
      }
      g.restore()
      if (folded) continue
      if (w >= 30 && !(ref?.value?.slot > 0 && w < 175)) labels.push({ n, x, y, w, info, ref })
      rendered++
    } else if (linked) {
      const source = graph.get(n.id)
      drawObject(g, source, convert(c, source, false))
    } else if (parent) drawObject(g, n, parent)
    if (linked && w < 2 && i < 0) continue
    if ((i >= 0 || w > 25 || !isThought(n)) && graph.byParent.has(n.id))
      descend(n.id, c, i, level + 1, [...lineage, n])
  }
  g.save()
  captions(g, labels, W, H, view, graph)
  g.restore()
  view.drawn = rendered
}
