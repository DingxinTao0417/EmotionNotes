import { useEffect, useRef, useState } from 'react'
import type { AppData } from '../App'
import { Pill } from '../components/ui'
import { PRACTICES, QUADRANTS, recommend, type Practice } from '../lib/content'
import type { Quadrant } from '../lib/supabase'

type Props = { data: AppData; onStartPractice: (p: Practice) => void }

const LOOKS = [
  { bg: 'bg-[#3F5FD6] text-white', deco: 'bg-[#5675DE] rounded-full' },
  { bg: 'bg-sun text-ink', deco: 'bg-[#FFE08A] rounded-[32px]' },
  { bg: 'bg-[#FFB8C6] text-ink', deco: 'bg-[#FFCDD7] rounded-full' },
]

const SOUNDS = [
  { id: 'rain', label: '雨声', src: `${import.meta.env.BASE_URL}sounds/rain.mp3` },
  { id: 'waves', label: '海浪', src: `${import.meta.env.BASE_URL}sounds/waves.mp3` },
  { id: 'stream', label: '溪流', src: `${import.meta.env.BASE_URL}sounds/stream.mp3` },
] as const

type Sound = typeof SOUNDS[number]['id']

/** 播放 CC0 环境声，音频文件随应用自托管 */
function useAmbient() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState<Sound | null>(null)

  const stop = () => {
    const audio = audioRef.current
    audioRef.current = null
    if (audio) {
      audio.pause()
      audio.currentTime = 0
    }
    setPlaying(null)
  }

  const play = (kind: Sound) => {
    stop()
    const sound = SOUNDS.find((s) => s.id === kind)!
    const audio = new Audio(sound.src)
    audio.loop = true
    audio.volume = 0.65
    audio.preload = 'auto'
    audioRef.current = audio
    setPlaying(kind)
    audio.addEventListener('error', () => {
      if (audioRef.current === audio) {
        audioRef.current = null
        setPlaying(null)
      }
    }, { once: true })
    audio.play().catch(() => {
      if (audioRef.current === audio) {
        audioRef.current = null
        setPlaying(null)
      }
    })
  }

  useEffect(() => () => {
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.currentTime = 0
    }
  }, [])
  return { playing, play, stop }
}

export default function Care({ data, onStartPractice }: Props) {
  const latest = data.entries[0]
  const [quad, setQuad] = useState<Quadrant>(latest?.quadrant ?? 'red')
  const [word, setWord] = useState<string>(latest?.emotions[0] ?? '焦虑')
  const q = QUADRANTS.find((x) => x.id === quad)!
  const recs = recommend(word, 4)
  const { playing, play, stop } = useAmbient()

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-black md:text-4xl">调节</h1>

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {QUADRANTS.map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={quad === x.id}
            onClick={() => {
              setQuad(x.id)
              setWord(x.words[0])
            }}
            className={`h-12 rounded-full border-[3px] text-sm font-black ${quad === x.id ? 'border-ink' : 'border-transparent'}`}
            style={{ background: x.color }}
          >
            {x.name}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {q.words.map((w) => (
          <Pill key={w} on={word === w} onClick={() => setWord(w)}>{w}</Pill>
        ))}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-black">给{word}的你</h2>
        <div className="grid auto-rows-[minmax(132px,auto)] grid-cols-2 gap-3 md:auto-rows-[minmax(150px,auto)] md:gap-4">
          {recs.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onStartPractice(p)}
              className={`relative flex flex-col gap-1.5 overflow-hidden rounded-[28px] p-4 text-left md:p-5 ${LOOKS[i % 3].bg} ${i === 0 ? 'md:row-span-2' : ''} ${recs.length === 2 && i === 1 ? 'md:row-span-2' : ''}`}
            >
              <span aria-hidden="true" className={`absolute -right-7 -bottom-11 size-28 md:size-36 ${LOOKS[i % 3].deco}`} />
              <strong className={`relative font-black ${i === 0 ? 'text-2xl md:text-3xl' : 'text-lg md:text-xl'}`}>{p.name}</strong>
              <span className="relative text-sm">{p.type} · {p.minutes} 分钟</span>
              <span className="relative mt-auto flex h-9 w-fit items-center rounded-full bg-white px-4 text-sm font-black text-ink md:h-10">开始</span>
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-black">声音</h2>
          <a href={`${import.meta.env.BASE_URL}sounds/credits.html`} target="_blank" rel="noreferrer" className="text-xs text-muted underline">音源与许可</a>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {SOUNDS.map((sound) => (
            <button
              key={sound.id}
              type="button"
              aria-pressed={playing === sound.id}
              onClick={() => (playing === sound.id ? stop() : play(sound.id))}
              className={`flex h-20 flex-col items-center justify-center rounded-3xl ${playing === sound.id ? 'bg-ink text-cream' : 'bg-white'}`}
            >
              <strong className="font-black">{sound.label}</strong>
              <span className="text-xs">{playing === sound.id ? '播放中 · 点击停止' : '点击播放'}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-black">全部练习</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Object.values(PRACTICES).map((p) => (
            <button key={p.id} type="button" onClick={() => onStartPractice(p)} className="flex flex-col items-start gap-1 rounded-3xl bg-white p-4 text-left hover:bg-peach">
              <strong className="font-black">{p.name}</strong>
              <span className="text-xs text-muted">{p.type} · {p.minutes} 分钟</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
