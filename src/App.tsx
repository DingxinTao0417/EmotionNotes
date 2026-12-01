import { useEffect, useState } from 'react'

export default function App() {
  const [message, setMessage] = useState('正在连接后端…')

  useEffect(() => {
    fetch('/api/hello')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<{ message: string }>
      })
      .then((data) => setMessage(data.message))
      .catch((err: Error) => setMessage(`后端请求失败：${err.message}`))
  }, [])

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
        <h1 className="text-3xl font-bold text-indigo-600">EmotionNotes</h1>
        <p className="mt-2 text-slate-500">情绪日记与自我关怀</p>
        <p className="mt-6 rounded-lg bg-indigo-50 p-4 text-slate-700">{message}</p>
      </div>
    </main>
  )
}
