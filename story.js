import { app, commit } from './connection.js'
import { pathEditor } from './path-editor.js'
import { add, ensure, id } from './core.js'
import { mindGraph } from './neural.js'
import { journey } from './lab.js'
import { via, portalInfo, stepNode, searchMind } from './paths.js'
import { frame, fly, visualPath, interrupt } from './navigation.js'
import { view, content, point, portal, frameImage } from './paint.js'
import {
  capture,
  format,
  stories,
  saveStory,
  cleanStory,
  fitFrame,
  locate,
  moveFrame,
  outlineOps,
} from './story-model.js'
import { present, playing } from './stage.js'
import { exportDeck, readSlides } from './documents.js'
import { $, esc, icon, toast, dialog, askName, download } from './ui.js'
const graph = () => app.graph
const button = (key, ic, title, caption = '', cls = '') =>
  '<button type="button" data-story="' +
  key +
  '" title="' +
  esc(title) +
  '" aria-label="' +
  esc(title) +
  '" class="' +
  cls +
  '">' +
  (ic ? icon(ic) : '') +
  caption +
  '</button>'
const input = (key, name, value, extra = '') =>
  '<label>' +
  name +
  '<input dir="auto" class="field" name="' +
  key +
  '" value="' +
  esc(value) +
  '" ' +
  extra +
  '></label>'
let panel,
  selected = 0,
  activeKey = '',
  clearPanels,
  lastStamp = '',
  drawing = false,
  busy = false,
  draft,
  showPath = false,
  pathLayer,
  renderToken = 0
const storageKey = () => (mindGraph(graph()) ? 'ic-story-mind' : 'ic-story-art')
const decks = () => stories(graph())
const active = () =>
  decks().find((n) => n.id === (activeKey || localStorage.getItem(storageKey()))) || decks()[0]
