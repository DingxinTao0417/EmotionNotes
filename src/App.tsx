import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import PracticePlayer from './components/PracticePlayer'
import RecordSheet from './components/RecordSheet'
import Settings, { type Section } from './components/Settings'
import { GearIcon, Mascot, Spinner } from './components/ui'
import type { Practice } from './lib/content'
import { supabase, type AiOutput, type MoodEntry, type PracticeLog, type Profile } from './lib/supabase'
import Auth from './pages/Auth'
import Care from './pages/Care'
import Insights from './pages/Insights'
import Journal from './pages/Journal'
import Me from './pages/Me'
import Today from './pages/Today'
import Analyst from './pages/Analyst'

export type Tab = 'today' | 'analyst' | 'insights' | 'journal' | 'care' | 'me'

export type AppData = {
  profile: Profile | null
  entries: MoodEntry[]
  practices: PracticeLog[]
  aiOutputs: AiOutput[]
}

const NAV: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: '今天', icon: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2' },
  { id: 'analyst', label: '分析师', icon: 'M21 12a8 8 0 01-11.6 7.1L4 20l1-4.4A8 8 0 1121 12zM8.5 12h.01M12 12h.01M15.5 12h.01' },
  { id: 'insights', label: '洞察', icon: 'M4 20V11M12 20V4M20 20v-6' },
  { id: 'journal', label: '日记', icon: 'M6 3h10l3 3v15H6zM9 9h7M9 13h7M9 17h4' },
  { id: 'care', label: '调节', icon: 'M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z' },
  { id: 'me', label: '我的', icon: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6' },
]

