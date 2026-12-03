// AI 本周周报（流式）。
// 流程：校验登录 → 数据库原子扣积分（start_ai）→ 流式调 DeepSeek → 写入结果（finish_ai）；失败则退回积分（fail_ai）。
import { metric } from '@vercel/functions'
import { authed, dataSnapshot, json, ndjsonStream, streamDeepSeek, type Msg } from './_lib.js'

type Kind = 'weekly'

const SYSTEM: Record<Kind, string> = {
  weekly:
    '你是 EmotionNotes 的情绪数据分析师。根据用户最近 7 天的记录写一份简短周报，用以下小标题（Markdown 三级标题）：### 本周概况（1 句，带数字）### 最明显的规律（1–2 条，必须引用具体数据）### 做得好的地方 ### 下周可以试试（1 条具体建议）。语气温和，不做医学诊断，总字数不超过 300 字。',
}

// 周报需要推理：保留思考并给足长度
const GEN: Record<Kind, { thinking: boolean; maxTokens: number }> = {
  weekly: { thinking: true, maxTokens: 4000 },
}

export async function POST(request: Request) {
  const auth = await authed(request)
  if ('error' in auth) return auth.error
  const { db } = auth

  let body: { kind?: string }
  try {
    body = await request.json()
  } catch {
    return json(400, { error: '请求格式不对' })
  }
  const kind = body.kind as Kind
  if (kind !== 'weekly') return json(400, { error: '不支持的类型' })

  const messages: Msg[] = [
    { role: 'system', content: SYSTEM.weekly },
    { role: 'system', content: await dataSnapshot(db, 7, 7) },
    { role: 'user', content: '请根据以上数据写本周周报。' },
  ]

  const { data: outputId, error: startError } = await db.rpc('start_ai', {
    p_kind: kind,
    p_entry_id: null,
    p_prompt: null,
  })
  if (startError) {
    if (startError.message.includes('INSUFFICIENT_CREDITS')) return json(402, { error: '积分不足' })
    return json(500, { error: '扣除积分失败' })
  }

  const started = Date.now()
  return ndjsonStream(async (send) => {
    send({ type: 'start' })
    let text = ''
    try {
      let thinking = false
      for await (const ev of streamDeepSeek(messages, GEN[kind])) {
        if (ev.type === 'thinking' && !thinking) {
          thinking = true
          send({ type: 'thinking' })
        } else if (ev.type === 'delta') {
          text += ev.text
          send({ type: 'delta', text: ev.text })
        }
      }
      if (!text.trim()) throw new Error('AI 思考太久没写完，请再试一次')
      const { data: finished } = await db.rpc('finish_ai', { p_id: outputId, p_content: text })
      if (!finished) throw new Error('这次请求已被取消')
      const { data: profile } = await db.from('profiles').select('credits').single()
      send({ type: 'done', credits: profile?.credits ?? null, id: outputId })
      metric('ai_call', Date.now() - started, { kind, outcome: 'ok' })
    } catch (err) {
      metric('ai_call', Date.now() - started, { kind, outcome: 'error' })
      await db.rpc('fail_ai', { p_id: outputId })
      send({ type: 'error', message: `${err instanceof Error ? err.message : 'AI 暂时不可用'}（积分已退回）` })
    }
  })
}
