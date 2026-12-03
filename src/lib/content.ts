import type { Quadrant } from './supabase'

export type QuadrantInfo = {
  id: Quadrant
  name: string
  color: string
  shade: string
  tint: string
  words: string[]
}

export const QUADRANTS: QuadrantInfo[] = [
  { id: 'red', name: '高能量 · 不愉快', color: '#7B88D0', shade: '#96A1DB', tint: '#E3E6F7', words: ['焦虑', '紧张', '压力大', '愤怒', '烦躁'] },
  { id: 'yellow', name: '高能量 · 愉快', color: '#F4A340', shade: '#F6B666', tint: '#FDE9CF', words: ['开心', '兴奋', '自豪', '期待', '有干劲'] },
  { id: 'blue', name: '低能量 · 不愉快', color: '#B7BFE6', shade: '#C9CFEC', tint: '#EEF0FA', words: ['低落', '疲惫', '孤独', '失望', '无聊'] },
  { id: 'green', name: '低能量 · 愉快', color: '#F8D49A', shade: '#FADFB2', tint: '#FEF4E2', words: ['平静', '放松', '满足', '感激', '安心'] },
]

export const quadrantOf = (word: string): QuadrantInfo =>
  QUADRANTS.find((q) => q.words.includes(word)) ?? QUADRANTS[0]

export const quadrantById = (id: Quadrant): QuadrantInfo => QUADRANTS.find((q) => q.id === id) ?? QUADRANTS[0]

export const TAGS = ['学业', '工作', '人际', '家庭', '健康', '睡眠', '金钱', '其他']

export type Practice = {
  id: string
  name: string
  type: '呼吸' | '练习' | '书写' | '运动' | '冥想' | '连接' | '声音'
  minutes: number
  mode: 'breath478' | 'breathBox' | 'steps' | 'cbt'
  steps?: string[]
  /** 书写类：每一步都有输入框，写下的内容随练习一起保存 */
  write?: boolean
  /** 每一步输入框的示例提示 */
  hints?: string[]
}

export const PRACTICES: Record<string, Practice> = {
  breath: { id: 'breath', name: '4-7-8 呼吸', type: '呼吸', minutes: 3, mode: 'breath478' },
  box: { id: 'box', name: '箱式呼吸', type: '呼吸', minutes: 3, mode: 'breathBox' },
  ground: {
    id: 'ground', name: '5-4-3-2-1 着陆', type: '练习', minutes: 4, mode: 'steps',
    steps: ['说出你看到的 5 样东西', '感受你能摸到的 4 样东西', '听一听身边的 3 种声音', '闻一闻 2 种气味', '注意嘴里的 1 种味道，然后慢慢呼吸'],
  },
  cbt: { id: 'cbt', name: 'CBT 思维记录', type: '书写', minutes: 3, mode: 'cbt' },
  walkfast: {
    id: 'walkfast', name: '快走或拉伸', type: '运动', minutes: 10, mode: 'steps',
    steps: ['站起来，离开座位', '快走 5 分钟，或原地高抬腿 1 分钟', '双手上举，拉伸 30 秒', '左右转体各 10 次', '慢慢走回来，喝口水'],
  },
  vent: {
    id: 'vent', name: '宣泄书写', type: '书写', minutes: 5, mode: 'steps',
    steps: ['拿出纸笔或打开备忘录', '把让你生气的事原原本本写下来，不用顾忌措辞', '写下你希望对方知道的一句话', '读一遍，然后把它删掉或撕掉'],
  },
  walk: {
    id: 'walk', name: '出门走一走', type: '运动', minutes: 10, mode: 'steps',
    steps: ['穿上鞋出门，不用设目的地', '注意脚步的节奏', '找一样让你觉得好看的东西', '晒一会儿太阳或吹吹风', '慢慢走回来'],
  },
  good: {
    id: 'good', name: '写下三件好事', type: '书写', minutes: 3, mode: 'steps', write: true,
    steps: ['回想今天发生的一件小好事', '再想第二件，哪怕很小', '第三件', '选一件，写下它为什么让你感觉好'],
    hints: ['比如：午饭很好吃', '比如：路上看到一只猫', '比如：按时完成了作业', '因为……'],
  },
  friend: {
    id: 'friend', name: '联系一个朋友', type: '连接', minutes: 5, mode: 'steps',
    steps: ['想一个让你觉得安心的人', '发一条消息，不用解释太多', '可以只是问候，或说“想聊聊”', '如果对方没回也没关系，你已经迈出了一步'],
  },
  scan: {
    id: 'scan', name: '身体扫描', type: '冥想', minutes: 8, mode: 'steps',
    steps: ['找个舒服的姿势，闭上眼睛', '注意头顶和额头，让它放松', '注意肩膀和手臂，让它变重', '注意胸口和肚子随呼吸起伏', '注意双腿和脚掌，感受和地面的接触'],
  },
  neck: {
    id: 'neck', name: '肩颈拉伸', type: '运动', minutes: 5, mode: 'steps',
    steps: ['慢慢把头歪向左边，停 15 秒', '换右边，停 15 秒', '双肩向上耸起，再放下，重复 5 次', '双手交叉向前推，拉伸后背 20 秒'],
  },
  moment: {
    id: 'moment', name: '记录此刻', type: '书写', minutes: 2, mode: 'steps', write: true,
    steps: ['写下此刻让你开心的事', '写下当时和谁在一起', '给这个瞬间起个名字'],
    hints: ['发生了什么？', '一个人也可以', '比如：周五晚上的火锅'],
  },
  mindful: {
    id: 'mindful', name: '正念保持', type: '冥想', minutes: 5, mode: 'steps',
    steps: ['坐好，把注意力放在呼吸上', '注意空气进出鼻腔的感觉', '走神时温柔地回到呼吸', '最后感受一下此刻的平静'],
  },
}

