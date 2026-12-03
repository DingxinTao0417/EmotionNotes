import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import NoteEditor, { type Note } from '../components/NoteEditor'
import { Card, Mascot, Spinner } from '../components/ui'
import { PRACTICES, QUADRANTS, TAGS, quadrantById } from '../lib/content'
import { dayKey, mainOfDay, timeLabel } from '../lib/stats'
import { supabase, type MoodEntry, type PracticeLog, type Quadrant } from '../lib/supabase'

type Writing = { prompt: string; text: string }
type Thought = { automatic?: string; distortions?: string[]; balanced?: string; writing?: Writing[] } | null
type Day = { key: string; entries: MoodEntry[]; practices: PracticeLog[]; note?: Note }

type Props = { focusDay: string | null }

const PAGE_DAYS = 30
const ROWS_COLLAPSED = 4
const WEEK = '日一二三四五六'
const todayKey = () => dayKey(new Date())

function dayTitle(key: string) {
  const d = new Date(`${key}T00:00:00`)
  return `${d.getMonth() + 1}月${d.getDate()}日 · 周${WEEK[d.getDay()]}`
}
function relative(key: string) {
  const y = new Date()
  y.setDate(y.getDate() - 1)
  return key === todayKey() ? '今天' : key === dayKey(y) ? '昨天' : ''
}
/** 从今天往回数，覆盖到某一天需要加载多少天 */
const daysSince = (key: string) => Math.ceil((Date.now() - new Date(`${key}T00:00:00`).getTime()) / 86400000) + 1

