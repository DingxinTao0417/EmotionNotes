import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// 仅用于本地开发：让 `npm run dev` 也能访问 api/ 下的接口（线上由 Vercel 处理）。
// 只支持无参数的 GET；需要 POST、请求体等能力时改用 `vercel dev`。
function devApi(): Plugin {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res, next) => {
        try {
          const name = new URL(req.url ?? '/', 'http://localhost').pathname.slice(1)
          if (req.method !== 'GET' || !/^[\w-]+$/.test(name)) return next()
          const mod = await server.ssrLoadModule(`/api/${name}.ts`)
          const response: Response = await mod.GET()
          res.statusCode = response.status
          response.headers.forEach((value, key) => res.setHeader(key, value))
          res.end(await response.text())
        } catch (err) {
          next(err)
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
})
