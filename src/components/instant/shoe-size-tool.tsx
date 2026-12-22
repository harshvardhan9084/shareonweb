'use client'

// Shoe Size Converter: a lookup chart, not a formula — sizes are a convention,
// so the honest move is printing the whole chart and naming the rule for
// between-sizes (round up). Foot length in centimetres is the measure that
// travels best between brands; India follows UK numbering; brands vary by up
// to half a size and their own tables win. No network, no storage.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

interface Row {
  us: number
  uk: number
  eu: number
  cm: number
}

// One common adult chart, printed in full — the page is the chart, so the
// convention it uses is visible rather than hidden behind a converter.
const MEN: Row[] = [
  { us: 6, uk: 5, eu: 39, cm: 24.0 },
  { us: 6.5, uk: 5.5, eu: 39.5, cm: 24.5 },
  { us: 7, uk: 6, eu: 40, cm: 25.0 },
  { us: 7.5, uk: 6.5, eu: 40.5, cm: 25.4 },
  { us: 8, uk: 7, eu: 41, cm: 25.7 },
  { us: 8.5, uk: 7.5, eu: 42, cm: 26.2 },
  { us: 9, uk: 8, eu: 43, cm: 26.7 },
  { us: 9.5, uk: 8.5, eu: 43.5, cm: 27.1 },
  { us: 10, uk: 9, eu: 44, cm: 27.5 },
  { us: 10.5, uk: 9.5, eu: 44.5, cm: 28.0 },
  { us: 11, uk: 10, eu: 45, cm: 28.4 },
  { us: 11.5, uk: 10.5, eu: 46, cm: 28.9 },
  { us: 12, uk: 11, eu: 46.5, cm: 29.3 },
  { us: 13, uk: 12, eu: 48, cm: 30.2 },
]

const WOMEN: Row[] = [
  { us: 5, uk: 3, eu: 36, cm: 22.2 },
  { us: 5.5, uk: 3.5, eu: 36.5, cm: 22.6 },
  { us: 6, uk: 4, eu: 37, cm: 23.0 },
  { us: 6.5, uk: 4.5, eu: 37.5, cm: 23.5 },
  { us: 7, uk: 5, eu: 38, cm: 23.9 },
  { us: 7.5, uk: 5.5, eu: 38.5, cm: 24.3 },
  { us: 8, uk: 6, eu: 39, cm: 24.8 },
  { us: 8.5, uk: 6.5, eu: 39.5, cm: 25.2 },
  { us: 9, uk: 7, eu: 40, cm: 25.7 },
  { us: 9.5, uk: 7.5, eu: 40.5, cm: 26.1 },
  { us: 10, uk: 8, eu: 41, cm: 26.5 },
  { us: 11, uk: 9, eu: 42, cm: 27.4 },
]

type Chart = 'men' | 'women'
type Region = 'us' | 'uk' | 'eu'

const REGION_LABEL: Record<Region, string> = { us: 'US', uk: 'UK (India uses this)', eu: 'EU' }

