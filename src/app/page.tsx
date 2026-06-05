'use client'

import { useEffect, useRef, useState } from 'react'
import { SPEC } from '@/lib/spec'
import { listRuns, saveRun, makeId, type Run } from '@/lib/history'

function highlightTitle(title: string, word: string) {
  if (!word || !title.includes(word)) return <>{title}</>
  const idx = title.indexOf(word)
  return (
    <>
      {title.slice(0, idx)}
      <em className="font-[family-name:var(--font-serif)] text-(--color-blue) italic font-normal">{word}</em>
      {title.slice(idx + word.length)}
    </>
  )
}

export default function Home() {
  const [values, setValues] = useState<Record<string, string>>(() => {
    const v: Record<string, string> = {}
    for (const f of SPEC.fields) v[f.name] = ''
    return v
  })
  const [output, setOutput] = useState('')
  const [status, setStatus] = useState<'idle' | 'streaming' | 'done' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [recent, setRecent] = useState<Run[]>([])
  const [copied, setCopied] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const startRef = useRef(0)
  const outputRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setRecent(listRuns().slice(0, 3))
  }, [])

  function setField(name: string, value: string) {
    setValues((v) => ({ ...v, [name]: value }))
  }

  function loadExample() {
    setValues({ ...SPEC.example })
  }

  async function run(e: React.FormEvent) {
    e.preventDefault()
    if (status === 'streaming') return

    abortRef.current?.abort()
    const ac = new AbortController()
    abortRef.current = ac

    setStatus('streaming')
    setOutput('')
    setErrorMsg('')
    startRef.current = performance.now()

    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(values),
        signal: ac.signal,
      })

      if (!res.ok || !res.body) {
        let detail = `HTTP ${res.status}`
        try {
          const j = await res.json()
          detail = j.error || detail
          if (j.field) detail += ` (${j.label || j.field})`
        } catch {}
        throw new Error(detail)
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let acc = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        acc += decoder.decode(value, { stream: true })
        setOutput(acc)
        outputRef.current?.scrollTo({ top: outputRef.current.scrollHeight })
      }

      const dur = Math.round(performance.now() - startRef.current)
      setStatus('done')
      saveRun({
        id: makeId(), ts: Date.now(), input: { ...values },
        output: acc, durationMs: dur, ok: true,
      })
      setRecent(listRuns().slice(0, 3))
    } catch (err) {
      if (ac.signal.aborted) return
      const msg = err instanceof Error ? err.message : 'unknown_error'
      setStatus('error')
      setErrorMsg(msg)
      saveRun({
        id: makeId(), ts: Date.now(), input: { ...values },
        output, durationMs: Math.round(performance.now() - startRef.current),
        ok: false, error: msg,
      })
    }
  }

  function cancel() {
    abortRef.current?.abort()
    setStatus('idle')
  }

  async function copyOutput() {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {}
  }

  function restoreRun(r: Run) {
    setValues({ ...r.input } as Record<string, string>)
    setOutput(r.output)
    setStatus(r.ok ? 'done' : 'error')
    setErrorMsg(r.error || '')
  }

  return (
    <div className="mx-auto max-w-[920px] px-6 pb-20 pt-12 md:px-8 md:pt-16">
      {/* Header strip */}
      <header className="mb-12 flex items-center justify-between">
        <a href="https://phasera.jp" target="_blank" rel="noopener" className="flex items-center gap-2 group">
          <span className="block h-2 w-2 rounded-full bg-(--color-blue)" />
          <span className="font-[family-name:var(--font-display)] text-base font-extrabold tracking-tight text-(--color-ink)">
            Phasera
          </span>
          <span className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.18em] uppercase text-(--color-ink-mute) group-hover:text-(--color-blue)">
            → phasera.jp
          </span>
        </a>
        <span className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.18em] uppercase text-(--color-ink-mute)">
          MVP · {SPEC.slug}
        </span>
      </header>

      {/* Hero */}
      <section className="mb-12">
        <div className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.22em] uppercase text-(--color-blue)">
          {SPEC.audience}
        </div>
        <h1 className="mt-4 font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.12] tracking-tight text-(--color-ink) md:text-[56px]">
          {highlightTitle(SPEC.title, SPEC.emphasisWord)}
        </h1>
        <p className="mt-5 max-w-[640px] text-[15px] leading-7 text-(--color-ink-soft)">
          {SPEC.tagline}
        </p>
      </section>

      {/* Form card */}
      <section className="form-shell mb-8 rounded-2xl border border-(--color-line) bg-white p-7 shadow-[0_4px_24px_-16px_rgba(11,30,63,0.16)] md:p-9">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-tight text-(--color-ink)">
            入力
          </h2>
          <button
            type="button"
            onClick={loadExample}
            className="font-[family-name:var(--font-mono)] text-[10.5px] tracking-[0.16em] uppercase text-(--color-blue) hover:text-(--color-ink)"
          >
            ▸ 例を入れる
          </button>
        </div>

        <form onSubmit={run} className="flex flex-col gap-4">
          {SPEC.fields.map((f) => (
            <div key={f.name}>
              <label htmlFor={`f-${f.name}`}>
                {f.label}
                {f.required && <span className="text-(--color-blue)/70"> *</span>}
              </label>
              {f.type === 'textarea' ? (
                <textarea
                  id={`f-${f.name}`}
                  name={f.name}
                  rows={f.rows || 4}
                  placeholder={f.placeholder}
                  required={f.required}
                  value={values[f.name] || ''}
                  onChange={(e) => setField(f.name, e.target.value)}
                />
              ) : f.type === 'select' ? (
                <select
                  id={`f-${f.name}`}
                  name={f.name}
                  required={f.required}
                  value={values[f.name] || ''}
                  onChange={(e) => setField(f.name, e.target.value)}
                >
                  <option value="" disabled>選択してください</option>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              ) : (
                <input
                  id={`f-${f.name}`}
                  type="text"
                  name={f.name}
                  placeholder={f.placeholder}
                  required={f.required}
                  value={values[f.name] || ''}
                  onChange={(e) => setField(f.name, e.target.value)}
                />
              )}
              {f.hint && (
                <p className="mt-1.5 font-[family-name:var(--font-mono)] text-[10.5px] tracking-[0.06em] text-(--color-ink-mute)">
                  {f.hint}
                </p>
              )}
            </div>
          ))}

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={status === 'streaming'}
              className="inline-flex items-center gap-2 rounded-full bg-(--color-ink) px-6 py-3 text-sm font-semibold text-white transition hover:bg-(--color-ink-2) active:translate-y-px disabled:cursor-wait disabled:opacity-90"
            >
              {status === 'streaming' ? (
                <>
                  <span className="spinner" />
                  生成中…
                </>
              ) : (
                <>生成する <span className="font-[family-name:var(--font-mono)] text-base">→</span></>
              )}
            </button>
            {status === 'streaming' && (
              <button
                type="button"
                onClick={cancel}
                className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.16em] uppercase text-(--color-ink-soft) hover:text-(--color-ink)"
              >
                cancel
              </button>
            )}
          </div>

          {status === 'error' && errorMsg && (
            <p className="mt-2 rounded-lg border border-(--color-err)/30 bg-(--color-err)/8 px-3 py-2 text-sm text-(--color-err)">
              送信に失敗しました: {errorMsg}
            </p>
          )}
        </form>
      </section>

      {/* Output card */}
      <section className="mb-10 rounded-2xl border border-(--color-line) bg-white shadow-[0_4px_24px_-16px_rgba(11,30,63,0.16)]">
        <div className="flex items-center justify-between border-b border-(--color-line-soft) px-7 py-4 md:px-9">
          <h2 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-tight text-(--color-ink)">
            出力
            {status === 'streaming' && (
              <span className="ml-3 font-[family-name:var(--font-mono)] text-[10px] tracking-[0.16em] uppercase text-(--color-blue)">streaming…</span>
            )}
            {status === 'done' && (
              <span className="ml-3 font-[family-name:var(--font-mono)] text-[10px] tracking-[0.16em] uppercase text-(--color-ok)">done</span>
            )}
          </h2>
          {output && (
            <button
              type="button"
              onClick={copyOutput}
              className="font-[family-name:var(--font-mono)] text-[10.5px] tracking-[0.16em] uppercase text-(--color-blue) hover:text-(--color-ink)"
            >
              {copied ? '▸ copied' : '▸ copy'}
            </button>
          )}
        </div>
        <div ref={outputRef} className="max-h-[640px] overflow-y-auto px-7 py-6 md:px-9">
          {output ? (
            <pre className="whitespace-pre-wrap break-words font-[family-name:var(--font-jp)] text-[14.5px] leading-[1.85] text-(--color-ink)">
              {output}
              {status === 'streaming' && <span className="stream-cursor" />}
            </pre>
          ) : (
            <div className="py-8 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.18em] uppercase text-(--color-ink-mute)">
              {status === 'streaming' ? '応答を待っています…' : '出力はここに表示されます'}
            </div>
          )}
        </div>
      </section>

      {/* History */}
      {recent.length > 0 && (
        <section className="mb-12">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.22em] uppercase text-(--color-ink-soft)">
              最近の実行
            </h2>
            <span className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.16em] uppercase text-(--color-ink-mute)">
              local · max 10
            </span>
          </div>
          <ul className="flex flex-col gap-1.5">
            {recent.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => restoreRun(r)}
                  className="block w-full rounded-lg border border-(--color-line-soft) bg-white px-4 py-3 text-left transition hover:border-(--color-blue) hover:bg-(--color-blue-50)/40"
                >
                  <div className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.14em] uppercase text-(--color-ink-mute)">
                    {new Date(r.ts).toLocaleString('ja-JP', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    {' · '}{r.durationMs}ms
                    {!r.ok && <span className="text-(--color-err)"> · error</span>}
                  </div>
                  <div className="mt-1 truncate text-[13.5px] text-(--color-ink)">
                    {Object.values(r.input)[0]?.slice(0, 90) || '(no input)'}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t border-(--color-line-soft) pt-8 font-[family-name:var(--font-mono)] text-[10.5px] tracking-[0.16em] uppercase text-(--color-ink-mute)">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>Phasera · MVP · {SPEC.slug}</span>
          <a href="https://phasera.jp/#call" target="_blank" rel="noopener" className="text-(--color-blue) hover:text-(--color-ink)">
            ▸ 診断オーディット
          </a>
        </div>
      </footer>
    </div>
  )
}
