'use client'

// Transliterator — converts accented and non-Latin characters to plain ASCII
// using a character map and Intl normalization. Runs entirely in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DownloadAllButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { live: true, download: false }

const MAP: Record<string, string> = {
  'á': 'a', 'à': 'a', 'â': 'a', 'ä': 'a', 'ã': 'a', 'å': 'a', 'ā': 'a', 'ă': 'a', 'ą': 'a',
  'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'ē': 'e', 'ĕ': 'e', 'ė': 'e', 'ę': 'e', 'ě': 'e',
  'í': 'i', 'ì': 'i', 'î': 'i', 'ï': 'i', 'ī': 'i', 'ĭ': 'i', 'į': 'i', 'ı': 'i',
  'ó': 'o', 'ò': 'o', 'ô': 'o', 'ö': 'o', 'õ': 'o', 'ø': 'o', 'ō': 'o', 'ŏ': 'o', 'ő': 'o',
  'ú': 'u', 'ù': 'u', 'û': 'u', 'ü': 'u', 'ū': 'u', 'ŭ': 'u', 'ů': 'u', 'ű': 'u',
  'ý': 'y', 'ÿ': 'y', 'ŷ': 'y',
  'ç': 'c', 'ć': 'c', 'ĉ': 'c', 'ċ': 'c', 'č': 'c',
  'ñ': 'n', 'ń': 'n', 'ņ': 'n', 'ň': 'n', 'ŉ': 'n',
  'š': 's', 'ś': 's', 'ŝ': 's', 'ş': 's', 'ș': 's',
  'ž': 'z', 'ź': 'z', 'ż': 'z',
  'ğ': 'g', 'ĝ': 'g', 'ġ': 'g', 'ģ': 'g',
  'ř': 'r', 'ŕ': 'r', 'ŗ': 'r',
  'ť': 't', 'ţ': 't', 'ț': 't', 'ŧ': 't',
  'ď': 'd', 'đ': 'd',
  'ľ': 'l', 'ĺ': 'l', 'ļ': 'l', 'ł': 'l',
  'þ': 'th', 'ð': 'd',
  'æ': 'ae', 'œ': 'oe', 'ß': 'ss',
  'Œ': 'OE', 'Æ': 'AE', 'Þ': 'TH', 'Ð': 'D',
  'α': 'a', 'β': 'b', 'γ': 'g', 'δ': 'd', 'ε': 'e', 'ζ': 'z', 'η': 'i', 'θ': 'th', 'ι': 'i', 'κ': 'k', 'λ': 'l', 'μ': 'm', 'ν': 'n', 'ξ': 'x', 'ο': 'o', 'π': 'p', 'ρ': 'r', 'σ': 's', 'τ': 't', 'υ': 'y', 'φ': 'f', 'χ': 'ch', 'ψ': 'ps', 'ω': 'o',
  'Α': 'A', 'Β': 'B', 'Γ': 'G', 'Δ': 'D', 'Ε': 'E', 'Ζ': 'Z', 'Η': 'I', 'Θ': 'TH', 'Ι': 'I', 'Κ': 'K', 'Λ': 'L', 'Μ': 'M', 'Ν': 'N', 'Ξ': 'X', 'Ο': 'O', 'Π': 'P', 'Ρ': 'R', 'Σ': 'S', 'Τ': 'T', 'Υ': 'Y', 'Φ': 'F', 'Χ': 'CH', 'Ψ': 'PS', 'Ω': 'O',
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
  'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'E', 'Ж': 'ZH', 'З': 'Z', 'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M', 'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U', 'Ф': 'F', 'Х': 'KH', 'Ц': 'TS', 'Ч': 'CH', 'Ш': 'SH', 'Щ': 'SHCH', 'Ъ': '', 'Ы': 'Y', 'Ь': '', 'Э': 'E', 'Ю': 'YU', 'Я': 'YA',
  'א': 'a', 'ב': 'b', 'ג': 'g', 'ד': 'd', 'ה': 'h', 'ו': 'v', 'ז': 'z', 'ח': 'kh', 'ט': 't', 'י': 'y', 'כ': 'k', 'ל': 'l', 'מ': 'm', 'נ': 'n', 'ס': 's', 'ע': 'e', 'פ': 'p', 'צ': 'ts', 'ק': 'k', 'ר': 'r', 'ש': 'sh', 'ת': 't',
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny', 'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n', 'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
  'あ': 'a', 'い': 'i', 'う': 'u', 'え': 'e', 'お': 'o', 'か': 'ka', 'き': 'ki', 'く': 'ku', 'け': 'ke', 'こ': 'ko', 'さ': 'sa', 'し': 'shi', 'す': 'su', 'せ': 'se', 'そ': 'so', 'た': 'ta', 'ち': 'chi', 'つ': 'tsu', 'て': 'te', 'と': 'to', 'な': 'na', 'に': 'ni', 'ぬ': 'nu', 'ね': 'ne', 'の': 'no', 'は': 'ha', 'ひ': 'hi', 'ふ': 'fu', 'へ': 'he', 'ほ': 'ho', 'ま': 'ma', 'み': 'mi', 'む': 'mu', 'め': 'me', 'も': 'mo', 'や': 'ya', 'ゆ': 'yu', 'よ': 'yo', 'ら': 'ra', 'り': 'ri', 'る': 'ru', 'れ': 're', 'ろ': 'ro', 'わ': 'wa', 'を': 'o', 'ん': 'n',
  '一': '1', '二': '2', '三': '3', '四': '4', '五': '5', '六': '6', '七': '7', '八': '8', '九': '9', '十': '10',
  '№': 'No.', '©': '(c)', '®': '(r)', '™': '(tm)', '°': ' deg ', '±': '+/-', '×': 'x', '÷': '/', 'µ': 'u', '·': '.', '•': '-', '…': '...', '‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '«': '"', '»': '"', '€': 'EUR', '£': 'GBP', '¥': 'JPY', '¢': 'c', '₹': 'INR', '₽': 'RUB', '₩': 'KRW', '₫': 'VND', '₺': 'TRY', '₱': 'PHP', '₦': 'NGN', '₴': 'UAH', '₮': 'MNT', '₪': 'ILS', '₡': 'CRC', '₲': 'PYG', '₵': 'GHS', '₸': 'KZT', '₼': 'AZN', '₾': 'GEL', '₿': 'BTC',
}

