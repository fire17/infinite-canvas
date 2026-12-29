import { surface } from './boards.js'
import { probe } from './probe.js'
import { app, commit, post, storeImage } from './connection.js'
import { add, stroke, clamp } from './core.js'
import { view, canvas, size, point, content, artURL, invalidate } from './paint.js'
import { fly } from './navigation.js'
import { $, btn, box, dialog, toast, esc, download, showRoute } from './ui.js'
let mode = 'local',
  running = false,
  controller,
  recorder,
  shared = true,
  recordUrl
const center = () => ({ x: view.camera.x, y: view.camera.y })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
function context() {
  const { W, H } = size()
  return {
    space: view.space,
    canvas: surface(app.graph, view),
    sourceVersion: app.session.sourceVersion,
    checked: app.session.refreshed,
    stale: app.offline || app.session.stale,
    camera: { ...view.camera },
    chain: view.chain,
    width: W,
    height: H,
    topLeft: point(0, 0),
    bottomRight: point(W, H),
    selection: view.selected,
    rev: app.graph.rev,
    nodes: content(view.space)
      .map(({ id, kind, name, x, y, w, h, version, value }) => ({
        id,
        kind,
        name: kind === 'reference' ? app.graph.get(value.target)?.name || name : name,
        x,
        y,
        w,
        h,
        version,
        target: kind === 'reference' ? value.target : undefined,
      }))
      .slice(0, 200),
  }
}
async function frame() {
  const dst = document.createElement('canvas'),
    f = Math.min(1, 1280 / canvas.width)
  dst.width = canvas.width * f
  dst.height = canvas.height * f
  dst.getContext('2d').drawImage(canvas, 0, 0, dst.width, dst.height)
  return new Promise((resolve) => dst.toBlob(resolve, 'image/jpeg', 0.82))
}
let busy = false
export async function shareView() {
  if (!app.server || busy || !shared || document.hidden) return
  busy = true
  try {
    await post('view', context())
    await post('frame', await frame())
  } catch {
  } finally {
    busy = false
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) shareView()
})
const examples = {
  deeper: 'Forward',
  inside: 'Connections',
  lookup: 'Find Genie',
  cloud: 'Open Purple Cloud',
  probe: 'Launch a probe',
  crane: 'Add a paper crane',
  flower: 'Draw a garden of flowers',
  stars: 'Draw a constellation',
  spiral: 'Draw a golden spiral',
  space: 'Create a portal called Cloud Forest',
  chart: 'Add a live dashboard',
  code: '[{"op":"add","id":"note-1","data":{"parent":"sea","kind":"text","name":"Note","value":"Bon voyage","w":290,"h":55}}]',
}
function example(k) {
  if (app.graph.get('sea')?.value?.unit === 'modules') {
    if (k === 'lookup') return 'Find navigation.js'
    if (k === 'cloud') return 'Trace core.js to lab.js'
  }
  return examples[k]
}
const label = {
  local: 'Local tools',
  ask: 'APIPlan · Vision',
  imagine: 'APIPlan · Image',
  code: 'Code mode',
}
export function agentPanel() {
  box(
    'panel',
    'Canvas agent',
    '<p>Choose how to work in this view.</p>' +
      Object.keys(label)
        .filter((k) => !['ask', 'imagine'].includes(k) || app.session[k])
        .map((k) =>
          btn(
            'mode:' + k,
            mode === k
              ? 'check'
              : k === 'code'
                ? 'code-xml'
                : k === 'imagine'
                  ? 'image'
                  : 'sparkles',
            label[k],
            label[k],
            'wide ' + (mode === k ? 'soft' : '')
          )
        )
        .join('') +
      (mode === 'local'
        ? '<h3>Try a local command</h3>' +
          Object.keys(examples)
            .filter((k) =>
              app.session.research
                ? !['probe', 'crane', 'flower', 'code'].includes(k)
                : !['deeper', 'inside', 'lookup', 'cloud', 'code'].includes(k)
            )
            .map((k) => btn('example:' + k, 'arrow-up-right', example(k), example(k), 'wide grow'))
            .join('') +
          (app.session.research
            ? '<p>Try “trace A to B” with two project names, “forward”, “connections” or “write a note”. Source records are read-only. Drawings stay on this computer.</p>'
            : '<p>Local tools use built-in drawing recipes and navigation. Try “Go to Harmony Studio” or “Write Hello”.</p>')
        : mode === 'code'
          ? '<p>Submit an array of canvas operations. Edits apply as one transaction.</p>' +
            btn('example:code', 'code-xml', 'Example', 'Load example', 'soft wide')
          : '<p>Sending includes your current artwork and request. Uses the configured subscription command and may consume credits.</p>') +
      (app.server
        ? '<hr>' +
          btn(
            'shareview',
            shared ? 'eye' : 'eye-off',
            'Local agent view',
            shared ? 'Sharing canvas locally' : 'Local view paused',
            'wide'
          )
        : '')
  )
}
export function agentAction(act, arg) {
  if (act === 'mode' && label[arg]) {
    mode = arg
    $('prompt').placeholder = {
      local: 'Ask the canvas to create…',
      code: 'Paste an operation array…',
      imagine: 'Describe an image to add…',
      ask: 'Describe a change…',
    }[mode]
    agentPanel()
  }
  if (act === 'example') {
    $('prompt').value = example(arg)
    $('prompt').focus()
  }
  if (act === 'shareview') {
    shared = !shared
    agentPanel()
    if (shared) shareView()
    else post('pause', {}).catch(() => {})
  }
}
function drawRecipe(text, parent, spot, unit) {
  const { x, y } = spot,
    ops = []
  const trace = (f, num, color, width) => {
    const pts = Array.from({ length: num + 1 }, (_, i) => {
      const [a, b] = f(i / num)
      return [x + a * unit, y + b * unit, 0.5]
    })
    ops.push(stroke(parent, pts, color, width * unit))
  }
  if (/star|constellation/i.test(text)) {
    const stars = [
      [-132, -20],
      [-90, 22],
      [-34, 15],
      [10, 59],
      [40, 1],
      [100, -42],
      [146, -14],
    ]
    ops.push(
      stroke(
        parent,
        stars.map(([a, b]) => [x + a * unit, y + b * unit]),
        '#e2f6ff',
        2 * unit
      )
    )
    for (const [a, b] of stars)
      trace(
        (t) => {
          const q = t * Math.PI * 2,
            r = 7 + 4 * Math.cos(q * 4)
          return [a + Math.cos(q) * r, b + Math.sin(q) * r]
        },
        80,
        '#ffde73',
        3
      )
  } else if (/flower|garden|bloom/i.test(text)) {
    for (let j = -2; j <= 2; j++) {
      const a = j * 59,
        b = Math.sin(j * 8) * 33 - 28
      trace((t) => [a + Math.sin(t * 4) * 9, b + t * (98 - b)], 45, '#1c835d', 4)
      trace(
        (t) => {
          const q = t * Math.PI * 2,
            r = 21 + 10 * Math.sin(q * 6)
          return [a + r * Math.cos(q), b + r * Math.sin(q)]
        },
        160,
        ['#f46750', '#fce688', '#fff4f1', '#ffb0c2', '#fc7645'][j + 2],
        7
      )
      ops.push(
        add(parent, 'circle', 'Pollen', {
          x: x + a * unit,
          y: y + b * unit,
          w: 19 * unit,
          h: 19 * unit,
          filled: true,
          color: '#ffba3f',
        })
      )
    }
  } else if (/spiral|swirl/i.test(text))
    trace((t) => [t * 145 * Math.cos(t * 35), t * 145 * Math.sin(t * 35)], 370, '#ffce63', 4)
  else if (/heart/i.test(text))
    trace(
      (t) => {
        const q = t * Math.PI * 2
        return [
          112 * Math.sin(q) ** 3,
          -7 * (13 * Math.cos(q) - 5 * Math.cos(2 * q) - 2 * Math.cos(3 * q) - Math.cos(4 * q)),
        ]
      },
      180,
      '#fa5066',
      6
    )
  else if (/chart|dashboard|graph/i.test(text))
    ops.push(
      add(parent, 'chart', 'Live sample', {
        ...spot,
        w: 380 * unit,
        h: 240 * unit,
        value: { data: [12, 18, 14, 25, 32, 18, 26, 31, 30], simulate: true },
      })
    )
  else if (/portal|world|space/i.test(text))
    ops.push(
      add(
        parent,
        'space',
        text.replace(/^.*?(portal|world|space)\s*(?:called|named|to)?\s*/i, '').slice(0, 100) ||
          'New world',
        { ...spot, w: 240 * unit, h: 135 * unit }
      )
    )
  else if (/^(write|text|label) /i.test(text)) {
    const value = text.replace(/^\w+ /, '')
    ops.push(
      add(parent, 'text', value.slice(0, 60), {
        ...spot,
        w: Math.min(600, value.length * 26) * unit,
        h: 62 * unit,
        value,
        color: '#fff9df',
      })
    )
  } else
    throw Error('Choose a local recipe under ✧ or select the vision agent for free-form requests.')
  return ops
}
function safeSteps(steps, parent) {
  return steps.map((s) => {
    const { x, y, w, h, value, kind, color = '#234fe9' } = s
    if (kind === 'stroke') return stroke(parent, s.points, color, 4)
    if (!['rect', 'circle', 'text', 'chart', 'space'].includes(kind))
      throw Error('Unsupported plan step')
    return add(parent, kind, String(s.name || kind).slice(0, 110), {
      x,
      y,
      w,
      h,
      value: value ?? null,
      color,
    })
  })
}
export async function runPrompt(text, local = false) {
  if (running) return toast('A drawing is already in progress.')
  running = true
  const ctx = context(),
    parent = ctx.space,
    spot = center(),
    unit = 1 / (size().scale * ctx.camera.z),
    engine = local ? 'local' : mode
  if (ctx.selection) {
    const n = app.graph.get(ctx.selection)
    spot.x = n.x
    spot.y = n.y
  }
  const launch = engine === 'local' && /^launch (?:a )?probe\b/i.test(text)
  let stopped = false
  const report = (index, status = 'working') => {
    if (app.server)
      post('route', {
        actor: app.actor,
        title: label[engine],
        steps: ['Read view', 'Create layers', 'Save changes'],
        index,
        status,
        node: parent,
      }).catch(() => {})
  }
  const stop = () => {
    report(1, 'cancelled')
    stopped = true
    view.preview = null
    invalidate()
    showRoute('')
    toast('Placement stopped')
  }
  const step = (msg) => {
    if (!stopped) showRoute(msg, stop)
  }
  try {
    if (engine === 'code') {
      await commit(JSON.parse(text), 'Code mode')
      return
    }
    if (engine === 'local' && /^(go to|enter|find|fly to) /i.test(text)) {
      const q = text.replace(/^(go to|enter|find|fly to) /i, '').toLowerCase()
      const objects = [...app.graph.nodes.values()]
      const n =
        objects.find((n) => n.name.toLowerCase() === q) ||
        objects.find((n) => n.name.toLowerCase().includes(q))
      if (!n) throw Error('No matching place')
      await fly(n.id)
      return
    }
    report(0)
    step('1 / 3 · Reading ' + app.graph.get(parent).name)
    let ops
    if (launch) {
      const number = content(parent).filter((n) => n.value?.mission === 'probe').length + 1
      const name = text
        .replace(/^launch (?:a )?probe(?: called| named)?/i, '')
        .trim()
        .slice(0, 70)
      if (!ctx.selection) {
        // Put the ship in an open patch of sky near the camera.
        const objects = content(parent)
        let best = -Infinity,
          xy = spot
        for (let j = 0; j < 120; j++) {
          const a = j * 2.4,
            r = Math.sqrt(j / 120)
          const x = spot.x + Math.cos(a) * r * ctx.width * 0.38 * unit,
            y = spot.y + Math.sin(a) * r * ctx.height * 0.35 * unit
          let room = 100 * unit
          for (const n of objects)
            room = Math.min(
              room,
              Math.max(Math.abs(x - n.x) - n.w / 2, Math.abs(y - n.y) - n.h / 2)
            )
          if (room > best) {
            best = room
            xy = { x, y }
          }
        }
        Object.assign(spot, xy)
      }
      ops = probe(parent, spot, unit, number, name)
      if (app.session.research)
        for (const { data } of ops)
          if (data.sheet) {
            delete data.sheet
            delete data.cell
            Object.assign(data, { kind: 'circle', color: '#ac98ff', size: data.w * 0.017 })
          }
    } else if (engine === 'local') {
      await wait(200)
      ops =
        app.session.research && /paper crane|origami/i.test(text)
          ? [
              [
                [0, 18],
                [-100, -55],
                [-36, 37],
                [0, 18],
                [88, -56],
                [40, 35],
                [-36, 37],
              ],
              [
                [0, 18],
                [25, -24],
                [46, -8],
                [29, -10],
                [14, 33],
              ],
            ].map((path) =>
              stroke(
                parent,
                path.map(([x, y]) => [spot.x + x * unit, spot.y + y * unit]),
                '#77dbfc',
                2 * unit
              )
            )
          : /paper crane|origami/i.test(text)
            ? [
                await imageOp(
                  await (await fetch(artURL('crane'))).blob(),
                  spot,
                  parent,
                  unit,
                  'Paper crane',
                  true
                ),
              ]
            : drawRecipe(text, parent, spot, unit)
    } else {
      const pic = await frame(),
        base64 = await new Promise((resolve) => {
          const r = new FileReader()
          r.onload = () => resolve(r.result.split(',')[1])
          r.readAsDataURL(pic)
        })
      step(
        engine === 'imagine'
          ? '2 / 3 · Generating a transparent layer…'
          : '2 / 3 · Planning with your artwork…'
      )
      const response = await post('agent', { mode: engine, prompt: text, view: ctx, frame: base64 })
      if (stopped) return
      if (engine === 'imagine') {
        const blob = await (await fetch(artURL(response.src))).blob()
        ops = [await imageOp(blob, spot, parent, unit, text.slice(0, 80), true)]
      } else ops = safeSteps(response.steps, parent)
    }
    report(1)
    if (!ops.length) throw Error('No drawable elements')
    let count = 0
    for (const op of ops) {
      if (stopped) return
      step('2 / 3 · Drawing ' + ++count + ' of ' + ops.length)
      if (op.data.kind === 'stroke' && view.space === op.data.parent) {
        const pts = op.data.points
        for (let i = 1; i < pts.length && !stopped; i += Math.ceil(pts.length / 12)) {
          view.preview = { ...op.data, points: pts.slice(0, i) }
          invalidate()
          await wait(18)
        }
      }
      view.preview = null
      if (stopped) return
      if (!(await commit([op], engine + ' · ' + op.data.name))) {
        report(1, 'blocked')
        return
      }
      if (launch && op === ops[0] && !stopped && parent === view.space) await fly(op.id)
      await wait(launch ? 310 : 60)
    }
    report(2, 'done')
    step(
      launch
        ? '3 / 3 · Probe online · Three simulated instruments'
        : '3 / 3 · Saved to ' + app.graph.get(parent).name
    )
    await wait(420)
    if (!stopped && ops.length === 1 && ops[0].data.kind === 'space' && parent === view.space)
      fly(ops[0].id)
  } catch (e) {
    report(1, 'blocked')
    toast(e.message)
  } finally {
    running = false
    showRoute('')
    invalidate()
  }
}
async function imageOp(file, spot, parent, unit, name, cut = false) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 20e6)
    throw Error('Choose a PNG, JPEG or WebP under 20 MB')
  const bitmap = await createImageBitmap(file)
  const ratio = bitmap.height / bitmap.width
  if (cut) {
    const c = document.createElement('canvas')
    c.width = bitmap.width
    c.height = bitmap.height
    const g = c.getContext('2d')
    g.drawImage(bitmap, 0, 0)
    const pixels = g.getImageData(0, 0, c.width, c.height),
      d = pixels.data
    // Remove a connected white matte when the provider returned opaque artwork.
    if (d[3] === 255 && d[0] > 239 && d[1] > 239 && d[2] > 239) {
      const todo = new Uint32Array(c.width * c.height)
      let end = 0
      function mark(i) {
        if (d[i + 3] === 255 && Math.min(d[i], d[i + 1], d[i + 2]) >= 237) {
          d[i + 3] = 0
          todo[end++] = i
        }
      }
      mark(0)
      for (let k = 0; k < end; k++) {
        const i = todo[k]
        mark(i + 4)
        mark(i - 4)
        mark(i + c.width * 4)
        mark(i - c.width * 4)
      }
      g.putImageData(pixels, 0, 0)
      file = await new Promise((r) => c.toBlob(r, 'image/png'))
    }
  }
  bitmap.close()
  const w = unit * Math.min(380, 350 / ratio)
  return add(parent, 'image', name, { ...spot, src: await storeImage(file), w, h: w * ratio })
}
export async function loadImage(file, spot = center()) {
  try {
    const op = await imageOp(
      file,
      spot,
      view.space,
      1 / (size().scale * view.camera.z),
      file.name.slice(0, 150)
    )
    await commit([op], 'Import image')
    app.selected(op.id)
  } catch (e) {
    toast(e.message)
  }
}
export function voice() {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Speech) return toast('Dictation is unavailable in this browser.')
  const speech = new Speech()
  speech.onresult = (e) => {
    $('prompt').value = e.results[0][0].transcript
    $('prompt').focus()
  }
  speech.onerror = (e) => toast('Dictation · ' + e.error)
  speech.start()
  toast('Listening…')
}
export function record() {
  if (recorder?.state === 'recording') {
    recorder.stop()
    return
  }
  if (!window.MediaRecorder) return toast('Recording needs a browser with MediaRecorder.')
  dialog(
    'Record feedback',
    '<p>Draw as you talk. Review the clip before saving it to the private lab inbox on this computer.</p><label><input name="mic" type="checkbox" checked> Include microphone</label><label><input name="screen" type="checkbox"> Choose a screen or tab instead of the artboard</label>',
    async (fd) => {
      let stream, voice
      try {
        stream = fd.has('screen')
          ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
          : canvas.captureStream(30)
        if (fd.has('mic')) {
          voice = await navigator.mediaDevices.getUserMedia({ audio: true })
          stream.addTrack(voice.getAudioTracks()[0])
        }
        const parts = []
        recorder = new MediaRecorder(stream, { videoBitsPerSecond: 4000000 })
        const start = Date.now()
        const timer = setInterval(() => {
          $('time').textContent = Math.floor((Date.now() - start) / 1000) + 's'
          if (Date.now() - start > 240000 && recorder.state === 'recording') recorder.stop()
        }, 500)
        stream.getVideoTracks()[0].onended = () => {
          if (recorder.state === 'recording') recorder.stop()
        }
        recorder.ondataavailable = (e) => {
          if (e.data.size) parts.push(e.data)
        }
        recorder.onstop = () => {
          clearInterval(timer)
          $('rec').hidden = true
          stream.getTracks().forEach((t) => t.stop())
          const blob = new Blob(parts, { type: recorder.mimeType })
          if (!blob.size) return toast('No video captured.')
          const url = URL.createObjectURL(blob)
          const d = dialog(
            'Review recording',
            '<video playsinline controls src="' +
              url +
              '"></video><p>Closing this preview discards the clip.</p><button type="button" id="downloadClip" class="soft wide">Download</button>',
            app.server
              ? async () => {
                  await post('lab', blob)
                  toast('Saved to the local lab inbox')
                }
              : null,
            'Send to local lab'
          )
          $('downloadClip').onclick = () =>
            download(blob, 'Canvas feedback.' + (blob.type.includes('mp4') ? 'mp4' : 'webm'))
          d.addEventListener('close', () => URL.revokeObjectURL(url), { once: true })
        }
        $('rec').innerHTML =
          '<em></em><span id="time">0s</span>' + btn('record', 'square', 'Stop recording', 'Stop')
        $('rec').hidden = false
        recorder.start(1000)
        invalidate()
      } catch (e) {
        stream?.getTracks().forEach((t) => t.stop())
        voice?.getTracks().forEach((t) => t.stop())
        throw e
      }
    },
    'Start recording'
  )
}
