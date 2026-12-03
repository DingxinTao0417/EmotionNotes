import { useEffect, useState } from 'react'
import { DISTORTIONS, type Practice } from '../lib/content'
import { supabase, type MoodEntry, type PracticeLog } from '../lib/supabase'
import { Mascot, Scale } from './ui'

type Props = {
  practice: Practice
  entry?: MoodEntry | null
  onClose: () => void
  onSaved: (log: PracticeLog) => void
}

export default function PracticePlayer({ practice, entry, onClose, onSaved }: Props) {
  const negative = entry && (entry.quadrant === 'red' || entry.quadrant === 'blue')
  // 舒适度 1–5（越高越舒服）。从不愉快的记录进来时，用情绪强度换算一个初始值
  const [before, setBefore] = useState<number | null>(negative ? 6 - entry.intensity : null)
  const [stage, setStage] = useState<'before' | 'doing' | 'after'>(before ? 'doing' : 'before')
  const [after, setAfter] = useState<number | null>(null)
  const [paused, setPaused] = useState(false)
  const [step, setStep] = useState(0)
  const [thought, setThought] = useState(entry?.note ?? '')
  // 书写类练习每一步写下的内容
  const [answers, setAnswers] = useState<string[]>(() => (practice.steps ?? []).map(() => ''))
  const [distortions, setDistortions] = useState<string[]>([])
  const [balanced, setBalanced] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  const isBreath = practice.mode === 'breath478' || practice.mode === 'breathBox'
  const dark = isBreath

  // 呼吸节奏：每个动作的时长（秒）。圆的缩放、秒数、进度都由同一个计时器驱动，始终同步
  const phases: [string, number][] =
    practice.mode === 'breath478' ? [['吸气', 4], ['屏息', 7], ['呼气', 8]] : [['吸气', 4], ['屏息', 4], ['呼气', 4], ['屏息', 4]]
  const cycle = phases.reduce((n, [, d]) => n + d, 0)
  const [elapsed, setElapsed] = useState(0) // 毫秒，暂停时不走
  const breathing = stage === 'doing' && isBreath
  useEffect(() => {
    if (!breathing || paused) return
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      const delta = now - last // 先算好增量再交给 React，避免更新函数延后执行时读到已被改写的 last
      last = now
      setElapsed((e) => e + delta)
    }, 100)
    return () => clearInterval(id)
  }, [breathing, paused])
  const breath = (() => {
    const sec = elapsed / 1000
    let t = sec % cycle
    let index = 0
    while (t >= phases[index][1]) {
      t -= phases[index][1]
      index++
    }
    const dur = phases[index][1]
    const label = phases[index][0]
    const progress = t / dur
    // 圆的大小：吸气逐渐变大 → 屏息停在顶峰 → 呼气逐渐缩小 →（方块呼吸）屏息停在最小
    const ease = (x: number) => 0.5 - Math.cos(Math.PI * x) / 2
    const MIN = 0.62
    const scale =
      label === '吸气' ? MIN + (1 - MIN) * ease(progress)
      : label === '呼气' ? 1 - (1 - MIN) * ease(progress)
      : index > 0 && phases[index - 1][0] === '吸气' ? 1 : MIN
    return { index, label, remaining: Math.max(1, Math.ceil(dur - t)), progress, round: Math.floor(sec / cycle) + 1, scale }
  })()

  const finish = async () => {
    setSaving(true)
    const { data } = await supabase
      .from('practice_logs')
      .insert({
        practice_id: practice.id,
        entry_id: entry?.id ?? null,
        comfort_before: before,
        comfort_after: after,
        thought:
          practice.mode === 'cbt'
            ? { automatic: thought, distortions, balanced }
            : practice.write && answers.some((a) => a.trim())
              ? { writing: (practice.steps ?? []).map((prompt, i) => ({ prompt, text: answers[i].trim() })).filter((x) => x.text) }
              : null,
      })
      .select()
      .single<PracticeLog>()
    setSaving(false)
    if (data) onSaved(data)
    setDone(true)
  }

  const diff = before != null && after != null ? before - after : null

  return (
    <div className={`fixed inset-0 z-50 overflow-y-auto ${dark ? 'bg-[#2F44A8] text-white' : 'bg-cream text-ink'}`} role="dialog" aria-modal="true" aria-label={practice.name}>
      <div className="mx-auto flex min-h-full max-w-3xl flex-col gap-6 px-5 py-6 md:px-10">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black">{practice.name}</h1>
            <span className={`text-sm ${dark ? 'text-white/80' : 'text-muted'}`}>{practice.minutes} 分钟{before ? ` · 练习前 ${before}` : ''}</span>
          </div>
          <button type="button" onClick={onClose} aria-label="退出练习" className={`grid size-11 place-items-center rounded-full ${dark ? 'bg-white/15' : 'bg-white'}`}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        {stage === 'before' && (
          <section className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-5">
            <Mascot size={110} mood="calm" />
            <h2 className="text-2xl font-black">开始前，现在感觉怎么样？</h2>
            <Scale value={before} onChange={setBefore} low="非常难受" high="不难受" dark={dark} />
            <div className="flex gap-3">
              <button type="button" onClick={() => setStage('doing')} className={`h-12 flex-1 rounded-full font-black ${dark ? 'bg-white/15' : 'bg-white'}`}>跳过</button>
              <button type="button" disabled={!before} onClick={() => setStage('doing')} className="h-12 flex-[2] rounded-full bg-primary font-black text-white disabled:opacity-50">开始</button>
            </div>
          </section>
        )}

        {stage === 'doing' && isBreath && (
          <section className="flex flex-1 flex-wrap items-center justify-center gap-10">
            <div className="relative grid size-[min(78vw,360px)] place-items-center">
              <div className="absolute inset-0 rounded-full bg-[#3A51B8]" />
              <div
                className="absolute size-[88%] rounded-full bg-sun transition-transform duration-100 ease-linear"
                style={{ transform: `scale(${breath.scale})` }}
              />
              <div
                className="absolute size-[66%] rounded-full bg-[#FFE08A] transition-transform duration-100 ease-linear"
                style={{ transform: `scale(${breath.scale})` }}
              />
              {/* 当前动作的进度环 */}
              <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
                <circle cx="50" cy="50" r="48" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" pathLength={100} strokeDasharray={`${breath.progress * 100} 100`} />
              </svg>
              <div className="relative flex flex-col items-center text-ink">
                <span className="text-lg font-black">{breath.label}</span>
                <strong className="text-6xl leading-none font-black tabular-nums">{breath.remaining}</strong>
                <span className="mt-1 text-xs font-black text-ink/70">{paused ? '已暂停' : `第 ${breath.round} 轮`}</span>
              </div>
              <span className="sr-only" aria-live="polite">{breath.label}</span>
            </div>
            <div className="flex w-full max-w-sm flex-col gap-4">
              <ol className="grid gap-2 text-center" style={{ gridTemplateColumns: `repeat(${phases.length}, minmax(0, 1fr))` }}>
                {phases.map(([label, sec], i) => {
                  const on = i === breath.index
                  return (
                    <li key={i} aria-current={on ? 'step' : undefined} className={`relative flex flex-col overflow-hidden rounded-2xl py-3 transition-colors ${on ? 'bg-white text-[#2F44A8]' : 'bg-white/15'}`}>
                      {on && <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-[#FFE08A]/60" style={{ width: `${breath.progress * 100}%` }} />}
                      <strong className="relative text-xl font-black">{sec} 秒</strong>
                      <span className="relative text-xs">{label}</span>
                    </li>
                  )
                })}
              </ol>
              <p className="text-sm text-white/80">头晕就停下，正常呼吸</p>
              <div className="flex gap-3">
                <button type="button" onClick={() => setPaused(!paused)} className="h-12 flex-1 rounded-full bg-white/15 font-black">{paused ? '继续' : '暂停'}</button>
                <button type="button" onClick={() => setStage('after')} className="h-12 flex-[2] rounded-full bg-white font-black text-[#2F44A8]">做完了</button>
              </div>
            </div>
          </section>
        )}

        {stage === 'doing' && practice.mode === 'steps' && practice.steps && (
          <section className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-6">
            <div aria-hidden="true" className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${practice.steps.length}, minmax(0, 1fr))` }}>
              {practice.steps.map((_, i) => (
                <span key={i} className={`h-2 rounded-full ${i <= step ? 'bg-primary' : 'bg-[#F3D9C9]'}`} />
              ))}
            </div>
            <div className="relative overflow-hidden rounded-[32px] bg-white p-8">
              <span aria-hidden="true" className="absolute -right-10 -bottom-12 size-40 rounded-full bg-sun/50" />
              <span className="relative text-sm text-muted">第 {step + 1} / {practice.steps.length} 步</span>
              {practice.write ? (
                <>
                  <label htmlFor={`write-${step}`} className="relative mt-2 block text-2xl leading-relaxed font-black">{practice.steps[step]}</label>
                  <textarea
                    key={step}
                    id={`write-${step}`}
                    autoFocus
                    rows={3}
                    maxLength={500}
                    value={answers[step]}
                    placeholder={practice.hints?.[step] ?? '写点什么…'}
                    onChange={(e) => setAnswers((a) => a.map((x, i) => (i === step ? e.target.value : x)))}
                    className="relative mt-4 w-full resize-none rounded-2xl bg-cream px-4 py-3 text-base leading-relaxed outline-none focus:ring-2 focus:ring-primary"
                  />
                  <span className="relative mt-1 block text-xs text-muted">可以不写，直接下一步</span>
                </>
              ) : (
                <p className="relative mt-2 text-2xl leading-relaxed font-black">{practice.steps[step]}</p>
              )}
            </div>
            <div className="flex gap-3">
              <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)} className="h-12 flex-1 rounded-full bg-white font-black disabled:opacity-40">上一步</button>
              <button
                type="button"
                onClick={() => (step < practice.steps!.length - 1 ? setStep(step + 1) : setStage('after'))}
                className="h-12 flex-[2] rounded-full bg-primary font-black text-white"
              >
                {step < practice.steps.length - 1 ? '下一步' : '做完了'}
              </button>
            </div>
          </section>
        )}

        {stage === 'doing' && practice.mode === 'cbt' && (
          <section className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5">
            <div aria-hidden="true" className="grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map((i) => <span key={i} className={`h-2 rounded-full ${i <= step ? 'bg-primary' : 'bg-[#F3D9C9]'}`} />)}
            </div>
            {step === 0 && (
              <>
                <label htmlFor="cbt1" className="text-2xl font-black">刚才脑子里冒出的是什么想法？</label>
                <textarea id="cbt1" rows={4} value={thought} onChange={(e) => setThought(e.target.value)} className="rounded-3xl bg-white px-5 py-4 text-base outline-none focus:ring-2 focus:ring-primary" />
              </>
            )}
            {step === 1 && (
              <>
                <h2 className="text-2xl font-black">这个想法里有这些思维误区吗？</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {DISTORTIONS.map(([name, ex]) => {
                    const on = distortions.includes(name)
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setDistortions(on ? distortions.filter((x) => x !== name) : [...distortions, name])}
                        className={`flex flex-col items-start gap-1 rounded-3xl border-[3px] p-4 text-left ${on ? 'border-ink bg-[#FFB8C6]' : 'border-transparent bg-white'}`}
                      >
                        <strong className="font-black">{name}</strong>
                        <span className="text-sm text-muted">{ex}</span>
                      </button>
                    )
                  })}
                </div>
              </>
            )}
            {step === 2 && (
              <>
                {thought && <div className="rounded-2xl bg-white px-4 py-3 text-sm text-muted">原来的想法：{thought}</div>}
                <label htmlFor="cbt3" className="text-2xl font-black">如果是朋友这么想，你会怎么对他说？</label>
                <textarea id="cbt3" rows={4} value={balanced} onChange={(e) => setBalanced(e.target.value)} placeholder="例如：我已经准备了很久，就算有问题答不上，也不代表全部失败。" className="rounded-3xl bg-white px-5 py-4 text-base outline-none focus:ring-2 focus:ring-primary" />
              </>
            )}
            <div className="mt-auto flex gap-3">
              <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)} className="h-12 flex-1 rounded-full bg-white font-black disabled:opacity-40">上一步</button>
              <button type="button" onClick={() => (step < 2 ? setStep(step + 1) : setStage('after'))} className="h-12 flex-[2] rounded-full bg-primary font-black text-white">
                {step < 2 ? '下一步' : '写完了'}
              </button>
            </div>
          </section>
        )}

        {stage === 'after' && (
          <section className={`mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-5 ${dark ? '' : ''}`}>
            <Mascot size={110} mood="happy" />
            {!done ? (
              <>
                <h2 className="text-2xl font-black">做完了！现在感觉怎么样？</h2>
                <Scale value={after} onChange={setAfter} low="非常难受" high="不难受" dark={dark} />
                <button type="button" disabled={saving} onClick={finish} className={`h-12 rounded-full font-black ${dark ? 'bg-white text-[#2F44A8]' : 'bg-primary text-white'}`}>
                  {saving ? '保存中…' : '完成'}
                </button>
              </>
            ) : (
              <>
                <p className="text-2xl font-black leading-relaxed" aria-live="polite">
                  {diff == null ? '已记下这次练习。' : diff > 0 ? `比练习前舒服了 ${diff}，下次会优先推荐它。` : diff === 0 ? '和练习前一样，下次试试别的练习。' : '比练习前更难受了，换个方式试试吧。'}
                </p>
                <button type="button" onClick={onClose} className={`h-12 rounded-full font-black ${dark ? 'bg-white text-[#2F44A8]' : 'bg-primary text-white'}`}>返回</button>
              </>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
