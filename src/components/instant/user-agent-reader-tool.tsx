'use client'

// User Agent Reader: a heuristic read of a self-reported claim. The parser
// walks the tokens in the order browsers actually emit them — Chromium
// descendants (Edg, OPR, SamsungBrowser) before Chrome, because they carry the
// Chrome token too — and the caveats ship with the result rather than in a
// footnote: UA strings are trivially spoofed, modern Chrome freezes minor
// versions by design, and client hints are the modern channel. No network, no
// storage; the "read this browser's own" button reads navigator.userAgent
// locally, on click only, so SSR and hydration agree.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton } from '@/components/instant/instant-kit'

const SAMPLE =
  'Mozilla/5.0 (Linux; Android 6.0.1; SM-G935F Build/MMB29K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/74.0.3729.186 Mobile Safari/537.36'

interface Claims {
  browser: string
  engine: string
  os: string
  device: string
}

function versionAfter(ua: string, token: string): string | null {
  const i = ua.indexOf(token)
  if (i === -1) return null
  const rest = ua.slice(i + token.length)
  const m = rest.match(/^[0-9]+(?:[._][0-9]+)*/)
  return m ? m[0].replace(/_/g, '.') : null
}

function parseBrowser(ua: string): { browser: string; engine: string } {
  const edg = versionAfter(ua, 'Edg/')
  if (edg) return { browser: `Microsoft Edge ${edg}`, engine: 'Blink' }
  const opr = versionAfter(ua, 'OPR/')
  if (opr) return { browser: `Opera ${opr}`, engine: 'Blink' }
  const samsung = versionAfter(ua, 'SamsungBrowser/')
  if (samsung) return { browser: `Samsung Internet ${samsung}`, engine: 'Blink' }
  const firefox = versionAfter(ua, 'Firefox/')
  if (firefox) return { browser: `Firefox ${firefox}`, engine: 'Gecko' }
  const fxiOS = versionAfter(ua, 'FxiOS/')
  if (fxiOS) return { browser: `Firefox for iOS ${fxiOS}`, engine: 'WebKit (browser claims, engine rules differ per platform)' }
  const criOS = versionAfter(ua, 'CriOS/')
  if (criOS) return { browser: `Chrome for iOS ${criOS}`, engine: 'WebKit (browser claims, engine rules differ per platform)' }
  if (/MSIE\s|Trident\//.test(ua)) {
    const rv = versionAfter(ua, 'rv:')
    return { browser: `Internet Explorer${rv ? ` ${rv}` : ''}`, engine: 'Trident' }
  }
  const chrome = versionAfter(ua, 'Chrome/')
  if (chrome) return { browser: `Chrome ${chrome}`, engine: 'Blink' }
  const safari = versionAfter(ua, 'Version/')
  if (safari && ua.includes('Safari')) return { browser: `Safari ${safari}`, engine: 'WebKit' }
  if (ua.includes('AppleWebKit')) {
    return { browser: 'a WebKit-based browser the string does not name', engine: 'WebKit' }
  }
  return { browser: 'not named in the string', engine: 'not named in the string' }
}

function parseOS(ua: string): string {
  if (ua.includes('Windows NT 10.0')) return 'Windows 10 or 11 — the string genuinely cannot tell them apart'
  if (ua.includes('Windows NT 6.3')) return 'Windows 8.1'
  if (ua.includes('Windows NT 6.2')) return 'Windows 8'
  if (ua.includes('Windows NT 6.1')) return 'Windows 7'
  if (ua.includes('Windows NT 6.0')) return 'Windows Vista'
  if (ua.includes('Windows NT 5.')) return 'Windows XP'
  const mac = versionAfter(ua, 'Mac OS X ')
  if (ua.includes('Mac OS X')) return mac ? `macOS (reported as Mac OS X ${mac})` : 'macOS (build not stated)'
  const iphone = versionAfter(ua, 'iPhone OS ')
  if (ua.includes('iPhone OS')) return iphone ? `iOS ${iphone}` : 'iOS (version not stated)'
  const cpuOS = versionAfter(ua, 'CPU OS ')
  if (ua.includes('iPad')) return cpuOS ? `iPadOS (reported as CPU OS ${cpuOS})` : 'iPadOS'
  const android = versionAfter(ua, 'Android ')
  if (android) return `Android ${android}`
  if (ua.includes('CrOS')) return 'ChromeOS'
  if (ua.includes('Linux')) return 'Linux'
  if (ua.includes('Windows')) return 'Windows (the NT version token the string needs is missing)'
  return 'not named in the string'
}

