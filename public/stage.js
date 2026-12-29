import { app } from './connection.js'
import { canvas, view, invalidate } from './paint.js'
import { choose } from './input.js'
import { fly, interrupt } from './navigation.js'
import { capture, locate } from './story-model.js'
import { caption } from './documents.js'
import { $, esc, icon, toast, dialog, download } from './ui.js'
const button = (act, i, title, html = '') =>
  '<button type="button" data-play="' +
  act +
  '" aria-label="' +
  esc(title) +
  '" title="' +
  esc(title) +
  '">' +
  (i ? icon(i) : '') +
  html +
  '</button>'
const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
export let playing = false
export function present(data, initial = 0, onExit = () => {}) {
  if (playing) return
  if (!data.frames.length) return toast('Capture a frame to begin')
  const frames = data.frames
  if (!frames.every((f) => locate(app.graph, f)))
    return toast('Update missing destinations in Story')
  const before = capture(app.graph, view)
  choose('hand')
  playing = true
  document.body.classList.add('presenting')
  const root = document.createElement('section')
  root.id = 'stage'
  root.style.setProperty('--gold', data.accent)
  document.body.appendChild(root)
  const start = performance.now()
  const counts = frames.map((f) => ({
    title: f.title,
    visits: 0,
    questions: [],
    seconds: 0,
    votes: f.choices.map(() => 0),
  }))
  let current = initial,
    token = 0,
    auto = false,
    arrived = 0,
    due = 0,
    timeout,
    timer,
    notes = false,
    pointer = false,
    audience,
    screen,
    raf,
    recorder,
    media,
    cam,
    ink,
    active = true
  root.innerHTML =
    '<div id="stageTitle" dir="auto"></div><div id="laser" hidden></div><div id="speaker" hidden></div><div id="poll" hidden></div><div id="showBar">' +
    button('prev', 'chevron-left', 'Previous frame') +
    button('list', null, 'Jump to a frame', '<span id="pageNo"></span>') +
    button('next', 'chevron-right', 'Next frame') +
    '<s></s>' +
    button('auto', 'play', 'Autoplay') +
    button('overview', 'house', 'Show overview') +
    button('notes', 'book-open', 'Presenter notes') +
    button('point', 'pointer', 'Laser pointer') +
    button('poll', 'chart-line', 'Poll or quiz') +
    button('more', 'ellipsis', 'Audience, video and results') +
    button('full', 'maximize', 'Full screen') +
    button('exit', 'x', 'Exit presentation') +
    '</div>'
  let revealed = false
  const control = (key) => root.querySelector('[data-play="' + key + '"]')
  function tally() {
    if (arrived) counts[current].seconds += Math.round(performance.now() - arrived) / 1000
    arrived = 0
  }
  function schedule() {
    clearTimeout(timeout)
    control('auto').innerHTML = icon(auto ? 'pause' : 'play')
    control('auto').classList.toggle('lit', auto)
    due = 0
    if (!auto || !arrived) return
    due = performance.now() + frames[current].seconds * 1000
    timeout = setTimeout(() => step(1), frames[current].seconds * 1000)
  }
  function showClock() {
    const s = $('showClock')
    if (s)
      s.textContent =
        clock((performance.now() - start) / 1000) +
        (due
          ? '   ·   Next in ' + Math.max(0, Math.ceil((due - performance.now()) / 1000)) + 's'
          : '')
  }
  function refresh() {
    const f = frames[current]
    $('stageTitle').hidden = !data.captions
    $('stageTitle').textContent = (data.brand ? data.brand + '   /   ' : '') + f.title
    $('pageNo').textContent = current + 1 + ' / ' + frames.length
    control('poll').hidden = !f.prompt
    control('prev').disabled = current === 0 && !data.loop
    control('next').innerHTML = icon(
      current === frames.length - 1 && !data.loop ? 'check' : 'chevron-right'
    )
    control('notes').classList.toggle('lit', notes)
    $('speaker').hidden = !notes
    $('speaker').innerHTML =
      '<div id="showClock"></div><h3 dir="auto">' +
      esc(f.title) +
      '</h3><p dir="auto">' +
      esc(f.notes || 'Add speaker notes in Story → Edit frame.') +
      '</p><small>Next · ' +
      esc(frames[current + 1]?.title || (data.loop ? frames[0].title : 'Finish')) +
      '</small>' +
      counts[current].questions.map((q) => '<p dir="auto">' + esc(q) + '</p>').join('')
    showClock()
  }
  async function go(i) {
    const code = ++token
    clearTimeout(timeout)
    tally()
    $('poll').hidden = true
    if (!locate(app.graph, frames[i])) return toast('Frame missing · choose another position')
    current = i
    revealed = false
    const f = frames[i]
    refresh()
    if (f.overview && view.space !== 'sea' && f.space !== 'sea') {
      await fly('sea')
      if (code !== token) return
    }
    await fly(f.space, f.camera, false, f.chain)
    if (code !== token) return
    arrived = performance.now()
    counts[i].visits++
    schedule()
    invalidate()
  }
  function step(delta) {
    const next = current + delta
    if (data.loop) return go((next + frames.length) % frames.length)
    if (next >= frames.length) {
      if (auto) {
        auto = false
        schedule()
        return toast('End of story')
      }
      return end()
    }
    if (next >= 0) go(next)
  }
  function output() {
    if (!active) return
    if (audience?.closed) {
      audience = null
      screen = null
    }
    if (!screen && !media) return
    const dest = ink.getContext('2d')
    dest.fillStyle = '#0e2026'
    dest.fillRect(0, 0, 1600, 900)
    const scale = Math.min(1600 / canvas.width, 900 / canvas.height)
    const w = canvas.width * scale,
      h = canvas.height * scale
    dest.drawImage(canvas, (1600 - w) / 2, (900 - h) / 2, w, h)
    caption(dest, data, frames[current], 1600, 900)
    if (pointer && !$('laser').hidden) {
      dest.beginPath()
      dest.arc(
        (1600 - w) / 2 + (parseFloat($('laser').style.left) * w) / innerWidth,
        (900 - h) / 2 + (parseFloat($('laser').style.top) * h) / innerHeight,
        8,
        0,
        Math.PI * 2
      )
      dest.fillStyle = '#ff6944'
      dest.fill()
    }
    if (cam?.readyState >= 2) {
      const cw = 300,
        ch = (cw * cam.videoHeight) / cam.videoWidth
      dest.drawImage(cam, 1274, 875 - ch, cw, ch)
    }
    if (!$('poll').hidden) {
      const f = frames[current]
      dest.fillStyle = '#102328'
      dest.fillRect(320, 182, 960, 525)
      dest.fillStyle = '#fff'
      dest.font = '600 32px sans-serif'
      dest.fillText(f.prompt, 355, 239, 890)
      f.choices.forEach((v, i) =>
        dest.fillText(
          (revealed && f.answer === i ? '✓  ' : '') + v + '   ·   ' + counts[current].votes[i],
          355,
          297 + i * 52,
          890
        )
      )
    }
    if (screen) screen.getContext('2d').drawImage(ink, 0, 0)
  }
  function compose() {
    if (!ink) {
      ink = document.createElement('canvas')
      ink.width = 1600
      ink.height = 900
    }
    output()
  }
  function mirror() {
    if (audience && !audience.closed) return audience.focus()
    audience = window.open('', '_blank', 'width=1100,height=660')
    if (!audience) return toast('Allow a second window for the audience')
    const doc = audience.document
    doc.title = data.title + ' · Audience'
    screen = doc.createElement('canvas')
    screen.width = 1600
    screen.height = 900
    doc.body.style.cssText =
      'background:#0e2026;margin:0;display:grid;place-items:center;height:100vh'
    screen.style.width = 'min(100vw,177.777vh)'
    doc.body.replaceChildren(screen)
    screen.ondblclick = () => screen.requestFullscreen?.()
    screen.onclick = (e) => {
      if ($('poll').hidden) return
      const r = screen.getBoundingClientRect(),
        x = ((e.clientX - r.x) / r.width) * 1600,
        y = ((e.clientY - r.y) / r.height) * 900
      const choice = Math.round((y - 286) / 52)
      if (x > 320 && x < 1280 && choice >= 0 && choice < frames[current].choices.length)
        act('vote-' + choice)
    }
    const form = doc.createElement('form')
    form.style.cssText = 'position:fixed;bottom:12px;right:12px;display:flex;gap:4px'
    const question = doc.createElement('input')
    question.placeholder = 'Ask the speaker'
    question.dir = 'auto'
    question.maxLength = 400
    question.hidden = true
    const submit = doc.createElement('button')
    submit.textContent = 'Q&A'
    const style =
      'background:#183337;border:1px solid #d7dbba55;color:#fff;border-radius:6px;padding:9px'
    submit.style.cssText = style
    question.style.cssText = style
    form.append(question, submit)
    doc.body.append(form)
    form.onsubmit = (e) => {
      e.preventDefault()
      if (question.hidden) {
        question.hidden = false
        submit.textContent = 'Send'
        question.focus()
        return
      }
      const text = question.value.trim()
      if (text) {
        counts[current].questions.push(text)
        notes = true
        refresh()
      }
      question.hidden = true
      question.value = ''
      submit.textContent = 'Q&A'
    }
    compose()
    notes = true
    refresh()
  }
  function stopCapture() {
    if (recorder?.state === 'recording') recorder.stop()
    media?.getTracks().forEach((t) => t.stop())
    media = null
    cam?.remove()
    cam = null
    cancelAnimationFrame(raf)
    root.classList.remove('onAir')
  }
  async function record(fd) {
    try {
      if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
        throw Error('Recording is unavailable in this browser')
      const mic = fd.has('mic'),
        video = fd.has('video')
      const tracks =
        mic || video ? await navigator.mediaDevices.getUserMedia({ audio: mic, video }) : null
      if (!active) {
        tracks?.getTracks().forEach((t) => t.stop())
        return
      }
      media = tracks || new MediaStream()
      if (video) {
        cam = document.createElement('video')
        cam.muted = true
        cam.playsInline = true
        cam.srcObject = tracks
        root.appendChild(cam)
        await cam.play()
      }
      compose()
      const stream = ink.captureStream(30)
      for (const track of media.getAudioTracks()) stream.addTrack(track)
      const rec = new MediaRecorder(stream, { videoBitsPerSecond: 5000000 })
      recorder = rec
      const parts = []
      rec.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data)
      }
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        if (parts.length)
          download(
            new Blob(parts, { type: rec.mimeType }),
            'Presentation.' + (rec.mimeType.includes('mp4') ? 'mp4' : 'webm')
          )
      }
      rec.onerror = () => {
        stopCapture()
        toast('Recording stopped')
      }
      rec.start(1200)
      root.classList.add('onAir')
      function paint() {
        if (!media) return
        output()
        raf = requestAnimationFrame(paint)
      }
      paint()
    } catch (e) {
      stopCapture()
      toast(e.message)
    }
  }
  function results() {
    const now = performance.now()
    return counts.map((c, i) => ({
      ...c,
      seconds: +(c.seconds + (i === current && arrived ? (now - arrived) / 1000 : 0)).toFixed(2),
      choices: frames[i].choices,
    }))
  }
  function end() {
    if (!active) return
    active = playing = false
    token++
    tally()
    clearTimeout(timeout)
    clearInterval(timer)
    try {
      localStorage.setItem(
        'ic-last-playback',
        JSON.stringify({ title: data.title, frames: results() })
      )
    } catch {}
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
    stopCapture()
    audience?.close()
    app.stagePaint = null
    document.removeEventListener('keydown', keys, true)
    document.removeEventListener('pointermove', move)
    canvas.removeEventListener('touchstart', touchStart)
    canvas.removeEventListener('touchend', touchEnd)
    document.body.classList.remove('presenting')
    root.remove()
    interrupt()
    if (locate(app.graph, before)) fly(before.space, before.camera, false, before.chain)
    else fly('sea')
    onExit()
  }
  function votePanel() {
    auto = false
    schedule()
    const f = frames[current]
    $('poll').hidden = false
    $('poll').innerHTML =
      button('hidepoll', 'x', 'Close poll') +
      '<h3 dir="auto">' +
      esc(f.prompt) +
      '</h3>' +
      f.choices
        .map((x, i) =>
          button('vote-' + i, null, x, esc(x) + '<b>' + counts[current].votes[i] + '</b>')
        )
        .join('') +
      (f.answer >= 0 ? button('reveal', 'check', 'Reveal answer', 'Reveal answer') : '')
    output()
  }
  function act(key) {
    if (key.startsWith('goto-')) {
      $('dialog').close()
      return go(+key.slice(5))
    }
    if (key.startsWith('vote-')) {
      counts[current].votes[+key.slice(5)]++
      return votePanel()
    }
    if ($('dialog').open) $('dialog').close()
    if (key === 'reveal') {
      revealed = true
      control('vote-' + frames[current].answer)?.classList.add('lit')
      output()
    }
    if (key === 'poll') votePanel()
    if (key === 'hidepoll') {
      $('poll').hidden = true
      output()
    }
    if (key === 'next' || key === 'prev') step(key === 'next' ? 1 : -1)
    if (key === 'auto') {
      auto = !auto
      schedule()
    }
    if (key === 'point') {
      pointer = !pointer
      control(key).classList.toggle('lit', pointer)
      $('laser').hidden = true
      output()
    }
    if (key === 'notes') {
      notes = !notes
      refresh()
    }
    if (key === 'exit') end()
    if (key === 'overview') {
      auto = false
      schedule()
      fly('sea')
    }
    if (key === 'full') {
      if (document.fullscreenElement) document.exitFullscreen?.()
      else
        document.documentElement.requestFullscreen?.().catch(() => toast('Full screen unavailable'))
    }
    if (key === 'mirror') mirror()
    if (key === 'record') {
      if (media) stopCapture()
      else
        dialog(
          'Record presentation',
          '<p>Save the canvas and captions locally. Speaker notes stay private.</p><label><input type="checkbox" name="mic"> Microphone</label><label><input type="checkbox" name="video"> Camera overlay</label>',
          record,
          'Start recording'
        )
    }
    if (key === 'stats')
      download(
        new Blob([JSON.stringify(results(), null, 2)], { type: 'application/json' }),
        'Playback.json'
      )
    if (key === 'more')
      dialog(
        'Present',
        button('mirror', 'monitor', 'Second screen', 'Open audience window') +
          button(
            'record',
            'video',
            'Local video',
            media ? 'Stop & save recording' : 'Record video'
          ) +
          button('stats', 'file-down', 'Timing', 'Save timing & votes') +
          button('point', 'pointer', 'Pointer', 'Laser pointer') +
          button('overview', 'house', 'Overview', 'Overview') +
          button('full', 'maximize', 'Full screen', 'Full screen')
      )
    if (key === 'list')
      dialog(
        data.title,
        frames
          .map((f, i) => button('goto-' + i, null, f.title, i + 1 + '. ' + esc(f.title)))
          .join('')
      )
  }
  function handle(e) {
    const key = e.target.closest('[data-play]')?.dataset.play
    if (key && active) act(key)
  }
  root.onclick = handle
  $('dialog').addEventListener('click', handle)
  const cleanup = onExit
  onExit = () => {
    $('dialog').removeEventListener('click', handle)
    cleanup()
  }
  function keys(e) {
    if ($('dialog').open || e.metaKey || e.ctrlKey) return
    const key = e.key.toLowerCase()
    e.stopImmediatePropagation()
    if (
      [
        'arrowright',
        'arrowdown',
        ' ',
        'pagedown',
        'arrowleft',
        'arrowup',
        'pageup',
        'home',
        'end',
        'escape',
      ].includes(key)
    )
      e.preventDefault()
    if (['arrowright', 'arrowdown', ' ', 'pagedown'].includes(key)) step(1)
    if (['arrowleft', 'arrowup', 'pageup'].includes(key)) step(-1)
    if (key === 'home') go(0)
    if (key === 'end') go(frames.length - 1)
    if (key === 'escape') end()
    if (key === 'o') act('overview')
    if (key === 'n') act('notes')
    if (key === 'f') act('full')
    if (key === 'l') act('point')
    if (key === 'a') act('auto')
    if (key === 'enter' && !e.target.closest('button')) go(current)
  }
  function move(e) {
    if (!pointer) return
    const el = $('laser')
    el.hidden = e.target !== canvas
    el.style.left = e.clientX + 'px'
    el.style.top = e.clientY + 'px'
    if (screen) output()
  }
  let finger
  function touchStart(e) {
    finger = e.touches.length === 1 ? e.touches[0] : null
  }
  function touchEnd(e) {
    const end = e.changedTouches[0]
    if (
      finger &&
      Math.abs(end.clientY - finger.clientY) < 50 &&
      Math.abs(end.clientX - finger.clientX) > 100
    )
      step(end.clientX < finger.clientX ? 1 : -1)
    finger = null
  }
  canvas.addEventListener('touchstart', touchStart, { passive: true })
  canvas.addEventListener('touchend', touchEnd, { passive: true })
  document.addEventListener('keydown', keys, true)
  document.addEventListener('pointermove', move)
  app.stagePaint = () => {
    if (screen && !media) output()
  }
  timer = setInterval(showClock, 500)
  go(current)
}
