'use client'

// Character Set Counter — counts letters, digits, symbols, and scripts in a
// document entirely in the browser using native Unicode regex and iteration.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function CharsetCounterTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('charset-counter', { showScripts: true })

  const getScriptName = useCallback((code: number): string => {
    if (code >= 0x4e00 && code <= 0x9fff) return 'CJK'
    if (code >= 0x3400 && code <= 0x4dbf) return 'CJK'
    if (code >= 0x20000 && code <= 0x2a6df) return 'CJK'
    if (code >= 0x0400 && code <= 0x04ff) return 'Cyrillic'
    if (code >= 0x0500 && code <= 0x052f) return 'Cyrillic'
    if (code >= 0x1e00 && code <= 0x1eff) return 'Latin Extended'
    if (code >= 0x0370 && code <= 0x03ff) return 'Greek'
    if (code >= 0x1f00 && code <= 0x1fff) return 'Greek Extended'
    if (code >= 0x0590 && code <= 0x05ff) return 'Hebrew'
    if (code >= 0x0600 && code <= 0x06ff) return 'Arabic'
    if (code >= 0x0750 && code <= 0x077f) return 'Arabic'
    if (code >= 0x0900 && code <= 0x097f) return 'Devanagari'
    if (code >= 0x0980 && code <= 0x09ff) return 'Bengali'
    if (code >= 0x0a00 && code <= 0x0a7f) return 'Gurmukhi'
    if (code >= 0x0a80 && code <= 0x0aff) return 'Gujarati'
    if (code >= 0x0b00 && code <= 0x0b7f) return 'Oriya'
    if (code >= 0x0b80 && code <= 0x0bff) return 'Tamil'
    if (code >= 0x0c00 && code <= 0x0c7f) return 'Telugu'
    if (code >= 0x0c80 && code <= 0x0cff) return 'Kannada'
    if (code >= 0x0d00 && code <= 0x0d7f) return 'Malayalam'
    if (code >= 0x0e00 && code <= 0x0e7f) return 'Thai'
    if (code >= 0x0e80 && code <= 0x0eff) return 'Lao'
    if (code >= 0x10a0 && code <= 0x10ff) return 'Georgian'
    if (code >= 0x1100 && code <= 0x11ff) return 'Hangul'
    if (code >= 0x3130 && code <= 0x318f) return 'Hangul'
    if (code >= 0xac00 && code <= 0xd7af) return 'Hangul'
    if (code >= 0x3040 && code <= 0x309f) return 'Hiragana'
    if (code >= 0x30a0 && code <= 0x30ff) return 'Katakana'
    if (code >= 0x31f0 && code <= 0x31ff) return 'Katakana'
    if (code >= 0x4e00 && code <= 0x9fff) return 'CJK'
    if (code >= 0xa000 && code <= 0xa4cf) return 'Yi'
    if (code >= 0xa4d0 && code <= 0xa4ff) return 'Lisu'
    if (code >= 0xa500 && code <= 0xa63f) return 'Vai'
    if (code >= 0xa640 && code <= 0xa69f) return 'Cyrillic Extended'
    if (code >= 0xa700 && code <= 0xa7ff) return 'Latin Extended'
    if (code >= 0xa800 && code <= 0xa82f) return 'Syloti Nagri'
    if (code >= 0xa840 && code <= 0xa87f) return 'Phags-pa'
    if (code >= 0xa880 && code <= 0xa8df) return 'Saurashtra'
    if (code >= 0xa900 && code <= 0xa92f) return 'Kayah Li'
    if (code >= 0xa930 && code <= 0xa95f) return 'Rejang'
    if (code >= 0xa960 && code <= 0xa97f) return 'Hangul'
    if (code >= 0xa980 && code <= 0xa9df) return 'Javanese'
    if (code >= 0xa9e0 && code <= 0xa9ff) return 'Myanmar Extended-B'
    if (code >= 0xaa00 && code <= 0xaa5f) return 'Cham'
    if (code >= 0xaa60 && code <= 0xaa7f) return 'Myanmar Extended-A'
    if (code >= 0xaa80 && code <= 0xaadf) return 'Tai Viet'
    if (code >= 0xaae0 && code <= 0xaaff) return 'Meetei Mayek'
    if (code >= 0xab00 && code <= 0xab2f) return 'Ethiopic Extended-A'
    if (code >= 0xab30 && code <= 0xab6f) return 'Latin Extended-E'
    if (code >= 0xab70 && code <= 0xabbf) return 'Cherokee Supplement'
    if (code >= 0xabc0 && code <= 0xabff) return 'Meetei Mayek'
    if (code >= 0xac00 && code <= 0xd7af) return 'Hangul'
    if (code >= 0xd7b0 && code <= 0xd7ff) return 'Hangul Jamo Extended-B'
    if (code >= 0x10000 && code <= 0x1007f) return 'Linear B'
    if (code >= 0x10080 && code <= 0x100ff) return 'Linear B Ideograms'
    if (code >= 0x10100 && code <= 0x1013f) return 'Aegean Numbers'
    if (code >= 0x10140 && code <= 0x1018f) return 'Ancient Greek Numbers'
    if (code >= 0x10190 && code <= 0x101cf) return 'Ancient Symbols'
    if (code >= 0x101d0 && code <= 0x101ff) return 'Phaistos Disc'
    if (code >= 0x10280 && code <= 0x1029f) return 'Lycian'
    if (code >= 0x102a0 && code <= 0x102df) return 'Carian'
    if (code >= 0x102e0 && code <= 0x102ff) return 'Coptic Epact Numbers'
    if (code >= 0x10300 && code <= 0x1032f) return 'Old Italic'
    if (code >= 0x10330 && code <= 0x1034f) return 'Gothic'
    if (code >= 0x10350 && code <= 0x1037f) return 'Old Permic'
    if (code >= 0x10380 && code <= 0x1039f) return 'Ugaritic'
    if (code >= 0x103a0 && code <= 0x103df) return 'Old Persian'
    if (code >= 0x10400 && code <= 0x1044f) return 'Deseret'
    if (code >= 0x10450 && code <= 0x1047f) return 'Shavian'
    if (code >= 0x10480 && code <= 0x104af) return 'Osmanya'
    if (code >= 0x104b0 && code <= 0x104ff) return 'Osage'
    if (code >= 0x10500 && code <= 0x1052f) return 'Elbasan'
    if (code >= 0x10530 && code <= 0x1056f) return 'Caucasian Albanian'
    if (code >= 0x10600 && code <= 0x1077f) return 'Linear A'
    if (code >= 0x10800 && code <= 0x1083f) return 'Cypriot Syllabary'
    if (code >= 0x10840 && code <= 0x1085f) return 'Imperial Aramaic'
    if (code >= 0x10860 && code <= 0x1087f) return 'Palmyrene'
    if (code >= 0x10880 && code <= 0x108af) return 'Nabataean'
    if (code >= 0x108e0 && code <= 0x108ff) return 'Hatran'
    if (code >= 0x10900 && code <= 0x1091f) return 'Phoenician'
    if (code >= 0x10920 && code <= 0x1093f) return 'Lydian'
    if (code >= 0x10980 && code <= 0x1099f) return 'Meroitic Hieroglyphs'
    if (code >= 0x109a0 && code <= 0x109ff) return 'Meroitic Cursive'
    if (code >= 0x10a00 && code <= 0x10a5f) return 'Kharoshthi'
    if (code >= 0x10a60 && code <= 0x10a7f) return 'Old South Arabian'
    if (code >= 0x10a80 && code <= 0x10a9f) return 'Old North Arabian'
    if (code >= 0x10ac0 && code <= 0x10aff) return 'Manichaean'
    if (code >= 0x10b00 && code <= 0x10b3f) return 'Avestan'
    if (code >= 0x10b40 && code <= 0x10b5f) return 'Inscriptional Parthian'
    if (code >= 0x10b60 && code <= 0x10b7f) return 'Inscriptional Pahlavi'
    if (code >= 0x10b80 && code <= 0x10baf) return 'Psalter Pahlavi'
    if (code >= 0x10c00 && code <= 0x10c4f) return 'Old Turkic'
    if (code >= 0x10c80 && code <= 0x10cff) return 'Old Hungarian'
    if (code >= 0x10d00 && code <= 0x10d3f) return 'Hanifi Rohingya'
    if (code >= 0x10e60 && code <= 0x10e7f) return 'Rumi Numeral Symbols'
    if (code >= 0x10e80 && code <= 0x10ebf) return 'Yezidi'
    if (code >= 0x10f00 && code <= 0x10f2f) return 'Old Sogdian'
    if (code >= 0x10f30 && code <= 0x10f6f) return 'Sogdian'
    if (code >= 0x10f70 && code <= 0x10faf) return 'Chorasmian'
    if (code >= 0x10fb0 && code <= 0x10fdf) return 'Elymaic'
    if (code >= 0x10fe0 && code <= 0x10fff) return 'Chorasmian'
    if (code >= 0x11000 && code <= 0x1107f) return 'Brahmi'
    if (code >= 0x11080 && code <= 0x110cf) return 'Kaithi'
    if (code >= 0x110d0 && code <= 0x110ff) return 'Sora Sompeng'
    if (code >= 0x11100 && code <= 0x1114f) return 'Chakma'
    if (code >= 0x11150 && code <= 0x1117f) return 'Mahajani'
    if (code >= 0x11180 && code <= 0x111df) return 'Sharada'
    if (code >= 0x111e0 && code <= 0x111ff) return 'Sinhala Archaic Numbers'
    if (code >= 0x11200 && code <= 0x1124f) return 'Khojki'
    if (code >= 0x11280 && code <= 0x112af) return 'Multani'
    if (code >= 0x112b0 && code <= 0x112ff) return 'Khudawadi'
    if (code >= 0x11300 && code <= 0x1137f) return 'Grantha'
    if (code >= 0x11400 && code <= 0x1147f) return 'Newa'
    if (code >= 0x11480 && code <= 0x114df) return 'Tirhuta'
    if (code >= 0x11580 && code <= 0x115ff) return 'Siddham'
    if (code >= 0x11600 && code <= 0x1165f) return 'Modi'
    if (code >= 0x11660 && code <= 0x1167f) return 'Mongolian Supplement'
    if (code >= 0x11680 && code <= 0x116cf) return 'Takri'
    if (code >= 0x11700 && code <= 0x1174f) return 'Ahom'
    if (code >= 0x11800 && code <= 0x1184f) return 'Dogra'
    if (code >= 0x118a0 && code <= 0x118ff) return 'Warang Citi'
    if (code >= 0x11900 && code <= 0x1195f) return 'Dives Akuru'
    if (code >= 0x119a0 && code <= 0x119ff) return 'Nandinagari'
    if (code >= 0x11a00 && code <= 0x11a4f) return 'Zanabazar Square'
    if (code >= 0x11a50 && code <= 0x11aaf) return 'Soyombo'
    if (code >= 0x11ac0 && code <= 0x11aff) return 'Pau Cin Hau'
    if (code >= 0x11c00 && code <= 0x11c6f) return 'Bhaiksuki'
    if (code >= 0x11c70 && code <= 0x11cbf) return 'Marchen'
    if (code >= 0x11d00 && code <= 0x11d5f) return 'Masaram Gondi'
    if (code >= 0x11d60 && code <= 0x11daf) return 'Gunjala Gondi'
    if (code >= 0x11ee0 && code <= 0x11eff) return 'Makasar'
    if (code >= 0x11f00 && code <= 0x11f5f) return 'Kawi'
    if (code >= 0x11fb0 && code <= 0x11fbf) return 'Lisu Supplement'
    if (code >= 0x12000 && code <= 0x123ff) return 'Cuneiform'
    if (code >= 0x12400 && code <= 0x1247f) return 'Cuneiform Numbers and Punctuation'
    if (code >= 0x12480 && code <= 0x1254f) return 'Early Dynastic Cuneiform'
    if (code >= 0x12f90 && code <= 0x12fff) return 'Cypro-Minoan'
    if (code >= 0x13000 && code <= 0x1342f) return 'Egyptian Hieroglyphs'
    if (code >= 0x13430 && code <= 0x1345f) return 'Egyptian Hieroglyph Format Controls'
    if (code >= 0x14400 && code <= 0x1467f) return 'Anatolian Hieroglyphs'
    if (code >= 0x16800 && code <= 0x16a3f) return 'Bamum'
    if (code >= 0x16a40 && code <= 0x16a6f) return 'Mro'
    if (code >= 0x16a70 && code <= 0x16acf) return 'Tangsa'
    if (code >= 0x16ad0 && code <= 0x16aff) return 'Bassa Vah'
    if (code >= 0x16b00 && code <= 0x16b8f) return 'Pahawh Hmong'
    if (code >= 0x16e40 && code <= 0x16e9f) return 'Medefaidrin'
    if (code >= 0x16f00 && code <= 0x16f9f) return 'Miao'
    if (code >= 0x16fe0 && code <= 0x16fff) return 'Ideographic Symbols and Punctuation'
    if (code >= 0x17000 && code <= 0x187ff) return 'Tangut'
    if (code >= 0x18800 && code <= 0x18aff) return 'Tangut Components'
    if (code >= 0x18b00 && code <= 0x18cff) return 'Khitan Small Script'
    if (code >= 0x18d00 && code <= 0x18d8f) return 'Tangut Supplement'
    if (code >= 0x1aff0 && code <= 0x1afff) return 'Kana Extended-B'
    if (code >= 0x1b000 && code <= 0x1b0ff) return 'Kana Supplement'
    if (code >= 0x1b100 && code <= 0x1b12f) return 'Kana Extended-A'
    if (code >= 0x1b130 && code <= 0x1b16f) return 'Small Kana Extension'
    if (code >= 0x1b170 && code <= 0x1b2ff) return 'Nushu'
    if (code >= 0x1bc00 && code <= 0x1bc9f) return 'Duployan'
    if (code >= 0x1bca0 && code <= 0x1bcaf) return 'Shorthand Format Controls'
    if (code >= 0x1cf00 && code <= 0x1cfcf) return 'Znamenny Musical Notation'
    if (code >= 0x1d000 && code <= 0x1d0ff) return 'Byzantine Musical Symbols'
    if (code >= 0x1d100 && code <= 0x1d1ff) return 'Musical Symbols'
    if (code >= 0x1d200 && code <= 0x1d24f) return 'Ancient Greek Musical Notation'
    if (code >= 0x1d2e0 && code <= 0x1d2ff) return 'Mayan Numerals'
    if (code >= 0x1d300 && code <= 0x1d35f) return 'Tai Xuan Jing Symbols'
    if (code >= 0x1d360 && code <= 0x1d37f) return 'Counting Rod Numerals'
    if (code >= 0x1d400 && code <= 0x1d7ff) return 'Mathematical Alphanumeric Symbols'
    if (code >= 0x1d800 && code <= 0x1daaf) return 'Sutton SignWriting'
    if (code >= 0x1df00 && code <= 0x1dfff) return 'Latin Extended-G'
    if (code >= 0x1e000 && code <= 0x1e02f) return 'Glagolitic Supplement'
    if (code >= 0x1e100 && code <= 0x1e14f) return 'Nyiakeng Puachue Hmong'
    if (code >= 0x1e290 && code <= 0x1e2bf) return 'Toto'
    if (code >= 0x1e2c0 && code <= 0x1e2ff) return 'Wancho'
    if (code >= 0x1e4d0 && code <= 0x1e4ff) return 'Nag Mundari'
    if (code >= 0x1e7e0 && code <= 0x1e7ff) return 'Ethiopic Extended-B'
    if (code >= 0x1e800 && code <= 0x1e8df) return 'Mende Kikakui'
    if (code >= 0x1e900 && code <= 0x1e95f) return 'Adlam'
    if (code >= 0x1ec70 && code <= 0x1ecbf) return 'Indic Siyaq Numbers'
    if (code >= 0x1ed00 && code <= 0x1ed4f) return 'Ottoman Siyaq Numbers'
    if (code >= 0x1ee00 && code <= 0x1eeff) return 'Arabic Mathematical Alphabetic Symbols'
    if (code >= 0x1f000 && code <= 0x1f02f) return 'Mahjong Tiles'
    if (code >= 0x1f030 && code <= 0x1f09f) return 'Domino Tiles'
    if (code >= 0x1f0a0 && code <= 0x1f0ff) return 'Playing Cards'
    if (code >= 0x1f100 && code <= 0x1f1ff) return 'Enclosed Alphanumeric Supplement'
    if (code >= 0x1f200 && code <= 0x1f2ff) return 'Enclosed Ideographic Supplement'
    if (code >= 0x1f300 && code <= 0x1f5ff) return 'Miscellaneous Symbols and Pictographs'
    if (code >= 0x1f600 && code <= 0x1f64f) return 'Emoticons'
    if (code >= 0x1f650 && code <= 0x1f67f) return 'Ornamental Dingbats'
    if (code >= 0x1f680 && code <= 0x1f6ff) return 'Transport and Map Symbols'
    if (code >= 0x1f700 && code <= 0x1f77f) return 'Alchemical Symbols'
    if (code >= 0x1f780 && code <= 0x1f7ff) return 'Geometric Shapes Extended'
    if (code >= 0x1f800 && code <= 0x1f8ff) return 'Supplemental Arrows-C'
    if (code >= 0x1f900 && code <= 0x1f9ff) return 'Supplemental Symbols and Pictographs'
    if (code >= 0x1fa00 && code <= 0x1fa6f) return 'Chess Symbols'
    if (code >= 0x1fa70 && code <= 0x1faff) return 'Symbols and Pictographs Extended-A'
    if (code >= 0x1fb00 && code <= 0x1fbff) return 'Symbols for Legacy Computing'
    if (code >= 0x20000 && code <= 0x2a6df) return 'CJK Unified Ideographs Extension B'
    if (code >= 0x2a700 && code <= 0x2b73f) return 'CJK Unified Ideographs Extension C'
    if (code >= 0x2b740 && code <= 0x2b81f) return 'CJK Unified Ideographs Extension D'
    if (code >= 0x2b820 && code <= 0x2ceaf) return 'CJK Unified Ideographs Extension E'
    if (code >= 0x2ceb0 && code <= 0x2ebef) return 'CJK Unified Ideographs Extension F'
    if (code >= 0x2ebf0 && code <= 0x2ee5f) return 'CJK Unified Ideographs Extension I'
    if (code >= 0x2f800 && code <= 0x2fa1f) return 'CJK Compatibility Ideographs Supplement'
    if (code >= 0x30000 && code <= 0x3134f) return 'CJK Unified Ideographs Extension G'
    if (code >= 0x31350 && code <= 0x323af) return 'CJK Unified Ideographs Extension H'
    if (code >= 0xe0000 && code <= 0xe007f) return 'Tags'
    if (code >= 0xe0100 && code <= 0xe01ef) return 'Variation Selectors Supplement'
    if (code >= 0xf0000 && code <= 0xffffd) return 'Supplementary Private Use Area-A'
    if (code >= 0x100000 && code <= 0x10fffd) return 'Supplementary Private Use Area-B'
    if (code >= 0xfe00 && code <= 0xfe0f) return 'Variation Selectors'
    if (code >= 0xfe20 && code <= 0xfe2f) return 'Combining Half Marks'
    if (code >= 0xfe30 && code <= 0xfe4f) return 'CJK Compatibility Forms'
    if (code >= 0xfe50 && code <= 0xfe6f) return 'Small Form Variants'
    if (code >= 0xfe70 && code <= 0xfeff) return 'Arabic Presentation Forms-B'
    if (code >= 0xff00 && code <= 0xffef) return 'Halfwidth and Fullwidth Forms'
    if (code >= 0xfff0 && code <= 0xffff) return 'Specials'
    if (code >= 0x10000 && code <= 0x1007f) return 'Linear B Syllabary'
    return 'Latin'
  }, [])

  const analyze = useCallback((text: string) => {
    const counts = {
      letters: 0,
      digits: 0,
      symbols: 0,
      punctuation: 0,
      whitespace: 0,
      other: 0,
    }
    const scripts = new Map<string, number>()
    const unique = new Set<string>()

    for (const ch of text) {
      unique.add(ch)
      if (/\p{L}/u.test(ch)) {
        counts.letters++
        const code = ch.codePointAt(0) ?? 0
        const scriptName = getScriptName(code)
        scripts.set(scriptName, (scripts.get(scriptName) ?? 0) + 1)
      } else if (/\p{Nd}/u.test(ch)) {
        counts.digits++
      } else if (/\p{P}/u.test(ch)) {
        counts.punctuation++
      } else if (/\p{S}/u.test(ch)) {
        counts.symbols++
      } else if (/\s/u.test(ch)) {
        counts.whitespace++
      } else {
        counts.other++
      }
    }

    return { counts, scripts, unique: unique.size }
  }, [getScriptName])

  const result = useMemo(() => analyze(value), [value, analyze])

  const total = value.length
  const maxCount = Math.max(result.counts.letters, result.counts.digits, result.counts.symbols, result.counts.punctuation, result.counts.whitespace, result.counts.other, 1)

  const buildReport = useCallback(() => {
    const lines = [
      'Character Set Counter Report',
      '========================',
      '',
      `Total characters: ${total}`,
      `Unique characters: ${result.unique}`,
      '',
      'Breakdown:',
      `  Letters: ${result.counts.letters}`,
      `  Digits: ${result.counts.digits}`,
      `  Symbols: ${result.counts.symbols}`,
      `  Punctuation: ${result.counts.punctuation}`,
      `  Whitespace: ${result.counts.whitespace}`,
      `  Other: ${result.counts.other}`,
    ]
    if (settings.showScripts && result.scripts.size > 0) {
      lines.push('', 'Scripts:')
      for (const [script, count] of [...result.scripts.entries()].sort((a, b) => b[1] - a[1])) {
        lines.push(`  ${script}: ${count}`)
      }
    }
    return lines.join('\n')
  }, [total, result, settings.showScripts])

  const handleDownload = useCallback(() => {
    if (!value) {
      toast.error('Add some text first.')
      return
    }
    const report = buildReport()
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('charset-counter-report.txt'))
  }, [buildReport, value])

  const handleClear = useCallback(() => {
    setValue('')
  }, [])

  const handleCopyReport = useCallback(() => {
    if (!value) {
      toast.error('Add some text first.')
      return
    }
    const report = buildReport()
    copyWithFeedback(report)
  }, [buildReport, value])

  const categoryData = [
    { label: 'Letters', count: result.counts.letters, color: 'bg-blue-500' },
    { label: 'Digits', count: result.counts.digits, color: 'bg-green-500' },
    { label: 'Symbols', count: result.counts.symbols, color: 'bg-purple-500' },
    { label: 'Punctuation', count: result.counts.punctuation, color: 'bg-amber-500' },
    { label: 'Whitespace', count: result.counts.whitespace, color: 'bg-gray-400' },
    { label: 'Other', count: result.counts.other, color: 'bg-red-500' },
  ]

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="charset-input">Your text</Label>
        <Textarea
          id="charset-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste or type your text here…"
          className="min-h-40 resize-y"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopyReport} disabled={!value}>
          <Copy className="mr-2 h-4 w-4" />
          Copy report
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload} disabled={!value}>
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleClear} disabled={!value}>
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {value && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categoryData.map((cat) => (
              <div key={cat.label} className="rounded-lg border bg-background p-3">
                <p className="text-sm text-muted-foreground">{cat.label}</p>
                <p className="text-2xl font-bold">{cat.count}</p>
                <Progress value={(cat.count / maxCount) * 100} className={`mt-2 ${cat.color}`} />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border bg-background p-3">
              <p className="text-sm text-muted-foreground">Total characters</p>
              <p className="text-2xl font-bold">{total}</p>
            </div>
            <div className="rounded-lg border bg-background p-3">
              <p className="text-sm text-muted-foreground">Unique characters</p>
              <p className="text-2xl font-bold">{result.unique}</p>
            </div>
          </div>

          {settings.showScripts && result.scripts.size > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Scripts</h3>
              <div className="flex flex-wrap gap-2">
                {[...result.scripts.entries()].sort((a, b) => b[1] - a[1]).map(([script, count]) => (
                  <Badge key={script} variant="secondary" className="min-h-8">
                    {script}: {count}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}