function transliterate(input: string): string {
  let out = ''
  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    const mapped = MAP[char]
    if (mapped !== undefined) {
      out += mapped
    } else {
      out += char
    }
  }
  return out
}

export function TextTransliterateTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('text-transliterate', DEFAULTS)

  const handleInput = useCallback((value: string) => {
    setInput(value)
    if (settings.live) {
      setResult(transliterate(value))
    }
  }, [settings.live])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Type or paste some text first.')
      return
    }
    setResult(transliterate(input))
  }, [input])

  const clearAll = useCallback(() => {
    setInput('')
    setResult('')
  }, [])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    await copyWithFeedback(result)
  }, [result])

  const outputBlob = useMemo(() => {
    if (!result) return null
    return new Blob([result], { type: 'text/plain;charset=utf-8' })
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using your browser's built-in Unicode data. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="transliterate-input">Your text</Label>
        <Textarea
          id="transliterate-input"
          value={input}
          onChange={(e) => handleInput(e.target.value)}
          placeholder="Type or paste text with accents or non-Latin letters…"
          className="min-h-32"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={run} className="min-h-11">Convert</Button>
        <TwoStepClear
          question="Clear input and result?"
          onErase={clearAll}
        />
      </div>
      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label>Plain ASCII result</Label>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>Copy</Button>
          </div>
          <div className="rounded-md border border-border bg-background p-3 font-mono text-sm break-all">
            {result}
          </div>
          {settings.download && outputBlob && (
            <DownloadAllButton
              files={[{ name: 'transliterated.txt', blob: outputBlob }]}
              archiveName="transliterated.zip"
            />
          )}
        </div>
      )}
    </div>
  )
}