function sizeLabel(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

export function ShoeSizeTool() {
  const [chart, setChart] = useState<Chart>('men')
  const [region, setRegion] = useState<Region>('us')
  const [size, setSize] = useState('')
  const [cm, setCm] = useState('')
  const [matchCm, setMatchCm] = useState<number | null>(null)

  const rows = chart === 'men' ? MEN : WOMEN

  const pickedSize = Number.parseFloat(size)
  const pickedRow = useMemo(() => {
    if (!Number.isFinite(pickedSize)) return null
    return rows.find((r) => r[region] === pickedSize) ?? null
  }, [pickedSize, region, rows])

  const nearest = useMemo(() => {
    if (matchCm === null) return null
    // The nearest row(s): an exact hit names itself; a length between rows
    // shows both and applies the fitters' rule — round up.
    let lower: Row | null = null
    let upper: Row | null = null
    for (const r of rows) {
      if (r.cm <= matchCm) lower = r
      if (!upper && r.cm >= matchCm) upper = r
    }
    return { lower, upper, exact: lower !== null && lower.cm === matchCm }
  }, [matchCm, rows])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={chart === 'men' ? 'default' : 'outline'} size="sm" aria-pressed={chart === 'men'} onClick={() => setChart('men')}>
          Men
        </Button>
        <Button type="button" variant={chart === 'women' ? 'default' : 'outline'} size="sm" aria-pressed={chart === 'women'} onClick={() => setChart('women')}>
          Women
        </Button>
      </div>

      <div className="rounded-xl border bg-card p-4" data-testid="shoe-table">
        <p className="text-xs font-medium text-muted-foreground">
          The {chart === 'men' ? 'men\u2019s' : 'women\u2019s'} chart — a lookup table, printed in full
        </p>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">US, UK, EU and foot length side by side</caption>
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th scope="col" className="pb-1 pr-3 font-medium">US</th>
                <th scope="col" className="pb-1 pr-3 font-medium">UK (India uses this)</th>
                <th scope="col" className="pb-1 pr-3 font-medium">EU</th>
                <th scope="col" className="pb-1 font-medium">Foot length (cm)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const active = pickedRow !== null && pickedRow.us === r.us
                const isNearest = nearest !== null && ((nearest.lower !== null && nearest.lower.us === r.us) || (nearest.upper !== null && nearest.upper.us === r.us))
                const highlight = active || isNearest
                return (
                  <tr key={r.us} className={`border-t ${highlight ? 'bg-primary/10 font-medium' : ''}`}>
                    <td className="py-1.5 pr-3 tabular-nums">{sizeLabel(r.us)}</td>
                    <td className="py-1.5 pr-3 tabular-nums">{sizeLabel(r.uk)}</td>
                    <td className="py-1.5 pr-3 tabular-nums">{sizeLabel(r.eu)}</td>
                    <td className="py-1.5 tabular-nums">{r.cm.toFixed(1)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="shoe-size">Pick a size</Label>
          <div className="flex gap-2">
            <select
              id="shoe-size"
              value={region}
              onChange={(e) => setRegion(e.target.value as Region)}
              className="h-9 rounded-md border bg-background px-2 text-sm"
              aria-label="Region"
            >
              {(Object.keys(REGION_LABEL) as Region[]).map((r) => (
                <option key={r} value={r}>
                  {REGION_LABEL[r]}
                </option>
              ))}
            </select>
            <Input
              id="shoe-size-value"
              inputMode="decimal"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              placeholder={region === 'eu' ? '43' : '9'}
              className="w-28"
            />
          </div>
          {pickedRow && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {REGION_LABEL[region]} {sizeLabel(pickedRow[region])} is UK {sizeLabel(pickedRow.uk)}, EU {sizeLabel(pickedRow.eu)}, about {pickedRow.cm.toFixed(1)} cm of foot
            </p>
          )}
          {size.trim() !== '' && !pickedRow && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              that size is not on this chart — read it off the table above
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="shoe-cm">Or from a foot length (cm, heel to longest toe, standing)</Label>
          <div className="flex gap-2">
            <Input id="shoe-cm" inputMode="decimal" value={cm} onChange={(e) => setCm(e.target.value)} placeholder="27" className="w-28" />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const v = Number.parseFloat(cm)
                setMatchCm(Number.isFinite(v) ? v : null)
                setSize('')
              }}
            >
              Find the rows
            </Button>
          </div>
          {nearest && (
            <div className="text-sm text-muted-foreground" aria-live="polite" data-testid="shoe-match">
              {nearest.exact && nearest.lower && (
                <p>
                  {nearest.lower.cm.toFixed(1)} cm lands on the row above: US {sizeLabel(nearest.lower.us)}, UK {sizeLabel(nearest.lower.uk)}, EU {sizeLabel(nearest.lower.eu)}
                </p>
              )}
              {!nearest.exact && nearest.lower && nearest.upper && (
                <p>
                  between the US {sizeLabel(nearest.lower.us)} ({nearest.lower.cm.toFixed(1)} cm) and US {sizeLabel(nearest.upper.us)} ({nearest.upper.cm.toFixed(1)} cm) rows — the chart&apos;s own rule is the fitters&apos; one: round up
                </p>
              )}
              {nearest.lower === null && nearest.upper && (
                <p>
                  shorter than the smallest row here (US {sizeLabel(nearest.upper.us)}, {nearest.upper.cm.toFixed(1)} cm) — this adult chart starts where it starts
                </p>
              )}
              {nearest.lower !== null && nearest.upper === null && (
                <p>
                  longer than the largest row here (US {sizeLabel(nearest.lower.us)}, {nearest.lower.cm.toFixed(1)} cm) — this adult chart ends where it ends
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honesty of the job, on the page: shoe sizes are a convention, not a unit, so there is no exact factor and this
        page is a lookup table with the chart printed above. Brands vary by up to half a size around any chart, kids&apos;
        charts are their own machinery, and a specific brand&apos;s own table wins over any generic one — this page gets you
        the right neighborhood; the brand&apos;s ruler confirms the address.
      </p>

      <PrivacyStrip detail="The chart is static data in the page and the match is a nearest-row comparison computed in this tab — no library, no network code, and your measurements go nowhere. Nothing is stored — no localStorage key exists, so reload clears the length you typed and the row you picked." />
    </div>
  )
}
