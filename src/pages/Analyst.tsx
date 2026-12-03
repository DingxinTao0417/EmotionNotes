import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Markdown, Mascot, Sheet, Spinner } from '../components/ui'
import { streamApi, supabase, type ChatMessage, type Memory } from '../lib/supabase'

type Props = { credits: number; onCredits: (n: number) => void }

const QUICK = ['整体解读一下我最近的状态', '什么最容易让我不开心？', '哪些练习对我最有效？', '我的情绪有什么规律？']
const PAGE = 200

export default function Analyst({ credits, onCredits }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loaded, setLoaded] = useState(false)
  const [memories, setMemories] = useState<Memory[]>([])
  const [summary, setSummary] = useState('')
  const [input, setInput] = useState('')
  const [pending, setPending] = useState<{ question: string; text: string; thinking: boolean } | null>(null)
  const [error, setError] = useState('')
  const [memOpen, setMemOpen] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const composerRef = useRef<HTMLDivElement>(null)
  const [composerHeight, setComposerHeight] = useState(96)

  const loadMessages = useCallback(async () => {
    const { data } = await supabase.from('chat_messages').select('*').order('created_at', { ascending: false }).limit(PAGE)
    setMessages(((data as ChatMessage[]) ?? []).reverse())
    setLoaded(true)
  }, [])

  const loadMemory = useCallback(async () => {
    const [{ data: m }, { data: s }] = await Promise.all([
      supabase.from('memories').select('*').order('created_at'),
      supabase.from('chat_state').select('summary').maybeSingle(),
    ])
    setMemories((m as Memory[]) ?? [])
    setSummary((s as { summary?: string } | null)?.summary ?? '')
  }, [])

  useEffect(() => {
    loadMessages()
    loadMemory()
  }, [loadMessages, loadMemory])

  // 滚到最底（页面整体滚动，悬浮输入框不会挡住最后一条）
  const scrollToBottom = useCallback((smooth = false) => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
  }, [])
  // 用户是否停在底部附近：只有在底部时，新内容才自动跟随；往上翻看时不打扰
  const atBottomRef = useRef(true)
  const [showJump, setShowJump] = useState(false)
  useEffect(() => {
    const onScroll = () => {
      const gap = document.documentElement.scrollHeight - window.innerHeight - window.scrollY
      atBottomRef.current = gap < 120
      setShowJump(gap > 400)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // 首次加载完：直接到底（等一帧让 Markdown 排版完成）
  useEffect(() => {
    if (!loaded) return
    requestAnimationFrame(() => requestAnimationFrame(() => scrollToBottom()))
  }, [loaded, scrollToBottom])

  // 新消息 / 流式输出：在底部时才跟随
  useEffect(() => {
    if (atBottomRef.current) scrollToBottom()
  }, [messages.length, pending?.text, pending?.thinking, scrollToBottom])

  useEffect(() => {
    const el = composerRef.current
    if (!el) return
    const update = () => setComposerHeight(el.getBoundingClientRect().height)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (atBottomRef.current) scrollToBottom()
  }, [composerHeight, scrollToBottom])

  const send = async (raw: string) => {
    const text = raw.trim()
    if (!text || pending) return
    setError('')
    setInput('')
    setPending({ question: text, text: '', thinking: false })
    atBottomRef.current = true
    requestAnimationFrame(() => scrollToBottom(true))
    const ctrl = new AbortController()
    abortRef.current = ctrl
    let answer = ''
    try {
      await streamApi(
        '/api/chat',
        { message: text },
        (ev) => {
          if (ev.type === 'thinking') setPending((p) => (p ? { ...p, thinking: true } : p))
          else if (ev.type === 'delta') {
            answer += ev.text
            setPending((p) => (p ? { ...p, text: answer } : p))
          } else if (ev.type === 'done' && ev.credits != null) onCredits(ev.credits)
        },
        ctrl.signal,
      )
      await loadMessages()
      // 记忆和压缩在后台进行，稍后刷新
      setTimeout(() => {
        loadMemory()
        loadMessages()
      }, 6000)
    } catch (e) {
      if (ctrl.signal.aborted) {
        // 用户点了停止：服务端会继续写完并保存，稍后刷新即可看到完整回答
        setTimeout(loadMessages, 4000)
      } else {
        setError(e instanceof Error ? e.message : '发送失败')
        setInput(text)
      }
    } finally {
      setPending(null)
      abortRef.current = null
      inputRef.current?.focus()
    }
  }

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send(input)
    }
  }

  const deleteMemory = async (id: string) => {
    setMemories((m) => m.filter((x) => x.id !== id))
    await supabase.from('memories').delete().eq('id', id)
  }
  const clearMemory = async () => {
    setMemories([])
    await supabase.from('memories').delete().not('id', 'is', null)
  }

  // 第一条未压缩消息之前插入“已整理成摘要”的分隔线
  const firstLive = messages.findIndex((m) => !m.compacted)
  const hasCompacted = messages.some((m) => m.compacted)
  const empty = loaded && messages.length === 0 && !pending

  return (
    <div className="flex min-h-[calc(100dvh-4.75rem)] flex-col md:min-h-[calc(100dvh-2rem)]">
      <header className="sticky top-0 z-10 -mx-5 flex flex-wrap items-center gap-x-2 gap-y-2 bg-cream/95 px-5 pt-1 pb-3 backdrop-blur md:-mx-10 md:flex-nowrap md:gap-3 md:px-10">
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-black sm:text-xl md:text-2xl">AI 情绪分析师</h1>
          <span className="hidden text-xs text-muted sm:block">读过你的记录，记得聊过的事 · 每条 2 积分 · 剩余 {credits}</span>
        </div>
        <button type="button" onClick={() => { loadMemory(); setMemOpen(true) }} className="h-9 shrink-0 rounded-full bg-white px-3 text-xs font-black md:h-10 md:px-4 md:text-sm">
          它记得什么{memories.length ? ` · ${memories.length}` : ''}
        </button>
        <p className="w-full text-xs text-muted sm:hidden">读过你的记录，记得聊过的事 · 每条 2 积分 · 剩余 {credits}</p>
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 py-4">
        {!loaded && <Spinner />}
        {empty && (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 py-10 text-center">
            <Mascot size={120} mood="happy" fill="#BFE3FF" />
            <div>
              <h2 className="text-2xl font-black">想聊聊最近的状态吗？</h2>
              <p className="mt-1 text-sm text-muted">我会结合你的情绪记录来回答，也会记住我们聊过的事。</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {QUICK.map((q) => (
                <button key={q} type="button" onClick={() => send(q)} disabled={credits < 2} className="h-10 rounded-full bg-white px-4 text-sm font-extrabold disabled:opacity-50">{q}</button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={m.id} className="flex flex-col gap-5">
            {hasCompacted && i === firstLive && (
              <div className="flex items-center gap-3 text-xs text-muted" role="separator">
                <span className="h-px flex-1 bg-[#E8D9C6]" />
                更早的对话已整理成摘要，分析师仍然记得
                <span className="h-px flex-1 bg-[#E8D9C6]" />
              </div>
            )}
            {m.role === 'user' ? (
              <p className="max-w-[85%] self-end rounded-3xl rounded-br-lg bg-ink px-4 py-2.5 text-[15px] whitespace-pre-wrap break-words text-cream">{m.content}</p>
            ) : (
              <div className="flex min-w-0 max-w-[95%] gap-2 self-start md:gap-3">
                <span className="mt-1 block shrink-0"><Mascot size={32} fill="#BFE3FF" /></span>
                <div className="min-w-0 rounded-3xl rounded-tl-lg bg-white px-4 py-3"><Markdown text={m.content} /></div>
              </div>
            )}
          </div>
        ))}

        {pending && (
          <div className="flex flex-col gap-5">
            <p className="max-w-[85%] self-end rounded-3xl rounded-br-lg bg-ink px-4 py-2.5 text-[15px] whitespace-pre-wrap break-words text-cream">{pending.question}</p>
            <div className="flex min-w-0 max-w-[95%] gap-2 self-start md:gap-3" aria-live="polite">
              <span className="mt-1 block shrink-0"><Mascot size={32} fill="#BFE3FF" /></span>
              <div className="min-w-0 rounded-3xl rounded-tl-lg bg-white px-4 py-3">
                {pending.text ? <Markdown text={pending.text + ' ▍'} /> : <Spinner label={pending.thinking ? '正在分析你的记录…' : '正在读取你的记录…'} />}
              </div>
            </div>
          </div>
        )}
        {error && <p role="alert" className="self-center rounded-full bg-[#FDE0D9] px-4 py-2 text-sm text-[#9E3B26]">{error}</p>}
      </div>

      <div
        aria-hidden="true"
        className="md:hidden"
        style={{ height: `calc(${composerHeight}px + 5.5rem + env(safe-area-inset-bottom) + 0.75rem)` }}
      />

      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 z-10 bg-cream md:hidden"
        style={{ height: `calc(${composerHeight}px + 5.5rem + env(safe-area-inset-bottom))` }}
      />

      <div
        ref={composerRef}
        className="fixed inset-x-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 mx-auto w-auto max-w-3xl bg-cream md:sticky md:inset-x-auto md:bottom-0 md:mx-auto md:w-full md:pb-3"
      >
        {showJump && (
          <button
            type="button"
            onClick={() => scrollToBottom(true)}
            aria-label="回到最新消息"
            className="absolute -top-14 left-1/2 grid size-10 -translate-x-1/2 place-items-center rounded-full bg-ink text-cream shadow-[0_4px_16px_rgba(45,34,25,0.25)] hover:bg-[#4a3a2e]"
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12l7 7 7-7" /></svg>
          </button>
        )}
        <div className="flex items-end gap-2 rounded-[28px] bg-white p-2 shadow-[0_8px_30px_rgba(45,34,25,0.08)]">
          <label htmlFor="chat-input" className="sr-only">发消息给分析师</label>
          <textarea
            id="chat-input"
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`
            }}
            onKeyDown={onKey}
            maxLength={1000}
            placeholder={credits < 2 ? '积分不足' : '说说你的感受，或问问你的数据…'}
            disabled={credits < 2}
            className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] outline-none"
          />
          {pending ? (
            <button type="button" onClick={() => abortRef.current?.abort()} aria-label="停止" className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-cream">
              <span className="size-3.5 rounded-sm bg-cream" />
            </button>
          ) : (
            <button type="button" onClick={() => send(input)} disabled={!input.trim() || credits < 2} aria-label="发送" className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-white disabled:opacity-40">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
            </button>
          )}
        </div>
        <p className="mt-1.5 text-center text-[11px] text-muted">分析师会出错，也不能代替诊断或治疗。</p>
      </div>

      <Sheet open={memOpen} onClose={() => setMemOpen(false)} title="它记得什么">
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted">分析师会从对话里记下关于你的长期事实，用来更懂你。你可以随时删掉任何一条。</p>
          {memories.length === 0 && <p className="rounded-2xl bg-white p-4 text-sm text-muted">还没有记住什么。多聊几句就会有了。</p>}
          <ul className="flex flex-col gap-2">
            {memories.map((m) => (
              <li key={m.id} className="flex items-start gap-3 rounded-2xl bg-white px-4 py-3">
                <span className="flex-1 text-[15px]">{m.content}</span>
                <button type="button" onClick={() => deleteMemory(m.id)} aria-label={`删除：${m.content}`} className="grid size-8 shrink-0 place-items-center rounded-full bg-cream text-muted hover:text-ink">
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              </li>
            ))}
          </ul>
          {memories.length > 0 && <button type="button" onClick={clearMemory} className="h-11 rounded-full bg-white font-black text-[#B23A22]">清空全部记忆</button>}
          {summary && (
            <details className="rounded-2xl bg-white px-4 py-3">
              <summary className="cursor-pointer text-sm font-black">更早对话的摘要</summary>
              <div className="mt-2"><Markdown text={summary} /></div>
            </details>
          )}
        </div>
      </Sheet>
    </div>
  )
}