function at(n, chain) {
  return capture(
    graph(),
    { space: n.id, camera: frame(n), chain },
    { notes: n.value?.detail || '' }
  )
}
function sample() {
  const mind = mindGraph(graph())
  const list = mind
    ? [
        'sea',
        'sphere-mind',
        graph().get('lane-mind') ? 'lane-mind' : 'lane-area0',
        'sphere-cloud',
        graph().get('purple-checks') ? 'purple-checks' : 'lane-area3',
        'sphere-study',
      ]
    : journey.slice(0, -1)
  const frames = list
    .map((key) => graph().get(key))
    .filter(Boolean)
    .map((n) => at(n))
  if (mind && frames.length) {
    frames[0].title = 'Overview'
    const lane = frames[2]
    const main =
      lane &&
      content(lane.space)
        .filter((n) => n.value?.role === 'project')
        .sort((a, b) => (b.value.links?.length || 0) - (a.value.links?.length || 0))[0]
    if (main) frames.splice(3, 0, at(main))
    const report = content('sphere-study')
      .flatMap((n) => content(n.id))
      .find((n) => n.value?.role === 'report' && n.value?.detail)
    if (report) frames.push(at(report))
  }
  return cleanStory({ format, title: graph().get('sea').name + ' · Highlights', frames })
}
function current() {
  const saved = active()
  if (!saved) return structuredClone((draft ??= sample()))
  return cleanStory(saved.value)
}
function select(key) {
  activeKey = key
  localStorage.setItem(storageKey(), key)
}
function hide() {
  panel.hidden = true
  pathLayer(null)
  renderToken++
  document.body.classList.remove('story-open')
}
function show() {
  if (playing) return
  clearPanels()
  panel.hidden = false
  document.body.classList.add('story-open')
  draw()
}
async function persist(data, note, extra = [], owner = active()) {
  if (busy) throw Error('Finishing the previous change')
  busy = true
  try {
    const op = saveStory(data, owner)
    const ok = await commit([...extra, op], note)
    if (!ok) return false
    select(op.id)
    show()
    return true
  } finally {
    busy = false
  }
}
function draw() {
  if (panel.hidden) return
  const scroll = $('stops')?.scrollTop || 0,
    owner = active(),
    data = current()
  const { frames } = data
  const index = decks()
  selected = Math.min(Math.max(0, selected), Math.max(0, frames.length - 1))
  lastStamp = stamp()
  pathLayer(showPath ? data : null, selected, owner)
  panel.innerHTML =
    '<div class="storyHead"><h2>Story</h2>' +
    button('path', 'route', 'Show and move frames', '', showPath ? 'filled' : '') +
    button('new', 'file-plus', 'New story') +
    button('setup', 'settings-2', 'Story settings') +
    button('close', 'x', 'Close story') +
    '</div>' +
    (owner
      ? '<select aria-label="Choose story" id="storySelect">' +
        index
          .map(
            (n) =>
              '<option value="' +
              esc(n.id) +
              '" ' +
              (n.id === owner.id ? 'selected' : '') +
              '>' +
              esc(n.name) +
              '</option>'
          )
          .join('') +
        '</select>'
      : '<div class="example"><b dir="auto">' +
        esc(data.title) +
        '</b><small>Suggested path · Edit to save</small></div>') +
    '<div class="storyStrip">' +
    button('capture', 'plus', 'Capture current view', 'Add view', 'filled') +
    button('area', 'frame', 'Draw a frame', 'Draw frame') +
    '</div>' +
    '<div id="stops">' +
    (frames.length
      ? frames
          .map((f, i) => {
            const valid = locate(graph(), f)
            return (
              '<article draggable="true" data-stop="' +
              i +
              '" class="' +
              (selected === i ? 'selected' : '') +
              '">' +
              '<button type="button" data-story="jump-' +
              i +
              '" class="stopName" aria-label="View frame ' +
              (i + 1) +
              '"><strong>' +
              String(i + 1).padStart(2, '0') +
              '</strong><span class="thumb"></span><span><b dir="auto">' +
              esc(f.title) +
              '</b><small>' +
              (valid
                ? f.seconds +
                  's' +
                  (f.overview ? ' · via home' : '') +
                  (f.notes ? ' · notes' : '') +
                  (f.prompt ? ' · poll' : '')
                : 'Missing destination') +
              '</small></span></button>' +
              button('edit-' + i, 'square-pen', 'Edit frame ' + (i + 1)) +
              '</article>'
            )
          })
          .join('')
      : '<p>Pan or zoom to a destination, then add the view. You can also draw a frame around any part of the board.</p>') +
    '</div>' +
    (frames.length
      ? '<div class="storyStrip adjust">' +
        button('up', 'arrow-up', 'Move earlier') +
        button('down', 'arrow-down', 'Move later') +
        button('replace', 'scan', 'Update frame to current view') +
        button('comment', 'book-open', 'Frame comments') +
        button('duplicate', 'copy', 'Duplicate frame') +
        button('remove', 'trash', 'Remove frame') +
        '</div>'
      : '') +
    '<div class="storyStrip library">' +
    button('build', 'list-tree', 'Build from outline or branch', 'Build') +
    button('import', 'file-up', 'Import PPTX, PDF or a story', 'Import') +
    button('export', 'file-down', 'Export presentation', 'Export') +
    '</div>' +
    '<div class="storyStrip">' +
    button('play', 'play', 'Play from selected frame', 'Present from here', 'filled') +
    button('more', 'ellipsis', 'Manage stories and results') +
    '</div>'
  if ($('storySelect'))
    $('storySelect').onchange = (e) => {
      select(e.target.value)
      selected = 0
      draw()
    }
  $('stops').scrollTop = scroll
  const token = ++renderToken
  const tiles = [...panel.querySelectorAll('.thumb')]
  let queued = false
  function thumbnails() {
    if (queued || token !== renderToken) return
    queued = true
    requestAnimationFrame(() => {
      queued = false
      if (token !== renderToken) return
      const box = $('stops').getBoundingClientRect()
      let budget = 2
      for (const [i, el] of tiles.entries()) {
        if (el.childElementCount || !locate(graph(), frames[i])) continue
        const r = el.getBoundingClientRect()
        if (r.top > box.bottom + 80 || r.bottom < box.top - 80) continue
        el.appendChild(frameImage(frames[i], 180))
        if (!--budget) {
          thumbnails()
          break
        }
      }
    })
  }
  $('stops').onscroll = thumbnails
  thumbnails()
}
function stamp() {
  return [active()?.id, graph().rev, active()?.version, app.session.sourceVersion].join('/')
}
export function refreshStory() {
  if (panel && !panel.hidden && !busy && lastStamp !== stamp()) draw()
}
function focusRow() {
  if (showPath && !panel.hidden) pathLayer(current(), selected, active())
  panel
    .querySelectorAll('[data-stop]')
    .forEach((el, i) => el.classList.toggle('selected', i === selected))
  panel.querySelector('.selected')?.scrollIntoView({ block: 'nearest' })
}
function edit(data, i) {
  selected = i
  focusRow()
  const f = data.frames[i],
    owner = active()
  dialog(
    'Frame ' + (i + 1),
    input('title', 'Title', f.title, 'maxlength="160" required') +
      '<label>Speaker notes<textarea dir="auto" name="notes" maxlength="8000">' +
      esc(f.notes) +
      '</textarea></label>' +
      input(
        'seconds',
        'Seconds on autoplay',
        f.seconds,
        'type="number" min="1" max="3600" required'
      ) +
      '<label><input type="checkbox" name="overview" ' +
      (f.overview ? 'checked' : '') +
      '> Visit the overview on the way here</label>' +
      '<details><summary>Poll or quiz</summary>' +
      input('prompt', 'Question', f.prompt, 'maxlength="300"') +
      '<label>Choices · one per line<textarea dir="auto" name="choices">' +
      esc(f.choices.join('\n')) +
      '</textarea></label>' +
      input(
        'answer',
        'Correct choice number · blank for a poll',
        f.answer >= 0 ? f.answer + 1 : '',
        'type="number" min="1" max="8"'
      ) +
      '</details>',
    (fd) => {
      const choices = fd
        .get('choices')
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean)
      const answer = Number(fd.get('answer')) - 1
      if (
        fd.get('prompt') &&
        (choices.length < 2 || choices.length > 8 || answer >= choices.length)
      )
        throw Error('Add 2–8 choices and check the answer number')
      data.frames[i] = {
        ...f,
        title: fd.get('title'),
        notes: fd.get('notes'),
        seconds: +fd.get('seconds'),
        overview: fd.has('overview'),
        prompt: fd.get('prompt'),
        choices,
        answer,
      }
      return persist(data, 'Edit story frame', [], owner)
    }
  )
}
async function addFrame(camera = view.camera) {
  const data = current()
  const stop = capture(graph(), { ...view, camera })
  if (data.frames.some((f) => f.title === stop.title))
    stop.title += ' · ' + (data.frames.length + 1)
  data.frames.push(stop)
  selected = data.frames.length - 1
  await persist(data, 'Capture story view')
  focusRow()
}
function drawArea() {
  hide()
  interrupt()
  drawing = true
  const layer = document.createElement('div')
  layer.id = 'framePicker'
  layer.innerHTML =
    '<span>Drag to frame a view · Esc to cancel</span><i hidden></i>' +
    button('cancel', 'x', 'Cancel frame')
  document.body.appendChild(layer)
  let a
  const box = layer.querySelector('i')
  layer.onpointerdown = (e) => {
    if (e.target.closest('button')) return
    a = { x: e.clientX, y: e.clientY }
    layer.setPointerCapture(e.pointerId)
  }
  layer.onpointermove = (e) => {
    if (!a) return
    const w = Math.max(Math.abs(e.clientX - a.x), (Math.abs(e.clientY - a.y) * 16) / 9)
    box.hidden = false
    box.style.cssText =
      'width:' +
      w +
      'px;height:' +
      (w * 9) / 16 +
      'px;left:' +
      (e.clientX + a.x - w) / 2 +
      'px;top:' +
      (e.clientY + a.y - (w * 9) / 16) / 2 +
      'px'
  }
  layer.onpointerup = (e) => {
    if (!a) return
    const p = a
    a = null
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 15) return
    layer.remove()
    drawing = false
    addFrame(fitFrame(point(p.x, p.y), point(e.clientX, e.clientY))).catch(report)
  }
  layer.onpointercancel = () => {
    a = null
    box.hidden = true
  }
}
async function buildRows(title, rows) {
  const { ops, data } = outlineOps(graph(), view, title, rows)
  selected = 0
  if (await persist(data, 'Create editable topics', ops, null)) await fly(ops[0].id)
}
async function branch(bookmarks) {
  const path = visualPath()
  const frames = bookmarks
    ? [...graph().nodes.values()]
        .filter((n) => n.kind === 'bookmark' && graph().get(n.parent))
        .map((n) =>
          capture(
            graph(),
            { space: n.parent, camera: n.value, chain: n.value.chain },
            { title: n.name }
          )
        )
    : content(view.space)
        .filter((n) => portal(n) && !(portalInfo(graph(), n, path)?.index >= 0))
        .map((n) => at(stepNode(graph(), n), path.slice(1).map(via).concat(n.id)))
  ensure(frames.length, bookmarks ? 'Save a bookmark first' : 'No new branches here')
  if (!bookmarks) frames.unshift(capture(graph(), view))
  selected = 0
  await persist(
    { format, title: bookmarks ? 'Bookmarks' : path.at(-1).name, frames },
    'Build story from destinations',
    [],
    null
  )
}
async function load(file) {
  ensure(file && file.size <= 30e6, 'Choose a valid file under 30 MB')
  if (/\.json$/i.test(file.name)) {
    const data = cleanStory(JSON.parse(await file.text()), graph())
    selected = 0
    await persist(data, 'Import story', [], null)
  } else {
    toast('Reading text into editable topics…')
    const rows = await readSlides(file)
    await buildRows(file.name.replace(/\.[^.]+$/, '').slice(0, 100), rows)
  }
}
function start(data, index = 0) {
  const reopen = !panel.hidden
  if (!data.frames.length || !data.frames.every((f) => locate(graph(), f)))
    return toast('Add or update your frames before presenting')
  clearPanels()
  hide()
  present(data, index, () => {
    if (reopen) show()
  })
}
async function run(key) {
  if (playing) return
  if (key === 'path') {
    showPath = !showPath
    return draw()
  }
  if (key === 'editor') return panel.hidden ? show() : hide()
  if (key === 'close') return hide()
  if (key === 'cancel') {
    $('framePicker')?.remove()
    drawing = false
    return show()
  }
  const data = current(),
    owner = active(),
    frames = data.frames
  const [action, num] = key.split('-'),
    i = Number(num)
  if (key === 'start' || key === 'play') return start(data, key === 'start' ? 0 : selected)
  if (key === 'comment') {
    const f = frames[selected]
    const comments = owner
      ? graph()
          .children(owner.id)
          .filter((n) => n.value?.frame === f.key && n.value?.type === 'comment')
      : []
    return dialog(
      'Comments · ' + f.title,
      comments
        .map(
          (n) =>
            '<div class="discussion"><small>' +
            esc(n.value.by) +
            '</small><p dir="auto">' +
            esc(n.value.text) +
            '</p></div>'
        )
        .join('') +
        input(
          'by',
          'Display name',
          localStorage.getItem('ic-comment-name') || 'Studio',
          'required maxlength="48"'
        ) +
        '<label>Shared with this board<textarea dir="auto" name="comment" required maxlength="1500"></textarea></label>',
      async (fd) => {
        const by = fd.get('by').trim(),
          text = fd.get('comment').trim()
        if (!text) return false
        const created = owner ? null : saveStory(data)
        const parent = owner?.id || created.id
        const op = add(parent, 'property', 'Comment', {
          value: { type: 'comment', frame: f.key, by, text, at: new Date().toISOString() },
        })
        if (!(await commit(created ? [created, op] : [op], 'Comment on frame'))) return false
        localStorage.setItem('ic-comment-name', by)
        select(parent)
        show()
      },
      'Add comment'
    )
  }
  if (key === 'capture') return addFrame()
  if (key === 'area') return drawArea()
  if (key === 'new')
    return askName('New story', 'Untitled story', (title) => {
      selected = 0
      return persist({ format, title, frames: [] }, 'Start story', [], null)
    })
  if (key === 'setup')
    return dialog(
      'Story settings',
      input('title', 'Title', data.title, 'required maxlength="100"') +
        input('brand', 'Brand line', data.brand, 'maxlength="50"') +
        input('accent', 'Accent', data.accent, 'type="color" style="height:44px"') +
        '<label><input type="checkbox" name="captions" ' +
        (data.captions ? 'checked' : '') +
        '> Frame captions</label><label><input type="checkbox" name="loop" ' +
        (data.loop ? 'checked' : '') +
        '> Loop presentation</label>',
      (fd) =>
        persist(
          {
            ...data,
            title: fd.get('title'),
            brand: fd.get('brand'),
            accent: fd.get('accent'),
            loop: fd.has('loop'),
            captions: fd.has('captions'),
          },
          'Style story',
          [],
          owner
        )
    )
  if (action === 'jump') {
    selected = i
    focusRow()
    const f = frames[i]
    if (!locate(graph(), f)) return toast('Missing destination · update this frame')
    return fly(f.space, f.camera, false, f.chain)
  }
  if (action === 'edit') return edit(data, i)
  if (key === 'up' || key === 'down') {
    const to = selected + (key === 'up' ? -1 : 1)
    if (!frames[to]) return
    data.frames = moveFrame(frames, selected, to)
    selected = to
  } else if (key === 'replace') {
    const was = frames[selected]
    frames[selected] = {
      ...was,
      ...capture(graph(), view, {
        key: was.key,
        title: was.title,
        notes: was.notes,
        seconds: was.seconds,
      }),
    }
  } else if (key === 'remove') frames.splice(selected, 1)
  else if (key === 'duplicate') {
    const f = frames[selected]
    frames.splice(++selected, 0, { ...f, key: id(), title: f.title + ' · Copy' })
  } else if (key === 'import') {
    const el = document.createElement('input')
    el.type = 'file'
    el.accept = '.json,.pptx,.pdf'
    el.onchange = () => load(el.files[0]).catch(report)
    el.click()
    return
  } else if (key === 'build') {
    return dialog(
      'Build a story',
      button('branch', 'list-tree', 'Branch', 'From this branch') +
        button('saved', 'bookmark', 'Bookmarks', 'From bookmarks') +
        '<hr>' +
        input('title', 'New topic collection', 'Outline', 'maxlength="100" required') +
        '<label>One topic per line · use | to separate title and text<textarea dir="auto" name="outline" required placeholder="First idea | A detail to explore"></textarea></label><small>Creates an editable portal at the center of this view.</small>',
      (fd) => buildRows(fd.get('title'), parseOutline(fd.get('outline'))),
      'Place topics'
    )
  } else if (key === 'branch' || key === 'saved') {
    $('dialog').close()
    return branch(key === 'saved')
  } else if (key === 'export') {
    return dialog(
      'Export story',
      '<p>PDF, PowerPoint and HTML contain rendered 16:9 frames. PowerPoint also includes speaker notes. JSON includes notes and links to this board.</p>' +
        ['pdf', 'pptx', 'html', 'json']
          .map((k) => button('file-' + k, 'file-down', k, k.toUpperCase()))
          .join('')
    )
  } else if (action === 'file') {
    $('dialog').close()
    if (busy) return
    busy = true
    try {
      await exportDeck(data, num)
    } finally {
      busy = false
      refreshStory()
    }
    return
  } else if (key === 'more') {
    const last = JSON.parse(localStorage.getItem('ic-last-playback') || 'null')
    return dialog(
      'Story library',
      button('clone', 'copy', 'Copy', 'Duplicate story') +
        button('sample', 'route', 'Suggested route', 'Use highlights') +
        (owner ? button('delete', 'trash', 'Delete', 'Delete story') : '') +
        (last
          ? '<hr><h3>Last presentation · ' +
            esc(last.title) +
            '</h3>' +
            last.frames
              .map(
                (f) =>
                  '<p dir="auto">' +
                  esc(f.title) +
                  ' · ' +
                  f.seconds +
                  's · ' +
                  f.visits +
                  ' visits</p>'
              )
              .join('') +
            button('report', 'file-down', 'Save report', 'Save report')
          : '')
    )
  } else if (['sample', 'clone', 'delete', 'report'].includes(key)) {
    $('dialog').close()
    if (key === 'report')
      return download(
        new Blob([localStorage.getItem('ic-last-playback')], { type: 'application/json' }),
        'Playback.json'
      )
    if (key === 'delete')
      return dialog(
        'Delete this story?',
        '<p>' + esc(data.title) + ' · The objects on the canvas are kept.</p>',
        async () => {
          if (
            await commit([{ op: 'delete', id: owner.id, ifVersion: owner.version }], 'Delete story')
          ) {
            select('')
            selected = 0
            draw()
          }
        },
        'Delete story'
      )
    selected = 0
    return persist(
      key === 'sample' ? sample() : { ...data, title: data.title + ' · Copy' },
      'Add story',
      [],
      null
    )
  } else return
  await persist(data, 'Change frame order or content')
  focusRow()
}
function report(e) {
  toast(e.message)
}
const parseOutline = (s) =>
  s
    .split('\n')
    .filter((t) => t.trim())
    .map((row) => {
      const [title, ...body] = row.split('|')
      return { title: title.trim(), body: body.join('|').trim() }
    })
