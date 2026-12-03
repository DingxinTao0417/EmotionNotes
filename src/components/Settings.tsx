import { useEffect, useState, type ReactNode } from 'react'
import type { AppData } from '../App'
import { clearSample, loadSample } from '../lib/sample'
import { supabase, type LedgerRow, type Profile } from '../lib/supabase'
import { Mascot } from './ui'

export type Section = 'account' | 'ai' | 'data' | 'privacy' | 'about'

const SECTIONS: { id: Section; label: string; icon: string }[] = [
  { id: 'account', label: '账号', icon: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6' },
  { id: 'ai', label: 'AI 与积分', icon: 'M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z' },
  { id: 'data', label: '数据', icon: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3' },
  { id: 'privacy', label: '隐私', icon: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z' },
  { id: 'about', label: '关于', icon: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.5h.01' },
]

const REASON: Record<string, string> = {
  signup_bonus: '注册赠送',
  ai_reply: 'AI 回应',
  ai_weekly: 'AI 周报',
  ai_analyst: 'AI 分析师',
  ai_refund: '失败退回',
}

type Props = {
  open: Section | null
  onClose: () => void
  data: AppData
  email: string
  onReload: () => Promise<void>
  onProfile: (patch: Partial<Profile>) => void
}

export default function Settings({ open, onClose, data, email, onReload, onProfile }: Props) {
  const [section, setSection] = useState<Section>('account')
  // 手机端：先看分区列表，点进去看详情
  const [mobileDetail, setMobileDetail] = useState(false)

  useEffect(() => {
    if (!open) return
    setSection(open)
    setMobileDetail(open !== 'account')
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  const current = SECTIONS.find((s) => s.id === section)!

  const pick = (id: Section) => {
    setSection(id)
    setMobileDetail(true)
  }

  return (
    <div className="fixed inset-0 z-50 md:grid md:place-items-center md:p-6">
      <div className="absolute inset-0 bg-ink/35" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="设置"
        className="relative flex h-full w-full flex-col overflow-hidden bg-cream md:h-[min(640px,calc(100vh-48px))] md:max-w-[860px] md:flex-row md:rounded-[32px] md:shadow-[0_24px_80px_rgba(45,34,25,0.25)]"
      >
        <nav aria-label="设置分区" className={`flex-col gap-2 bg-cream p-4 md:flex md:flex-none md:gap-1 md:bg-white md:w-56 md:shrink-0 ${mobileDetail ? 'hidden' : 'flex flex-1'}`}>
          <div className="mb-3 flex items-center justify-between px-2 pt-1">
            <h2 className="text-2xl font-black">设置</h2>
            <CloseButton onClick={onClose} className="md:hidden" />
          </div>
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-current={section === s.id ? 'page' : undefined}
              onClick={() => pick(s.id)}
              className={`flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 text-[15px] font-extrabold text-ink md:min-h-12 md:rounded-full ${section === s.id ? 'md:bg-peach md:text-[#9A4012]' : 'md:bg-transparent md:text-muted md:hover:bg-cream'}`}
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><path d={s.icon} /></svg>
              <span className="flex-1 text-left">{s.label}</span>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="text-muted md:hidden"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          ))}
        </nav>

        <section className={`min-h-0 flex-1 flex-col md:flex ${mobileDetail ? 'flex' : 'hidden'}`}>
          <header className="flex items-center gap-2 px-5 pt-5 pb-3 md:px-8 md:pt-7">
            <button type="button" onClick={() => setMobileDetail(false)} aria-label="返回" className="grid size-10 place-items-center rounded-full bg-white md:hidden">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M15 6l-6 6 6 6" /></svg>
            </button>
            <h3 className="flex-1 text-2xl font-black">{current.label}</h3>
            <CloseButton onClick={onClose} />
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-8 md:px-8">
            {section === 'account' && <Account data={data} email={email} onProfile={onProfile} />}
            {section === 'ai' && <AiCredits data={data} />}
            {section === 'data' && <DataPanel data={data} onReload={onReload} />}
            {section === 'privacy' && <Privacy data={data} onProfile={onProfile} />}
            {section === 'about' && <About />}
          </div>
        </section>
      </div>
    </div>
  )
}

function CloseButton({ onClick, className = '' }: { onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label="关闭设置" className={`grid size-10 place-items-center rounded-full bg-white ${className}`}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>
  )
}

/* ---------- 通用小件 ---------- */

function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-2">
      {title && <h4 className="px-1 text-sm font-black text-muted">{title}</h4>}
      <div className="flex flex-col overflow-hidden rounded-3xl bg-white">{children}</div>
    </div>
  )
}

function Row({ label, hint, children }: { label: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-14 flex-wrap items-center gap-3 border-b-2 border-cream px-5 py-3 last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="font-extrabold">{label}</div>
        {hint && <div className="text-sm text-muted">{hint}</div>}
      </div>
      {children}
    </div>
  )
}

function SmallButton({ children, onClick, disabled, danger }: { children: ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`h-10 shrink-0 rounded-full px-4 text-sm font-black disabled:opacity-50 ${danger ? 'bg-[#FDE0D9] text-[#B23A22]' : 'bg-cream'}`}
    >
      {children}
    </button>
  )
}

