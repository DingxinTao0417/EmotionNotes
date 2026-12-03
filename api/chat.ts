// AI 情绪分析师：单一无限对话。
// 上下文分层：固定设定 → 长期记忆 → 旧对话摘要 → 数据快照 → 最近未压缩的原文消息。
// 回答流式返回；结束后在后台（waitUntil）更新长期记忆、按需压缩旧对话。
import { metric, waitUntil } from '@vercel/functions'
import type { SupabaseClient } from '@supabase/supabase-js'
import { authed, complete, dataSnapshot, json, ndjsonStream, streamDeepSeek, type Msg } from './_lib.js'

const PERSONA = `你是 EmotionNotes 的“情绪分析师”，像一位懂数据、温和的朋友，和用户在同一个长期对话里聊天。
你能看到：关于用户的长期记忆、之前对话的摘要、用户近 30 天的情绪记录统计和最近 14 天的原始记录。
要求：
1. 结论尽量基于数据，引用具体数字或日期；数据不足时直接说，不编造。
2. 记得之前聊过的内容，自然地承接，不要每次从头自我介绍。
3. 语气温和、不评判、不说教；先回应感受，再给分析。
4. 不做医学或心理诊断，不给药物建议。
5. 回答简洁，一般不超过 300 字；需要时可用简短的 Markdown（小标题、列表）。
6. 合适时，结尾给 1 个具体、能马上做的小建议，或抛出 1 个帮助用户反思的问题。`

const RECENT_LIMIT = 40 // 最多带上多少条未压缩消息
const COMPACT_CHARS = 8000 // 未压缩消息总字数超过它就压缩
const KEEP_RECENT = 6 // 压缩时保留最近几条原文
const MAX_MEMORIES = 20

type Row = { id: string; role: 'user' | 'assistant'; content: string; created_at: string }

async function buildContext(db: SupabaseClient) {
  const [{ data: memories }, { data: state }, snapshot, { data: recent }] = await Promise.all([
    db.from('memories').select('content').order('created_at'),
    db.from('chat_state').select('summary').maybeSingle(),
    dataSnapshot(db, 30, 14),
    db.from('chat_messages').select('id, role, content, created_at').eq('compacted', false).order('created_at', { ascending: false }).limit(RECENT_LIMIT),
  ])
  const memoryBlock = (memories ?? []).length
    ? `【关于用户的长期记忆】\n${(memories ?? []).map((m) => `- ${m.content}`).join('\n')}`
    : '【关于用户的长期记忆】暂无'
  const summaryBlock = state?.summary ? `【更早对话的摘要】\n${state.summary}` : '【更早对话的摘要】暂无（这是对话的开始）'
  // 稳定的部分放前面，便于 DeepSeek 前缀缓存命中
  const messages: Msg[] = [
    { role: 'system', content: PERSONA },
    { role: 'system', content: `${memoryBlock}\n\n${summaryBlock}` },
    { role: 'system', content: snapshot },
    ...((recent ?? []) as Row[]).reverse().map((m) => ({ role: m.role, content: m.content })),
  ]
  return messages
}

/** 参考 Mem0：从最新一轮对话中提取/更新关于用户的长期事实 */
async function updateMemories(db: SupabaseClient, userId: string, userText: string, reply: string) {
  const { data } = await db.from('memories').select('id, content').order('created_at')
  const list = (data ?? []) as { id: string; content: string }[]
  const raw = await complete(
    [
      {
        role: 'system',
        content: `你负责维护“关于用户的长期记忆”。只记录长期有用的事实：身份与处境（如学生、工作）、正在经历的事（如答辩、换工作）、反复出现的情绪诱因、对 TA 有效或无效的方法、TA 表达过的偏好。不要记录一次性的闲聊、AI 的分析结论或泛泛的情绪。
每条不超过 40 个汉字，用第三人称“用户……”。总数不超过 ${MAX_MEMORIES} 条。
输出 JSON：{"add":["新事实"],"update":[{"index":序号,"content":"更新后的事实"}],"delete":[序号]}。没有变化就输出 {"add":[],"update":[],"delete":[]}。`,
      },
      {
        role: 'user',
        content: `现有记忆（序号: 内容）：\n${list.map((m, i) => `${i}: ${m.content}`).join('\n') || '（空）'}\n\n最新一轮对话：\n用户：${userText}\n分析师：${reply}`,
      },
    ],
    { json: true, maxTokens: 600 },
  )
  let ops: { add?: unknown; update?: unknown; delete?: unknown }
  try {
    ops = JSON.parse(raw)
  } catch {
    return
  }
  const clean = (s: unknown) => (typeof s === 'string' ? s.trim().slice(0, 120) : '')
  const del = Array.isArray(ops.delete) ? ops.delete.filter((i): i is number => Number.isInteger(i) && list[i as number] !== undefined) : []
  if (del.length) await db.from('memories').delete().in('id', del.map((i) => list[i].id))
  for (const u of Array.isArray(ops.update) ? ops.update : []) {
    const idx = (u as { index?: unknown }).index
    const content = clean((u as { content?: unknown }).content)
    if (Number.isInteger(idx) && list[idx as number] && content && !del.includes(idx as number)) {
      await db.from('memories').update({ content, updated_at: new Date().toISOString() }).eq('id', list[idx as number].id)
    }
  }
  const room = MAX_MEMORIES - (list.length - del.length)
  const adds = (Array.isArray(ops.add) ? ops.add : []).map(clean).filter(Boolean).slice(0, Math.max(0, room))
  if (adds.length) await db.from('memories').insert(adds.map((content) => ({ user_id: userId, content })))
}