const BY_WORD: Record<string, string[]> = {
  焦虑: ['breath', 'ground', 'cbt'], 紧张: ['breath', 'ground', 'cbt'], 压力大: ['breath', 'ground', 'cbt'],
  愤怒: ['box', 'walkfast', 'vent'], 烦躁: ['box', 'walkfast', 'vent'],
  低落: ['walk', 'cbt', 'good'], 失望: ['walk', 'cbt', 'good'], 孤独: ['friend', 'walk', 'good'],
  疲惫: ['scan', 'neck', 'walk'], 无聊: ['walk', 'neck', 'good'], 感激: ['good', 'mindful'],
}
const BY_QUADRANT: Record<Quadrant, string[]> = {
  red: ['breath', 'ground', 'cbt'], blue: ['walk', 'cbt', 'good'], yellow: ['moment', 'mindful'], green: ['mindful', 'moment'],
}

/** 按主情绪推荐练习；强度 5 时不推荐 CBT，强度 < 3 也不推荐 */
export function recommend(mainWord: string | undefined, intensity = 3, triggers: string[] = []): Practice[] {
  const q = mainWord ? quadrantOf(mainWord) : QUADRANTS[0]
  let keys = [...((mainWord && BY_WORD[mainWord]) || BY_QUADRANT[q.id])]
  if (intensity >= 5 || intensity < 3) keys = keys.filter((k) => k !== 'cbt')
  if (triggers.includes('睡眠')) keys = ['scan', ...keys.filter((k) => k !== 'scan')]
  if (triggers.includes('人际') && q.id === 'blue') keys = ['friend', ...keys.filter((k) => k !== 'friend')]
  return keys.slice(0, 3).map((k) => PRACTICES[k])
}

/* ---------- 记录后的回应词表 ---------- */

/** 每个情绪词两条回应：mild = 强度 1–3，strong = 强度 4–5 */
export const RESPONSES: Record<string, { mild: string; strong: string }> = {
  // 高能量 · 不愉快
  焦虑: { mild: '有点担心，说明这件事对你很重要。', strong: '心里很慌吧。先别急着解决，让呼吸慢下来。' },
  紧张: { mild: '有点绷着，这很正常，说明你在乎。', strong: '全身都绷紧了吧。先松松肩膀，喘口气。' },
  压力大: { mild: '事情有点多，你已经在努力扛着了。', strong: '压力真的很大。一次只看眼前这一件就好。' },
  愤怒: { mild: '有点生气，这份不舒服是真实的。', strong: '真的很生气。先让火降一降，再决定怎么做。' },
  烦躁: { mild: '有点烦，好像什么都不太顺心。', strong: '烦到不想说话也没关系，先离开一下当下。' },
  // 高能量 · 愉快
  开心: { mild: '有点小开心，值得记一笔。', strong: '真开心！把这份好心情好好收着。' },
  兴奋: { mild: '心里有点雀跃，挺好的。', strong: '好兴奋！趁热记下是什么点燃了你。' },
  自豪: { mild: '为自己点个赞，你做到了。', strong: '太棒了，这份自豪是你自己挣来的。' },
  期待: { mild: '有件事让你期待，真好。', strong: '满心期待！把这份盼头记下来。' },
  有干劲: { mild: '状态不错，按自己的节奏来。', strong: '干劲十足！也记得给自己留点休息。' },
  // 低能量 · 不愉快
  低落: { mild: '有点提不起劲，允许自己慢一点。', strong: '很低落吧。今天不用很好，照顾好自己就够了。' },
  疲惫: { mild: '有点累了，该歇一歇。', strong: '真的累坏了。先休息，其他的等等再说。' },
  孤独: { mild: '有点想有人陪，这很正常。', strong: '觉得很孤单吧。你不必一个人扛着。' },
  失望: { mild: '没达到预期，有点失落。', strong: '很失望吧。难受是因为你认真期待过。' },
  无聊: { mild: '有点无聊，也许是在提醒你换换节奏。', strong: '闷得发慌吧。做点小改变，哪怕只是出门走走。' },
  // 低能量 · 愉快
  平静: { mild: '安安静静的，挺好。', strong: '很平静，这份安稳值得留住。' },
  放松: { mild: '松了一口气，真好。', strong: '彻底放松下来了，好好享受。' },
  满足: { mild: '有点小满足，日子在慢慢变好。', strong: '很满足，记住此刻的感觉。' },
  感激: { mild: '心里有份感谢，很温暖。', strong: '满满的感激，也许可以告诉那个人。' },
  安心: { mild: '心里踏实了一些。', strong: '很安心，这份踏实很珍贵。' },
}

