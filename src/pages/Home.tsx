import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Mascot } from '../components/ui'

type IconProps = { className?: string }

function ArrowUpRight({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M7 7h10v10" /></svg>
}
function ArrowRight({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
}
function Check({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4L19 6" /></svg>
}
function Spark({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" /></svg>
}
function Shield({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 20 6v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" /><path d="m8.5 12 2.3 2.3 4.7-4.7" /></svg>
}
function Heart({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>
}
function Chart({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20V11M12 20V4M20 20v-6" /></svg>
}
function Book({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4" /></svg>
}
function Message({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 9.7 9.7 0 0 1-4-.9L3 21l1.7-4.6A8.3 8.3 0 0 1 3 11.5a8.5 8.5 0 0 1 9-8.5 8.4 8.4 0 0 1 9 8.5Z" /><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" /></svg>
}
function Headphones({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><path d="M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z" /></svg>
}
function Lock({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
}
function Download({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 20h16" /></svg>
}
function Play({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
}
function Menu({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
}
function Close({ className }: IconProps) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
}

function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShown(true)
        observer.disconnect()
      }
    }, { threshold: 0.12 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return <div ref={ref} className={`site-reveal ${shown ? 'is-visible' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>
}

const TOUR = [
  {
    id: 'today',
    label: '今天',
    title: '点几下，先把此刻的自己记下来',
    text: '先选情绪象限，再选具体感受、强度和触发因素。文字选填，保存后立刻看到共情回应和适合现在的小练习。',
    points: ['四象限情绪选择', '最多 3 个情绪词', '触发标签与一句话日记'],
    image: '/showcase/desktop/today.webp',
    alt: 'EmotionNotes 今日页，展示四象限情绪选择、本周概览和推荐练习',
  },
  {
    id: 'analyst',
    label: 'AI 分析师',
    title: '不止记录，也可以慢慢聊明白',
    text: 'AI 分析师会结合你的情绪记录、练习、日记和长期记忆展开对话。它记得你之前聊过的事，也允许你随时查看和删除记忆。',
    points: ['结合真实记录回答', '长期记忆可管理', '流式对话，随时停止'],
    image: '/showcase/desktop/analyst.webp',
    alt: 'EmotionNotes AI 情绪分析师对话页面',
  },
  {
    id: 'insights',
    label: '洞察',
    title: '把零散的心情，看成自己的规律',
    text: '情绪地图、触发排行、7 天走势和 30 天日历，帮你看清哪些事情反复出现，哪些练习对你更有帮助。',
    points: ['7 / 30 天切换', '练习效果统计', 'AI 周报'],
    image: '/showcase/desktop/insights.webp',
    alt: 'EmotionNotes 洞察页，展示情绪地图、触发因素和练习效果',
  },
  {
    id: 'journal',
    label: '日记',
    title: '日记按天保存，方便回看',
    text: '今日日记自动保存，历史记录按天展开。搜索情绪、标签或写下的文字，也可以从桌面月历直接跳到某一天。',
    points: ['自动保存', '搜索与筛选', '月历跳转与补写'],
    image: '/showcase/desktop/journal.webp',
    alt: 'EmotionNotes 日记页，展示今日日记和历史时间线',
  },
]

const FAQS = [
  ['EmotionNotes 是心理咨询吗？', '不是。EmotionNotes 是自助记录与调节工具，不提供医学或心理诊断、治疗或急诊服务。AI 回答也可能出错。如果你持续感到痛苦，请寻求专业帮助；如处于紧急危险，请联系当地紧急服务。'],
  ['我的记录保存在哪里？', '记录保存在你的 EmotionNotes 账号下，账号与数据库服务由 Supabase 提供。手机和电脑可以使用同一账号继续使用。'],
  ['AI 会看到我的日记吗？', '只有你主动使用 AI 分析师或生成 AI 周报时，相关情绪记录、练习、日记或对话内容才会发送给 DeepSeek 生成回答。你可以在应用内查看和删除 AI 长期记忆。'],
  ['练习推荐是 AI 生成的吗？', '不是。练习推荐来自可解释的本地规则，会根据情绪、强度和触发标签匹配。AI 主要用于情绪分析师对话和 AI 周报。'],
  ['我可以带走或删除数据吗？', '可以。你可以在设置中导出心情、练习和日记 JSON，清空记录，或注销账号。清空和注销前请确认已导出需要保留的内容。'],
]

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [tour, setTour] = useState(TOUR[0])
  const activeTour = TOUR.find((item) => item.id === tour.id) ?? TOUR[0]

  return (
    <div className="site-shell">
      <a className="site-skip" href="#main">跳到主要内容</a>

      <header className="site-header">
        <div className="site-container site-header-inner">
          <a className="site-brand" href="/" aria-label="EmotionNotes 官网首页">
            <Mascot size={42} fill="#FFD25E" />
            <span>EmotionNotes</span>
          </a>
          <nav className="site-desktop-nav" aria-label="官网导航">
            <a href="#how">怎么用</a>
            <a href="#features">功能</a>
            <a href="#ai">AI 分析师</a>
            <a href="#privacy">隐私与边界</a>
          </nav>
          <div className="site-header-actions">
            <a className="site-button site-button-primary site-button-small" href="/app">打开应用 <ArrowUpRight /></a>
            <button className="site-menu-button" type="button" aria-label={menuOpen ? '关闭菜单' : '打开菜单'} aria-expanded={menuOpen} aria-controls="mobile-nav" onClick={() => setMenuOpen((v) => !v)}>
              {menuOpen ? <Close /> : <Menu />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav id="mobile-nav" className="site-mobile-nav" aria-label="手机官网导航">
            <a href="#how" onClick={() => setMenuOpen(false)}>怎么用</a>
            <a href="#features" onClick={() => setMenuOpen(false)}>功能</a>
            <a href="#ai" onClick={() => setMenuOpen(false)}>AI 分析师</a>
            <a href="#privacy" onClick={() => setMenuOpen(false)}>隐私与边界</a>
            <a href="#faq" onClick={() => setMenuOpen(false)}>常见问题</a>
          </nav>
        )}
      </header>

      <main id="main">
        <section className="site-hero">
          <div className="site-hero-orb site-hero-orb-one" aria-hidden="true" />
          <div className="site-hero-orb site-hero-orb-two" aria-hidden="true" />
          <div className="site-container site-hero-grid">
            <Reveal className="site-hero-copy">
              <span className="site-eyebrow"><span />情绪日记 × 自我关怀</span>
              <h1 className="site-display">今天的心情，<br /><em>不用一个人琢磨。</em></h1>
              <p className="site-hero-lead">点选情绪和强度，看看最近发生了什么，再做一个小练习。EmotionNotes 把这些放在一个应用里，手机和电脑都能用。</p>
              <div className="site-hero-actions">
                <a className="site-button site-button-primary" href="/app">创建账号，开始记录 <ArrowUpRight /></a>
                <a className="site-button site-button-ghost" href="#how"><Play /> 看看它怎么用</a>
              </div>
              <div className="site-hero-notes">
                <span><Check /> 手机与电脑可用</span>
                <span><Check /> 数据可导出</span>
                <span><Check /> 自助工具，不替代治疗</span>
              </div>
            </Reveal>

            <Reveal className="site-hero-visual" delay={140}>
              <div className="site-hero-sun" aria-hidden="true" />
              <figure className="site-hero-desktop">
                <img src="/showcase/desktop/today.webp" alt="EmotionNotes 桌面端今日页" fetchPriority="high" />
                <figcaption>今天 · 一眼看懂自己的情绪</figcaption>
              </figure>
              <figure className="site-hero-phone">
                <img src="/showcase/mobile/analyst.webp" alt="EmotionNotes 手机端 AI 分析师" />
              </figure>
              <div className="site-float-chip site-chip-anxiety">焦虑 <strong>4</strong></div>
              <div className="site-float-chip site-chip-breath"><span className="site-chip-dot" />4-7-8 呼吸</div>
              <div className="site-float-chip site-chip-tag">学业 <span>× 3</span></div>
            </Reveal>
          </div>
        </section>

        <section className="site-value-strip" aria-label="产品特点">
          <div className="site-container site-value-grid">
            <div><strong>点选记录</strong><span>不用写长篇日记</span></div>
            <div><strong>按情绪推荐</strong><span>给你几个现在能做的练习</span></div>
            <div><strong>AI 分析师</strong><span>结合记录陪你理一理</span></div>
            <div><strong>日记与洞察</strong><span>之后还能回看变化</span></div>
          </div>
        </section>

        <section id="how" className="site-section site-how">
          <div className="site-container">
            <Reveal className="site-section-heading">
              <span className="site-kicker">记录之后会发生什么</span>
              <h2 className="site-display">先记下来，<br />再看看发生了什么。</h2>
              <p>记录之后，你会看到一条回应和几个练习建议。做过以后，还能回看自己的感受有没有变化。</p>
            </Reveal>
            <div className="site-loop-grid">
              {[
                ['01', '记下', '选情绪、强度和触发因素，文字选填。', Heart],
                ['02', '回应', '收到共情文案，以及 1–3 个具体练习建议。', Message],
                ['03', '调节', '跟着呼吸、书写、运动或冥想练习几分钟。', Play],
                ['04', '回顾', '记录前后舒适度，之后在日记和洞察里回看。', Chart],
              ].map(([number, title, text, Icon], index) => {
                const StepIcon = Icon as typeof Heart
                return (
                  <Reveal key={String(number)} className="site-loop-card" delay={index * 80}>
                    <span className="site-loop-number">{String(number)}</span>
                    <span className="site-loop-icon"><StepIcon /></span>
                    <h3>{String(title)}</h3>
                    <p>{String(text)}</p>
                  </Reveal>
                )
              })}
            </div>
          </div>
        </section>

        <section id="features" className="site-section site-features">
          <div className="site-container">
            <Reveal className="site-section-heading site-section-heading-row">
              <div>
                <span className="site-kicker">为真实日常设计</span>
                <h2 className="site-display">记录、练习、回看，<br />用一个应用就够了。</h2>
              </div>
              <p>不用写长篇日记。先选一个最接近的感受就行。</p>
            </Reveal>

            <div className="site-bento">
              <Reveal className="site-bento-card site-bento-record">
                <div className="site-bento-copy">
                  <span className="site-feature-icon"><Heart /></span>
                  <h3>点几下就能记录</h3>
                  <p>先选象限，再选情绪。最多 3 个情绪词、5 级强度、8 个触发标签，一句话可选。</p>
                  <span className="site-mini-tag">低门槛开始</span>
                </div>
                <img src="/showcase/mobile/record-sheet.webp" alt="手机端记录心情面板" loading="lazy" />
              </Reveal>

              <Reveal className="site-bento-card site-bento-ai" delay={80}>
                <div className="site-bento-copy">
                  <span className="site-feature-icon"><Message /></span>
                  <h3>AI 分析师会读你的记录</h3>
                  <p>结合情绪、练习、日记和长期记忆对话。记忆可查看、可删除。</p>
                </div>
                <img src="/showcase/mobile/analyst.webp" alt="手机端 AI 情绪分析师" loading="lazy" />
              </Reveal>

              <Reveal className="site-bento-card site-bento-insights" delay={120}>
                <div className="site-bento-copy">
                  <span className="site-feature-icon"><Chart /></span>
                  <h3>看看情绪通常被什么影响</h3>
                  <p>情绪地图、触发排行、7 天走势和 30 天日历，帮你对照自己的记录。</p>
                </div>
                <img src="/showcase/desktop/insights.webp" alt="桌面端情绪洞察页面" loading="lazy" />
              </Reveal>

              <Reveal className="site-bento-card site-bento-journal" delay={160}>
                <span className="site-feature-icon"><Book /></span>
                <h3>日记按天保存，随时能回看</h3>
                <p>今日自动保存，历史按天展开。搜索情绪、标签或文字，也可以从月历跳回某一天。</p>
                <div className="site-journal-lines" aria-hidden="true">
                  <span /><span /><span /><span />
                </div>
              </Reveal>

              <Reveal className="site-bento-card site-bento-practice" delay={200}>
                <div className="site-bento-copy">
                  <span className="site-feature-icon"><Play /></span>
                  <h3>不知道做什么时，先试一个小练习</h3>
                  <p>呼吸、着陆、CBT、书写、运动和冥想，按当下状态推荐。</p>
                </div>
                <img src="/showcase/mobile/practice.webp" alt="手机端练习开始页面" loading="lazy" />
              </Reveal>

              <Reveal className="site-bento-card site-bento-data" delay={240}>
                <span className="site-feature-icon"><Lock /></span>
                <h3>你的记录，你可以导出或删除</h3>
                <p>导出心情、练习和日记 JSON，清空记录，查看或删除 AI 记忆，也可以注销账号。</p>
                <a href="#privacy">了解数据如何流动 <ArrowRight /></a>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="tour" className="site-section site-tour">
          <div className="site-container">
            <Reveal className="site-section-heading">
              <span className="site-kicker">产品一览</span>
              <h2 className="site-display">四个页面，把记录和调节连起来。</h2>
            </Reveal>
            <Reveal className="site-tour-panel">
              <div className="site-tour-tabs" role="tablist" aria-label="产品页面">
                {TOUR.map((item) => (
                  <button key={item.id} type="button" role="tab" aria-selected={activeTour.id === item.id} aria-controls="tour-panel" onClick={() => setTour(item)}>{item.label}</button>
                ))}
              </div>
              <div id="tour-panel" className="site-tour-content" role="tabpanel">
                <div className="site-tour-image">
                  <img src={activeTour.image} alt={activeTour.alt} loading="lazy" />
                </div>
                <div className="site-tour-copy">
                  <span className="site-kicker">{activeTour.label}</span>
                  <h3>{activeTour.title}</h3>
                  <p>{activeTour.text}</p>
                  <ul>
                    {activeTour.points.map((point) => <li key={point}><Check />{point}</li>)}
                  </ul>
                  <a className="site-text-link" href="/app">在应用里看看 <ArrowUpRight /></a>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        <section id="ai" className="site-section site-ai-section">
          <div className="site-container site-ai-grid">
            <Reveal className="site-ai-copy">
              <span className="site-kicker site-kicker-light">AI 情绪分析师</span>
              <h2 className="site-display">有些话，<br />可以慢慢说出来。</h2>
              <p>你可以直接说最近发生了什么。分析师会参考你的记录，陪你理一理，也会给一个现在就能试的建议。</p>
              <ul className="site-ai-list">
                <li><Check />参考近 30 天统计与最近 14 天原始记录</li>
                <li><Check />记住长期事实，也允许你随时删除</li>
                <li><Check />对话与 AI 周报按积分使用</li>
                <li><Check />明确提示：AI 会出错，不能替代诊断或治疗</li>
              </ul>
              <a className="site-button site-button-light" href="/app">和分析师聊聊 <ArrowUpRight /></a>
            </Reveal>
            <Reveal className="site-ai-visual" delay={120}>
              <div className="site-ai-glow" aria-hidden="true" />
              <img src="/showcase/mobile/analyst.webp" alt="AI 情绪分析师手机界面" loading="lazy" />
              <div className="site-memory-card"><Spark /><span>长期记忆<strong>“最近在准备笔试和面试”</strong></span></div>
              <div className="site-memory-card site-memory-card-second"><Shield /><span>记忆管理<strong>随时查看 · 单条删除 · 全部清空</strong></span></div>
            </Reveal>
          </div>
        </section>

        <section className="site-section site-sounds">
          <div className="site-container site-sounds-grid">
            <Reveal className="site-sounds-copy">
              <span className="site-kicker">给耳朵一点空间</span>
              <h2 className="site-display">想安静的时候，<br />听听雨声、海浪或溪流。</h2>
              <p>调节页提供三种可循环的环境声音。音源来自 CC0 公共领域素材，来源和许可都可以查看。</p>
              <a className="site-text-link" href="/sounds/credits.html" target="_blank" rel="noreferrer">查看音源与许可 <ArrowUpRight /></a>
            </Reveal>
            <Reveal className="site-sound-cards" delay={100}>
              {[
                ['雨声', 'rain', '盖过周围的嘈杂'],
                ['海浪', 'waves', '跟着潮汐呼吸'],
                ['溪流', 'stream', '让思绪慢慢流动'],
              ].map(([label, kind, text], index) => (
                <div className={`site-sound-card site-sound-${kind}`} key={kind}>
                  <div className="site-wave" aria-hidden="true">
                    {Array.from({ length: 18 }).map((_, i) => <span key={i} style={{ height: `${10 + ((i * 7 + index * 5) % 24)}px`, animationDelay: `${i * 70}ms` }} />)}
                  </div>
                  <Headphones />
                  <strong>{label}</strong>
                  <span>{text}</span>
                </div>
              ))}
            </Reveal>
          </div>
        </section>

        <section id="privacy" className="site-section site-privacy">
          <div className="site-container site-privacy-grid">
            <Reveal className="site-privacy-card">
              <span className="site-privacy-icon"><Shield /></span>
              <span className="site-kicker">隐私与边界</span>
              <h2 className="site-display">EmotionNotes 能做什么，<br />不能做什么。</h2>
              <p>EmotionNotes 是自助工具，不提供医学或心理诊断、治疗或急诊服务。AI 回答可能出错。</p>
              <a className="site-text-link" href="#faq">阅读常见问题 <ArrowRight /></a>
            </Reveal>
            <Reveal className="site-privacy-details" delay={100}>
              <div><Lock /><span><strong>记录保存在账号下</strong>账号与数据库服务由 Supabase 提供，依赖行级权限隔离用户数据。</span></div>
              <div><Message /><span><strong>AI 只在你主动使用时调用</strong>相关记录、日记或对话内容会发送给 DeepSeek 生成回答。</span></div>
              <div><Download /><span><strong>随时带走或删除</strong>导出心情、练习和日记 JSON，清空记录或注销账号。</span></div>
              <div><Heart /><span><strong>不替你诊断，也不评判你</strong>如果持续感到痛苦，请寻求专业帮助；如处于紧急危险，请联系当地紧急服务。</span></div>
            </Reveal>
          </div>
        </section>

        <section id="faq" className="site-section site-faq">
          <div className="site-container site-faq-grid">
            <Reveal className="site-faq-heading">
              <span className="site-kicker">常见问题</span>
              <h2 className="site-display">开始之前，<br />你可能想知道。</h2>
              <p>还有其他疑问，可以先在应用里的“关于”和“隐私”中查看说明。</p>
            </Reveal>
            <Reveal className="site-faq-list" delay={100}>
              {FAQS.map(([question, answer]) => (
                <details key={question}>
                  <summary>{question}<span aria-hidden="true">+</span></summary>
                  <p>{answer}</p>
                </details>
              ))}
            </Reveal>
          </div>
        </section>

        <section className="site-final">
          <div className="site-container">
            <Reveal className="site-final-card">
              <div className="site-final-orb" aria-hidden="true" />
              <Mascot size={112} fill="#FFD25E" />
              <h2 className="site-display">今天过得怎么样？<br />先记下来。</h2>
              <p>从一个情绪词开始，给自己几分钟。</p>
              <a className="site-button site-button-primary" href="/app">打开 EmotionNotes <ArrowUpRight /></a>
              <span>自助工具 · 不替代专业诊断或治疗</span>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-container site-footer-top">
          <a className="site-brand" href="/"><Mascot size={36} fill="#FFD25E" /><span>EmotionNotes</span></a>
          <p>情绪日记与自我关怀</p>
          <div>
            <a href="/app">打开应用</a>
            <a href="#privacy">隐私与边界</a>
            <a href="/sounds/credits.html" target="_blank" rel="noreferrer">音源与许可</a>
          </div>
        </div>
        <div className="site-container site-footer-bottom">
          <span>© 2026 EmotionNotes</span>
          <span>v0.1.0 · 给日常里的情绪记录留个位置</span>
        </div>
      </footer>
    </div>
  )
}
