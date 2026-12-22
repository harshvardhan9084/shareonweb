'use client'

// Chmod Calculator: three permission bits per class, shown twice. The
// checkboxes and the octal digits are the same state rendered both ways, so
// they can never disagree — editing either updates the other. Beside the octal
// sit the parts calculators usually skip: the 4+2+1 numeric breakdown per
// class, the symbolic string (with s/S and t/T rendered exactly, overlays on
// the execute position), the ready-to-paste command in octal and symbolic
// forms, and the special bits as an honest fourth digit with their meanings
// stated. 777 carries its own warning on the button. This page computes
// permission bits; umask, ACLs and Windows filesystems are different machinery
// it does not pretend to model. No storage.
import { useState } from 'react'
import { Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

interface Triad {
  r: boolean
  w: boolean
  x: boolean
}
interface Special {
  suid: boolean
  sgid: boolean
  sticky: boolean
}

const FALSE_TRIAD: Triad = { r: false, w: false, x: false }
const DEFAULTS = {
  owner: { r: true, w: true, x: true } as Triad,
  group: { r: true, w: false, x: true } as Triad,
  other: { r: true, w: false, x: true } as Triad,
  special: { suid: false, sgid: false, sticky: false } as Special,
  file: 'file',
}

const PRESETS: { octal: string; warn?: boolean }[] = [
  { octal: '755' },
  { octal: '644' },
  { octal: '700' },
  { octal: '640' },
  { octal: '664' },
  { octal: '600' },
  { octal: '777', warn: true },
]

function bits(t: Triad): number {
  return (t.r ? 4 : 0) + (t.w ? 2 : 0) + (t.x ? 1 : 0)
}
function triadFromDigit(d: number): Triad {
  return { r: (d & 4) !== 0, w: (d & 2) !== 0, x: (d & 1) !== 0 }
}
/**
 * One character of the symbolic string. bit is the plain letter; overlay is
 * the special-bit letter that replaces the execute position — lowercase when
 * the execute bit underneath is on, uppercase when it is missing.
 */
function charFor(on: boolean, letter: string, overlay?: 's' | 't'): string {
  if (overlay) return on ? overlay : overlay.toUpperCase()
  return on ? letter : '-'
}
function permLetters(t: Triad): string {
  return `${t.r ? 'r' : ''}${t.w ? 'w' : ''}${t.x ? 'x' : ''}`
}

export function ChmodTool() {
  const [owner, setOwner] = useState<Triad>(DEFAULTS.owner)
  const [group, setGroup] = useState<Triad>(DEFAULTS.group)
  const [other, setOther] = useState<Triad>(DEFAULTS.other)
  const [special, setSpecial] = useState<Special>(DEFAULTS.special)
  const [file, setFile] = useState(DEFAULTS.file)
  const [octalInput, setOctalInput] = useState('755')

  const o = bits(owner)
  const g = bits(group)
  const t = bits(other)
  const sp = (special.suid ? 4 : 0) + (special.sgid ? 2 : 0) + (special.sticky ? 1 : 0)
  const octalStr = sp > 0 ? `${sp}${o}${g}${t}` : `${o}${g}${t}`

  // The symbolic string: nine characters, triads in owner/group/other order,
  // the special overlays landing on each triad's execute position exactly the
  // way ls renders them.
  const symbolicStr =
    `${charFor(owner.r, 'r')}${charFor(owner.w, 'w')}${charFor(owner.x, 'x', special.suid ? 's' : undefined)}` +
    `${charFor(group.r, 'r')}${charFor(group.w, 'w')}${charFor(group.x, 'x', special.sgid ? 's' : undefined)}` +
    `${charFor(other.r, 'r')}${charFor(other.w, 'w')}${charFor(other.x, 'x', special.sticky ? 't' : undefined)}`

  const symbolicCommand = `chmod u=${permLetters(owner)},g=${permLetters(group)},o=${permLetters(other)} ${file || 'file'}`
  const specialFlags = [
    special.suid ? 'u+s' : '',
    special.sgid ? 'g+s' : '',
    special.sticky ? 'o+t' : '',
  ]
    .filter(Boolean)
    .join(',')

  /** Checkbox edits drive the octal field too — one state, two views. */
  const updateTriad = (which: 'owner' | 'group' | 'other', next: Triad) => {
    if (which === 'owner') setOwner(next)
    if (which === 'group') setGroup(next)
    if (which === 'other') setOther(next)
    const no = which === 'owner' ? bits(next) : o
    const ng = which === 'group' ? bits(next) : g
    const nt = which === 'other' ? bits(next) : t
    setOctalInput(sp > 0 ? `${sp}${no}${ng}${nt}` : `${no}${ng}${nt}`)
  }
  const updateSpecial = (next: Special) => {
    setSpecial(next)
    const nsp = (next.suid ? 4 : 0) + (next.sgid ? 2 : 0) + (next.sticky ? 1 : 0)
    setOctalInput(nsp > 0 ? `${nsp}${o}${g}${t}` : `${o}${g}${t}`)
  }

  /** Typing the octal drives the checkboxes; digits 3-4, all 0-7. */
  const applyOctal = (raw: string) => {
    const cleaned = raw.replace(/[^0-7]/g, '').slice(0, 4)
    setOctalInput(cleaned)
    if (cleaned.length < 3) return
    const digits = cleaned.length === 4 ? cleaned : `0${cleaned}`
    setSpecial({
      suid: (Number(digits[0]) & 4) !== 0,
      sgid: (Number(digits[0]) & 2) !== 0,
      sticky: (Number(digits[0]) & 1) !== 0,
    })
    setOwner(triadFromDigit(Number(digits[1])))
    setGroup(triadFromDigit(Number(digits[2])))
    setOther(triadFromDigit(Number(digits[3])))
  }
  const clearAll = () => {
    setOwner(FALSE_TRIAD)
    setGroup(FALSE_TRIAD)
    setOther(FALSE_TRIAD)
    setSpecial({ suid: false, sgid: false, sticky: false })
    setFile(DEFAULTS.file)
    setOctalInput('')
  }

  const classes = (
    [
      ['Owner', owner, 'owner', special.suid],
      ['Group', group, 'group', special.sgid],
      ['Other', other, 'other', special.sticky],
    ] as const
  )

  return (
    <div className="space-y-4">
      <div className="flex justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setOwner(DEFAULTS.owner)
            setGroup(DEFAULTS.group)
            setOther(DEFAULTS.other)
            setSpecial(DEFAULTS.special)
            setOctalInput('755')
          }}
        >
          Try 755
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {classes.map(([label, triad, which, hasSpecial]) => (
          <fieldset key={which} className="rounded-xl border bg-card p-4">
            <legend className="px-1 text-sm font-medium">{label}</legend>
            <div className="mt-1 space-y-2">
              {(
                [
                  ['Read (4)', 'r'],
                  ['Write (2)', 'w'],
                  ['Execute (1)', 'x'],
                ] as const
              ).map(([name, bit]) => (
                <label key={bit} className="flex items-center justify-between gap-2 text-sm">
                  <span>
                    {name}
                    {hasSpecial && bit === 'x' ? ' (under the special bit)' : ''}
                  </span>
                  <input
                    type="checkbox"
                    checked={triad[bit]}
                    onChange={(e) => updateTriad(which, { ...triad, [bit]: e.target.checked })}
                    aria-label={`${label} ${name}`}
                    className="size-4 accent-[var(--primary)]"
                  />
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
              {label} digit: {bits(triad)} = {triad.r ? 4 : 0}+{triad.w ? 2 : 0}+{triad.x ? 1 : 0}
            </p>
          </fieldset>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="chmod-octal">Or type the octal (3–4 digits, 0–7)</Label>
          <Input
            id="chmod-octal"
            type="text"
            inputMode="numeric"
            value={octalInput}
            onChange={(e) => applyOctal(e.target.value)}
            placeholder="e.g. 755"
            className="font-mono"
          />
          <p className="text-xs text-muted-foreground">
            the checkboxes and the digits are the same bits shown twice
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="chmod-file">Filename for the command</Label>
          <Input
            id="chmod-file"
            type="text"
            value={file}
            onChange={(e) => setFile(e.target.value)}
            placeholder="file"
            className="font-mono"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Special bits:</span>
        {(
          [
            ['setuid (4)', 'suid', 'run as the file\u2019s owner'],
            ['setgid (2)', 'sgid', 'run as the group, or inherit a directory\u2019s group'],
            ['sticky (1)', 'sticky', 'deletion restricted to owners \u2014 the /tmp behavior'],
          ] as const
        ).map(([label, key, meaning]) => (
          <label key={key} className="flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs">
            <input
              type="checkbox"
              checked={special[key]}
              onChange={(e) => updateSpecial({ ...special, [key]: e.target.checked })}
              aria-label={label}
              className="size-3.5 accent-[var(--primary)]"
            />
            <span title={meaning}>{label}</span>
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Presets:</span>
        {PRESETS.map((p) => (
          <Button
            key={p.octal}
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={octalStr === p.octal}
            className={`h-8 px-2.5 font-mono text-xs ${p.warn ? 'border-destructive/40 text-destructive' : ''}`}
            onClick={() => applyOctal(p.octal)}
            title={p.warn ? 'world-writable is how accidents ship' : undefined}
          >
            {p.octal}
            {p.warn ? ' (careful)' : ''}
          </Button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2" aria-live="polite">
        <div className="rounded-xl border border-primary/40 bg-primary/5 p-4" data-testid="chmod-octal-out">
          <p className="text-xs font-medium text-muted-foreground">Octal</p>
          <p className="mt-1 font-mono text-3xl font-semibold tracking-[-0.02em]">{octalStr}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {sp > 0
              ? 'the leading digit is the special bits (setuid 4, setgid 2, sticky 1)'
              : 'no special bits — the everyday three digits'}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4" data-testid="chmod-symbolic">
          <p className="text-xs font-medium text-muted-foreground">Symbolic</p>
          <p className="mt-1 font-mono text-xl font-semibold tracking-[-0.02em]">{symbolicStr}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            owner {o} · group {g} · other {t}
            {special.suid ? ' · setuid' : ''}
            {special.sgid ? ' · setgid' : ''}
            {special.sticky ? ' · sticky' : ''}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4 sm:col-span-2">
          <p className="text-xs font-medium text-muted-foreground">The command, both forms</p>
          <p className="mt-1 break-all font-mono text-sm" data-testid="chmod-command">
            chmod {octalStr} {file || 'file'}
          </p>
          <p className="mt-1 break-all font-mono text-sm text-muted-foreground">
            {symbolicCommand}
            {specialFlags ? ` \u00b7 then: chmod ${specialFlags} ${file || 'file'}` : ''}
          </p>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        This page computes permission bits, and the two views are one state so they cannot disagree.
        Lowercase s and t mean the special bit rides on an execute permission; uppercase S and T mean
        the execute bit underneath is missing, which is usually a mistake worth noticing. setuid on
        interpreted scripts is ignored on many systems. What this page does not model: umask on new
        files, ACLs, SELinux contexts and Windows filesystems — different machinery, stated here so
        the quiet scope is not mistaken for the whole story.
      </p>

      <PrivacyStrip detail="The octal is three-bit arithmetic per class computed in this tab per keystroke \u2014 nothing is sent anywhere and nothing is stored. There is no localStorage key, so reload clears the checkboxes, the digits and the filename." />
    </div>
  )
}
