import { resolve } from 'node:path'
const env = process.env
env.PORT ||= '4179'
if (!env.IC_RESEARCH_ADAPTER && !env.IC_PROJECTION) env.IC_MODULES = '1'
env.IC_HOME ||= resolve('.RSI', env.IC_MODULES ? 'source-map' : 'mind')
await import('../server/start.mjs')
