import { ensure } from './core.js'
import { locate } from './story-model.js'
import { app } from './connection.js'
import { frameImage, preload } from './paint.js'
import { download, esc, toast } from './ui.js'
import { routeOf } from './paths.js'

const tick = () => new Promise((r) => setTimeout(r, 0))
const cut = (s, n) => String(s || '').slice(0, n)
function parse(raw) {
  const xml = new DOMParser().parseFromString(raw, 'application/xml')
  ensure(!xml.querySelector('parsererror'), 'Unreadable PowerPoint XML')
  return xml
}
export async function readSlides(file) {
  ensure(file && file.size < 30e6, 'Choose a file under 30 MB')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const rows = []
  if (/\.pdf$/i.test(file.name)) {
    const { getDocument } = await import('./vendor/pdfreader.js')
    const task = getDocument({
      data: bytes,
      isEvalSupported: false,
      useWorkerFetch: false,
      useWasm: false,
      disableAutoFetch: true,
    })
    try {
      const pdf = await task.promise
      ensure(pdf.numPages <= 200, 'Use up to 200 pages')
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const text = (await page.getTextContent()).items.map((a) => a.str?.trim()).filter(Boolean)
        const title = text.shift()
        if (title)
          rows.push({ title: cut(title, 130), body: [title.slice(130), ...text].join(' ').trim() })
        page.cleanup()
        await tick()
      }
    } finally {
      await task.destroy()
    }
  } else {
    ensure(/\.pptx$/i.test(file.name), 'Choose a .pptx or .pdf file')
    const { unzipSync, strFromU8 } = await import('./vendor/office.js')
    let total = 0
    const parts = unzipSync(bytes, {
      filter: (entry) => {
        if (
          !/^ppt\/(slides\/slide\d+|notesSlides\/notesSlide\d+|presentation|_rels\/presentation\.xml\.rels|slides\/_rels\/slide\d+\.xml\.rels)\.xml$/.test(
            entry.name
          ) &&
          !/^ppt\/(_rels\/presentation|slides\/_rels\/slide\d+)\.xml\.rels$/.test(entry.name)
        )
          return false
        total += entry.originalSize
        ensure(total < 25e6 && entry.originalSize < 3e6, 'Slide text is too large')
        return true
      },
    })
    const xml = (k) => parts[k] && parse(strFromU8(parts[k]))
    const runs = (path) =>
      Array.from(xml(path)?.getElementsByTagNameNS('*', 't') || [], (i) =>
        i.textContent.trim()
      ).filter(Boolean)
    const links = (path) => Array.from(xml(path)?.getElementsByTagNameNS('*', 'Relationship') || [])
    const ids = links('ppt/_rels/presentation.xml.rels')
    const order = Array.from(
      xml('ppt/presentation.xml')?.getElementsByTagNameNS('*', 'sldId') || [],
      (i) =>
        ids.find((n) => n.getAttribute('Id') === i.getAttribute('r:id'))?.getAttribute('Target')
    ).filter(Boolean)
    const keys = order.length
      ? order.map((i) => 'ppt/' + i)
      : Object.keys(parts)
          .filter((k) => /^ppt\/slides\/slide\d+.xml$/.test(k))
          .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    ensure(keys.length <= 200, 'Use up to 200 slides')
    for (const [i, k] of keys.entries()) {
      const texts = runs(k),
        title = texts.shift()
      const target = links(k.replace('slides/', 'slides/_rels/') + '.rels')
        .find((n) => n.getAttribute('Type')?.endsWith('/notesSlide'))
        ?.getAttribute('Target')
      const notes = target ? runs('ppt/' + target.replace(/^\.\.\//, '')).join('\n') : ''
      if (title || notes)
        rows.push({
          title: cut(title, 130) || 'Slide ' + (i + 1),
          body: [title?.slice(130), ...texts].join(' ').trim(),
          notes,
        })
    }
  }
  ensure(rows.length, 'No readable text found. This importer reads text layers only.')
  return rows
}

export function caption(g, data, f, width, height) {
  if (!data.captions) return
  g.save()
  const k = width / 1600
  g.scale(k, k)
  const text = (data.brand ? data.brand + '   /   ' : '') + f.title
  g.font = '560 27px "DM Sans", Arial, sans-serif'
  const w = Math.min(1400, g.measureText(text).width + 54)
  g.fillStyle = '#122429'
  g.fillRect(30, height / k - 98, w, 66)
  g.fillStyle = data.accent
  g.textBaseline = 'middle'
  g.fillText(text, 57, height / k - 65, w - 42)
  g.restore()
}
// Standalone export only contains rendered frames. No connections, source
// objects, comments, speaker notes or local API settings leave the board.
function portable(data, images) {
  return (
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' +
    esc(data.title) +
    '</title><style>body{margin:0;background:#102329;display:grid;place-items:center;color:#fff;font:16px system-ui}img{width:100vw;height:calc(100dvh - 54px);object-fit:contain}button{background:#28494c;color:inherit;border:none;padding:10px 22px;font:inherit;cursor:pointer}span{margin:0 22px}</style><img alt="Presentation"><nav><button id="p">←</button><span></span><button id="n">→</button></nav><script>const a=' +
    JSON.stringify(images) +
    ';let i=0;function go(k){i=Math.max(0,Math.min(a.length-1,k));document.querySelector("img").src=a[i];document.querySelector("span").textContent=(i+1)+" / "+a.length}document.querySelector("#p").onclick=()=>go(i-1);document.querySelector("#n").onclick=document.querySelector("img").onclick=()=>go(i+1);onkeydown=e=>{if(["ArrowRight"," "].includes(e.key))go(i+1);if(e.key==="ArrowLeft")go(i-1)};go(0)<\/script></html>'
  )
}
export async function exportDeck(data, kind) {
  const name = (data.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'Story') + '.' + kind
  if (kind === 'json')
    return download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), name)
  ensure(data.frames.length, 'Capture at least one frame')
  ensure(
    data.frames.every((f) => locate(app.graph, f)),
    'Update missing destinations before export'
  )
  const lib = kind === 'html' ? {} : await import('./vendor/office.js')
  const pdf = kind === 'pdf' ? await lib.PDFDocument.create() : null
  const ppt = kind === 'pptx' ? new lib.PptxGenJS() : null
  if (ppt) {
    ppt.layout = 'LAYOUT_WIDE'
    ppt.title = data.title
    ppt.author = 'Infinite Canvas'
  }
  const images = []
  await document.fonts.ready
  for (const [index, f] of data.frames.entries()) {
    toast('Rendering frame ' + (index + 1) + ' of ' + data.frames.length)
    await Promise.all(routeOf(app.graph, f).map(preload))
    const board = frameImage(f, 1920)
    caption(board.getContext('2d'), data, f, board.width, board.height)
    const image = board.toDataURL('image/jpeg', 0.96)
    board.width = board.height = 0
    if (ppt) {
      const slide = ppt.addSlide()
      slide.addImage({ data: image, x: 0, y: 0, w: 13.333333, h: 7.5, altText: f.title })
      if (f.notes) slide.addNotes(f.notes)
    } else if (pdf) {
      const pic = await pdf.embedJpg(image)
      pdf.addPage([960, 540]).drawImage(pic, { x: 0, y: 0, width: 960, height: 540 })
    } else images.push(image)
    await tick()
  }
  const blob = ppt
    ? await ppt.write({ outputType: 'blob' })
    : pdf
      ? new Blob([await pdf.save()], { type: 'application/pdf' })
      : new Blob([portable(data, images)], { type: 'text/html' })
  download(blob, name)
  toast('Exported ' + name)
}
