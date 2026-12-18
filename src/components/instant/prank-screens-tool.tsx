'use client'

// Prank Screens — two harmless, screen-only gags in the spirit of pranx.com:
// a fake Windows-style "Working on updates" screen and a hacker typer that
// streams fake terminal output as keys are mashed. Pure theater: nothing
// installs, nothing is sent, and closing the tab ends everything. The exits
// (Esc x3 fast, or triple-tap on the prank's "obvious" line) are printed on
// this setup page only, so the person running the gag stays in control.

import { useCallback, useEffect, useRef, useState } from 'react'

import { CircleAlert, Monitor, Play, Terminal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type PrankKind = 'update' | 'typer'

// Exit choreography: three Esc presses inside a 1.5s rolling window, or
// three taps inside an 800ms rolling window on the percentage/prompt line.
const ESC_WINDOW_MS = 1500
const TAP_WINDOW_MS = 800
const REQUIRED_COUNT = 3

// Hacker Typer script — a pre-baked transcript of harmless ops theater.
// Every host is RFC 5737 TEST-NET-1 (192.0.2.x, never routable) or a
// reserved .internal name; the commands are props, not instructions.
const TYPER_LINES: string[] = [
  'ssh -vvv deploy@192.0.2.17',
  'OpenSSH_9.6p1, OpenSSL 3.2.1 1 Feb 2024',
  'debug1: Reading configuration data /etc/ssh/ssh_config',
  'debug1: kex: algorithm curve25519-sha256',
  "debug1: Host '192.0.2.17' is known and matches the host key.",
  'debug1: Authentication succeeded (publickey).',
  'Welcome to build-sow-01 (GNU/Linux 6.7.3 x86_64)',
  '',
  'root@sow:~# ./ship --stage canary --dry-run',
  '[canary] resolving 12 targets from the service map',
  '[canary] 192.0.2.17  uptime 41d  healthy  lat 3.1ms',
  '[canary] 192.0.2.18  uptime 41d  healthy  lat 2.8ms',
  '[canary] 192.0.2.19  uptime 12d  healthy  lat 3.4ms',
  '[canary] dry run complete - 0 errors, 0 warnings',
  '',
  "root@sow:~# python3 - <<'PY'",
  'import json, urllib.request',
  '',
  'def probe(ip):',
  "    with urllib.request.urlopen(f'http://{ip}/health', timeout=2) as r:",
  "        return json.loads(r.read())['status']",
  '',
  "print([probe(f'192.0.2.{n}') for n in range(17, 20)])",
  'PY',
  "['ok', 'ok', 'ok']",
  '',
  "root@sow:~# tail -f /var/log/sow/access.log | grep -c ' 200 '",
  '1264',
  '1265',
  '1268',
  '1271',
  '1290',
  '',
  'root@sow:~# nmap -sV -p 22,80,443 192.0.2.0/28',
  'Starting Nmap 7.94 (theater mode, RFC 5737 test network)',
  'Nmap scan report for 192.0.2.1 (build-sow-01.internal)',
  'Host is up (0.00042s latency).',
  'PORT    STATE  SERVICE  VERSION',
  '22/tcp   open   ssh      OpenSSH 9.6p1',
  '80/tcp   open   http     nginx 1.25.3',
  '443/tcp  open   ssl/http nginx 1.25.3',
  'Service Info: OS: Linux; CPE: cpe:/o:linux:linux_kernel',
  '',
  "root@sow:~# for ip in 192.0.2.{1..14}; do curl -m 1 -so /dev/null -w '%{http_code} '$ip'\\n' http://$ip/; done",
  '200 192.0.2.1',
  '200 192.0.2.2',
  '200 192.0.2.3',
  '204 192.0.2.4',
  '200 192.0.2.5',
  '200 192.0.2.6',
  '200 192.0.2.7',
  '',
  'root@sow:~# git pull --rebase origin main',
  'Current branch main is up to date.',
  '',
  'root@sow:~# journalctl -u sow-agent -n 5 --no-pager',
  'Mar 12 09:14:07 build-sow-01 systemd[1]: Started sow-agent.',
  'Mar 12 09:14:37 build-sow-01 sow-agent[812]: heartbeat ok',
  'Mar 12 09:15:07 build-sow-01 sow-agent[812]: heartbeat ok',
  'Mar 12 09:15:37 build-sow-01 sow-agent[812]: heartbeat ok',
  '',
  'root@sow:~# systemctl status sow-agent --no-pager',
  'sow-agent.service - pretend agent (pure theater, sleeps all day)',
  '     Loaded: loaded (/lib/systemd/system/sow-agent.service; enabled)',
  '     Active: active (running) since Tue 09:14:07 UTC; 41 days ago',
  '     Docs: man:sow-agent(8)',
  '',
  'root@sow:~# ./rotate-keys --staging',
  'writing a fresh ed25519 keypair to /etc/sow/keys/staging',
  'old fingerprint SHA256:9dJqVt0dKyO revoked on 3 hosts',
  'new fingerprint SHA256:4tRwPq2mEoF pushed to the key server',
  '',
  'root@sow:~# df -h / | tail -1',
  '/dev/sda1        240G   118G  122G  49% /',
]

const TYPER_BUFFER = TYPER_LINES.join('\n')

export function PrankScreensTool() {
  const [active, setActive] = useState<PrankKind | null>(null)
  const [pct, setPct] = useState(0)
  // Number of characters of TYPER_BUFFER revealed so far.
  const [typedCount, setTypedCount] = useState(0)

  const overlayRef = useRef<HTMLDivElement>(null)
  const typerBodyRef = useRef<HTMLDivElement>(null)
  const updateStartRef = useRef<HTMLButtonElement>(null)
  const typerStartRef = useRef<HTMLButtonElement>(null)
  const activeRef = useRef<PrankKind | null>(null)
  // Every update-overlay timeout lands here; exit/unmount clears the list.
  const updateTimersRef = useRef<number[]>([])
  const escTimesRef = useRef<number[]>([])
  const tapTimesRef = useRef<number[]>([])
  const ownedFullscreenRef = useRef(false)
  // Timestamp of the last physical keypress while the typer is open; 0 means
  // "idle from the start", so the stream begins moving on its own.
  const lastTypeAtRef = useRef(0)
  // Mirror of pct so the timer chain never needs state during scheduling.
  const pctRef = useRef(0)

  const exitPrank = useCallback(() => {
    // Stop every tracked timer (the update chain) and the typer's idle loop.
    for (const id of updateTimersRef.current) window.clearTimeout(id)
    updateTimersRef.current = []
    escTimesRef.current = []
    tapTimesRef.current = []
    if (ownedFullscreenRef.current && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {})
    }
    ownedFullscreenRef.current = false
    const kind = activeRef.current
    activeRef.current = null
    setActive(null)
    // Reset theater state so the next run starts clean.
    pctRef.current = 0
    setPct(0)
    setTypedCount(0)
    // Hand focus back to the Start button the operator originally clicked.
    if (kind === 'update') updateStartRef.current?.focus()
    else if (kind === 'typer') typerStartRef.current?.focus()
  }, [])

  const startPrank = useCallback((kind: PrankKind) => {
    activeRef.current = kind
    escTimesRef.current = []
    tapTimesRef.current = []
    if (kind === 'update') {
      pctRef.current = 0
      setPct(0)
    } else {
      lastTypeAtRef.current = 0
    }
    setActive(kind)
  }, [])

  const onTripleTap = useCallback((e: React.PointerEvent) => {
    // Multi-touch guard: a 3-finger palm resting on the screen must not read
    // as three taps and spring the exit instantly.
    if (!e.isPrimary) return
    const now = Date.now()
    const recent = tapTimesRef.current.filter((t) => now - t < TAP_WINDOW_MS)
    recent.push(now)
    tapTimesRef.current = recent
    if (recent.length >= REQUIRED_COUNT) exitPrank()
  }, [exitPrank])

  // Scroll lock while a prank covers the page; restores the previous value.
  useEffect(() => {
    if (!active) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [active])

  // Focus the overlay (it is a tabIndex=-1 stage, not a dialog) and request
  // full screen once, right after the starting click. If the browser refuses,
  // the fixed overlay still covers the viewport, so nothing breaks.
  useEffect(() => {
    if (!active) return
    const el = overlayRef.current
    if (!el) return
    el.focus({ preventScroll: true })
    ownedFullscreenRef.current = true
    try {
      void Promise.resolve(el.requestFullscreen()).catch(() => {
        ownedFullscreenRef.current = false
      })
    } catch {
      ownedFullscreenRef.current = false
    }
  }, [active])

  // Unmount-only cleanup: navigating away mid-prank must not strand the next
  // page in full screen. Gated on the ownership ref, so a full screen the
  // user (or another surface) entered is left alone.
  useEffect(() => {
    return () => {
      if (!ownedFullscreenRef.current) return
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      ownedFullscreenRef.current = false
    }
  }, [])

  // Shared exit keys: Esc x3 within 1.5s exits; bare F re-requests full screen
  // (a no-op when already fullscreen, and never hijacks Ctrl/Cmd+F).
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const now = Date.now()
        const recent = escTimesRef.current.filter((t) => now - t < ESC_WINDOW_MS)
        recent.push(now)
        escTimesRef.current = recent
        if (recent.length >= REQUIRED_COUNT) {
          e.preventDefault()
          exitPrank()
        }
        return
      }
      if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const el = overlayRef.current
        if (!el) return
        e.preventDefault()
        void Promise.resolve(el.requestFullscreen()).catch(() => {})
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [active, exitPrank])

  // Fake Update percentage engine. The random 0-30 starting point is picked
  // after mount via a deferred probe (never during render — SSR-safe), then a
  // self-chaining timeout advances 1-7 every 2.5-9s with occasional long
  // stalls, parks at 99 for 12-20s, and settles at 100. All timers are
  // tracked and cleared on exit/unmount.
  useEffect(() => {
    if (active !== 'update') return

    const track = (id: number) => {
      updateTimersRef.current.push(id)
    }
    const step = () => {
      const p = pctRef.current
      if (p >= 100) return // done — stays
      if (p >= 99) {
        track(
          window.setTimeout(() => {
            pctRef.current = 100
            setPct(100)
          }, 12000 + Math.random() * 8000),
        )
        return
      }
      if (Math.random() < 0.15) {
        // Occasional long stall: 12-25s with no movement.
        track(window.setTimeout(step, 12000 + Math.random() * 13000))
        return
      }
      const next = Math.min(99, p + 1 + Math.floor(Math.random() * 7))
      pctRef.current = next
      setPct(next)
      track(window.setTimeout(step, 2500 + Math.random() * 6500))
    }

    const probe = window.setTimeout(() => {
      pctRef.current = Math.floor(Math.random() * 31)
      setPct(pctRef.current)
      track(window.setTimeout(step, 2500 + Math.random() * 6500))
    }, 0)
    track(probe)

    return () => {
      for (const id of updateTimersRef.current) window.clearTimeout(id)
      updateTimersRef.current = []
    }
  }, [active])

  // Hacker Typer input model: plain printable keys reveal the next 3-5 chars
  // of the pre-baked script (modifiers are left alone so browser shortcuts
  // keep working). After 1.5s without input, auto-type continues at ~30
  // chars/s (3 chars per 100ms tick).
  useEffect(() => {
    if (active !== 'typer') return

    const advance = (n: number) => {
      setTypedCount((c) => Math.min(TYPER_BUFFER.length, c + n))
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      // F is the fullscreen key (the shared exit-keys effect handles it) — it
      // must not also count as typing, or the cheat sheet's "F requests full
      // screen" line would be wrong.
      if (e.key.toLowerCase() === 'f') return
      if (e.key.length !== 1) return
      e.preventDefault()
      lastTypeAtRef.current = Date.now()
      advance(3 + Math.floor(Math.random() * 3))
    }
    document.addEventListener('keydown', onKey)

    const iv = window.setInterval(() => {
      if (Date.now() - lastTypeAtRef.current > 1500) advance(3)
    }, 100)

    return () => {
      document.removeEventListener('keydown', onKey)
      window.clearInterval(iv)
    }
  }, [active])

  // Keep the terminal pinned to the bottom as text streams in (DOM write only).
  useEffect(() => {
    const el = typerBodyRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [typedCount])

  return (
    <div className="space-y-4">
      {/* The honest channel: screen readers always hear the truth; visually
          nothing spoils the gag. The overlays take focus, so they are not
          aria-hidden — they carry honest labels instead, and only the inner
          decoration stays hidden. */}
      <p role="status" className="sr-only">
        {active
          ? 'A harmless prank screen is currently covering the page. Nothing is installing and nothing is being sent. To leave it: press Escape three times within about one and a half seconds, or triple-tap the percentage number on the update screen or the command line on the hacker typer.'
          : 'Prank Screens offers two harmless fake screens: a fake update screen and a hacker typer. Nothing installs and nothing is sent. The exit instructions are printed on this page.'}
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted" aria-hidden="true">
              <Monitor className="size-5 text-muted-foreground" />
            </span>
            <h3 className="text-base font-semibold">Fake Update Screen</h3>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            A convincing blue “Working on updates” screen that crawls upward, stalls at the worst moments, parks at 99%
            and finally finishes. It only ever changes pixels on your screen.
          </p>
          <Button ref={updateStartRef} type="button" className="mt-4 h-11 w-full sm:w-auto" onClick={() => startPrank('update')}>
            <Play className="size-4" aria-hidden="true" /> Start the update prank
          </Button>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted" aria-hidden="true">
              <Terminal className="size-5 text-muted-foreground" />
            </span>
            <h3 className="text-base font-semibold">Hacker Typer</h3>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            A black terminal that “types” urgent-looking output as fast as keys are mashed, and it keeps going on its own
            during pauses. Every address in the script is a reserved example IP.
          </p>
          <Button ref={typerStartRef} type="button" className="mt-4 h-11 w-full sm:w-auto" onClick={() => startPrank('typer')}>
            <Play className="size-4" aria-hidden="true" /> Start the typer prank
          </Button>
        </div>
      </div>

      {/* Distinct styling on purpose: this card is the operator's cheat sheet,
          and the only place the exits are printed. */}
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15" aria-hidden="true">
            <CircleAlert className="size-5 text-amber-600 dark:text-amber-400" />
          </span>
          <h3 className="text-base font-semibold">How to get out</h3>
        </div>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
          <li>
            Keyboard: press <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-xs">Esc</kbd> three
            times within about 1.5 seconds.
          </li>
          <li>
            Touch screens: triple-tap the percentage number (update) or the prompt line (typer).
          </li>
          <li>
            <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-xs">F</kbd> requests full screen (one
            press is enough for the full illusion).
          </li>
          <li>This hint is printed only on this page. Memorize it before you hand the laptop over.</li>
        </ul>
      </div>

      <PrivacyStrip detail="Pure theater. Nothing installs, nothing is sent, and closing the tab ends everything." />

      {active === 'update' && (
        <div
          ref={overlayRef}
          tabIndex={-1}
          aria-label="Fake update screen: a harmless prank. Press Escape three times to exit."
          className="fixed inset-0 z-50 select-none bg-spoof-win-blue text-white outline-none"
        >
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div
              className="mb-10 size-14 animate-spin rounded-full border-4 border-white/25 border-t-white"
              aria-hidden="true"
            />
            <p className="text-2xl font-semibold sm:text-3xl">
              {pct < 100 ? 'Working on updates ' : ''}
              {/* The percentage number is the touch exit: triple-tap it. */}
              <span
                onPointerDown={onTripleTap}
                className="-mx-1 inline-block cursor-default px-2 align-baseline text-5xl tabular-nums sm:text-6xl"
              >
                {pct}
              </span>
              % complete
            </p>
            <p className="mt-6 text-lg text-white/90">
              {pct < 100 ? 'Don’t turn off your computer or plug it out' : 'Almost there'}
            </p>
            <p className="absolute inset-x-0 bottom-8 px-6 text-sm text-white/70">
              Your computer will restart several times. This might take a while.
            </p>
          </div>
        </div>
      )}

      {active === 'typer' && (
        <div
          ref={overlayRef}
          tabIndex={-1}
          aria-label="Fake terminal: a harmless prank. Press Escape three times to exit."
          className="fixed inset-0 z-50 select-none bg-black text-spoof-terminal-green outline-none"
        >
          <style>{'@keyframes prank-cursor-blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }'}</style>
          {/* Fake window chrome */}
          <div className="flex h-9 items-center gap-2 border-b border-white/10 bg-spoof-shell px-3">
            <span className="size-3 rounded-full bg-spoof-light-red" aria-hidden="true" />
            <span className="size-3 rounded-full bg-spoof-light-yellow" aria-hidden="true" />
            <span className="size-3 rounded-full bg-spoof-light-green" aria-hidden="true" />
            <span className="ml-3 truncate font-mono text-xs text-white/55">root@sow: bash, 80×24</span>
          </div>
          {/* Terminal body; overflow stays hidden while scrollTop is driven
              programmatically, so no scrollbar ever gives the trick away.
              The prompt line is the touch exit: triple-tap it. */}
          <div
            ref={typerBodyRef}
            className="h-[calc(100%_-_2.25rem)] overflow-hidden whitespace-pre-wrap break-words px-4 py-3 font-mono text-sm leading-relaxed sm:text-base"
          >
            <p onPointerDown={onTripleTap} className="min-h-full cursor-text">
              {'root@sow:~# '}
              {TYPER_BUFFER.slice(0, typedCount)}
              <span
                aria-hidden="true"
                className="ml-0.5 inline-block h-[1.1em] w-[0.62em] translate-y-[0.18em] bg-spoof-terminal-green"
                style={{ animation: 'prank-cursor-blink 1.06s steps(1, end) infinite' }}
              />
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
