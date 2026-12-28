import icons from './icons.js'
import { app } from './connection.js'
export const $ = (id) => document.getElementById(id)
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k]
  )
export const icon = (name) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  (icons[name] || icons.circle)
    .map(
      ([tag, attrs]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>'
    )
    .join('') +
  '</svg>'
export const btn = (act, ic, title, caption = '', cl = '') =>
  '<button type="button" data-do="' +
  esc(act) +
  '" title="' +
  esc(title) +
  '" aria-label="' +
  esc(title) +
  '" class="' +
  cl +
  '">' +
  (ic ? icon(ic) : '') +
  caption +
  '</button>'
export const box = (id, head, body) => {
  const p = $(id)
  p.hidden = false
  p.innerHTML =
    '<div class="spread"><h2>' + esc(head) + '</h2>' + btn('close', 'x', 'Close') + '</div>' + body
}
let timer
export function toast(msg) {
  $('toast').hidden = false
  $('toast').textContent = msg
  clearTimeout(timer)
  timer = setTimeout(() => ($('toast').hidden = true), 3000)
}
app.notify = toast
export function dialog(head, body, done, label = 'Save') {
  const d = $('dialog')
  d.className = ''
  d.innerHTML =
    '<form><div class="spread"><h2>' +
    esc(head) +
    '</h2>' +
    btn('dismiss', 'x', 'Close') +
    '</div>' +
    body +
    (done ? '<button class="blue wide" type="submit">' + esc(label) + '</button>' : '') +
    '</form>'
  d.querySelector('form').onsubmit = async (e) => {
    e.preventDefault()
    if (!done) return
    const button = e.target.querySelector('[type=submit]')
    button.disabled = true
    try {
      if ((await done(new FormData(e.target))) !== false) d.close()
    } catch (err) {
      toast(err.message)
    } finally {
      button.disabled = false
    }
  }
  if (!d.open) d.showModal()
  d.querySelector('input:not([type=checkbox]),textarea')?.focus()
  return d
}
export function askName(title, name, done, label = 'Create') {
  dialog(
    title,
    '<label>Name<input class="field" required name="name" maxlength="120" value="' +
      esc(name) +
      '"></label>',
    (fd) => done(fd.get('name').trim() || name),
    label
  )
}
export function download(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 20000)
}
export function showRoute(label, stop) {
  const r = $('route')
  r.hidden = !label
  r.innerHTML = '<span class="ellipsis">' + esc(label) + '</span>' + btn('stop', 'square', 'Stop')
  r.querySelector('button').onclick = stop
}
export function initialize() {
  document.querySelectorAll('[data-i]').forEach((el) => {
    el.innerHTML = icon(el.dataset.i)
    if (el.title) el.setAttribute('aria-label', el.title)
  })
  document.addEventListener('pointerover', (e) => {
    const b = e.target.closest('button[title]')
    if (!b || e.pointerType === 'touch' || !b.title || b.textContent.trim() || $('dialog').open)
      return
    const t = $('tip'),
      r = b.getBoundingClientRect()
    t.textContent = b.title
    t.hidden = false
    t.style.left = Math.min(innerWidth - t.offsetWidth - 10, Math.max(8, r.right + 10)) + 'px'
    t.style.top =
      Math.min(
        innerHeight - 48,
        Math.max(8, r.top + (r.left < 120 ? 0 : r.top > innerHeight / 2 ? -43 : 46))
      ) + 'px'
  })
  for (const ev of ['pointerout', 'pointerdown', 'keydown'])
    document.addEventListener(ev, () => ($('tip').hidden = true))
}
