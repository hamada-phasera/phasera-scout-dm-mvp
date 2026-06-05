# Phasera スカウト DM 生成 MVP

案件と求職者の重なり点を抽出し、短い／標準／詳しい の3つに展開。

ターゲット: 人材派遣・紹介業の代表 / リクルーター

## Stack

- Next.js 16 (App Router) + React 19 + Tailwind 4
- AI SDK v6 (`streamText`) + Vercel AI Gateway (`openai/gpt-4o-mini`)
- Edge Runtime API route
- Local storage for run history (no server-side persistence)

## Env

```bash
AI_GATEWAY_API_KEY=...   # https://vercel.com/dashboard/ai
```

## Dev

```bash
npm install
npm run dev
```

## Deploy

```bash
vercel --prod
```