export default function Journal({ focusDay }: Props) {
  const [days, setDays] = useState(() => (focusDay ? Math.max(PAGE_DAYS, Math.ceil(daysSince(focusDay) / PAGE_DAYS) * PAGE_DAYS) : PAGE_DAYS))
  const [entries, setEntries] = useState<MoodEntry[]>([])
  const [practices, setPractices] = useState<PracticeLog[]>([])
  const [notes, setNotes] = useState<Record<string, Note>>({})
  const [loading, setLoading] = useState(true)
  const [quad, setQuad] = useState<Quadrant | null>(null)
  const [tag, setTag] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [target, setTarget] = useState<string | null>(focusDay)
  const [highlight, setHighlight] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    start.setDate(start.getDate() - (days - 1))
    const since = start.toISOString()
    const [e, p, n] = await Promise.all([
      supabase.from('mood_entries').select('*').gte('created_at', since).order('created_at', { ascending: false }).returns<MoodEntry[]>(),
      supabase.from('practice_logs').select('*').gte('completed_at', since).order('completed_at', { ascending: false }).returns<PracticeLog[]>(),
      supabase.from('journal_notes').select('day, content, updated_at').gte('day', dayKey(start)).returns<Note[]>(),
    ])
    setEntries(e.data ?? [])
    setPractices(p.data ?? [])
    setNotes(Object.fromEntries((n.data ?? []).map((x) => [x.day, x])))
    setLoading(false)
  }, [days])

  useEffect(() => {
    load()
  }, [load])

  const filtering = quad != null || tag != null
  const q = query.trim().toLowerCase()

  const groups = useMemo(() => {
    const hit = (...texts: (string | null | undefined)[]) => !q || texts.some((t) => t && t.toLowerCase().includes(q))
    const map = new Map<string, Day>()
    const get = (k: string) => {
      if (!map.has(k)) map.set(k, { key: k, entries: [], practices: [] })
      return map.get(k)!
    }
    for (const e of entries) {
      if (quad && e.quadrant !== quad) continue
      if (tag && !e.triggers.includes(tag)) continue
      if (!hit(e.note, e.emotions.join(' '), e.triggers.join(' '))) continue
      get(dayKey(e.created_at)).entries.push(e)
    }
    if (!filtering) {
      for (const p of practices) {
        const t = p.thought as Thought
        if (!hit(PRACTICES[p.practice_id]?.name, t?.automatic, t?.balanced, ...(t?.writing ?? []).map((w) => w.text))) continue
        get(dayKey(p.completed_at)).practices.push(p)
      }
      for (const n of Object.values(notes)) {
        // 今天的日记写在顶部卡片里，时间线里不重复显示
        if (n.day === todayKey() || !n.content.trim() || !hit(n.content)) continue
        get(n.day).note = n
      }
    }
    map.delete(todayKey())
    return [...map.values()].sort((a, b) => b.key.localeCompare(a.key))
  }, [entries, practices, notes, quad, tag, q, filtering])

  // 今天的卡片不受搜索和筛选影响
  const todayDay = useMemo<Day>(() => {
    const k = todayKey()
    return { key: k, entries: entries.filter((e) => dayKey(e.created_at) === k), practices: practices.filter((p) => dayKey(p.completed_at) === k) }
  }, [entries, practices])

  // 跳到某一天：不在已加载范围就先扩大范围，加载完再滚过去并高亮
  const jump = useCallback((key: string) => {
    setDays((d) => (daysSince(key) > d ? Math.ceil(daysSince(key) / PAGE_DAYS) * PAGE_DAYS : d))
    setQuad(null)
    setTag(null)
    setQuery('')
    setTarget(key)
  }, [])
  useEffect(() => {
    if (!target || loading) return
    const el = document.getElementById(`day-${target}`)
    if (!el) return
    requestAnimationFrame(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }))
    setHighlight(target)
    setTarget(null)
    const id = window.setTimeout(() => setHighlight(null), 2500)
    return () => window.clearTimeout(id)
  }, [target, loading, groups])

  const onSaved = useCallback(
    (n: Note | null, day: string) =>
      setNotes((all) => {
        const next = { ...all }
        if (n) next[day] = n
        else delete next[day]
        return next
      }),
    [],
  )

  // 月历用：每天的主情绪颜色、有没有日记（不受筛选影响）
  const calendarInfo = useMemo(() => {
    const byDay = new Map<string, MoodEntry[]>()
    for (const e of entries) {
      const k = dayKey(e.created_at)
      byDay.set(k, [...(byDay.get(k) ?? []), e])
    }
    const info: Record<string, { color?: string; note?: boolean; any?: boolean }> = {}
    for (const [k, list] of byDay) info[k] = { color: quadrantById(mainOfDay(list)!.quadrant).color, any: true }
    for (const p of practices) {
      const k = dayKey(p.completed_at)
      info[k] = { ...info[k], any: true }
    }
    for (const n of Object.values(notes)) if (n.content.trim()) info[n.day] = { ...info[n.day], note: true, any: true }
    return info
  }, [entries, practices, notes])

  const activeFilters = [
    quad && { label: QUADRANTS.find((x) => x.id === quad)!.name, clear: () => setQuad(null) },
    tag && { label: tag, clear: () => setTag(null) },
  ].filter(Boolean) as { label: string; clear: () => void }[]

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-3xl font-black md:text-4xl">日记</h1>
      </header>

      <div className="flex gap-6">
        <div className="flex min-w-0 max-w-[720px] flex-1 flex-col gap-5">
        {/* 1. 今天放在最上面：先写日记，下面是今天的记录 */}
        <ol>
          <DayCard
            day={todayDay}
            filtering={false}
            highlight={highlight === todayKey()}
            onSaved={onSaved}
            editor={loading ? <Spinner /> : <NoteEditor day={todayKey()} note={notes[todayKey()]} onSaved={onSaved} big />}
          />
        </ol>

        {/* 3. 搜索常驻，筛选收进按钮 */}
        <div className="flex flex-col gap-2.5">
          <div className="flex gap-2">
            <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-4 focus-within:ring-2 focus-within:ring-primary">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="shrink-0 text-muted"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
              <span className="sr-only">搜索日记</span>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索写下的话、情绪词…" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
              {query && <button type="button" onClick={() => setQuery('')} aria-label="清空搜索" className="text-lg leading-none text-muted">×</button>}
            </label>
            <button
              type="button"
              aria-expanded={filterOpen}
              aria-controls="journal-filters"
              onClick={() => setFilterOpen((o) => !o)}
              className={`flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-black ${filterOpen || filtering ? 'bg-ink text-cream' : 'bg-white'}`}
            >
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
              筛选{activeFilters.length > 0 && ` · ${activeFilters.length}`}
            </button>
          </div>
          {filterOpen && (
            <div id="journal-filters" className="flex flex-col gap-3 rounded-[24px] bg-white p-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-black text-muted">情绪</span>
                <div className="flex flex-wrap gap-1.5">
                  {QUADRANTS.map((x) => (
                    <button key={x.id} type="button" aria-pressed={quad === x.id} onClick={() => setQuad(quad === x.id ? null : x.id)} className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-extrabold ${quad === x.id ? 'bg-ink text-cream' : 'bg-cream'}`}>
                      <span aria-hidden="true" className="size-3 rounded-full" style={{ background: x.color }} />
                      {x.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-black text-muted">和什么有关</span>
                <div className="flex flex-wrap gap-1.5">
                  {TAGS.map((t) => (
                    <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)} className={`h-9 rounded-full px-3 text-sm font-extrabold ${tag === t ? 'bg-ink text-cream' : 'bg-cream'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              {activeFilters.map((f) => (
                <button key={f.label} type="button" onClick={f.clear} aria-label={`取消筛选：${f.label}`} className="flex h-8 items-center gap-1 rounded-full bg-ink px-3 font-black text-cream">
                  {f.label} <span aria-hidden="true">×</span>
                </button>
              ))}
              <span className="text-xs text-muted">只显示符合的心情记录</span>
            </div>
          )}
        </div>

        {loading && groups.length === 0 ? (
          <Spinner />
        ) : groups.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 py-10 text-center">
            <Mascot size={96} mood="think" fill="#FFF4E4" />
            <p className="font-black">{q || filtering ? '没有找到符合条件的内容' : `更早的 ${days} 天里还没有记录`}</p>
          </Card>
        ) : (
          <ol className="flex flex-col gap-4">
            {groups.map((g) => (
              <DayCard key={g.key} day={g} filtering={filtering} highlight={highlight === g.key} onSaved={onSaved} />
            ))}
          </ol>
        )}

        {!loading && (
          <button type="button" onClick={() => setDays((d) => d + PAGE_DAYS)} className="mx-auto h-11 rounded-full bg-white px-6 text-sm font-black">
            加载更早 {PAGE_DAYS} 天
          </button>
        )}
        </div>

        {/* 5. 桌面端右侧月历，点日期直接跳过去 */}
        <aside className="hidden w-64 shrink-0 min-[1180px]:block">
          <div className="sticky top-8">
            <MonthCalendar info={calendarInfo} onPick={jump} />
          </div>
        </aside>
      </div>
    </div>
  )
}

/* ---------- 每天一张卡片 ---------- */

type Row = { at: string; key: string; dot: string; title: string; meta?: string; delta?: number | null }
type Text = { at: string; key: string; label: string; text: string }

function DayCard({ day, filtering, highlight, onSaved, editor }: { day: Day; filtering: boolean; highlight: boolean; onSaved: (n: Note | null, day: string) => void; editor?: ReactNode }) {
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(false)
  const isToday = day.key === todayKey()

  // 写下的文字：备注、练习里写的、CBT —— 这是日记的正文
  const texts: Text[] = []
  for (const e of day.entries) if (e.note) texts.push({ at: e.created_at, key: `e-${e.id}`, label: `${timeLabel(e.created_at)} · 记录${e.emotions[0]}时`, text: e.note })
  for (const p of day.practices) {
    const t = p.thought as Thought
    const name = PRACTICES[p.practice_id]?.name ?? p.practice_id
    for (const w of t?.writing ?? []) texts.push({ at: p.completed_at, key: `p-${p.id}-${w.prompt}`, label: `${timeLabel(p.completed_at)} · ${name}：${w.prompt}`, text: w.text })
    if (t?.automatic) texts.push({ at: p.completed_at, key: `p-${p.id}-a`, label: `${timeLabel(p.completed_at)} · CBT：当时的想法`, text: t.automatic })
    if (t?.balanced) texts.push({ at: p.completed_at, key: `p-${p.id}-b`, label: `${timeLabel(p.completed_at)} · CBT：换个角度${t.distortions?.length ? `（${t.distortions.join('、')}）` : ''}`, text: t.balanced })
  }
  texts.sort((a, b) => a.at.localeCompare(b.at))

  // 当天发生了什么：压成紧凑的小行
  const rows: Row[] = [
    ...day.entries.map((e) => ({
      at: e.created_at,
      key: `e-${e.id}`,
      dot: quadrantById(e.quadrant).color,
      title: `${e.emotions.join(' + ')} · ${e.intensity}`,
      meta: [...e.triggers, e.is_sample ? '示例' : ''].filter(Boolean).join(' · '),
    })),
    ...day.practices.map((p) => ({
      at: p.completed_at,
      key: `p-${p.id}`,
      dot: '',
      title: PRACTICES[p.practice_id]?.name ?? p.practice_id,
      meta: p.comfort_before != null || p.comfort_after != null ? `舒适度 ${p.comfort_before ?? '–'} → ${p.comfort_after ?? '–'}` : '练习',
      delta: p.comfort_before != null && p.comfort_after != null ? p.comfort_after - p.comfort_before : null,
    })),
  ].sort((a, b) => a.at.localeCompare(b.at))
  const shownRows = expanded ? rows : rows.slice(0, ROWS_COLLAPSED)

  // 4. 当天概览
  const summary = [day.entries.length && `${day.entries.length} 条心情`, day.practices.length && `${day.practices.length} 次练习`].filter(Boolean).join(' · ')
  const dots = day.entries.slice(0, 6).map((e) => quadrantById(e.quadrant).color)

  return (
    <li id={`day-${day.key}`} className={`scroll-mt-6 rounded-[28px] bg-white p-5 transition-shadow ${highlight ? 'ring-2 ring-primary' : ''}`}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-lg font-black">{dayTitle(day.key)}</h2>
        {relative(day.key) && <span className="rounded-full bg-peach px-2 py-0.5 text-xs font-black text-[#9A4012]">{relative(day.key)}</span>}
        <span className="ml-auto flex items-center gap-2 text-sm text-muted">
          {dots.length > 0 && (
            <span aria-hidden="true" className="flex -space-x-1">
              {dots.map((c, i) => <span key={i} className="size-3.5 rounded-full ring-2 ring-white" style={{ background: c }} />)}
            </span>
          )}
          {summary}
        </span>
      </header>

      {editor && <div className="mt-2">{editor}</div>}

      {/* 日记正文 */}
      {!filtering && !isToday && (day.note && !editing ? (
        <div className="group mt-3">
          <p className="text-[16px] leading-[1.8] whitespace-pre-wrap">{day.note.content}</p>
          <button type="button" onClick={() => setEditing(true)} className="mt-1 text-xs font-black text-muted hover:text-ink">编辑</button>
        </div>
      ) : editing ? (
        <div className="mt-3">
          <NoteEditor day={day.key} note={day.note} onSaved={onSaved} autoFocus onDone={() => setEditing(false)} />
        </div>
      ) : null)}

      {texts.length > 0 && (
        <div className="mt-3 flex flex-col gap-3">
          {texts.map((t) => (
            <figure key={t.key} className="border-l-[3px] border-[#F0E2CF] pl-3">
              <figcaption className="text-xs text-muted">{t.label}</figcaption>
              <blockquote className="mt-0.5 text-[15px] leading-relaxed whitespace-pre-wrap">{t.text}</blockquote>
            </figure>
          ))}
        </div>
      )}

      {rows.length > 0 && (
        <ul className={`flex flex-col ${texts.length || day.note || editor ? 'mt-4 border-t-2 border-cream pt-3' : 'mt-3'}`}>
          {shownRows.map((r) => (
            <li key={r.key} className="flex min-h-9 items-center gap-3 text-sm">
              <span className="w-11 shrink-0 text-muted tabular-nums">{timeLabel(r.at)}</span>
              {r.dot ? (
                <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ background: r.dot }} />
              ) : (
                <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#3653C9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z" /></svg>
              )}
              <span className="shrink-0 font-extrabold whitespace-nowrap">{r.title}</span>
              {r.meta && <span className="min-w-0 truncate text-muted">{r.meta}</span>}
              {r.delta != null && r.delta !== 0 && <span className={`ml-auto shrink-0 font-black ${r.delta > 0 ? 'text-[#2E7D5B]' : 'text-muted'}`}>{r.delta > 0 ? `+${r.delta}` : r.delta}</span>}
            </li>
          ))}
        </ul>
      )}
      {rows.length > ROWS_COLLAPSED && (
        <button type="button" onClick={() => setExpanded((x) => !x)} aria-expanded={expanded} className="mt-1 text-sm font-black text-primary">
          {expanded ? '收起' : `展开全部 ${rows.length} 条`}
        </button>
      )}

      {!filtering && !isToday && !day.note && !editing && (
        <button type="button" onClick={() => setEditing(true)} className="mt-3 block text-sm font-black text-muted hover:text-ink">
          + 补写这天的日记
        </button>
      )}
    </li>
  )
}

