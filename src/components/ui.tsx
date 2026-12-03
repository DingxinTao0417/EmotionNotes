import { useEffect, type ReactNode } from 'react'

type Mood = 'happy' | 'calm' | 'think' | 'sleep' | 'love'

/** 吉祥物“小云” */
export function Mascot({ size = 64, mood = 'happy', fill = '#FFFFFF' }: { size?: number; mood?: Mood; fill?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={(size * 48) / 64} viewBox="0 0 64 48" className="shrink-0">
      <path
        d="M16 44c-7 0-12-5-12-11s5-11 11-11c1-8 8-14 16-14 7 0 13 5 15 11 7 0 12 6 12 13s-5 12-12 12z"
        fill={fill}
        stroke="#2D2219"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {mood === 'think' ? (
        <>
          <circle cx="26" cy="30" r="2.5" fill="#2D2219" />
          <circle cx="40" cy="30" r="2.5" fill="#2D2219" />
          <path d="M30 36h6" stroke="#2D2219" strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path
            d={mood === 'sleep' || mood === 'calm' ? 'M23 31q3 3 6 0M37 31q3 3 6 0' : 'M23 30q3-3 6 0M37 30q3-3 6 0'}
            fill="none"
            stroke="#2D2219"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {mood !== 'sleep' && <path d="M30 35q3 3 6 0" fill="none" stroke="#2D2219" strokeWidth="2.5" strokeLinecap="round" />}
        </>
      )}
      <circle cx="20" cy="35" r="3" fill="#FFB8C6" />
      <circle cx="46" cy="35" r="3" fill="#FFB8C6" />
    </svg>
  )
}

/** 极简 Markdown：### 标题、- 列表、**加粗** */
export function Markdown({ text }: { text: string }) {
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? <strong key={i} className="font-black">{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>,
    )
  return (
    <div className="flex min-w-0 flex-col gap-2 break-words text-[15px] leading-7">
      {text.split('\n').map((line, i) => {
        const t = line.trim()
        if (!t) return null
        if (/^#{1,6}\s/.test(t)) return <h4 key={i} className="mt-1 text-base font-black">{inline(t.replace(/^#+\s*/, ''))}</h4>
        if (/^([-*•]|\d+[.、])\s/.test(t))
          return (
            <p key={i} className="flex gap-2 pl-1">
              <span className="text-muted">•</span>
              <span>{inline(t.replace(/^([-*•]|\d+[.、])\s*/, ''))}</span>
            </p>
          )
        return <p key={i}>{inline(t)}</p>
      })}
    </div>
  )
}

/** 侧滑面板（桌面右侧，手机底部） */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-ink/30" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="absolute inset-x-0 bottom-0 max-h-[92vh] overflow-y-auto rounded-t-[32px] bg-cream p-6 md:inset-y-0 md:right-0 md:left-auto md:max-h-none md:w-[460px] md:rounded-l-[32px] md:rounded-tr-none"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-2xl font-black">{title}</h2>
          <button type="button" onClick={onClose} aria-label="关闭" className="grid size-11 place-items-center rounded-full bg-white">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        {children}
      </aside>
    </div>
  )
}

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <section className={`rounded-[28px] bg-white p-5 ${className}`}>{children}</section>
}

export function Pill({ on, onClick, children, className = '' }: { on: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`h-10 rounded-full px-4 text-sm font-extrabold transition ${on ? 'bg-ink text-cream' : 'bg-white text-ink hover:bg-peach'} ${className}`}
    >
      {children}
    </button>
  )
}

/** 1–5 分评分条（low 对应 1，在左；high 对应 5，在右） */
export function Scale({ value, onChange, low, high, dark = false }: { value: number | null; onChange: (n: number) => void; low: string; high: string; dark?: boolean }) {
  const order = [1, 2, 3, 4, 5]
  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-5 gap-2">
        {order.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={value === n}
            onClick={() => onChange(n)}
            className={`h-11 rounded-full text-base font-black ${value === n ? (dark ? 'bg-white text-ink' : 'bg-ink text-cream') : dark ? 'bg-white/15 text-white' : 'bg-cream text-ink'}`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className={`flex justify-between text-xs font-bold ${dark ? 'text-white/80' : 'text-muted'}`}>
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  )
}

export function Spinner({ label = '加载中' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-2 text-sm font-bold text-muted">
      <span className="size-4 animate-spin rounded-full border-2 border-muted border-t-transparent" />
      {label}
    </div>
  )
}

export function GearIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
    </svg>
  )
}
