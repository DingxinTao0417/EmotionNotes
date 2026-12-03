import { useState } from 'react'
import type { AppData } from '../App'
import { Card, Markdown, Mascot, Spinner } from '../components/ui'
import { QUADRANTS } from '../lib/content'
import { calendar30, practiceEffect, triggerRanking, weekSeries, weeklyFinding, withinDays } from '../lib/stats'
import { streamApi, type AiOutput } from '../lib/supabase'

type Props = { data: AppData; onCredits: (n: number) => void; onAiOutput: (o: AiOutput) => void }

const RADIUS = ['rounded-[24px_8px_8px_8px]', 'rounded-[8px_24px_8px_8px]', 'rounded-[8px_8px_8px_24px]', 'rounded-[8px_8px_24px_8px]']

function Tip({ text }: { text: string }) {
  return (
    <span title={text} aria-label={text} className="inline-grid size-5 cursor-help place-items-center rounded-full bg-cream text-xs font-black text-muted">?</span>
  )
}

export default function Insights({ data, onCredits, onAiOutput }: Props) {
  const { entries, practices, aiOutputs, profile } = data
  const [range, setRange] = useState<7 | 30>(7)
  const [picked, setPicked] = useState<string | null>(null)
  const scoped = withinDays(entries, range)
  const total = scoped.length
  // 每个象限里出现过的情绪词及次数（按词本身所属象限归类，多选的次要情绪也算），按次数排序
  const wordFreq = Object.fromEntries(QUADRANTS.map((q) => [q.id, new Map<string, number>()])) as Record<string, Map<string, number>>
  // 每个象限出现在多少条记录里（一条记录多选了不同象限的情绪，会分别计入）
  const touched = Object.fromEntries(QUADRANTS.map((q) => [q.id, 0])) as Record<string, number>
  for (const e of scoped) {
    const seen = new Set<string>()
    for (const w of e.emotions) {
      const qid = QUADRANTS.find((q) => q.words.includes(w))?.id ?? e.quadrant
      wordFreq[qid].set(w, (wordFreq[qid].get(w) ?? 0) + 1)
      seen.add(qid)
    }
    for (const qid of seen) touched[qid]++
  }
  const wordsByQuadrant = Object.fromEntries(
    Object.entries(wordFreq).map(([k, m]) => [k, [...m.entries()].sort((a, b) => b[1] - a[1])]),
  ) as Record<string, [string, number][]>
  const triggers = triggerRanking(scoped)
  const effect = practiceEffect(withinDays(practices, 30))
  const finding = weeklyFinding(withinDays(entries, 7))
  const week = weekSeries(entries)
  const cal = calendar30(entries)
  const credits = profile?.credits ?? 0

  // AI 周报
  const lastWeekly = [...aiOutputs].reverse().find((o) => o.kind === 'weekly')
  const [weekly, setWeekly] = useState<{ loading: boolean; thinking?: boolean; text?: string; error?: string }>({ loading: false })
  const genWeekly = async () => {
    setWeekly({ loading: true })
    let text = ''
    try {
      await streamApi('/api/ai', { kind: 'weekly' }, (ev) => {
        if (ev.type === 'thinking') setWeekly({ loading: true, thinking: true })
        else if (ev.type === 'delta') {
          text += ev.text
          setWeekly({ loading: true, text })
        } else if (ev.type === 'done') {
          setWeekly({ loading: false, text })
          if (ev.credits != null) onCredits(ev.credits)
          // 写回全局数据，切走再回来仍能看到
          onAiOutput({ id: ev.id ?? crypto.randomUUID(), kind: 'weekly', entry_id: null, prompt: null, content: text, status: 'done', created_at: new Date().toISOString() })
        }
      })
    } catch (e) {
      setWeekly({ loading: false, text: text || undefined, error: e instanceof Error ? e.message : '生成失败' })
    }
  }

  const enough = entries.length >= 3

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-black md:text-4xl">洞察</h1>
        <div className="flex gap-1 rounded-full bg-white p-1">
          {([7, 30] as const).map((r) => (
            <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)} className={`h-9 rounded-full px-4 text-sm font-black ${range === r ? 'bg-ink text-cream' : ''}`}>
              {r === 7 ? '本周' : '近 30 天'}
            </button>
          ))}
        </div>
      </header>

      {!enough && (
        <Card className="flex items-center gap-4">
          <Mascot size={72} mood="think" fill="#FFF4E4" />
          <p className="font-black">再记 {3 - entries.length} 次就能看到规律。也可以在“今天”页载入示例数据先体验。</p>
        </Card>
      )}

      <div className="flex flex-wrap gap-5">
        <Card className="flex flex-[1.6_1_440px] flex-col gap-3.5 rounded-[32px]">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl font-black">情绪地图</h2>
            <span className="flex items-center gap-1.5 text-sm text-muted">共 {total} 条<Tip text="一条记录选了多个象限的情绪时，会分别计入" /></span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {QUADRANTS.map((q, i) => {
              const n = touched[q.id]
              const words = wordsByQuadrant[q.id]
              const shown = words.slice(0, 5)
              return (
                <section
                  key={q.id}
                  aria-label={`${q.name}：${n} 条${words.length ? `，${words.map(([w, c]) => `${w} ${c} 次`).join('、')}` : ''}`}
                  className={`flex min-h-36 flex-col gap-2.5 p-4 ${RADIUS[i]}`}
                  style={{ background: q.tint }}
                >
                  <span className="text-[13px] font-black text-muted">{q.name}</span>
                  <div className="flex items-baseline gap-2">
                    <strong className={`text-3xl font-black ${n ? '' : 'text-muted/60'}`}>{n}</strong>
                    <span className="text-sm font-black text-muted">条记录</span>
                  </div>
                  {shown.length > 0 ? (
                    <ul className="flex flex-wrap gap-1.5">
                      {shown.map(([w, c], j) => (
                        <li
                          key={w}
                          className={`flex h-8 items-center gap-1 rounded-full px-3 text-sm font-extrabold ${j === 0 ? 'text-ink' : 'bg-white'}`}
                          style={j === 0 ? { background: q.color } : undefined}
                        >
                          {w}
                          <span className={j === 0 ? 'text-ink/70' : 'text-muted'}>×{c}</span>
                        </li>
                      ))}
                      {words.length > shown.length && <li className="flex h-8 items-center px-1 text-sm font-black text-muted">+{words.length - shown.length}</li>}
                    </ul>
                  ) : (
                    <span className="text-sm text-muted">{range === 7 ? '这周' : '近 30 天'}没有</span>
                  )}
                </section>
              )
            })}
          </div>
        </Card>

        <div className="flex flex-[1_1_300px] flex-col gap-5">
          <section className="relative flex flex-col gap-2 overflow-hidden rounded-[32px] bg-mint p-6">
            <span aria-hidden="true" className="absolute -right-10 -bottom-14 size-44 rounded-full bg-[#9FDCBF]" />
            <span className="relative text-sm font-black">本周发现</span>
            <p className="relative text-xl leading-relaxed font-black">{finding ?? '这周不愉快的记录还不多，继续记录就能看到规律。'}</p>
          </section>
          <Card className="flex flex-1 flex-col gap-3">
            <div className="flex items-center gap-2"><h2 className="text-lg font-black">对你有用的练习</h2><Tip text="练习后比练习前舒服了多少（1 很难受～5 不难受）；做过 2 次以上才显示" /></div>
            {effect.length === 0 && <p className="text-sm text-muted">练习并打分 2 次以上后显示。</p>}
            {effect.map((p) => (
              <div key={p.id} className="flex items-center gap-3">
                <span className="flex-1 font-black">{p.name} <span className="text-xs text-muted">{p.times} 次</span></span>
                <strong className={`text-lg font-black ${p.avg > 0 ? 'text-[#2E7D5B]' : 'text-muted'}`}>{p.avg > 0 ? '+' : p.avg < 0 ? '-' : ''}{Math.abs(p.avg).toFixed(1)}</strong>
              </div>
            ))}
          </Card>
        </div>
      </div>

      <a href="#analyst" className="relative flex items-center gap-4 overflow-hidden rounded-[32px] bg-[#BFE3FF] p-5 md:p-6">
        <span aria-hidden="true" className="absolute -right-10 -bottom-16 size-48 rounded-full bg-[#A3D5FF]" />
        <Mascot size={64} mood="think" fill="#FFFFFF" />
        <div className="relative flex-1">
          <h2 className="text-xl font-black">问问 AI 情绪分析师</h2>
          <p className="text-sm">它读过你的记录，也记得你们聊过什么</p>
        </div>
        <span className="relative rounded-full bg-white px-4 py-2 text-sm font-black text-primary">去聊聊 →</span>
      </a>

      <div className="flex flex-wrap gap-5">
        <Card className="flex flex-[1.3_1_380px] flex-col gap-3.5">
          <div className="flex items-center gap-2"><h2 className="text-lg font-black">近 7 天</h2><Tip text="柱高是当天最高强度，颜色是当天主要情绪所在的区域" /></div>
          <div role="img" aria-label={week.map((d) => `周${d.label} ${d.intensity || '无'}`).join('，')} className="grid h-40 grid-cols-7 items-end gap-3 text-center text-xs text-muted">
            {week.map((d) => (
              <div key={d.key} className="flex flex-col items-center gap-1.5">
                <div className="w-7 rounded-full" style={{ height: d.intensity ? d.intensity * 24 : 8, background: d.color }} />
                {d.label}
              </div>
            ))}
          </div>
        </Card>
        <Card className="flex flex-[1_1_300px] flex-col gap-3.5">
          <div className="flex items-center gap-2"><h2 className="text-lg font-black">常伴随不愉快的事</h2><Tip text="只统计出现 3 次以上的标签" /></div>
          {triggers.length === 0 && <p className="text-sm text-muted">还没有出现 3 次以上的标签。</p>}
          {triggers.map(([t, n]) => (
            <div key={t} className="flex items-center gap-3 font-black">
              <span className="w-10">{t}</span>
              <div className="h-4 flex-1 rounded-full bg-cream"><div className="h-full rounded-full bg-q-red" style={{ width: `${(n / triggers[0][1]) * 100}%` }} /></div>
              <span className="w-6 text-right">{n}</span>
            </div>
          ))}
        </Card>
      </div>

      {/* AI 周报 */}
      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-black">AI 周报</h2>
          <button type="button" onClick={genWeekly} disabled={weekly.loading || credits < 2} className="h-10 rounded-full bg-primary px-4 text-sm font-black text-white disabled:opacity-50">
            {weekly.loading ? '生成中…' : `${weekly.text || lastWeekly ? '重新生成' : '生成本周周报'} · 2 积分`}
          </button>
        </div>
        {weekly.loading && !weekly.text ? <Spinner label={weekly.thinking ? '正在分析本周数据…' : '正在准备…'} /> : weekly.text || lastWeekly?.content ? <div aria-live="polite"><Markdown text={(weekly.text ?? lastWeekly!.content!) + (weekly.loading ? ' ▍' : '')} /></div> : <p className="text-sm text-muted">根据本周记录生成一份简短周报。</p>}
        {weekly.error && <p role="alert" className="text-sm text-[#B23A22]">{weekly.error}</p>}
      </Card>

      <Card className="flex flex-col gap-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-black">近 30 天</h2>
          <span aria-live="polite" className="flex items-center gap-2 text-sm text-muted">
            {picked ? `${cal.find((c) => c.key === picked)?.label} · ${cal.find((c) => c.key === picked)?.text}` : '点一个圆点看当天'}
            {picked && <a href={`#journal/${picked}`} className="font-black text-primary">在日记里看 →</a>}
          </span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(32px,1fr))] gap-2.5">
          {cal.map((c) => (
            <button key={c.key} type="button" aria-label={`${c.label} ${c.text}`} aria-pressed={picked === c.key} onClick={() => setPicked(c.key)} className={`aspect-square rounded-full border-[3px] ${picked === c.key ? 'border-ink' : 'border-transparent'}`} style={{ background: c.color }} />
          ))}
        </div>
      </Card>
    </div>
  )
}
