import { quadrantOf } from './content'
import { supabase } from './supabase'

export async function loadSample(userId: string) {
  await clearSample()
  const { error } = await supabase.from('mood_entries').insert(sampleEntries(userId))
  if (error) throw error
  const { error: e2 } = await supabase.from('practice_logs').insert(samplePractices(userId))
  if (e2) throw e2
}

export async function clearSample() {
  await supabase.from('practice_logs').delete().eq('is_sample', true)
  await supabase.from('mood_entries').delete().eq('is_sample', true)
}

// 生成近 30 天约 27 条示例记录（is_sample = true，可单独清除）
const PLAN: [number, string[], number, string[], string?][] = [
  [29, ['平静'], 2, ['健康']], [28, ['开心'], 3, ['人际']], [27, ['平静'], 2, []], [26, ['焦虑'], 3, ['学业']],
  [24, ['疲惫'], 3, ['睡眠', '工作']], [23, ['平静'], 2, []], [22, ['开心'], 4, ['学业']], [21, ['低落'], 3, ['人际']],
  [20, ['平静'], 2, ['健康']], [19, ['焦虑'], 4, ['学业', '睡眠']], [18, ['焦虑', '紧张'], 3, ['学业']],
  [16, ['开心'], 3, ['家庭']], [15, ['平静'], 2, []], [14, ['愤怒'], 4, ['工作']], [13, ['平静'], 2, []],
  [12, ['疲惫'], 3, ['睡眠']], [11, ['开心'], 3, ['人际']], [9, ['平静'], 2, ['健康']], [8, ['低落'], 3, ['学业']],
  [7, ['焦虑'], 3, ['学业'], '论文进度落后'], [6, ['平静'], 2, []], [5, ['开心'], 3, ['家庭']],
  [4, ['焦虑'], 4, ['学业', '睡眠'], '又熬夜了'], [3, ['低落'], 3, ['工作']], [2, ['焦虑', '疲惫'], 5, ['学业', '睡眠'], '明天答辩，睡不着'],
  [1, ['焦虑'], 4, ['学业', '工作']], [0, ['平静'], 2, ['健康']],
]

export function sampleEntries(userId: string) {
  return PLAN.map(([ago, emotions, intensity, triggers, note]) => {
    const d = new Date()
    d.setDate(d.getDate() - ago)
    d.setHours(ago === 0 ? Math.max(8, d.getHours() - 1) : 9 + ((ago * 5) % 12), (ago * 7) % 60, 0, 0)
    return {
      user_id: userId,
      created_at: d.toISOString(),
      quadrant: quadrantOf(emotions[0]).id,
      emotions,
      intensity,
      triggers,
      note: note ?? null,
      is_sample: true,
    }
  })
}

export function samplePractices(userId: string) {
  const rows: [number, string, number, number][] = [
    [19, 'breath', 4, 2], [18, 'ground', 3, 2], [7, 'breath', 3, 2], [4, 'breath', 4, 2], [2, 'breath', 5, 3], [1, 'ground', 4, 3], [1, 'breath', 4, 2],
  ]
  // 下面写的是“难受程度”（越大越难受），存入时换算成舒适度（6 − x，越大越舒服）
  return rows.map(([ago, practice_id, before, after]) => {
    const d = new Date()
    d.setDate(d.getDate() - ago)
    d.setHours(21, 30, 0, 0)
    return { user_id: userId, practice_id, completed_at: d.toISOString(), comfort_before: 6 - before, comfort_after: 6 - after, is_sample: true }
  })
}
