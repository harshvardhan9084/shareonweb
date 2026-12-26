'use client'

// Transliterator — converts accented and non-Latin characters to plain ASCII
// equivalents entirely on-device using a fixed mapping table.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const TRANSLIT_MAP: Record<string, string> = {
  'á': 'a', 'à': 'a', 'â': 'a', 'ã': 'a', 'ä': 'a', 'å': 'a', 'ā': 'a', 'ă': 'a', 'ą': 'a',
  'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'ē': 'e', 'ĕ': 'e', 'ė': 'e', 'ę': 'e', 'ě': 'e',
  'í': 'i', 'ì': 'i', 'î': 'i', 'ï': 'i', 'ī': 'i', 'ĭ': 'i', 'į': 'i', 'ı': 'i',
  'ó': 'o', 'ò': 'o', 'ô': 'o', 'õ': 'o', 'ö': 'o', 'ō': 'o', 'ŏ': 'o', 'ő': 'o', 'ø': 'o',
  'ú': 'u', 'ù': 'u', 'û': 'u', 'ü': 'u', 'ū': 'u', 'ŭ': 'u', 'ů': 'u', 'ű': 'u',
  'ý': 'y', 'ÿ': 'y', 'ŷ': 'y',
  'ç': 'c', 'ć': 'c', 'ĉ': 'c', 'ċ': 'c', 'č': 'c',
  'ñ': 'n', 'ń': 'n', 'ņ': 'n', 'ň': 'n', 'ŉ': 'n',
  'š': 's', 'ś': 's', 'ŝ': 's', 'ş': 's',
  'ž': 'z', 'ź': 'z', 'ż': 'z',
  'ğ': 'g', 'ĝ': 'g', 'ġ': 'g', 'ģ': 'g',
  'ř': 'r', 'ŕ': 'r', 'ŗ': 'r',
  'ť': 't', 'ţ': 't', 'ŧ': 't',
  'ď': 'd', 'đ': 'd',
  'ľ': 'l', 'ĺ': 'l', 'ļ': 'l', 'ŀ': 'l', 'ł': 'l',
  'ĥ': 'h', 'ħ': 'h',
  'ĵ': 'j',
  'ķ': 'k',
  'ṁ': 'm',
  'ṗ': 'p',
  'ŵ': 'w',
  'ẃ': 'w', 'ẁ': 'w', 'ẅ': 'w',
  'ẑ': 'z',
  'æ': 'ae', 'œ': 'oe', 'ß': 'ss', 'þ': 'th', 'ð': 'd',
  'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'E', 'Ж': 'Zh', 'З': 'Z', 'И': 'I', 'Й': 'I', 'К': 'K', 'Л': 'L', 'М': 'M', 'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U', 'Ф': 'F', 'Х': 'Kh', 'Ц': 'Ts', 'Ч': 'Ch', 'Ш': 'Sh', 'Щ': 'Shch', 'Ъ': '', 'Ы': 'Y', 'Ь': '', 'Э': 'E', 'Ю': 'Iu', 'Я': 'Ia',
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'i', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'iu', 'я': 'ia',
  'Α': 'A', 'Β': 'B', 'Γ': 'G', 'Δ': 'D', 'Ε': 'E', 'Ζ': 'Z', 'Η': 'I', 'Θ': 'Th', 'Ι': 'I', 'Κ': 'K', 'Λ': 'L', 'Μ': 'M', 'Ν': 'N', 'Ξ': 'X', 'Ο': 'O', 'Π': 'P', 'Ρ': 'R', 'Σ': 'S', 'Τ': 'T', 'Υ': 'Y', 'Φ': 'F', 'Χ': 'Ch', 'Ψ': 'Ps', 'Ω': 'O',
  'α': 'a', 'β': 'b', 'γ': 'g', 'δ': 'd', 'ε': 'e', 'ζ': 'z', 'η': 'i', 'θ': 'th', 'ι': 'i', 'κ': 'k', 'λ': 'l', 'μ': 'm', 'ν': 'n', 'ξ': 'x', 'ο': 'o', 'π': 'p', 'ρ': 'r', 'σ': 's', 'ς': 's', 'τ': 't', 'υ': 'y', 'φ': 'f', 'χ': 'ch', 'ψ': 'ps', 'ω': 'o',
  'İ': 'I', 'ı': 'i', 'ş': 's', 'Ş': 'S', 'Ğ': 'G', 'ğ': 'g',
  'Đ': 'D', 'đ': 'd', 'Ž': 'Z', 'ž': 'z', 'Š': 'S', 'š': 's', 'Č': 'C', 'č': 'c', 'Ć': 'C', 'ć': 'c',
  'Ł': 'L', 'ł': 'l', 'Ń': 'N', 'ń': 'n', 'Ś': 'S', 'ś': 's', 'Ź': 'Z', 'ź': 'z', 'Ż': 'Z', 'ż': 'z',
  'Ã': 'A', 'Õ': 'O', 'Ñ': 'N', 'Ç': 'C', 'É': 'E', 'È': 'E', 'Ê': 'E', 'Ë': 'E', 'À': 'A', 'Á': 'A', 'Â': 'A', 'Ä': 'A', 'Å': 'A', 'Í': 'I', 'Ì': 'I', 'Î': 'I', 'Ï': 'I', 'Ó': 'O', 'Ò': 'O', 'Ô': 'O', 'Ö': 'O', 'Ú': 'U', 'Ù': 'U', 'Û': 'U', 'Ü': 'U', 'Ý': 'Y', 'Ÿ': 'Y',
  'Æ': 'AE', 'Œ': 'OE', 'Ð': 'D', 'Þ': 'Th', 'Ø': 'O',
}

function transliterate(input: string): string {
  let out = ''
  for (const ch of input) {
    out += TRANSLIT_MAP[ch] ?? ch
  }
  return out
}

export function TextTransliterateTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('text-transliterate', { live: true })

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const v = e.target.value
    setValue(v)
    if (settings.live) {
      setResult(transliterate(v))
    }
  }, [settings.live])

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Type or paste some text first.')
      setResult('')
      return
    }
    const out = transliterate(value)
    setResult(out)
    if (out === value) {
      toast.info('No transliterable characters found.')
    }
  }, [value])

  const handleCopy = useCallback(async () => {
    if (!result) return
    const ok = await copyWithFeedback(result)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) return
    const filename = safeFilename('transliterated.txt')
    downloadBlob(new Blob([result], { type: 'text/plain;charset=utf-8' }), filename)
    toast.success('Downloaded transliterated text.')
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="translit-input">Your text</Label>
        <Textarea
          id="translit-input"
          value={value}
          onChange={handleChange}
          placeholder="Paste accented or non-Latin text here…"
          className="min-h-32"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Transliterate</Button>
        <Button variant="outline" onClick={handleClear} disabled={!value} className="min-h-11" aria-label="Clear input">
          <Trash2 className="h-4 w-4" />
          <span className="sr-only">Clear</span>
        </Button>
      </div>
      {result && (
        <div className="space-y-2">
          <Label htmlFor="translit-result">Result</Label>
          <div className="flex items-start gap-2">
            <code
              id="translit-result"
              className="flex-1 break-all rounded-md border bg-background p-3 text-sm"
            >
              {result}
            </code>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleCopy} disabled={!result} className="min-h-11">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownload} disabled={!result} className="min-h-11">
              <Download className="h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
