import { PRACTICES, quadrantById } from './content'
import type { MoodEntry, PracticeLog, Quadrant } from './supabase'

export const dayKey = (d: Date | string) => {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export const isToday = (iso: string) => dayKey(iso) === dayKey(new Date())

export const timeLabel = (iso: string) => {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const NEGATIVE: Quadrant[] = ['red', 'blue']

/** 当天主要情绪：强度最高的一条，同强度取较晚的 */
export function mainOfDay(entries: MoodEntry[]): MoodEntry | undefined {
  return [...entries].sort((a, b) => b.intensity - a.intensity || b.created_at.localeCompare(a.created_at))[0]
}

export function groupByDay(entries: MoodEntry[]) {
  const map = new Map<string, MoodEntry[]>()
  for (const e of entries) {
    const k = dayKey(e.created_at)
    map.set(k, [...(map.get(k) ?? []), e])
  }
  return map
}

export function lastDays(n: number) {
  const out: Date[] = []
  const today = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    out.push(d)
  }
  return out
}

const WEEKDAY = ['日', '一', '二', '三', '四', '五', '六']

export function weekSeries(entries: MoodEntry[]) {
  const byDay = groupByDay(entries)
  return lastDays(7).map((d) => {
    const main = mainOfDay(byDay.get(dayKey(d)) ?? [])
    return {
      key: dayKey(d),
      label: WEEKDAY[d.getDay()],
      intensity: main?.intensity ?? 0,
      color: main ? quadrantById(main.quadrant).color : '#F3E6D6',
      word: main?.emotions[0],
    }
  })
}

export function calendar30(entries: MoodEntry[]) {
  const byDay = groupByDay(entries)
  return lastDays(30).map((d) => {
    const main = mainOfDay(byDay.get(dayKey(d)) ?? [])
    return {
      key: dayKey(d),
      label: `${d.getMonth() + 1}月${d.getDate()}日`,
      color: main ? quadrantById(main.quadrant).color : '#F3E6D6',
      text: main ? `${main.emotions.join(' + ')} · ${main.intensity}` : '无记录',
    }
  })
}

export function withinDays<T extends { created_at?: string; completed_at?: string }>(rows: T[], days: number) {
  const since = Date.now() - days * 86400 * 1000
  return rows.filter((r) => new Date(r.created_at ?? r.completed_at ?? 0).getTime() >= since)
}

export function quadrantCounts(entries: MoodEntry[]) {
  const c: Record<Quadrant, number> = { red: 0, yellow: 0, blue: 0, green: 0 }
  for (const e of entries) c[e.quadrant]++
  return c
}

/** 不愉快记录里出现 ≥ 3 次的触发标签 */
export function triggerRanking(entries: MoodEntry[]) {
  const c = new Map<string, number>()
  for (const e of entries) if (NEGATIVE.includes(e.quadrant)) for (const t of e.triggers) c.set(t, (c.get(t) ?? 0) + 1)
  return [...c.entries()].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 4)
}

/** 本周发现：最常见的不愉快情绪词 E，和 E 记录里最常见的触发标签 */
export function weeklyFinding(entries: MoodEntry[]) {
  const neg = entries.filter((e) => NEGATIVE.includes(e.quadrant))
  if (neg.length < 3) return null
  const wc = new Map<string, number>()
  for (const e of neg) for (const w of e.emotions) if (quadrantById(e.quadrant).words.includes(w)) wc.set(w, (wc.get(w) ?? 0) + 1)
  const top = [...wc.entries()].sort((a, b) => b[1] - a[1])[0]
  if (!top) return null
  const [word, n] = top
  const withWord = neg.filter((e) => e.emotions.includes(word))
  const tc = new Map<string, number>()
  for (const e of withWord) for (const t of e.triggers) tc.set(t, (tc.get(t) ?? 0) + 1)
  const topTag = [...tc.entries()].sort((a, b) => b[1] - a[1])[0]
  if (topTag && topTag[1] / n >= 0.5) return `${n} 次${word}里有 ${topTag[1]} 次和${topTag[0]}有关`
  return `这周最常出现的不愉快情绪是“${word}”，共 ${n} 次`
}

/** 练习平均改善值：练习后舒适度 − 练习前，正数 = 更舒服（做过 ≥ 2 次才显示） */
export function practiceEffect(logs: PracticeLog[]) {
  const m = new Map<string, number[]>()
  for (const l of logs) {
    if (l.comfort_before == null || l.comfort_after == null) continue
    m.set(l.practice_id, [...(m.get(l.practice_id) ?? []), l.comfort_after - l.comfort_before])
  }
  return [...m.entries()]
    .filter(([, arr]) => arr.length >= 2)
    .map(([id, arr]) => ({ id, name: PRACTICES[id]?.name ?? id, times: arr.length, avg: arr.reduce((a, b) => a + b, 0) / arr.length }))
    .sort((a, b) => b.avg - a.avg)
}

export function streak(entries: MoodEntry[]) {
  const days = new Set(entries.map((e) => dayKey(e.created_at)))
  let n = 0
  const d = new Date()
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1)
  while (days.has(dayKey(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

export function daysThisMonth(entries: MoodEntry[]) {
  const now = new Date()
  return new Set(
    entries.filter((e) => {
      const d = new Date(e.created_at)
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    }).map((e) => dayKey(e.created_at)),
  ).size
}
