'use client'

// Laundry Symbols Decoder: the care tag is a pictogram standard, so the
// decode is a tap-to-build row — symbols join in tap order, the panel prints
// each meaning beside the numbers the standard publishes (40 °C tubs,
// 110/150/200 °C iron dots, low-and-normal tumble dots, the P/F/W solvent
// circles), and the honesty sits on the page: the glyphs are drawn here as
// recognisable approximations, and the garment's own tag wins. A static
// table and a decode list in this tab: no library, no network, no storage.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type Family = 'wash' | 'bleach' | 'tumble' | 'dry' | 'iron' | 'pro'

interface CareSymbol {
  id: string
  family: Family
  name: string
  meaning: string
  note?: string
}

const FAMILY_LABEL: Record<Family, string> = {
  wash: 'Washing — the tub',
  bleach: 'Bleaching — the triangle',
  tumble: 'Tumble drying — the square with the circle',
  dry: 'Natural drying — the square',
  iron: 'Ironing — the iron',
  pro: 'Professional care — the circle',
}

const CATALOG: CareSymbol[] = [
  { id: 'wash-30', family: 'wash', name: 'Wash 30', meaning: 'Machine wash at a maximum of 30 °C.' },
  { id: 'wash-40', family: 'wash', name: 'Wash 40', meaning: 'Machine wash at a maximum of 40 °C.' },
  { id: 'wash-60', family: 'wash', name: 'Wash 60', meaning: 'Machine wash at a maximum of 60 °C — the hot wash that also kills dust mites.' },
  { id: 'wash-95', family: 'wash', name: 'Wash 95', meaning: 'Machine wash at a maximum of 95 °C — a boil wash; rare, and hard on most fabrics.' },
  { id: 'wash-gentle', family: 'wash', name: 'Wash gentle', meaning: 'Reduced treatment: wash on a gentle cycle — the bar under the tub names the cycle, not the temperature.' },
  { id: 'wash-hand', family: 'wash', name: 'Hand wash', meaning: 'Hand wash only — a tub with a hand, and the machine sits this one out.' },
  { id: 'wash-not', family: 'wash', name: 'Do not wash', meaning: 'Do not wash — the crossed tub; anything beyond this line belongs to the professional-care symbols.' },
  { id: 'bleach-any', family: 'bleach', name: 'Bleach allowed', meaning: 'Any bleach permitted — the empty triangle.' },
  { id: 'bleach-cl', family: 'bleach', name: 'Non-chlorine only', meaning: 'Only oxygen / non-chlorine bleach — the triangle with CL; chlorine is out.', note: 'CL names the chlorine it forbids.' },
  { id: 'bleach-not', family: 'bleach', name: 'Do not bleach', meaning: 'No bleach of any kind — the crossed triangle.' },
  { id: 'tumble-low', family: 'tumble', name: 'Tumble dry low', meaning: 'Tumble dry at low heat — one dot in the circle.' },
  { id: 'tumble-normal', family: 'tumble', name: 'Tumble dry normal', meaning: 'Tumble dry at normal heat — two dots in the circle.' },
  { id: 'tumble-not', family: 'tumble', name: 'Do not tumble dry', meaning: 'No tumble dryer — the crossed square-and-circle; dry it naturally.' },
  { id: 'dry-line', family: 'dry', name: 'Line dry', meaning: 'Line dry — the square with one vertical line.' },
  { id: 'dry-drip', family: 'dry', name: 'Drip dry', meaning: 'Drip dry — the square with hanging lines; leave it wet and vertical.' },
  { id: 'dry-flat', family: 'dry', name: 'Dry flat', meaning: 'Dry flat — the square with one horizontal line; gravity is the enemy (knits stretch).' },
  { id: 'iron-low', family: 'iron', name: 'Iron low', meaning: 'Iron at a low temperature — one dot, about 110 °C; synthetics live here.' },
  { id: 'iron-medium', family: 'iron', name: 'Iron medium', meaning: 'Iron at a medium temperature — two dots, about 150 °C; wool and blends.' },
  { id: 'iron-hot', family: 'iron', name: 'Iron hot', meaning: 'Iron at a high temperature — three dots, about 200 °C; cotton and linen.' },
  { id: 'iron-not', family: 'iron', name: 'Do not iron', meaning: 'Do not iron — the crossed iron, and no steam either.' },
  { id: 'pro-p', family: 'pro', name: 'Dry clean (P)', meaning: 'Professional dry clean in perchloroethylene-family solvents — the P circle.', note: 'The letter names the solvent family, not a brand.' },
  { id: 'pro-f', family: 'pro', name: 'Dry clean gentle (F)', meaning: 'Professional gentle dry clean in hydrocarbon solvents — the F circle.' },
  { id: 'pro-w', family: 'pro', name: 'Professional wet clean', meaning: 'Professional wet cleaning — the W circle; water, but by a machine that knows what it is doing.' },
  { id: 'pro-not', family: 'pro', name: 'Do not dry clean', meaning: 'Do not dry clean — the crossed circle.' },
]