/* ---------- 月历 ---------- */

function MonthCalendar({ info, onPick }: { info: Record<string, { color?: string; note?: boolean; any?: boolean }>; onPick: (key: string) => void }) {
  const now = new Date()
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const first = new Date(ym.y, ym.m, 1)
  const lead = (first.getDay() + 6) % 7 // 周一开头
  const count = new Date(ym.y, ym.m + 1, 0).getDate()
  const isCurrent = ym.y === now.getFullYear() && ym.m === now.getMonth()
  const shift = (n: number) => setYm(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }))
  const today = todayKey()

  return (
    <section aria-label="日记月历" className="rounded-[28px] bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={() => shift(-1)} aria-label="上个月" className="grid size-8 place-items-center rounded-full hover:bg-cream">‹</button>
        <h2 className="font-black">{ym.y} 年 {ym.m + 1} 月</h2>
        <button type="button" onClick={() => shift(1)} disabled={isCurrent} aria-label="下个月" className="grid size-8 place-items-center rounded-full hover:bg-cream disabled:opacity-30">›</button>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
        {'一二三四五六日'.split('').map((d) => <span key={d} className="pb-1 font-black text-muted">{d}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: count }, (_, i) => {
          const key = dayKey(new Date(ym.y, ym.m, i + 1))
          const d = info[key]
          const future = key > today
          return (
            <button
              key={key}
              type="button"
              disabled={future}
              onClick={() => onPick(key)}
              aria-label={`${ym.m + 1}月${i + 1}日${d?.any ? '' : '，无记录'}${d?.note ? '，写了日记' : ''}`}
              className={`mx-auto flex size-9 flex-col items-center justify-center rounded-full text-[13px] font-bold disabled:opacity-30 ${key === today ? 'ring-2 ring-ink' : ''} ${d?.any ? 'hover:bg-cream' : 'text-muted hover:bg-cream'}`}
            >
              {i + 1}
              <span aria-hidden="true" className="mt-0.5 flex h-1.5 gap-0.5">
                {d?.color && <span className="size-1.5 rounded-full" style={{ background: d.color }} />}
                {d?.note && <span className="size-1.5 rounded-full bg-ink" />}
              </span>
            </button>
          )
        })}
      </div>
      <p className="mt-3 flex items-center gap-3 text-[11px] text-muted">
        <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-q-yellow" />当天主要情绪</span>
        <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-ink" />写了日记</span>
      </p>
    </section>
  )
}