function Confirm({ text, action, onCancel, onConfirm, busy }: { text: string; action: string; onCancel: () => void; onConfirm: () => void; busy?: boolean }) {
  return (
    <div role="alertdialog" aria-label={action} className="flex flex-wrap items-center gap-3 border-b-2 border-cream bg-[#FDE0D9] px-5 py-4 last:border-b-0">
      <span className="min-w-40 flex-1 text-sm">{text}</span>
      <button type="button" onClick={onCancel} className="h-10 rounded-full bg-white px-4 text-sm font-extrabold">取消</button>
      <button type="button" onClick={onConfirm} disabled={busy} className="h-10 rounded-full bg-[#B23A22] px-4 text-sm font-black text-white disabled:opacity-60">
        {busy ? '处理中…' : action}
      </button>
    </div>
  )
}

function Toast({ msg }: { msg: string }) {
  if (!msg) return null
  return <p aria-live="polite" className="mb-4 rounded-2xl bg-mint px-4 py-2.5 text-sm font-bold text-[#2E7D5B]">{msg}</p>
}

/* ---------- 账号 ---------- */

function Account({ data, email, onProfile }: { data: AppData; email: string; onProfile: (p: Partial<Profile>) => void }) {
  const profile = data.profile
  const [name, setName] = useState(profile?.display_name ?? '')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [pwOpen, setPwOpen] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteText, setDeleteText] = useState('')

  const flash = (m: string) => {
    setErr('')
    setMsg(m)
    setTimeout(() => setMsg(''), 2500)
  }

  const saveName = async () => {
    const v = name.trim().slice(0, 20)
    if (!v) return setErr('昵称不能为空')
    setBusy('name')
    const { error } = await supabase.from('profiles').update({ display_name: v }).eq('id', profile?.id ?? '')
    setBusy('')
    if (error) return setErr('保存失败，请再试一次')
    onProfile({ display_name: v })
    flash('昵称已保存')
  }

  const savePw = async () => {
    if (pw.length < 6) return setErr('新密码至少 6 位')
    if (pw !== pw2) return setErr('两次输入的密码不一致')
    setBusy('pw')
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy('')
    if (error) return setErr(error.message.includes('different') ? '新密码不能和旧密码相同' : '修改失败，请再试一次')
    setPw('')
    setPw2('')
    setPwOpen(false)
    flash('密码已修改')
  }

  const deleteAccount = async () => {
    setBusy('delete')
    const { error } = await supabase.rpc('delete_account')
    if (error) {
      setBusy('')
      return setErr('注销失败，请稍后再试')
    }
    await supabase.auth.signOut()
  }

  const nameChanged = name.trim() !== (profile?.display_name ?? '')

  return (
    <>
      <Toast msg={msg} />
      {err && <p role="alert" className="mb-4 rounded-2xl bg-[#FDE0D9] px-4 py-2.5 text-sm font-bold text-[#9E3B26]">{err}</p>}

      <Group title="个人资料">
        <div className="flex flex-wrap items-center gap-3 border-b-2 border-cream px-5 py-3">
          <label htmlFor="nickname" className="w-14 font-extrabold">昵称</label>
          <input
            id="nickname"
            value={name}
            maxLength={20}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && nameChanged && saveName()}
            className="h-10 min-w-0 flex-1 rounded-full bg-cream px-4 outline-none focus:ring-2 focus:ring-primary"
          />
          {nameChanged && <SmallButton onClick={saveName} disabled={busy === 'name'}>{busy === 'name' ? '保存中…' : '保存'}</SmallButton>}
        </div>
        <Row label="邮箱" hint={email} />
      </Group>

      <Group title="登录与安全">
        <Row label="修改密码" hint="改完后在其他设备上需要重新登录">
          {!pwOpen && <SmallButton onClick={() => setPwOpen(true)}>修改</SmallButton>}
        </Row>
        {pwOpen && (
          <div className="flex flex-col gap-2.5 border-b-2 border-cream px-5 py-4">
            <label className="sr-only" htmlFor="new-pw">新密码</label>
            <input id="new-pw" type="password" autoComplete="new-password" placeholder="新密码（至少 6 位）" value={pw} onChange={(e) => setPw(e.target.value)} className="h-11 rounded-full bg-cream px-4 outline-none focus:ring-2 focus:ring-primary" />
            <label className="sr-only" htmlFor="new-pw2">再输一次</label>
            <input id="new-pw2" type="password" autoComplete="new-password" placeholder="再输一次" value={pw2} onChange={(e) => setPw2(e.target.value)} className="h-11 rounded-full bg-cream px-4 outline-none focus:ring-2 focus:ring-primary" />
            <div className="flex justify-end gap-2">
              <SmallButton onClick={() => { setPwOpen(false); setPw(''); setPw2(''); setErr('') }}>取消</SmallButton>
              <button type="button" onClick={savePw} disabled={busy === 'pw'} className="h-10 rounded-full bg-primary px-5 text-sm font-black text-white disabled:opacity-60">
                {busy === 'pw' ? '保存中…' : '保存新密码'}
              </button>
            </div>
          </div>
        )}
        <Row label="退出登录">
          <SmallButton onClick={() => supabase.auth.signOut()}>退出</SmallButton>
        </Row>
      </Group>

      <Group title="危险操作">
        <Row label="注销账号" hint="永久删除账号和所有记录、练习、对话、积分，无法恢复">
          {!deleting && <SmallButton danger onClick={() => setDeleting(true)}>注销</SmallButton>}
        </Row>
        {deleting && (
          <div role="alertdialog" aria-label="确认注销账号" className="flex flex-col gap-3 bg-[#FDE0D9] px-5 py-4">
            <label htmlFor="delete-confirm" className="text-sm">输入「注销」确认。所有数据会立即删除，无法找回。</label>
            <input id="delete-confirm" value={deleteText} onChange={(e) => setDeleteText(e.target.value)} className="h-11 rounded-full bg-white px-4 outline-none focus:ring-2 focus:ring-[#B23A22]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setDeleting(false); setDeleteText('') }} className="h-10 rounded-full bg-white px-4 text-sm font-extrabold">取消</button>
              <button type="button" onClick={deleteAccount} disabled={deleteText.trim() !== '注销' || busy === 'delete'} className="h-10 rounded-full bg-[#B23A22] px-4 text-sm font-black text-white disabled:opacity-40">
                {busy === 'delete' ? '注销中…' : '永久注销'}
              </button>
            </div>
          </div>
        )}
      </Group>
    </>
  )
}