function parseDevice(ua: string): string {
  if (/iPad|Tablet/.test(ua)) return 'Tablet (the string claims tablet tokens)'
  if (/Mobi|iPod|iPhone/.test(ua)) return 'Mobile (the Mobi/iPhone token is the claim)'
  if (ua.includes('Android')) return 'Mobile or tablet — Android omits Mobi on many tablets, and the string cannot settle it'
  if (/TV|SmartTV|GoogleTV/.test(ua)) return 'TV'
  return 'Desktop (no mobile token — which is itself a claim, not a fact)'
}

function unknownTokens(ua: string, used: string[]): string[] {
  const found = ua.match(/[A-Za-z0-9._\-+]+\/[A-Za-z0-9._\-]+/g) ?? []
  const seen = new Set<string>()
  const out: string[] = []
  for (const t of found) {
    if (t === 'KHTML/like' || t === 'like/Gecko') continue
    const consumed = used.some((u) => t.startsWith(u))
    if (!consumed && !seen.has(t)) {
      seen.add(t)
      out.push(t)
    }
  }
  return out
}

export function UserAgentReaderTool() {
  const [text, setText] = useState('')

  const parsed = useMemo(() => {
    const ua = text.trim()
    if (ua === '') return null
    const { browser, engine } = parseBrowser(ua)
    const os = parseOS(ua)
    const device = parseDevice(ua)
    const unknown = unknownTokens(ua, ['Edg/', 'OPR/', 'SamsungBrowser/', 'Firefox/', 'FxiOS/', 'CriOS/', 'Trident/', 'MSIE ', 'Chrome/', 'Version/', 'AppleWebKit/', 'Gecko/', 'Android ', 'Mac OS X ', 'iPhone OS ', 'CPU OS ', 'Windows NT '])
    return { browser, engine, os, device, unknown }
  }, [text])

  const rows: Array<[string, string]> = parsed
    ? [
        ['Browser', parsed.browser],
        ['Engine', parsed.engine],
        ['Operating system', parsed.os],
        ['Device class', parsed.device],
      ]
    : []

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            if (typeof window !== 'undefined') setText(window.navigator.userAgent)
          }}
        >
          Read this browser&apos;s own string
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setText(SAMPLE)}>
          Fill a messy sample
        </Button>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="ua-input" className="text-sm font-medium">
          The user-agent string to read
        </label>
        <Textarea
          id="ua-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
          rows={3}
          className="min-h-20 font-mono text-xs"
        />
        <PasteButton target="ua-input" onPaste={(v) => setText(v)} />
      </div>

      {parsed && (
        <div className="space-y-3" aria-live="polite">
          <div className="rounded-xl border bg-card p-4" data-testid="ua-claims">
            <p className="text-xs font-medium text-muted-foreground">What the string claims — one row per claim</p>
            <dl className="mt-2 space-y-1.5 text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="flex flex-col gap-0.5 border-t pt-1.5 first:border-t-0 first:pt-0 sm:flex-row sm:items-baseline sm:gap-3">
                  <dt className="w-36 shrink-0 text-xs font-medium text-muted-foreground">{k}</dt>
                  <dd className="tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {parsed.unknown.length > 0 && (
            <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground" data-testid="ua-unknown">
              tokens the parser did not use, reported rather than swallowed: {parsed.unknown.join(', ')}
            </p>
          )}
        </div>
      )}

      {text.trim() !== '' && !parsed && (
        <p className="rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground" aria-live="polite">
          the paste carries no readable tokens — an empty or whitespace-only string reads as unknown, not guessed
        </p>
      )}

      {text.trim() === '' && (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground" aria-live="polite">
          paste a user-agent string from a log, an error report or a support ticket — or press the button and this browser&apos;s
          own string fills the panel
        </p>
      )}

      <div className="rounded-xl border border-primary/40 bg-primary/5 p-4">
        <p className="text-xs font-medium text-foreground/80">The caveats, on the page instead of in a footnote</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted-foreground">
          <li>A user-agent string is a self-reported claim — spoofed with one line of code, and some privacy tools spoof it on purpose.</li>
          <li>Modern Chrome freezes most minor version tokens, so the numbers are coarse by design; the string cannot say &ldquo;120.0.6099.224&rdquo; any more.</li>
          <li>The modern replacement is client hints — they carry truth but need server cooperation, which a static read like this one cannot have.</li>
          <li>Everything here is a heuristic read of a convention, never ground truth: use it to understand a log, not to fingerprint a person.</li>
        </ul>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        Privacy: the paste is parsed as text per keystroke in this tab — no library, no network code, nothing leaves the page.
        The read-your-browser button reads navigator.userAgent locally, on click, and sends it nowhere. Nothing is stored — no
        localStorage key exists, so reload clears the paste.
      </p>
    </div>
  )
}
