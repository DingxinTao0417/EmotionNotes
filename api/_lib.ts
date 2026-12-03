// api/ 下以下划线开头的文件不会被当成接口，这里放服务端公共工具。
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export type Entry = {
  id: string
  created_at: string
  quadrant: string
  emotions: string[]
  intensity: number
  triggers: string[]
  note: string | null
}

export type Practice = {
  practice_id: string
  completed_at: string
  comfort_before: number | null
  comfort_after: number | null
  thought?: { writing?: { prompt: string; text: string }[] } | null
}

export type Msg = { role: 'system' | 'user' | 'assistant'; content: string }

export const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-flash'

const QUADRANT_NAME: Record<string, string> = {
  red: '高能量·不愉快',
  yellow: '高能量·愉快',
  blue: '低能量·不愉快',
  green: '低能量·愉快',
}

export const PRACTICE_NAME: Record<string, string> = {
  breath: '4-7-8 呼吸', box: '箱式呼吸', ground: '5-4-3-2-1 着陆', cbt: 'CBT 思维记录', walkfast: '快走或拉伸',
  vent: '宣泄书写', walk: '出门走一走', good: '写下三件好事', friend: '联系一个朋友', scan: '身体扫描',
  neck: '肩颈拉伸', moment: '记录此刻', mindful: '正念保持',
}

export function json(status: number, body: unknown) {
  return Response.json(body, { status })
}

/** 用用户自己的令牌建 Supabase 客户端，行级权限保证只能访问本人数据 */
export async function authed(request: Request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return { error: json(401, { error: '请先登录' }) } as const
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return { error: json(500, { error: '服务端未配置 Supabase' }) } as const
  const db = createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await db.auth.getUser(token)
  if (error || !data.user) return { error: json(401, { error: '登录已过期，请重新登录' }) } as const
  return { db, userId: data.user.id } as const
}

const fmtTime = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 8 * 3600 * 1000) // 北京时间
  return d.toISOString().slice(5, 16).replace('T', ' ')
}

export const entryLine = (e: Entry) =>
  `${fmtTime(e.created_at)} | ${e.emotions.join('+')}（${QUADRANT_NAME[e.quadrant] ?? e.quadrant}）| 强度${e.intensity} | 触发:${
    e.triggers.length ? e.triggers.join('、') : '无'
  }${e.note ? ` | 备注:${e.note}` : ''}`

