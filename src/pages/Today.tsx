import { useEffect, useState } from 'react'
import type { AppData, Tab } from '../App'
import NoteEditor, { type Note } from '../components/NoteEditor'
import { Card, Mascot, Spinner } from '../components/ui'
import { PRACTICES, QUADRANTS, quadrantById, recommend, type Practice } from '../lib/content'
import { loadSample } from '../lib/sample'
import { dayKey, isToday, timeLabel, weekSeries, weeklyFinding, withinDays } from '../lib/stats'
import { supabase, type MoodEntry } from '../lib/supabase'

type Props = {
  data: AppData
  picked: string[]
  onPick: (w: string) => void
  onStartRecord: () => void
  onStartPractice: (p: Practice, entry?: MoodEntry | null) => void
  onReload: () => Promise<void>
  go: (t: Tab) => void
}

const RADIUS = ['rounded-[24px_8px_8px_8px]', 'rounded-[8px_24px_8px_8px]', 'rounded-[8px_8px_8px_24px]', 'rounded-[8px_8px_24px_8px]']
const DECO = ['-left-8 -bottom-12', '-right-8 -bottom-12', '-left-8 -top-12', '-right-8 -top-12']

function greeting() {
  const h = new Date().getHours()
  return h < 11 ? '早上好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好'
}

