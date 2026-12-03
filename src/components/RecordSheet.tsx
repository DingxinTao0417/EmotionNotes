import { useEffect, useRef, useState } from 'react'
import { QUADRANTS, TAGS, empathize, quadrantOf, recommend, sloganFor, type Practice } from '../lib/content'
import { practiceEffect, withinDays } from '../lib/stats'
import { supabase, type MoodEntry, type PracticeLog } from '../lib/supabase'
import { Mascot, Pill, Sheet } from './ui'

type Props = {
  open: boolean
  picked: string[]
  onClose: () => void
  onSaved: (entry: MoodEntry) => void
  onStartPractice: (p: Practice, entry: MoodEntry) => void
  onToggleWord: (w: string) => void
  /** 用来算“对你有效”的历史练习 */
  practices: PracticeLog[]
}

export default function RecordSheet({ open, picked, onClose, onSaved, onStartPractice, onToggleWord, practices }: Props) {
  const [level, setLevel] = useState(3)
  const [tags, setTags] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState<MoodEntry | null>(null)
  const [error, setError] = useState('')
  // “还有其他感觉”展开状态：每次打开面板时，选了不到 2 个就默认展开；之后只听用户自己点
  const [moreOpen, setMoreOpen] = useState(false)
  const wasOpen = useRef(false)
  useEffect(() => {
    if (open && !wasOpen.current) setMoreOpen(picked.length < 2)
    wasOpen.current = open
  }, [open, picked.length])

  const main = picked[0]
  const q = main ? quadrantOf(main) : null

  const reset = () => {
    setLevel(3)
    setTags([])
    setNote('')
    setSaved(null)
    setError('')
  }
  const close = () => {
    onClose()
    reset()
  }

  const save = async () => {
    if (!main || !q) return
    setSaving(true)
    setError('')
    const { data, error: err } = await supabase
      .from('mood_entries')
      .insert({ quadrant: q.id, emotions: picked, intensity: level, triggers: tags, note: note.trim() || null })
      .select()
      .single<MoodEntry>()
    setSaving(false)
    if (err || !data) return setError('保存失败，请稍后再试')
    setSaved(data)
    onSaved(data)
  }

  const recs = saved ? recommend(saved.emotions[0], saved.intensity, saved.triggers) : []
  const lines = saved ? empathize(saved.emotions, saved.intensity, saved.triggers) : []
  const effects = new Map(practiceEffect(withinDays(practices, 30)).map((e) => [e.id, e.avg]))

  return (
    <Sheet open={open} onClose={close} title={saved ? `已记下：${saved.emotions[0]}` : '记录心情'}>
      {!saved ? (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-2">
            {picked.length ? (
              picked.map((w, i) => (
                <span key={w} className="flex h-10 items-center gap-1.5 rounded-full px-4 text-[15px] font-black" style={{ background: quadrantOf(w).color }}>
                  {i === 0 && <span className="rounded-full bg-white px-1.5 text-[11px]">主</span>}
                  {w}
                </span>
              ))
            ) : (
              <span className="text-muted">先选一个情绪词</span>
            )}
          </div>

          <details className="rounded-2xl bg-white px-4 py-3" open={moreOpen} onToggle={(e) => setMoreOpen(e.currentTarget.open)}>
            <summary className="cursor-pointer text-sm font-black">还有其他感觉？<span className="text-muted">（最多 3 个，第一个为主）</span></summary>
            <div className="mt-3 flex flex-col gap-2">
              {QUADRANTS.map((qq) => (
                <div key={qq.id} className="flex flex-wrap gap-1.5">
                  {qq.words.map((w) => {
                    const on = picked.includes(w)
                    return (
                      <button
                        key={w}
                        type="button"
                        aria-pressed={on}
                        onClick={() => onToggleWord(w)}
                        disabled={!on && picked.length >= 3}
                        className="h-8 rounded-full border-2 px-3 text-[13px] font-extrabold disabled:opacity-40"
                        style={{ background: on ? qq.color : qq.tint, borderColor: on ? '#2D2219' : 'transparent' }}
                      >
                        {w}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </details>

          <div className="flex flex-col gap-2">
            <h3 className="font-black">有多强烈？</h3>
            <div className="flex h-16 items-center justify-between px-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`强度 ${n}`}
                  aria-pressed={n === level}
                  onClick={() => setLevel(n)}
                  className="rounded-full border-[3px] text-[15px] font-black"
                  style={{
                    width: 28 + n * 6,
                    height: 28 + n * 6,
                    background: n <= level ? q?.color : q?.tint,
                    borderColor: n === level ? '#2D2219' : 'transparent',
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="font-black">和什么有关？</h3>
            <div className="flex flex-wrap gap-2">
              {TAGS.map((t) => (
                <Pill key={t} on={tags.includes(t)} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>
                  {t}
                </Pill>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="note" className="font-black">想说点什么？</label>
            <textarea
              id="note"
              rows={3}
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="resize-y rounded-2xl bg-white px-4 py-3 text-[15px] outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {error && <p role="alert" className="text-sm text-[#B23A22]">{error}</p>}
          <button
            type="button"
            disabled={!main || saving}
            onClick={save}
            className="h-14 rounded-full bg-primary text-lg font-black text-white disabled:opacity-50"
          >
            {saving ? '保存中…' : '保存'}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 rounded-3xl p-4" style={{ background: quadrantOf(saved.emotions[0]).tint }}>
            <Mascot size={64} mood={['yellow', 'green'].includes(saved.quadrant) ? 'love' : 'calm'} />
            <div className="flex flex-col gap-1.5 pt-1" aria-live="polite">
              <p className="text-lg leading-relaxed font-black">{lines[0]}</p>
              {lines.slice(1).map((l) => <p key={l} className="text-[15px] leading-relaxed">{l}</p>)}
            </div>
          </div>

          <h3 className="mt-1 text-sm font-black text-muted">现在可以试试</h3>
          {recs.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onStartPractice(p, saved)
                close()
              }}
              className={`relative overflow-hidden rounded-3xl p-5 text-left ${i === 0 ? 'min-h-32 bg-[#3F5FD6] text-white' : i === 1 ? 'bg-sun' : 'bg-[#FFB8C6]'}`}
            >
              <span aria-hidden="true" className={`absolute -top-8 -right-6 size-28 ${i === 1 ? 'rounded-[28px]' : 'rounded-full'} ${i === 0 ? 'bg-[#5675DE]' : 'bg-white/30'}`} />
              {(() => {
                const eff = effects.get(p.id)
                const badges = [i === 0 ? '最适合现在' : null, eff != null && eff > 0 ? `对你有效 +${eff.toFixed(1)}` : null].filter(Boolean) as string[]
                return badges.length > 0 && (
                  <span className="relative mb-2 flex flex-wrap gap-1.5">
                    {badges.map((b) => (
                      <span key={b} className={`rounded-full px-2.5 py-1 text-xs font-black ${i === 0 ? 'bg-white/20 text-white' : 'bg-white/70 text-ink'}`}>{b}</span>
                    ))}
                  </span>
                )
              })()}
              <span className="relative block text-xl font-black">{p.name}</span>
              <span className="relative mt-0.5 block text-[15px] font-bold">{sloganFor(p.id, saved.triggers, saved.intensity)}</span>
              <span className={`relative mt-1.5 block text-xs font-bold ${i === 0 ? 'text-white/75' : 'text-ink/60'}`}>{p.type} · {p.minutes} 分钟</span>
            </button>
          ))}
          <button type="button" onClick={close} className="h-12 rounded-full bg-white font-black">
            先不做
          </button>
        </div>
      )}
    </Sheet>
  )
}
