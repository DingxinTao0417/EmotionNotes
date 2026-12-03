import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

export type Note = { day: string; content: string; updated_at: string }

export default function NoteEditor({ day, note, onSaved, big, autoFocus, onDone }: { day: string; note?: Note; onSaved: (n: Note | null, day: string) => void; big?: boolean; autoFocus?: boolean; onDone?: () => void }) {
  const [text, setText] = useState(note?.content ?? '')
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const saved = useRef(note?.content ?? '')
  const timer = useRef<number | undefined>(undefined)

  const save = useCallback(async () => {
    window.clearTimeout(timer.current)
    const value = text.trim()
    if (value === saved.current.trim()) return
    setStatus('saving')
    const { data, error } = value
      ? await supabase.from('journal_notes').upsert({ day, content: value, updated_at: new Date().toISOString() }).select('day, content, updated_at').single<Note>()
      : await supabase.from('journal_notes').delete().eq('day', day).then((r) => ({ data: null, error: r.error }))
    if (error) return setStatus('error')
    saved.current = value
    setStatus('saved')
    onSaved(data ?? null, day)
  }, [text, day, onSaved])

  useEffect(() => {
    if (text === saved.current) return
    timer.current = window.setTimeout(save, 1000)
    return () => window.clearTimeout(timer.current)
  }, [text, save])

  const lines = text.split('\n').length
  const title = big ? '今天的日记' : `${Number(day.slice(5, 7))}月${Number(day.slice(8, 10))}日的日记`
  return (
    <div className={big ? '' : 'rounded-2xl bg-[#FFFBF3] p-3 ring-1 ring-[#F0E2CF]'}>
      <label htmlFor={`note-${day}`} className="sr-only">{title}</label>
      <textarea
        id={`note-${day}`}
        value={text}
        autoFocus={autoFocus}
        maxLength={2000}
        rows={Math.min(12, Math.max(big ? 4 : 3, lines + 1))}
        onChange={(e) => {
          setText(e.target.value)
          setStatus('idle')
        }}
        onBlur={async () => {
          await save()
          onDone?.()
        }}
        placeholder={big ? '今天发生了什么？有什么想对自己说的？' : '回想一下那天…'}
        className={`w-full resize-none bg-transparent leading-[1.8] outline-none ${big ? 'text-[16px]' : 'text-[15px]'}`}
      />
      <div className="flex items-center justify-between text-xs text-muted">
        <span aria-live="polite">{status === 'saving' ? '保存中…' : status === 'saved' ? '已保存' : status === 'error' ? '保存失败，请稍后再试' : big ? '自动保存' : ''}</span>
        <span>{text.length > 1800 ? `${text.length} / 2000` : ''}</span>
      </div>
    </div>
  )
}