/** 按“和什么有关”补一句；不愉快 / 愉快各一套 */
const TRIGGER_LINES: Record<'neg' | 'pos', Record<string, string>> = {
  neg: {
    学业: '学业的压力急不来，先做完最小的一步。',
    工作: '工作的事先放一放，你不只是你的工作。',
    人际: '和人相处的难受，往往说明这段关系对你重要。',
    家庭: '家里的事最牵动人，你的感受是被允许的。',
    健康: '身体不舒服时情绪也会跟着低，先照顾身体。',
    睡眠: '没睡好会放大所有情绪，今晚试着早点休息。',
    金钱: '钱的事让人不安，可以先写下来理一理。',
  },
  pos: {
    学业: '学习上的进展，值得好好记住。',
    工作: '工作里的好时刻，是你自己努力换来的。',
    人际: '和人在一起的快乐最暖。',
    家庭: '家人带来的好心情，记下来。',
    健康: '身体舒服，心情也跟着亮了。',
    睡眠: '睡得好，一整天都不一样。',
    金钱: '手头宽裕一点，心里也松一点。',
  },
}

const isPleasant = (w: string) => {
  const q = quadrantOf(w).id
  return q === 'yellow' || q === 'green'
}

/** 根据主情绪 + 强度 + 其他情绪 + 触发标签，拼出 1–3 句回应 */
export function empathize(emotions: string[], intensity: number, triggers: string[]): string[] {
  const [main, ...rest] = emotions
  if (!main) return []
  const pleasant = isPleasant(main)
  const base = RESPONSES[main] ?? { mild: '谢谢你停下来留意自己的感受。', strong: '谢谢你停下来留意自己的感受。' }
  const lines = [intensity >= 4 ? base.strong : base.mild]
  const mixed = rest.find((w) => isPleasant(w) !== pleasant)
  if (mixed) lines.push(`同时也有些${mixed}，好坏感觉一起出现很正常。`)
  const tag = triggers.find((t) => TRIGGER_LINES[pleasant ? 'pos' : 'neg'][t])
  if (tag) lines.push(TRIGGER_LINES[pleasant ? 'pos' : 'neg'][tag])
  return lines
}

/* ---------- 推荐练习的标语 ---------- */

/** 每个练习的默认标语：一句话说清为什么做它 */
export const SLOGANS: Record<string, string> = {
  breath: '让心跳慢下来，3 分钟就能见效',
  box: '稳住呼吸，先把火气压一压',
  ground: '把注意力拉回当下，跳出焦虑的循环',
  cbt: '换个角度，看看那个让你难受的想法',
  walkfast: '动起来，把憋着的能量释放掉',
  vent: '写出来就好，不用说给任何人听',
  walk: '换个环境，心情也会跟着动一动',
  good: '找回生活里被忽略的小好事',
  friend: '说出来，不用一个人扛',
  scan: '从头到脚松一松，先让身体放松',
  neck: '疲惫都积在肩颈，松一松会轻很多',
  moment: '写下来，低落时回看会再开心一次',
  mindful: '慢下来，让好感觉停留得久一点',
}

/** 结合本次记录给出标语（个别情境有专门的说法） */
export function sloganFor(practiceId: string, triggers: string[], intensity: number): string {
  if (practiceId === 'scan' && triggers.includes('睡眠')) return '没睡好的时候，睡前做最合适'
  if (practiceId === 'friend' && triggers.includes('人际')) return '人际的难受，聊一聊会轻一些'
  if (practiceId === 'breath' && intensity >= 4) return '情绪很强时，先从呼吸开始最稳'
  if (practiceId === 'cbt' && triggers.includes('学业')) return '学业上的担心，写下来常常没那么可怕'
  return SLOGANS[practiceId] ?? ''
}

export const DISTORTIONS: [string, string][] = [
  ['非黑即白', '“没做到满分就是失败”'],
  ['灾难化', '“这次搞砸，一切都完了”'],
  ['读心术', '“他肯定觉得我很差”'],
  ['预测未来', '“明天一定会失败”'],
  ['以偏概全', '“我总是把事情搞砸”'],
  ['应该思维', '“我应该什么都会”'],
]