const SAMPLE = ['wash-40', 'bleach-not', 'tumble-low', 'iron-medium', 'pro-not']

const byId = new Map(CATALOG.map((s) => [s.id, s]))

function Glyph({ sym, size = 40 }: { sym: CareSymbol; size?: number }) {
  const cross = sym.id.endsWith('-not') && sym.family !== 'bleach' && sym.family !== 'wash'
  const washNot = sym.family === 'wash' && sym.id === 'wash-not'
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" className="shrink-0">
      <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {sym.family === 'wash' && (
          <>
            <path d="M8 13 L11 30 Q11.4 32 13.4 32 H26.6 Q28.6 32 29 30 L32 13" />
            <path d="M6 13 Q9 11 12 13 T18 13 T24 13 T30 13 T34 13" />
            {sym.id === 'wash-30' || sym.id === 'wash-40' || sym.id === 'wash-60' || sym.id === 'wash-95' ? (
              <text x="20" y="26" textAnchor="middle" fontSize="10" fontWeight="700" fill="currentColor" stroke="none">
                {sym.id.slice(5)}
              </text>
            ) : null}
            {sym.id === 'wash-gentle' && <path d="M10 35 H30" />}
            {sym.id === 'wash-hand' && (
              <>
                <path d="M16 16 v-6 a1.6 1.6 0 0 1 3.2 0 v4" />
                <path d="M19.2 14 v-6 a1.6 1.6 0 0 1 3.2 0 v5" />
                <path d="M22.4 13.5 v-5 a1.6 1.6 0 0 1 3.2 0 v8.5" />
                <path d="M25.6 17 v-3 a1.6 1.6 0 0 1 3.2 0 v8" />
                <path d="M16 10 Q14.6 12 15.4 15" />
              </>
            )}
          </>
        )}
        {sym.family === 'bleach' && (
          <>
            <path d="M20 5 L35 31 H5 Z" />
            {sym.id === 'bleach-cl' && (
              <>
                <path d="M12 20 L17 26" />
                <path d="M23 14 L28 20" />
              </>
            )}
          </>
        )}
        {sym.family === 'tumble' && (
          <>
            <rect x="5" y="5" width="30" height="30" />
            <circle cx="20" cy="20" r="9.5" />
            {sym.id === 'tumble-low' && <circle cx="20" cy="20" r="2.4" fill="currentColor" stroke="none" />}
            {sym.id === 'tumble-normal' && (
              <>
                <circle cx="15.8" cy="20" r="2.4" fill="currentColor" stroke="none" />
                <circle cx="24.2" cy="20" r="2.4" fill="currentColor" stroke="none" />
              </>
            )}
          </>
        )}
        {sym.family === 'dry' && (
          <>
            <rect x="5" y="5" width="30" height="30" />
            {sym.id === 'dry-line' && <path d="M20 8 V32" />}
            {sym.id === 'dry-drip' && (
              <>
                <path d="M14 8 V32" />
                <path d="M20 8 V32" />
                <path d="M26 8 V32" />
              </>
            )}
            {sym.id === 'dry-flat' && <path d="M8 20 H32" />}
          </>
        )}
        {sym.family === 'iron' && (
          <>
            <path d="M9 25 H34" />
            <path d="M9 25 V21 Q9 12 18 12 H30 Q34 12 34 16 V25" />
          </>
        )}
        {sym.family === 'pro' && <circle cx="20" cy="20" r="13" />}
        {(cross || washNot) && (
          <>
            <path d="M4 4 L36 36" />
            <path d="M36 4 L4 36" />
          </>
        )}
      </g>
      {(sym.id === 'bleach-cl' || sym.id === 'pro-p' || sym.id === 'pro-f' || sym.id === 'pro-w') && (
        <text x="20" y={sym.family === 'bleach' ? 25 : 24.5} textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor">
          {sym.id === 'bleach-cl' ? 'CL' : sym.id.slice(4, 5).toUpperCase()}
        </text>
      )}
      {sym.family === 'iron' && !cross && sym.id !== 'iron-not' && (
        <g fill="currentColor">
          {sym.id === 'iron-low' && <circle cx="20" cy="32" r="2.2" />}
          {sym.id === 'iron-medium' && (
            <>
              <circle cx="15" cy="32" r="2.2" />
              <circle cx="25" cy="32" r="2.2" />
            </>
          )}
          {sym.id === 'iron-hot' && (
            <>
              <circle cx="11.5" cy="32" r="2.2" />
              <circle cx="20" cy="32" r="2.2" />
              <circle cx="28.5" cy="32" r="2.2" />
            </>
          )}
        </g>
      )}
    </svg>
  )
}