export function storyCommand(text) {
  if (/^(story|מצגת)$/i.test(text)) show()
  else if (/^(present|הצג מצגת)$/i.test(text)) start(current())
  else if (/^(add frame|הוסף מסגרת)$/i.test(text)) addFrame().catch(report)
  else if (/^(story from here|מצגת מכאן)$/i.test(text)) branch(false).catch(report)
  else if (/^(story|מצגת)\s+.+/i.test(text)) {
    const parts = text
      .replace(/^\S+\s+/, '')
      .split(/\s*(?:→|->|,)\s*/)
      .filter(Boolean)
    const nodes = parts.map((s) => graph().get(s) || searchMind(graph(), s)[0])
    if (nodes.some((n) => !n)) toast('Missing destination · ' + parts[nodes.findIndex((n) => !n)])
    else {
      selected = 0
      persist(
        { format, title: parts.join(' → '), frames: nodes.map((n) => at(n)) },
        'Build story from named places',
        [],
        null
      ).catch(report)
    }
  } else return false
  return true
}
export function initStory(close) {
  clearPanels = close
  pathLayer = pathEditor(
    (i) => run('jump-' + i).catch(report),
    async (data, owner, i) => {
      selected = i
      try {
        await persist(data, 'Move or resize story frame', [], owner)
      } catch (e) {
        report(e)
      } finally {
        draw()
      }
    }
  )
  panel = document.createElement('aside')
  panel.id = 'story'
  panel.hidden = true
  document.body.appendChild(panel)
  document
    .querySelector('header .right')
    .insertAdjacentHTML(
      'beforeend',
      button('editor', 'gallery-horizontal-end', 'Story editor', '<span>Story</span>', 'storyTop') +
        button('start', 'play', 'Present', '<span>Present</span>', 'blue')
    )
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-story]')
    if (b) run(b.dataset.story).catch(report)
    else if (
      !panel.hidden &&
      e.target.closest(
        '[data-do="layers"],[data-do="apps"],[data-do="bookmarks"],[data-do="agent"],[data-do^="source:"]'
      )
    )
      hide()
  })
  document.addEventListener(
    'keydown',
    (e) => {
      if ($('dialog').open || playing || e.target.matches('input,textarea,select')) return
      if (e.key === 'Escape' && (drawing || !panel.hidden)) {
        e.stopImmediatePropagation()
        if (drawing) run('cancel')
        else hide()
      }
      if (e.key === 'F5' && e.shiftKey) {
        e.preventDefault()
        start(current(), selected)
      }
    },
    true
  )
  let dragging
  panel.ondragstart = (e) => {
    const card = e.target.closest('[data-stop]')
    if (card) {
      dragging = +card.dataset.stop
      e.dataTransfer.setData('text/plain', String(dragging))
    }
  }
  panel.ondragover = (e) => e.preventDefault()
  panel.ondragend = () => {
    dragging = undefined
  }
  panel.ondrop = (e) => {
    const target = e.target.closest('[data-stop]')
    if (!target || dragging == null) return
    e.preventDefault()
    e.stopPropagation()
    const data = current()
    selected = +target.dataset.stop
    data.frames = moveFrame(data.frames, dragging, selected)
    persist(data, 'Reorder story').catch(report)
  }
}
