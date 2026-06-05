import { streamText } from 'ai'
import { SPEC, buildUserMessage } from '@/lib/spec'

export const runtime = 'edge'

export async function POST(req: Request) {
  if (!process.env.AI_GATEWAY_API_KEY) {
    return Response.json({ ok: false, error: 'missing_api_key' }, { status: 500 })
  }

  let body: Record<string, string>
  try {
    body = await req.json()
  } catch {
    return Response.json({ ok: false, error: 'invalid_json' }, { status: 400 })
  }

  for (const field of SPEC.fields) {
    if (field.required && !(body[field.name] || '').toString().trim()) {
      return Response.json(
        { ok: false, error: 'missing_field', field: field.name, label: field.label },
        { status: 400 }
      )
    }
  }

  const userMessage = buildUserMessage(body)

  const result = streamText({
    model: 'openai/gpt-4o-mini',
    system: SPEC.systemPrompt,
    prompt: userMessage,
    temperature: SPEC.temperature,
    maxOutputTokens: SPEC.maxTokens,
    onError: ({ error }) => {
      console.error('[agent stream]', SPEC.slug, error)
    },
  })

  return result.toTextStreamResponse({
    headers: { 'x-agent-slug': SPEC.slug, 'cache-control': 'no-store' },
  })
}

export async function GET() {
  return Response.json({ ok: false, error: 'method_not_allowed', hint: 'use POST' }, { status: 405 })
}