export function CareLabelTool() {
  const [label, setLabel] = useState<string[]>([])
  const [capped, setCapped] = useState(false)

  const decoded = useMemo(() => label.map((id) => byId.get(id)).filter((s): s is CareSymbol => s !== undefined), [label])

  const copyText = useMemo(
    () => decoded.map((s) => s.name + ' — ' + s.meaning).join('\n'),
    [decoded],
  )

  function tap(id: string) {
    setCapped(false)
    setLabel((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id)
      if (cur.length >= 8) {
        setCapped(true)
        return cur
      }
      return [...cur, id]
    })
  }

  const grouped: Family[] = ['wash', 'bleach', 'tumble', 'dry', 'iron', 'pro']

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setLabel(SAMPLE)
            setCapped(false)
          }}
        >
          Fill a sample label
        </Button>
        {label.length > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setLabel([])}>
            Clear the label
          </Button>
        )}
      </div>

      <div className="space-y-3" data-testid="care-palette">
        {grouped.map((family) => (
          <div key={family}>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">{FAMILY_LABEL[family]}</p>
            <div className="flex flex-wrap gap-1.5">
              {CATALOG.filter((s) => s.family === family).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => tap(s.id)}
                  aria-pressed={label.includes(s.id)}
                  title={s.name}
                  className={`rounded-lg border p-1.5 transition-colors ${
                    label.includes(s.id) ? 'border-primary bg-primary/10 text-primary' : 'bg-card text-foreground/80 hover:bg-muted/60'
                  }`}
                >
                  <Glyph sym={s} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-card p-4" data-testid="care-label-strip">
        <p className="text-xs font-medium text-muted-foreground">The label, in tap order — tap a chip to take it off</p>
        {label.length === 0 && <p className="mt-2 text-sm text-muted-foreground">tap the pictograms off the tag and the label builds here</p>}
        {label.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {decoded.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => tap(s.id)}
                className="flex items-center gap-1.5 rounded-lg border bg-background px-2 py-1 text-sm hover:bg-muted/60"
                title="Remove from the label"
              >
                <span className="text-xs tabular-nums text-muted-foreground">{i + 1}</span>
                <Glyph sym={s} size={22} />
                <span className="text-xs">{s.name}</span>
              </button>
            ))}
          </div>
        )}
        {capped && (
          <p className="mt-2 text-xs text-amber-600" aria-live="polite">
            eight symbols is the strip&apos;s cap — a real tag rarely carries more
          </p>
        )}
      </div>

      {decoded.length > 0 && (
        <div className="rounded-xl border bg-card p-4" data-testid="care-decode">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">The decode</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => navigator.clipboard?.writeText(copyText)}
            >
              Copy the decoded label
            </Button>
          </div>
          <ul className="mt-2 space-y-2 text-sm">
            {decoded.map((s, i) => (
              <li key={s.id} className="flex items-start gap-3 border-t pt-2 first:border-t-0 first:pt-0">
                <span className="mt-0.5 shrink-0 text-xs tabular-nums text-muted-foreground">{i + 1}.</span>
                <Glyph sym={s} size={26} />
                <span>
                  <span className="font-medium">{s.name}</span>
                  <span className="text-muted-foreground"> — {s.meaning}</span>
                  {s.note && <span className="block text-xs text-muted-foreground">{s.note}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honesty of the job, on the page: the pictograms here are drawn in this tab as recognisable approximations of the
        ISO care symbols, the numbers and dots are the standard&apos;s own conventions (a 40 tub is 40 °C, three iron dots
        about 200 °C), and the garment&apos;s own tag wins over any decoder — manufacturers vary, and a torn label is
        exactly what the copy button is for.
      </p>

      <PrivacyStrip detail="Runs entirely on this device: a static symbol table and a decode list, computed on tap with no library and no network code. Nothing is stored — no localStorage key exists, so reload clears the label." />
    </div>
  )
}