// 支持 #journal/2026-12-02 这种带日期的地址（从洞察页日历跳到日记的某一天）
const tabFromHash = (): Tab => {
  const h = window.location.hash.slice(1).split('/')[0] as Tab
  return NAV.some((n) => n.id === h) ? h : 'today'
}
const dayFromHash = () => /^#journal\/(\d{4}-\d{2}-\d{2})$/.exec(window.location.hash)?.[1] ?? null

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const [focusDay, setFocusDay] = useState<string | null>(dayFromHash)
  const [data, setData] = useState<AppData>({ profile: null, entries: [], practices: [], aiOutputs: [] })
  const [loading, setLoading] = useState(false)
  const [picked, setPicked] = useState<string[]>([])
  const [sheetOpen, setSheetOpen] = useState(false)
  const [playing, setPlaying] = useState<{ practice: Practice; entry?: MoodEntry | null } | null>(null)
  const [settings, setSettings] = useState<Section | null>(null)
  const [navCollapsed, setNavCollapsed] = useState(false)
  const [creditsOpen, setCreditsOpen] = useState(false)
  const creditsRef = useRef<HTMLDivElement>(null)
  const closeSettings = useCallback(() => setSettings(null), [])

  useEffect(() => {
    if (!creditsOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (!creditsRef.current?.contains(e.target as Node)) setCreditsOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCreditsOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [creditsOpen])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: d }) => {
      setSession(d.session)
      setReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    const onHash = () => {
      setTab(tabFromHash())
      setFocusDay(dayFromHash())
    }
    window.addEventListener('hashchange', onHash)
    return () => {
      sub.subscription.unsubscribe()
      window.removeEventListener('hashchange', onHash)
    }
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    const since = new Date(Date.now() - 90 * 86400 * 1000).toISOString()
    const [p, e, pr, ai] = await Promise.all([
      supabase.from('profiles').select('*').maybeSingle<Profile>(),
      supabase.from('mood_entries').select('*').gte('created_at', since).order('created_at', { ascending: false }).returns<MoodEntry[]>(),
      supabase.from('practice_logs').select('*').gte('completed_at', since).order('completed_at', { ascending: false }).returns<PracticeLog[]>(),
      supabase.from('ai_outputs').select('*').eq('status', 'done').order('created_at', { ascending: true }).limit(100).returns<AiOutput[]>(),
    ])
    setData({ profile: p.data, entries: e.data ?? [], practices: pr.data ?? [], aiOutputs: ai.data ?? [] })
    setLoading(false)
  }, [])

  useEffect(() => {
    if (session) load()
    else setData({ profile: null, entries: [], practices: [], aiOutputs: [] })
  }, [session, load])

  const go = (t: Tab) => {
    setCreditsOpen(false)
    window.location.hash = t
    setTab(t)
    window.scrollTo(0, 0)
  }

  const patchProfile = (patch: Partial<Profile>) => setData((d) => (d.profile ? { ...d, profile: { ...d.profile, ...patch } } : d))
  const setCredits = (credits: number) => patchProfile({ credits })

  if (!ready) return <div className="grid min-h-screen place-items-center"><Spinner /></div>
  if (!session) return <Auth />

  const pickWord = (w: string) => {
    const next = picked.includes(w) ? picked.filter((x) => x !== w) : picked.length < 3 ? [...picked, w] : picked
    setPicked(next)
    if (next.length) setSheetOpen(true)
  }

  const credits = data.profile?.credits ?? 0
  const accountName = data.profile?.display_name?.trim() || '我'
  const accountInitial = accountName.charAt(0)
  const page = {
    today: (
      <Today
        data={data}
        picked={picked}
        onPick={pickWord}
        onStartRecord={() => setSheetOpen(true)}
        onStartPractice={(practice, entry) => setPlaying({ practice, entry })}
        onReload={load}
        go={go}
      />
    ),
    analyst: <Analyst credits={credits} onCredits={setCredits} />,
    journal: <Journal key={focusDay ?? 'all'} focusDay={focusDay} />,
    insights: <Insights data={data} onCredits={setCredits} onAiOutput={(o) => setData((d) => ({ ...d, aiOutputs: [...d.aiOutputs, o] }))} />,
    care: <Care data={data} onStartPractice={(practice) => setPlaying({ practice, entry: data.entries[0] })} />,
    me: <Me data={data} email={session.user.email ?? ''} onOpenSettings={setSettings} />,
  }[tab]

  return (
    <div className="min-h-screen md:flex">
      <nav
        aria-label="主导航"
        className={`relative hidden shrink-0 flex-col gap-1.5 bg-white pt-6 pb-3 transition-[width] duration-200 md:sticky md:top-0 md:z-30 md:flex md:h-screen ${navCollapsed ? 'w-16 px-2' : 'w-60 px-4'}`}
      >
        <button
          type="button"
          onClick={() => setNavCollapsed((v) => !v)}
          aria-label={navCollapsed ? '展开侧边栏' : '收起侧边栏'}
          aria-expanded={!navCollapsed}
          className={`absolute top-[34px] z-10 grid size-7 place-items-center rounded-full border border-[#E8D9C6] bg-white text-muted shadow-sm hover:bg-cream -right-3.5`}
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className={navCollapsed ? 'rotate-180' : ''}><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <button type="button" onClick={() => go('today')} aria-label="EmotionNotes 首页" className={`mb-5 flex h-12 items-center gap-2.5 px-2 text-[19px] font-black ${navCollapsed ? 'justify-start px-0' : ''}`}>
          <Mascot size={navCollapsed ? 32 : 40} fill="#FFD25E" />
          {!navCollapsed && <span>EmotionNotes</span>}
        </button>
        {NAV.map((n) => (
          <button
            key={n.id}
            type="button"
            aria-label={n.label}
            title={n.label}
            aria-current={tab === n.id ? 'page' : undefined}
            onClick={() => go(n.id)}
            className={`flex min-h-12 items-center gap-3 rounded-full text-[15px] font-extrabold ${navCollapsed ? 'justify-center px-0' : 'px-4'} ${tab === n.id ? 'bg-peach text-[#9A4012]' : 'text-muted hover:bg-cream'}`}
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d={n.icon} /></svg>
            {!navCollapsed && n.label}
          </button>
        ))}
        <div
          ref={creditsRef}
          onMouseEnter={() => setCreditsOpen(true)}
          onMouseLeave={() => setCreditsOpen(false)}
          className="relative mt-auto border-t border-[#E8D9C6] pt-3"
        >
          <div className={`relative flex w-full items-center rounded-2xl hover:bg-cream ${navCollapsed ? 'h-11 justify-center' : 'h-14 gap-1 px-1'}`}>
            <button
              type="button"
              onClick={() => setCreditsOpen(true)}
              aria-label={`AI 积分 ${credits}，查看详情`}
              aria-expanded={creditsOpen}
              aria-controls="credits-popover"
              className={`flex h-full min-w-0 items-center rounded-2xl text-left ${navCollapsed ? 'w-full justify-center' : 'flex-1 gap-2.5 px-1.5'}`}
            >
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-peach text-sm font-black text-[#9A4012]">{accountInitial}</span>
              {!navCollapsed && (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold">{accountName}</span>
                  <span className="block text-[11px] text-muted">{credits} 积分</span>
                </span>
              )}
            </button>
            {!navCollapsed && (
              <button
                type="button"
                onClick={() => { setCreditsOpen(false); setSettings('account') }}
                aria-label="打开设置"
                title="打开设置"
                className="grid size-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-white"
              >
                <GearIcon className="shrink-0" />
              </button>
            )}
            {navCollapsed && (
              <button
                type="button"
                onClick={() => { setCreditsOpen(false); setSettings('account') }}
                aria-label="打开设置"
                title="打开设置"
                className="absolute -bottom-1 -right-1 z-20 grid size-6 place-items-center rounded-full border-2 border-white bg-white text-muted shadow-sm"
              >
                <GearIcon size={12} />
              </button>
            )}
          </div>
          {creditsOpen && (
            <div className="absolute bottom-full left-0 z-50 w-64 pb-2">
              <div id="credits-popover" role="dialog" aria-label="AI 积分" className="rounded-3xl border border-[#E8D9C6] bg-white p-4 shadow-[0_18px_50px_rgba(45,34,25,0.18)]">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-2xl bg-sun">
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="#F9A03F"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" /></svg>
                  </span>
                  <div>
                    <p className="text-xs text-muted">剩余 AI 积分</p>
                    <p className="text-2xl font-black leading-6">{credits}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-5 text-muted">AI 周报和分析师每次 2 积分，失败会自动退回。</p>
                <button
                  type="button"
                  onClick={() => { setCreditsOpen(false); setSettings('ai') }}
                  className="mt-3 h-9 w-full rounded-full bg-cream text-xs font-black hover:bg-peach"
                >
                  查看积分明细
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>

      <main className={`min-w-0 flex-1 px-5 pt-6 md:px-10 md:pt-8 ${tab === 'analyst' ? 'pb-0' : 'pb-28 md:pb-12'}`}>
        {/* 手机端顶栏：左边品牌，右边“我的”入口 */}
        <div className="-mt-2 mb-4 flex items-center justify-between md:hidden">
          <button type="button" onClick={() => go('today')} className="flex items-center gap-2 text-base font-black">
            <Mascot size={32} fill="#FFD25E" />
            EmotionNotes
          </button>
          <button
            type="button"
            onClick={() => go('me')}
            aria-label="我的"
            aria-current={tab === 'me' ? 'page' : undefined}
            className={`flex h-11 items-center justify-center rounded-full px-4 text-sm font-black ${tab === 'me' ? 'bg-peach ring-2 ring-[#9A4012]/30' : 'bg-white'}`}
          >
            我的
          </button>
        </div>
        <div className="mx-auto max-w-[1100px]">
          {loading && !data.profile ? <Spinner /> : page}
        </div>
      </main>

      <nav aria-label="主导航" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 gap-1 rounded-t-3xl bg-white px-3 pt-2.5 pb-[max(14px,env(safe-area-inset-bottom))] md:hidden">
        {NAV.filter((n) => n.id !== 'me').map((n) => (
          <button
            key={n.id}
            type="button"
            aria-current={tab === n.id ? 'page' : undefined}
            onClick={() => go(n.id)}
            className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-extrabold ${tab === n.id ? 'bg-peach text-[#9A4012]' : 'text-muted'}`}
          >
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d={n.icon} /></svg>
            {n.label}
          </button>
        ))}
      </nav>

      <RecordSheet
        open={sheetOpen}
        picked={picked}
        onClose={() => {
          setSheetOpen(false)
          setPicked([])
        }}
        onSaved={(entry) => setData((d) => ({ ...d, entries: [entry, ...d.entries] }))}
        practices={data.practices}
        onStartPractice={(practice, entry) => setPlaying({ practice, entry })}
        onToggleWord={(w) => setPicked((p) => (p.includes(w) ? p.filter((x) => x !== w) : p.length < 3 ? [...p, w] : p))}
      />

      <Settings open={settings} onClose={closeSettings} data={data} email={session.user.email ?? ''} onReload={load} onProfile={patchProfile} />

      {playing && (
        <PracticePlayer
          practice={playing.practice}
          entry={playing.entry}
          onClose={() => setPlaying(null)}
          onSaved={(log) => setData((d) => ({ ...d, practices: [log, ...d.practices] }))}
        />
      )}
    </div>
  )
}
