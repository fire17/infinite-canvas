#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises'
import {
  original,
  boards,
  readingOps,
  createCanvas,
  transfer,
  inbound,
  surface,
} from './public/boards.js'
import { metric } from './public/instruments.js'
import { capture, format, stories, locate, saveStory } from './public/story-model.js'
import { isThought } from './public/neural.js'
import { add, stroke, Graph } from './public/core.js'
import { createInterface } from 'node:readline'
const [cmd = 'help', ...a] = process.argv.slice(2)
const url = 'http://127.0.0.1:' + (process.env.PORT || 4178) + '/api/'
const actor = process.env.IC_ACTOR || 'cli'
const log = (v) => console.log(JSON.stringify(v))
async function check(r) {
  if (!r.ok) throw Error((await r.json()).error || r.statusText)
  return r
}
async function get(k) {
  return (await check(await fetch(url + k))).json()
}
let token
async function post(k, data) {
  token ??= (await get('session')).token
  const binary = data instanceof Uint8Array
  return (
    await check(
      await fetch(url + k, {
        method: 'POST',
        headers: {
          'x-canvas-token': token,
          'Content-Type': binary ? 'application/octet-stream' : 'application/json',
        },
        body: binary ? data : JSON.stringify(data),
      })
    )
  ).json()
}
async function commit(ops, note = cmd, base) {
  const { event } = await post('ops', { actor, ops, note, base })
  log({ rev: event.rev, ids: event.changes.map((o) => o.id) })
}
try {
  switch (cmd) {
    case 'reading': {
      const g = new Graph(await get('state'))
      await commit(readingOps(g, a[0], a.slice(1)), 'Create reading board', g.rev)
      break
    }
    case 'canvases':
    case 'canvas':
    case 'link':
    case 'copy':
    case 'references': {
      const g = new Graph(await get('state'))
      if (cmd === 'canvases')
        log(
          boards(g).map(({ id, name, generated }) => ({
            id,
            name,
            generated: !!generated,
            layers: g
              .children(id)
              .filter((n) => !['canvas', 'property', 'bookmark'].includes(n.kind)).length,
          }))
        )
      else if (cmd === 'references')
        log(
          inbound(g, a[0]).map(({ id, parent, name }) => ({
            id,
            parent,
            name,
            canvas: surface(g, { space: id }),
          }))
        )
      else {
        if (!a[0]) throw Error('Provide a name or source ID')
        const ops =
          cmd === 'canvas'
            ? [createCanvas(a[0], a[1] === 'paper' ? 'paper' : 'ink')]
            : transfer(g, [a[0]], a[1], cmd)
        await commit(ops, cmd + ' · ' + a[0], g.rev)
      }
      break
    }
    case 'stories':
    case 'story':
    case 'frame': {
      const graph = new Graph(await get('state'))
      if (cmd === 'stories') {
        log(
          stories(graph).map((n) => ({
            id: n.id,
            title: n.name,
            version: n.version,
            frames: n.value.frames.length,
          }))
        )
      } else if (cmd === 'story') {
        const [title, ...places] = a
        if (!title || !places.length) throw Error('Provide a title and one or more space IDs')
        const frames = places.map((space) => {
          const raw = graph.get(space)
          const n = original(graph, raw)
          if (!n || raw.kind === 'gateway')
            throw Error('Unknown space or unplaced gateway ' + space)
          const z =
            !n.parent || n.kind === 'canvas'
              ? 1
              : isThought(n)
                ? 0.413
                : n.kind === 'space'
                  ? 0.84
                  : 0.63
          return capture(
            graph,
            {
              space: n.id,
              chain: graph
                .path(space)
                .slice(1)
                .map((m) => m.id),
              camera: { x: 0, y: 0, z },
            },
            { notes: n.value?.detail || '' }
          )
        })
        await commit([saveStory({ format, title, frames })], 'Build story')
      } else {
        const f = stories(graph).find((n) => n.id === a[0])?.value.frames[Number(a[1]) - 1]
        if (!locate(graph, f)) throw Error('Missing story, frame or destination')
        log(await post('go', { id: f.space, camera: f.camera, chain: f.chain }))
      }
      break
    }
    case 'find':
      log(await get('research?q=' + encodeURIComponent(a.join(' '))))
      break
    case 'inside':
      log(await get('research?id=' + encodeURIComponent(a[0] || 'sea')))
      break
    case 'trace':
    case 'follow': {
      const [id, target] = a
      if (!id || !target) throw Error('Supply source and destination IDs')
      const result = await get('research?' + new URLSearchParams({ id, target }))
      if (cmd === 'trace') log(result)
      else {
        if (!result.route) throw Error('No verified route')
        log(await post('go', result.route))
      }
      break
    }
    case 'refresh':
      log(await post('research/refresh', {}))
      break
    case 'apps':
      log(
        (await get('state')).nodes
          .filter((n) => n.kind === 'app')
          .map((n) => ({ id: n.id, name: n.name, source: n.value.source, reading: metric(n) }))
      )
      break
    case 'feed': {
      const n = (await get('state')).nodes.find((n) => n.kind === 'app' && n.id === a[0])
      if (!n || n.value.mode === 'route') throw Error('Choose a numeric instrument from ic apps')
      const value = { ...n.value, hold: null }
      if (a[1] === 'mock') {
        value.source = 'mock'
        delete value.data
      } else {
        value.source = 'external'
        value.data = JSON.parse(a[1])
      }
      await commit(
        [{ op: 'set', id: n.id, ifVersion: n.version, data: { value } }],
        'Connect ' + n.name
      )
      break
    }
    case 'route':
      log(a[0] ? await post('route', { ...JSON.parse(a[0]), actor }) : await get('route'))
      break
    case 'changes':
      log(await get('changes?since=' + Number(a[0] || 0)))
      break
    case 'view':
    case 'state':
    case 'health':
    case 'graph':
    case 'history':
    case 'lab':
      log(await get(cmd))
      break
    case 'see': {
      const file = a[0] || 'viewport.jpg'
      await writeFile(
        file,
        new Uint8Array(await (await check(await fetch(url + 'frame'))).arrayBuffer())
      )
      log({ file, view: await get('view') })
      break
    }
    case 'go':
      log(
        await post('go', {
          id: a[0],
          camera: a.length >= 4 ? { x: +a[1], y: +a[2], z: +a[3] } : undefined,
        })
      )
      break
    case 'add':
      await commit([add(a[0], a[1], a[2], JSON.parse(a[3] || '{}'))])
      break
    case 'draw':
      await commit([stroke(a[0], JSON.parse(a[1]), a[2] || '#fa6335', Number(a[3] || 5))])
      break
    case 'image': {
      const { src } = await post('asset', await readFile(a[1]))
      await commit([add(a[0], 'image', 'Image', { src, ...JSON.parse(a[2] || '{}') })])
      break
    }
    case 'set':
      await commit([
        {
          op: 'set',
          id: a[0],
          data: JSON.parse(a[1]),
          ...(a[2] ? { ifVersion: Number(a[2]) } : {}),
        },
      ])
      break
    case 'batch': {
      const b = JSON.parse(await readFile(a[0], 'utf8'))
      await commit(b.ops || b, b.note, b.base)
      break
    }
    case 'stream':
      for await (const line of createInterface({ input: process.stdin })) {
        if (!line.trim()) continue
        const m = JSON.parse(line)
        await commit(m.ops || (Array.isArray(m) ? m : [m]), m.note, m.base)
      }
      break
    case 'watch': {
      const r = await check(await fetch(url + 'events'))
      for await (const chunk of r.body) process.stdout.write(chunk)
      break
    }
    default:
      console.log(`Infinite Canvas   ·   ic <command>
canvases | canvas NAME [paper]  list or create workspaces
link SOURCE DEST | copy SOURCE DEST   link or copy a branch
references ID                   show linked placements
reading NAME SOURCE...          arrange 1–6 records on a new reading board
stories | story TITLE ID...    list stories or create a camera path
frame STORY_ID NUMBER          fly live viewers to a frame (one-based)
find QUERY | inside [ID]       search or inspect local research
trace FROM TO | follow FROM TO get a connection or travel along it
refresh                        reread the local projection
view | see [output.jpg] | state | graph | history | health | lab | watch
route [JSON] | changes [REV]    save progress or replay edits
apps                           list instruments and current readings
feed ID JSON_ARRAY|mock        replace samples or restore simulation
go ID [X Y Z]                  fly all live viewers
add PARENT KIND NAME [JSON]    insert object
draw PARENT POINTS [HEX SIZE]  draw a polyline
image PARENT FILE [JSON]       insert a raster asset
set ID JSON [VERSION]          patch only if unchanged
batch FILE                     apply one atomic array or {ops,base,note}
stream                         read JSON lines on stdin, ACK each revision
Set IC_ACTOR and PORT per client. Server defaults to loopback port 4178.`)
  }
} catch (e) {
  console.error(e.message === 'fetch failed' ? 'Start the studio with npm start.' : e.message)
  process.exitCode = 1
}
