import { execFile } from 'node:child_process'
import { ensure } from '../public/core.js'

// Publish short, explicitly supplied milestones. Prompts, images and recordings
// never enter the optional external progress adapter.
export function progress(db, emit) {
  db.exec(
    'CREATE TABLE IF NOT EXISTS route (seq INTEGER PRIMARY KEY, time TEXT, actor TEXT, body TEXT)'
  )
  const recent = db.prepare('SELECT seq,time,actor,body FROM route ORDER BY seq DESC LIMIT 50')
  const add = db.prepare('INSERT INTO route(time,actor,body) VALUES (?,?,?)')
  return {
    list() {
      return recent
        .all()
        .map(({ seq, time, actor, body }) => ({ seq, time, actor, ...JSON.parse(body) }))
    },
    publish(data) {
      const { title, steps, index, status = 'working', node = 'sea' } = data
      ensure(
        typeof title === 'string' &&
          title.length <= 100 &&
          Array.isArray(steps) &&
          steps.length > 0 &&
          steps.length <= 64 &&
          steps.every((s) => typeof s === 'string' && s.length <= 120),
        'Provide a short route and 1–64 steps'
      )
      ensure(Number.isInteger(index) && index >= 0 && index < steps.length, 'Invalid step index')
      ensure(
        ['working', 'done', 'blocked', 'cancelled'].includes(status) &&
          typeof node === 'string' &&
          node.length < 100,
        'Invalid status or place'
      )
      const time = new Date().toISOString(),
        actor = String(data.actor || 'agent').slice(0, 64)
      const body = { title, steps, index, status, node }
      const { lastInsertRowid: seq } = add.run(time, actor, JSON.stringify(body))
      const event = { seq, time, actor, ...body }
      emit('route', event)
      const { IC_WAYZ_MAP: map, IC_WAYZ_STOP: stop } = process.env
      if (map && stop) {
        const message =
          'Canvas · ' +
          title +
          ' · ' +
          (index + 1) +
          '/' +
          steps.length +
          ' · ' +
          steps[index] +
          ' (' +
          status +
          ')'
        const job = execFile('wayz', ['step', map, stop, message], { timeout: 5000 }, (err) => {
          if (err) console.warn('Agent Wayz did not receive this milestone')
        })
        job.stdin.end()
      }
      return event
    },
  }
}