const fmtSigned = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(1)}`

const practiceLine = (p: Practice) =>
  `${fmtTime(p.completed_at)} | ${PRACTICE_NAME[p.practice_id] ?? p.practice_id} | 舒适度 练习前${p.comfort_before ?? '-'} → 练习后${p.comfort_after ?? '-'}${
    p.thought?.writing?.length ? ` | 写下：${p.thought.writing.map((w) => w.text).join(' / ')}` : ''
  }`

/** 数据快照：近 N 天的统计 + 最近 rawDays 天的原始记录 */
export async function dataSnapshot(db: SupabaseClient, days: number, rawDays: number) {
  const since = new Date(Date.now() - days * 86400 * 1000).toISOString()
  const rawSinceDay = new Date(Date.now() - rawDays * 86400 * 1000).toISOString().slice(0, 10)
  const [{ data: entries }, { data: practices }, { data: notes }] = await Promise.all([
    db.from('mood_entries').select('*').gte('created_at', since).order('created_at').limit(500).returns<Entry[]>(),
    db
      .from('practice_logs')
      .select('practice_id, completed_at, comfort_before, comfort_after, thought')
      .gte('completed_at', since)
      .order('completed_at')
      .limit(300)
      .returns<Practice[]>(),
    db.from('journal_notes').select('day, content').gte('day', rawSinceDay).order('day').limit(31).returns<{ day: string; content: string }[]>(),
  ])
  const list = entries ?? []
  const logs = practices ?? []

  const quad: Record<string, number> = {}
  const words: Record<string, number> = {}
  const tagsNeg: Record<string, number> = {}
  for (const e of list) {
    quad[e.quadrant] = (quad[e.quadrant] ?? 0) + 1
    for (const w of e.emotions) words[w] = (words[w] ?? 0) + 1
    if (e.quadrant === 'red' || e.quadrant === 'blue') for (const t of e.triggers) tagsNeg[t] = (tagsNeg[t] ?? 0) + 1
  }
  const effect: Record<string, number[]> = {}
  for (const p of logs) {
    if (p.comfort_before == null || p.comfort_after == null) continue
    ;(effect[p.practice_id] ??= []).push(p.comfort_after - p.comfort_before)
  }
  const top = (o: Record<string, number>, n = 6) =>
    Object.entries(o)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([k, v]) => `${k} ${v}`)
      .join('、') || '无'

  const rawSince = Date.now() - rawDays * 86400 * 1000
  const raw = list.filter((e) => new Date(e.created_at).getTime() >= rawSince)

  return [
    `【近 ${days} 天统计】共 ${list.length} 条情绪记录，${logs.length} 次练习。`,
    `区域分布：${Object.entries(quad).map(([k, v]) => `${QUADRANT_NAME[k]} ${v}`).join('、') || '无'}`,
    `高频情绪词：${top(words)}`,
    `不愉快时的触发标签：${top(tagsNeg)}`,
    `练习效果（舒适度 1 很难受～5 不难受；数值为练习后减练习前的平均提升，正数=更舒服）：${
      Object.entries(effect)
        .map(([k, arr]) => `${PRACTICE_NAME[k] ?? k} 平均${fmtSigned(arr.reduce((a, b) => a + b, 0) / arr.length)}（${arr.length}次）`)
        .join('、') || '暂无'
    }`,
    '',
    `【最近 ${rawDays} 天的原始记录，北京时间】`,
    ...(raw.length ? raw.map(entryLine) : ['（暂无）']),
    '',
    `【近 ${days} 天的练习记录】`,
    ...(logs.length ? logs.slice(-30).map(practiceLine) : ['（暂无）']),
    '',
    `【最近 ${rawDays} 天的日记】`,
    ...(notes?.length ? notes.map((n) => `${n.day.slice(5)} | ${n.content.slice(0, 300)}`) : ['（暂无）']),
  ].join('\n')
}

/** 非流式调用（用于后台压缩、记忆提取） */
export async function complete(messages: Msg[], opts: { maxTokens?: number; json?: boolean } = {}) {
  const key = process.env.DEEPSEEK_API_KEY
  if (!key) throw new Error('服务端未配置 DEEPSEEK_API_KEY')
  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.3,
      max_tokens: opts.maxTokens ?? 1000,
      thinking: { type: 'disabled' },
      ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
    }),
    signal: AbortSignal.timeout(60_000),
  })
  if (!res.ok) throw new Error(`DeepSeek ${res.status}`)
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  return data.choices?.[0]?.message?.content?.trim() ?? ''
}

/**
 * 流式调用 DeepSeek，逐段产出 { type: 'thinking' } 或 { type: 'delta', text }。
 * thinking=false 时关闭思考，首字更快。
 */
export async function* streamDeepSeek(messages: Msg[], opts: { thinking: boolean; maxTokens: number; signal?: AbortSignal }) {
  const key = process.env.DEEPSEEK_API_KEY
  if (!key) throw new Error('服务端未配置 DEEPSEEK_API_KEY')
  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: MODEL,
      messages,
      stream: true,
      temperature: 0.7,
      max_tokens: opts.maxTokens,
      ...(opts.thinking ? {} : { thinking: { type: 'disabled' } }),
    }),
    signal: opts.signal ?? AbortSignal.timeout(180_000),
  })
  if (!res.ok || !res.body) throw new Error(`DeepSeek 调用失败：${res.status} ${(await res.text()).slice(0, 200)}`)

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buf = ''
  let finish: string | null = null
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buf += decoder.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop() ?? ''
    for (const line of lines) {
      const t = line.trim()
      if (!t.startsWith('data:')) continue
      const payload = t.slice(5).trim()
      if (payload === '[DONE]') return finish
      try {
        const chunk = JSON.parse(payload) as {
          choices?: { delta?: { content?: string; reasoning_content?: string }; finish_reason?: string | null }[]
        }
        const c = chunk.choices?.[0]
        if (c?.finish_reason) finish = c.finish_reason
        if (c?.delta?.reasoning_content) yield { type: 'thinking' as const }
        if (c?.delta?.content) yield { type: 'delta' as const, text: c.delta.content }
      } catch {
        // 忽略无法解析的行
      }
    }
  }
  return finish
}

/** NDJSON 流式响应：每行一个 JSON 事件 */
export function ndjsonStream(run: (send: (event: Record<string, unknown>) => void) => Promise<void>) {
  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: Record<string, unknown>) => {
        try {
          controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'))
        } catch {
          // 客户端已断开
        }
      }
      try {
        await run(send)
      } finally {
        try {
          controller.close()
        } catch {
          // 已关闭
        }
      }
    },
  })
  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' },
  })
}