/* ---------- AI 与积分 ---------- */

function AiCredits({ data }: { data: AppData }) {
  const credits = data.profile?.credits ?? 0
  const [ledger, setLedger] = useState<LedgerRow[]>([])
  const [memCount, setMemCount] = useState<number | null>(null)
  const [chatCount, setChatCount] = useState<number | null>(null)
  const [confirm, setConfirm] = useState<'' | 'mem' | 'chat'>('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const loadCounts = async () => {
    const [m, c] = await Promise.all([
      supabase.from('memories').select('id', { count: 'exact', head: true }),
      supabase.from('chat_messages').select('id', { count: 'exact', head: true }),
    ])
    setMemCount(m.count ?? 0)
    setChatCount(c.count ?? 0)
  }

  useEffect(() => {
    supabase.from('credit_ledger').select('*').order('created_at', { ascending: false }).limit(50).then(({ data: d }) => setLedger((d as LedgerRow[]) ?? []))
    loadCounts()
  }, [credits])

  const clear = async () => {
    setBusy(true)
    await supabase.from('memories').delete().not('id', 'is', null)
    if (confirm === 'chat') {
      await supabase.from('chat_messages').delete().not('id', 'is', null)
      await supabase.from('chat_state').delete().not('user_id', 'is', null)
    }
    setMsg(confirm === 'chat' ? '对话和记忆已清空' : '记忆已清空')
    setTimeout(() => setMsg(''), 2500)
    setConfirm('')
    setBusy(false)
    loadCounts()
  }

  return (
    <>
      <Toast msg={msg} />
      <div className="mb-5 flex items-center gap-4 rounded-3xl bg-sun p-5">
        <div className="flex-1">
          <span className="text-sm">剩余积分</span>
          <strong className="block text-4xl font-black">{credits}</strong>
        </div>
        <p className="max-w-56 text-sm leading-relaxed">AI 周报和分析师每次 2 积分。失败会自动退回。</p>
      </div>

      <Group title="分析师">
        <Row label="长期记忆" hint={memCount == null ? '读取中…' : `分析师记住了 ${memCount} 条关于你的事`}>
          {confirm !== 'mem' && <SmallButton danger disabled={!memCount} onClick={() => setConfirm('mem')}>清空</SmallButton>}
        </Row>
        {confirm === 'mem' && <Confirm text="分析师会忘掉记住的所有事实，对话记录保留。" action="清空记忆" busy={busy} onCancel={() => setConfirm('')} onConfirm={clear} />}
        <Row label="对话记录" hint={chatCount == null ? '读取中…' : `共 ${chatCount} 条消息`}>
          {confirm !== 'chat' && <SmallButton danger disabled={!chatCount} onClick={() => setConfirm('chat')}>清空</SmallButton>}
        </Row>
        {confirm === 'chat' && <Confirm text="删除全部对话、摘要和记忆，分析师会从头认识你。无法恢复。" action="全部清空" busy={busy} onCancel={() => setConfirm('')} onConfirm={clear} />}
      </Group>

      <Group title="积分明细">
        {ledger.length === 0 && <Row label="暂无记录" />}
        {ledger.map((l) => (
          <div key={l.id} className="flex items-center justify-between border-b-2 border-cream px-5 py-3 text-sm last:border-b-0">
            <span className="font-extrabold">{REASON[l.reason] ?? l.reason}</span>
            <span className="flex items-center gap-4">
              <span className="text-muted">{new Date(l.created_at).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              <strong className={`w-10 text-right ${l.delta > 0 ? 'text-[#2E7D5B]' : ''}`}>{l.delta > 0 ? '+' : ''}{l.delta}</strong>
            </span>
          </div>
        ))}
      </Group>
    </>
  )
}

/* ---------- 数据 ---------- */

function DataPanel({ data, onReload }: { data: AppData; onReload: () => Promise<void> }) {
  const { profile, entries, practices } = data
  const [busy, setBusy] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [msg, setMsg] = useState('')
  const hasSample = entries.some((e) => e.is_sample)

  const run = async (key: string, done: string, fn: () => Promise<void>) => {
    setBusy(key)
    try {
      await fn()
      await onReload()
      setMsg(done)
      setTimeout(() => setMsg(''), 2500)
    } finally {
      setBusy('')
    }
  }

  const exportData = async () => {
    setBusy('export')
    // 导出全部（不受首页 90 天窗口限制）
    const [e, p, j] = await Promise.all([
      supabase.from('mood_entries').select('*').eq('is_sample', false).order('created_at'),
      supabase.from('practice_logs').select('*').eq('is_sample', false).order('completed_at'),
      supabase.from('journal_notes').select('day, content, updated_at').order('day'),
    ])
    const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), entries: e.data ?? [], practices: p.data ?? [], journal: j.data ?? [] }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `emotionnotes-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    setBusy('')
  }

  const clearAll = () =>
    run('clear', '所有记录已清空', async () => {
      await supabase.from('practice_logs').delete().not('id', 'is', null)
      await supabase.from('ai_outputs').delete().not('id', 'is', null)
      await supabase.from('mood_entries').delete().not('id', 'is', null)
      await supabase.from('journal_notes').delete().not('day', 'is', null)
      setConfirming(false)
    })

  return (
    <>
      <Toast msg={msg} />
      <Group title="我的记录">
        <Row label="导出记录" hint={`${entries.filter((e) => !e.is_sample).length} 条心情、${practices.filter((p) => !p.is_sample).length} 次练习（近 90 天），导出包含全部历史和日记，JSON 格式`}>
          <SmallButton onClick={exportData} disabled={busy === 'export'}>{busy === 'export' ? '导出中…' : '导出'}</SmallButton>
        </Row>
        <Row label="清空所有记录" hint="删除心情记录、练习、日记和 AI 周报，账号和积分保留">
          {!confirming && <SmallButton danger onClick={() => setConfirming(true)}>清空</SmallButton>}
        </Row>
        {confirming && <Confirm text="清空后无法恢复，确定吗？" action="清空" busy={busy === 'clear'} onCancel={() => setConfirming(false)} onConfirm={clearAll} />}
      </Group>

      <Group title="示例数据">
        <Row label="载入示例数据" hint="生成两周的示例记录，方便体验洞察和分析师">
          <SmallButton disabled={!!busy || !profile} onClick={() => run('sample', '示例数据已载入', async () => { if (profile) await loadSample(profile.id) })}>
            {busy === 'sample' ? '载入中…' : '载入'}
          </SmallButton>
        </Row>
        <Row label="清除示例数据" hint="只删示例，不影响你自己的记录">
          <SmallButton disabled={!!busy || !hasSample} onClick={() => run('unsample', '示例数据已清除', clearSample)}>
            {busy === 'unsample' ? '清除中…' : '清除'}
          </SmallButton>
        </Row>
      </Group>
    </>
  )
}

/* ---------- 隐私 ---------- */

function Privacy({ data, onProfile }: { data: AppData; onProfile: (p: Partial<Profile>) => void }) {
  const on = data.profile?.stats_opt_in ?? true
  const toggle = async () => {
    onProfile({ stats_opt_in: !on })
    await supabase.from('profiles').update({ stats_opt_in: !on }).eq('id', data.profile?.id ?? '')
  }
  return (
    <>
      <Group title="你的数据">
        <div className="flex flex-col gap-3 px-5 py-4 text-[15px] leading-relaxed">
          <p><strong className="font-black">只有你能看到。</strong>记录保存在你的账号下，数据库按账号隔离，其他用户看不到你的内容。</p>
          <p><strong className="font-black">只在你点击时发给 AI。</strong>只有你主动生成 AI 周报或和分析师聊天时，相关记录才会发给 DeepSeek 生成回答。</p>
          <p><strong className="font-black">随时可以带走或删掉。</strong>在「数据」里导出或清空，在「账号」里注销。</p>
        </div>
      </Group>
      <Group title="偏好">
        <Row label="匿名使用统计" hint="只统计功能使用次数，不包含任何记录内容">
          <button type="button" role="switch" aria-checked={on} aria-label="匿名使用统计" onClick={toggle} className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 ${on ? 'justify-end bg-[#2E7D5B]' : 'justify-start bg-[#C9BBAE]'}`}>
            <span className="size-6 rounded-full bg-white" />
          </button>
        </Row>
      </Group>
    </>
  )
}

/* ---------- 关于 ---------- */

function About() {
  return (
    <>
      <div className="mb-5 flex items-center gap-4 rounded-3xl bg-white p-5">
        <Mascot size={72} fill="#FFD25E" />
        <div>
          <strong className="text-xl font-black">EmotionNotes</strong>
          <p className="text-sm text-muted">情绪日记与自我关怀 · v0.1.0</p>
        </div>
      </div>
      <Group title="说明">
        <div className="px-5 py-4 text-[15px] leading-relaxed">
          EmotionNotes 是一个自助工具，帮助你记录情绪、发现规律、练习调节。它不能代替专业的诊断或治疗；AI 的回答也可能出错。如果你感到持续的痛苦，请寻求专业帮助。
        </div>
      </Group>
    </>
  )
}
