import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

if (!url || !key) {
  console.error('缺少 VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY')
}

export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing')

export type Quadrant = 'red' | 'yellow' | 'blue' | 'green'

export type MoodEntry = {
  id: string
  created_at: string
  quadrant: Quadrant
  emotions: string[]
  intensity: number
  triggers: string[]
  note: string | null
  is_sample: boolean
}

export type PracticeLog = {
  id: string
  entry_id: string | null
  practice_id: string
  completed_at: string
  /** 舒适度 1–5：1 很难受，5 不难受（越高越好） */
  comfort_before: number | null
  comfort_after: number | null
  /** 次日回访 1–5：1 很困扰，5 不困扰 */
  follow_up: number | null
  thought: unknown
  is_sample: boolean
}

export type AiOutput = {
  id: string
  kind: 'reply' | 'weekly' | 'analyst'
  entry_id: string | null
  prompt: string | null
  content: string | null
  status: 'pending' | 'done' | 'failed'
  created_at: string
}

export type Profile = {
  id: string
  display_name: string | null
  credits: number
  stats_opt_in: boolean
  created_at: string
}

export type LedgerRow = { id: number; delta: number; reason: string; created_at: string }

export type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string; compacted: boolean; created_at: string }
export type Memory = { id: string; content: string; created_at: string }

export type StreamEvent =
  | { type: 'start'; userMessageId?: string }
  | { type: 'thinking' }
  | { type: 'delta'; text: string }
  | { type: 'done'; credits: number | null; id?: string; messageId?: string }
  | { type: 'error'; message: string }

/** 调用流式接口（NDJSON），逐个事件回调；出错时抛异常 */
export async function streamApi(path: string, body: unknown, onEvent: (e: StreamEvent) => void, signal?: AbortSignal) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('请先登录')
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
    signal,
  })
  if (!res.ok || !res.body) {
    const j = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(j.error ?? `请求失败（${res.status}）`)
  }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buf = ''
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buf += decoder.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.trim()) continue
      const ev = JSON.parse(line) as StreamEvent
      if (ev.type === 'error') throw new Error(ev.message)
      onEvent(ev)
    }
  }
}
