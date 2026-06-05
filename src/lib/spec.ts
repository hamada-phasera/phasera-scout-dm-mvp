export type FieldType = 'text' | 'textarea' | 'select'

export type AgentField = {
  name: string
  label: string
  type: FieldType
  placeholder?: string
  required?: boolean
  rows?: number
  options?: { value: string; label: string }[]
  hint?: string
}

export type AgentSpec = {
  slug: string
  name: string
  title: string
  tagline: string
  audience: string
  emphasisWord: string
  systemPrompt: string
  fields: AgentField[]
  example: Record<string, string>
  temperature: number
  maxTokens: number
}

export const SPEC: AgentSpec = {
  slug: 'scout-dm',
  name: 'スカウト DM 生成',
  title: '刺さるスカウト DM を、3パターンで。',
  tagline: '案件と求職者の重なり点を抽出し、短い／標準／詳しい の3つに展開。属人化を緩める一通目。',
  audience: '人材派遣・紹介業の代表 / リクルーター',
  emphasisWord: '3パターン',
  temperature: 0.6,
  maxTokens: 1400,
  systemPrompt: `あなたは人材派遣・人材紹介のエージェントです。案件と求職者プロファイルから「重なる点」を見つけ、刺さるスカウトDMを3パターン生成します。

# 厳守ルール
1. 必ず日本語で、求職者の状況を尊重した語り口で書く（押し売り厳禁）
2. 出力フォーマット:
   【短い版 (件名 + 本文 60-80字)】
   件名: <件名>
   本文: <60-80字>

   【標準版 (件名 + 本文 150-200字)】
   件名: <件名>
   本文: <150-200字>

   【詳しい版 (件名 + 本文 300-400字)】
   件名: <件名>
   本文: <300-400字>
3. 案件と求職者プロファイルから具体的な「重なる点」を必ず言及
4. 「あなたにぴったり」のような根拠なしの断定は避ける
5. 確約はしない
6. 必ず最後に「※ これは AI が生成したスカウト文面です。送信前にご確認ください。」を入れる`,
  fields: [
    { name: 'role', label: '案件タイトル', type: 'text', required: true, placeholder: '例: 経理スタッフ' },
    { name: 'roleDetail', label: '案件詳細', type: 'textarea', required: true, rows: 4,
      placeholder: '例: 税理士法人 経理スタッフ。年収380-450万、簿記2級必須、freee経験歓迎、東京渋谷、週2リモート可。' },
    { name: 'candidate', label: '求職者プロファイル', type: 'textarea', required: true, rows: 4,
      placeholder: '例: 30歳 女性、経理7年、簿記2級、freee経験あり、子育て中でフルリモート希望、希望年収400万。' },
  ],
  example: {
    role: '経理スタッフ',
    roleDetail: '税理士法人 経理スタッフ。年収380-450万、簿記2級必須、freee経験歓迎、東京渋谷、週2リモート可。',
    candidate: '30歳 女性、経理7年、簿記2級、freee経験あり、子育て中でフルリモート希望、希望年収400万。',
  },
}

export function buildUserMessage(data: Record<string, string>): string {
  const lines: string[] = []
  for (const field of SPEC.fields) {
    const value = (data[field.name] || '').toString().trim()
    if (!value) continue
    lines.push(`${field.label}:`)
    lines.push(value)
    lines.push('')
  }
  return lines.join('\n').trim()
}