export default function Today({ data, picked, onPick, onStartRecord, onStartPractice, onReload, go }: Props) {
  const [loadingSample, setLoadingSample] = useState(false)
  const [note, setNote] = useState<Note | null>(null)
  const [noteLoading, setNoteLoading] = useState(true)
  const { entries, practices, profile } = data
  const todayDate = dayKey(new Date())
  const today = entries.filter((e) => isToday(e.created_at))
  const week = weekSeries(entries)
  const finding = weeklyFinding(withinDays(entries, 7))
  const latest = entries[0]
  const rec = latest ? recommend(latest.emotions[0], latest.intensity, latest.triggers)[0] : PRACTICES.breath
  const hasSample = entries.some((e) => e.is_sample)
  const now = new Date()

  useEffect(() => {
    let active = true
    supabase
      .from('journal_notes')
      .select('day, content, updated_at')
      .eq('day', todayDate)
      .maybeSingle<Note>()
      .then(({ data }) => {
        if (!active) return
        setNote(data)
        setNoteLoading(false)
      })
    return () => {
      active = false
    }
  }, [todayDate])

  // 回访：昨天及更早（24h–72h）做过、还没回访的练习
  const followTarget = practices.find((p) => {
    const age = Date.now() - new Date(p.completed_at).getTime()
    return age > 20 * 3600 * 1000 && age < 72 * 3600 * 1000 && p.follow_up == null && !p.is_sample
  })
  const [followDone, setFollowDone] = useState(false)
  const answerFollow = async (n: number) => {
    if (!followTarget) return
    await supabase.from('practice_logs').update({ follow_up: n }).eq('id', followTarget.id)
    setFollowDone(true)
  }

  const trySample = async () => {
    if (!profile) return
    setLoadingSample(true)
    try {
      await loadSample(profile.id)
      await onReload()
    } finally {
      setLoadingSample(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-sm text-muted">{now.getMonth() + 1}月{now.getDate()}日 星期{'日一二三四五六'[now.getDay()]}</span>
          <h1 className="text-3xl font-black md:text-4xl">{greeting()}，{profile?.display_name ?? ''}</h1>
        </div>
        {hasSample && <span className="rounded-full bg-white px-3 py-1.5 text-xs font-black">示例数据</span>}
      </header>

      <div className="flex flex-wrap gap-5">
        <Card className="flex flex-[2_1_520px] flex-col gap-4 rounded-[32px] p-5 md:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-black">现在感觉怎么样？</h2>
            <Mascot size={60} mood="think" fill="#FFF4E4" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {QUADRANTS.map((q, i) => (
              <div key={q.id} className={`relative flex min-h-[140px] flex-col gap-2.5 overflow-hidden p-3.5 md:p-4 ${RADIUS[i]}`} style={{ background: q.color }}>
                <span aria-hidden="true" className={`absolute size-28 rounded-full ${DECO[i]}`} style={{ background: q.shade }} />
                <strong className="relative text-[13px] font-black">{q.name}</strong>
                <div className="relative flex flex-wrap gap-1.5">
                  {q.words.map((w) => {
                    const on = picked.includes(w)
                    return (
                      <button
                        key={w}
                        type="button"
                        aria-pressed={on}
                        onClick={() => onPick(w)}
                        className={`flex h-9 items-center gap-1 rounded-full px-3 text-sm font-extrabold ${on ? 'bg-ink text-cream' : 'bg-white text-ink hover:bg-cream'}`}
                      >
                        {picked[0] === w && <span className="rounded-full bg-sun px-1.5 text-[11px] text-ink">主</span>}
                        {w}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="flex flex-[1_1_300px] flex-col gap-5">
          <Card className="flex flex-col gap-3.5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-black">这一周</h2>
              <button type="button" onClick={() => go('insights')} className="text-sm font-black text-primary">洞察 →</button>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-muted">
              {week.map((d) => (
                <div key={d.key} className="flex flex-col items-center gap-1.5" title={d.word ? `${d.word} · ${d.intensity}` : '无记录'}>
                  <span className="aspect-square w-full max-w-10 rounded-full" style={{ background: d.color }} />
                  {d.label}
                </div>
              ))}
            </div>
          </Card>
          <button
            type="button"
            onClick={() => onStartPractice(rec, latest)}
            className="relative flex min-h-44 flex-1 flex-col gap-1 overflow-hidden rounded-[28px] bg-[#3F5FD6] p-5 text-left text-white"
          >
            <span aria-hidden="true" className="absolute -right-10 -bottom-16 size-52 rounded-full bg-[#5675DE]" />
            <span aria-hidden="true" className="absolute right-16 -bottom-5 size-24 rounded-full bg-[#7690E8]" />
            <span className="relative text-sm">为你推荐</span>
            <strong className="relative text-2xl font-black">{rec.name}</strong>
            <span className="relative text-sm">{rec.minutes} 分钟</span>
            <span className="relative mt-auto flex h-10 w-fit items-center gap-1.5 rounded-full bg-white px-4 text-sm font-black text-primary">
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z" /></svg>
              开始
            </span>
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <section className="relative flex flex-wrap items-center gap-6 overflow-hidden rounded-[32px] bg-sun p-7">
          <span aria-hidden="true" className="absolute -top-20 -right-16 size-64 rounded-full bg-[#F9A03F]" />
          <div className="relative"><Mascot size={140} /></div>
          <div className="relative flex flex-[1_1_260px] flex-col gap-4">
            <h2 className="text-2xl font-black">还没有记录</h2>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={onStartRecord} className="h-12 rounded-full bg-primary px-6 font-black text-white">记录第一条</button>
              <button type="button" onClick={trySample} disabled={loadingSample} className="h-12 rounded-full bg-white px-6 font-black disabled:opacity-60">
                {loadingSample ? '载入中…' : '体验示例数据'}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-5">
          <Card className="flex flex-[1.4_1_340px] flex-col gap-3">
            <h2 className="text-lg font-black">今天</h2>
            {today.length === 0 && <p className="text-sm text-muted">今天还没有记录，在上面点一个情绪词就能开始。</p>}
            {today.map((e) => (
              <div key={e.id} className="flex items-center gap-3">
                <span aria-hidden="true" className="size-10 shrink-0 rounded-xl" style={{ background: quadrantById(e.quadrant).color }} />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2">
                    <strong className="font-black">{e.emotions.join(' + ')} · {e.intensity}</strong>
                    <span className="text-sm text-muted">{timeLabel(e.created_at)}</span>
                  </div>
                  {(e.note || e.triggers.length > 0) && <p className="truncate text-sm text-muted">{[e.triggers.join('、'), e.note].filter(Boolean).join(' · ')}</p>}
                </div>
              </div>
            ))}
            <div className="border-t-2 border-cream pt-4">
              {noteLoading ? (
                <Spinner label="加载日记…" />
              ) : (
                <div className="rounded-2xl bg-[#FFFBF3] p-3 ring-1 ring-[#F0E2CF] focus-within:ring-2 focus-within:ring-primary">
                  <NoteEditor day={todayDate} note={note ?? undefined} onSaved={(n) => setNote(n)} big />
                </div>
              )}
            </div>
          </Card>
          {followTarget && (
            <Card className="flex flex-[1_1_280px] flex-col gap-3">
              <h2 className="text-lg font-black">昨天的事还困扰你吗？</h2>
              {followDone ? (
                <p aria-live="polite" className="font-black text-[#2E7D5B]">已记下，谢谢。</p>
              ) : (
                <>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" onClick={() => answerFollow(n)} className="h-11 rounded-full bg-cream font-black">{n}</button>
                    ))}
                  </div>
                  <div className="flex justify-between text-xs text-muted"><span>很困扰</span><span>不困扰</span></div>
                </>
              )}
            </Card>
          )}
          {finding && (
            <button type="button" onClick={() => go('analyst')} className="relative flex flex-[1_1_260px] flex-col gap-1.5 overflow-hidden rounded-[28px] bg-mint p-5 text-left">
              <span aria-hidden="true" className="absolute -right-8 -bottom-10 size-32 rounded-full bg-[#9FDCBF]" />
              <span className="relative text-sm text-[#2E7D5B]">本周发现</span>
              <strong className="relative text-lg leading-relaxed font-black">{finding}</strong>
              <span className="relative text-sm font-black text-primary">问问 AI 分析师 →</span>
            </button>
          )}
      </div>
    </div>
  )
}