/** 参考 LangGraph / Claude compaction：旧消息超过阈值时，连同旧摘要一起重新总结 */
async function maybeCompact(db: SupabaseClient, userId: string) {
  const { data } = await db.from('chat_messages').select('id, role, content, created_at').eq('compacted', false).order('created_at')
  const rows = (data ?? []) as Row[]
  const total = rows.reduce((n, r) => n + r.content.length, 0)
  if (total < COMPACT_CHARS || rows.length <= KEEP_RECENT + 2) return
  const old = rows.slice(0, rows.length - KEEP_RECENT)
  const { data: state } = await db.from('chat_state').select('summary, compactions').maybeSingle()
  const summary = await complete(
    [
      {
        role: 'system',
        content:
          '你负责把一段较早的对话压缩成摘要，供分析师之后继续对话时参考。保留：用户问过的问题、用户透露的处境与感受、分析师给出的关键结论与建议、用户对建议的反馈、尚未解决的话题。去掉寒暄和重复。输出要点列表，不超过 600 字。',
      },
      {
        role: 'user',
        content: `已有摘要：\n${state?.summary || '（无）'}\n\n需要并入摘要的对话：\n${old.map((r) => `${r.role === 'user' ? '用户' : '分析师'}：${r.content}`).join('\n')}`,
      },
    ],
    { maxTokens: 1200 },
  )
  if (!summary) return
  await db.from('chat_state').upsert({ user_id: userId, summary: summary.slice(0, 4000), compactions: (state?.compactions ?? 0) + 1, updated_at: new Date().toISOString() })
  await db.from('chat_messages').update({ compacted: true }).in('id', old.map((r) => r.id))
}

export async function POST(request: Request) {
  const auth = await authed(request)
  if ('error' in auth) return auth.error
  const { db, userId } = auth

  let body: { message?: unknown }
  try {
    body = await request.json()
  } catch {
    return json(400, { error: '请求格式不对' })
  }
  const text = typeof body.message === 'string' ? body.message.trim().slice(0, 1000) : ''
  if (!text) return json(400, { error: '请输入内容' })

  const { data: outputId, error: startError } = await db.rpc('start_ai', { p_kind: 'analyst', p_entry_id: null, p_prompt: text.slice(0, 500) })
  if (startError) {
    if (startError.message.includes('INSUFFICIENT_CREDITS')) return json(402, { error: '积分不足' })
    return json(500, { error: '扣除积分失败' })
  }

  const { data: userMsg, error: insertError } = await db.from('chat_messages').insert({ role: 'user', content: text }).select('id').single()
  if (insertError || !userMsg) {
    await db.rpc('fail_ai', { p_id: outputId })
    return json(500, { error: '保存消息失败（积分已退回）' })
  }

  const started = Date.now()
  return ndjsonStream(async (send) => {
    send({ type: 'start', userMessageId: userMsg.id })
    let reply = ''
    try {
      const messages = await buildContext(db)
      let thinking = false
      for await (const ev of streamDeepSeek(messages, { thinking: true, maxTokens: 4000 })) {
        if (ev.type === 'thinking' && !thinking) {
          thinking = true
          send({ type: 'thinking' })
        } else if (ev.type === 'delta') {
          reply += ev.text
          send({ type: 'delta', text: ev.text })
        }
      }
      if (!reply.trim()) throw new Error('AI 思考太久没写完，请再试一次')

      const { data: saved } = await db.from('chat_messages').insert({ role: 'assistant', content: reply.slice(0, 12000) }).select('id, created_at').single()
      await db.rpc('finish_ai', { p_id: outputId, p_content: reply })
      const { data: profile } = await db.from('profiles').select('credits').single()
      send({ type: 'done', credits: profile?.credits ?? null, messageId: saved?.id })
      metric('analyst_reply', Date.now() - started, { outcome: 'ok' })

      // 后台：更新记忆、按需压缩
      waitUntil(
        Promise.allSettled([updateMemories(db, userId, text, reply), maybeCompact(db, userId)]).then((rs) => {
          for (const r of rs) if (r.status === 'rejected') console.error('post-process failed', r.reason)
        }),
      )
    } catch (err) {
      metric('analyst_reply', Date.now() - started, { outcome: 'error' })
      await db.rpc('fail_ai', { p_id: outputId })
      await db.from('chat_messages').delete().eq('id', userMsg.id)
      const message = err instanceof Error ? err.message : 'AI 暂时不可用'
      send({ type: 'error', message: `${message}（积分已退回）` })
    }
  })
}
