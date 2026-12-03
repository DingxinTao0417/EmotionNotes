import { useState, type FormEvent } from 'react'
import { Mascot } from '../components/ui'
import { supabase } from '../lib/supabase'

export default function Auth() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ type: 'error' | 'info'; text: string } | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMsg({ type: 'error', text: error.message.includes('Invalid') ? '邮箱或密码不对' : error.message.includes('confirmed') ? '邮箱还没验证，请先点邮件里的链接' : error.message })
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: name.trim() || undefined }, emailRedirectTo: `${window.location.origin}/app` },
      })
      if (error) {
        const m = error.message
        setMsg({
          type: 'error',
          text: /already/i.test(m)
            ? '这个邮箱已经注册过了'
            : /password/i.test(m)
              ? '密码至少 6 位'
              : /invalid/i.test(m)
                ? '邮箱地址无效，请换一个常用邮箱'
                : /rate limit|too many/i.test(m)
                  ? '注册太频繁了，请稍后再试'
                  : m,
        })
      }
      else if (!data.session) setMsg({ type: 'info', text: '注册成功！请到邮箱点验证链接，然后回来登录。' })
    }
    setBusy(false)
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-sun p-12 md:flex md:flex-col md:justify-between">
        <span aria-hidden="true" className="absolute -top-24 -right-20 size-96 rounded-full bg-[#F9A03F]" />
        <span aria-hidden="true" className="absolute -bottom-24 -left-16 size-72 rounded-full bg-[#FFE08A]" />
        <div className="relative flex items-center gap-3 text-2xl font-black"><Mascot size={48} />EmotionNotes</div>
        <div className="relative flex flex-col gap-5">
          <Mascot size={180} />
          <h1 className="text-5xl leading-tight font-black">30 秒记下心情，<br />看懂自己，马上调节。</h1>
          <div className="flex flex-wrap gap-3">
            <span className="rounded-full bg-white px-4 py-2 text-sm font-black">情绪象限记录</span>
            <span className="rounded-full bg-white px-4 py-2 text-sm font-black">AI 情绪分析师</span>
            <span className="rounded-full bg-white px-4 py-2 text-sm font-black">呼吸 · 着陆 · CBT</span>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-10">
        <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4">
          <div className="flex items-center gap-3 md:hidden"><Mascot size={56} fill="#FFD25E" /><span className="text-2xl font-black">EmotionNotes</span></div>
          <h2 className="text-3xl font-black">{mode === 'login' ? '欢迎回来' : '注册，送 100 积分'}</h2>
          <div className="grid grid-cols-2 rounded-full bg-white p-1" role="tablist">
            {(['login', 'signup'] as const).map((m) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setMsg(null) }} className={`h-10 rounded-full text-sm font-black ${mode === m ? 'bg-ink text-cream' : ''}`}>
                {m === 'login' ? '登录' : '注册'}
              </button>
            ))}
          </div>
          {mode === 'signup' && (
            <label className="flex flex-col gap-1.5 text-sm font-black">
              怎么称呼你
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} className="h-12 rounded-2xl bg-white px-4 text-base outline-none focus:ring-2 focus:ring-primary" />
            </label>
          )}
          <label className="flex flex-col gap-1.5 text-sm font-black">
            邮箱
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-2xl bg-white px-4 text-base outline-none focus:ring-2 focus:ring-primary" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-black">
            密码
            <input type="password" required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-2xl bg-white px-4 text-base outline-none focus:ring-2 focus:ring-primary" />
          </label>
          {msg && <p role={msg.type === 'error' ? 'alert' : 'status'} className={`rounded-2xl px-4 py-3 text-sm ${msg.type === 'error' ? 'bg-[#FDE0D9] text-[#9E3B26]' : 'bg-mint text-[#23664A]'}`}>{msg.text}</p>}
          <button type="submit" disabled={busy} className="h-13 rounded-full bg-primary py-3.5 text-lg font-black text-white disabled:opacity-50">
            {busy ? '请稍候…' : mode === 'login' ? '登录' : '注册'}
          </button>
          <p className="text-xs text-muted">EmotionNotes 是自助工具，不能代替诊断或治疗。</p>
        </form>
      </section>
    </div>
  )
}
