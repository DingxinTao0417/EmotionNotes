import type { AppData } from '../App'
import type { Section } from '../components/Settings'
import { Card, GearIcon } from '../components/ui'
import { daysThisMonth, streak, weeklyFinding, withinDays } from '../lib/stats'

type Props = { data: AppData; email: string; onOpenSettings: (s: Section) => void }

export default function Me({ data, email, onOpenSettings }: Props) {
  const { profile, entries, practices } = data

  const s = streak(entries)
  const badges: [string, string, boolean][] = [
    ['第一步', '第 1 条记录', entries.length >= 1],
    ['三天观察', '连续 3 天', s >= 3],
    ['一周观察', `${Math.min(s, 7)} / 7 天`, s >= 7],
    ['照顾自己', '5 次练习', practices.length >= 5],
    ['看见规律', '首次本周发现', !!weeklyFinding(withinDays(entries, 7))],
    ['换个角度', '首次 CBT 记录', practices.some((p) => p.practice_id === 'cbt')],
  ]
  const unlocked = badges.filter((b) => b[2]).length
  const colors = ['#F4A340', '#7B88D0', '#F8D49A', '#B7BFE6', '#FFB8C6', '#BFE3FF']

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-3xl font-black">{profile?.display_name ?? '我的'}</h1>
          <span className="block truncate text-sm text-muted">{email}</span>
        </div>
        <button type="button" onClick={() => onOpenSettings('account')} className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-sm font-black">
          <GearIcon />
          <span className="hidden sm:inline">设置</span>
          <span className="sr-only sm:hidden">设置</span>
        </button>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ['bg-q-yellow', `${daysThisMonth(entries)} 天`, '本月记录'],
          ['bg-q-red', `${s} 天`, '当前连续'],
          ['bg-q-blue', `${entries.length} 条`, '总记录'],
          ['bg-q-green', `${practices.length} 次`, '完成练习'],
        ].map(([bg, v, l]) => (
          <div key={l} className={`flex flex-col rounded-3xl p-4 ${bg}`}>
            <strong className="text-3xl font-black">{v}</strong>
            <span className="text-sm">{l}</span>
          </div>
        ))}
      </div>

      <Card className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between"><h2 className="text-lg font-black">成就</h2><span className="text-sm font-black text-muted">{unlocked} / 6</span></div>
        <div className="grid grid-cols-3 gap-4 md:grid-cols-6">
          {badges.map(([name, note, on], i) => (
            <div key={name} className="flex flex-col items-center gap-1 text-center">
              <span className={`grid size-14 place-items-center rounded-full border-[3px] ${on ? 'border-ink' : 'border-dashed border-[#D9C6B4] bg-cream'}`} style={on ? { background: colors[i] } : undefined}>
                {on ? (
                  <svg role="img" aria-label="已解锁" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2D2219" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6 12.5l4 4L18 8.5" /></svg>
                ) : (
                  <svg role="img" aria-label="未解锁" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8A7A6D" strokeWidth="2.2"><rect x="6" y="11" width="12" height="9" rx="2" /><path d="M9 11V8a3 3 0 016 0v3" /></svg>
                )}
              </span>
              <strong className="text-sm font-black">{name}</strong>
              <span className="text-[11px] text-muted">{note}</span>
            </div>
          ))}
        </div>
      </Card>

      <button type="button" onClick={() => onOpenSettings('ai')} className="flex items-center justify-between rounded-[28px] bg-sun px-5 py-4 text-left md:hidden">
        <span className="font-black">AI 积分</span>
        <span className="flex items-center gap-2"><strong className="text-2xl font-black">{profile?.credits ?? 0}</strong><span className="text-sm font-black text-primary">明细 →</span></span>
      </button>
    </div>
  )
}
