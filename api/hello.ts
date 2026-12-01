// Vercel Serverless Function（Node.js），访问路径：/api/hello
export function GET() {
  return Response.json({ message: '你好，后端已连接 👋' })
}
