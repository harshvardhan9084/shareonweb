'use client'

// Cafe Playlist Tempo Sorter — arrange songs into a smooth fast-slow flow
// with BPM differences shown, plus a downloadable M3U. All processing stays
// on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { jumpThreshold: 20, shuffleMode: false }

interface Song {
  title: string
  bpm: number | null
}

interface OrderedSong {
  title: string
  bpm: number | null
  diff: number | null
}

function parseSongs(raw: string): Song[] {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const songs: Song[] = []
  for (const line of lines) {
    const match = line.match(/^(.+?)[,\-]\s*(\d{2,3})$/)
    if (match) {
      const title = match[1].trim()
      const bpm = Number(match[2])
      if (title && bpm > 0 && bpm <= 300) {
        songs.push({ title, bpm })
        continue
      }
    }
    songs.push({ title: line, bpm: null })
  }
  return songs
}

function sortPlaylist(songs: Song[], jumpThreshold: number, shuffle: boolean): OrderedSong[] {
  const withBpm = songs.filter((s) => s.bpm !== null)
  const withoutBpm = songs.filter((s) => s.bpm === null)

  if (!shuffle) {
    const sorted = [...withBpm].sort((a, b) => (a.bpm as number) - (b.bpm as number))
    const result: Song[] = []
    let low = 0
    let high = sorted.length - 1
    let takeLow = true
    while (low <= high) {
      result.push(takeLow ? sorted[low++] : sorted[high--])
      takeLow = !takeLow
    }
    const ordered = result.map((s, i) => {
      const prev = i > 0 ? result[i - 1].bpm : null
      const diff = prev !== null && s.bpm !== null ? Math.abs(s.bpm - prev) : null
      return { title: s.title, bpm: s.bpm, diff }
    })
    return ordered.concat(withoutBpm.map((s) => ({ title: s.title, bpm: null, diff: null })))
  }

  const remaining = [...withBpm]
  const result: Song[] = []
  let current: number | null = null

  while (remaining.length > 0) {
    let bestIdx = 0
    let bestDiff = Infinity
    for (let i = 0; i < remaining.length; i++) {
      const bpm = remaining[i].bpm as number
      if (current === null) {
        const diff = Math.abs(bpm - 100)
        if (diff < bestDiff) { bestDiff = diff; bestIdx = i }
      } else {
        const diff = Math.abs(bpm - current)
        if (diff <= jumpThreshold && diff < bestDiff) { bestDiff = diff; bestIdx = i }
      }
    }
    if (bestDiff === Infinity) {
      for (let i = 0; i < remaining.length; i++) {
        const diff = Math.abs((remaining[i].bpm as number) - (current ?? 100))
        if (diff < bestDiff) { bestDiff = diff; bestIdx = i }
      }
    }
    const next = remaining.splice(bestIdx, 1)[0]
    result.push(next)
    current = next.bpm
  }

  const ordered = result.map((s, i) => {
    const prev = i > 0 ? result[i - 1].bpm : null
    const diff = prev !== null && s.bpm !== null ? Math.abs(s.bpm - prev) : null
    return { title: s.title, bpm: s.bpm, diff }
  })
  return ordered.concat(withoutBpm.map((s) => ({ title: s.title, bpm: null, diff: null })))
}

function buildM3U(songs: OrderedSong[]): Blob {
  const lines = ['#EXTM3U']
  for (const s of songs) {
    lines.push(`#EXTINF:0,${s.title}`)
    lines.push(`${s.title}.mp3`)
  }
  return new Blob([lines.join('\n')], { type: 'audio/x-mpegurl' })
}

export function CafePlaylistTempoSorterTool() {
  const [rawInput, setRawInput] = useState('')
  const [settings, set] = useToolSettings('cafe-playlist-tempo-sorter', DEFAULTS)

  const songs = useMemo(() => parseSongs(rawInput), [rawInput])
  const ordered = useMemo(
    () => sortPlaylist(songs, settings.jumpThreshold, settings.shuffleMode),
    [songs, settings.jumpThreshold, settings.shuffleMode]
  )

  const copyPlaylist = useCallback(() => {
    if (ordered.length === 0) {
      toast.error('Add some songs first.')
      return
    }
    const text = ordered.map((s, i) => `${i + 1}. ${s.title}${s.bpm ? ` (${s.bpm} BPM)` : ' (no BPM)'}${s.diff !== null ? ` [+${s.diff}]` : ''}`).join('\n')
    copyWithFeedback(text)
  }, [ordered])

  const handleDownload = useCallback(() => {
    if (ordered.length === 0) {
      toast.error('Add some songs first.')
      return
    }
    const blob = buildM3U(ordered)
    downloadBlob(blob, 'cafe-playlist.m3u')
  }, [ordered])

  const hasOnlyMissing = songs.length > 0 && songs.every((s) => s.bpm === null)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your playlist and BPM data are processed locally in this tab and never sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="songs-input">Songs (one per line: &quot;Title, BPM&quot;)</Label>
        <Textarea
          id="songs-input"
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          placeholder="Song One, 90\nSong Two, 120\nSong Three, 80"
          className="min-h-32 font-mono text-sm"
        />
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => setRawInput('Song One, 90\nSong Two, 120\nSong Three, 80\nSong Four, 110\nSong Five, 100')}>
            Load sample
          </Button>
          <TwoStepClear
            question="Clear all songs?"
            onErase={() => setRawInput('')}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Settings</Label>
        <div className="grid gap-3 rounded-md border p-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="jump-threshold">Jump threshold (BPM)</Label>
            <Select
              value={String(settings.jumpThreshold)}
              onValueChange={(v) => set({ jumpThreshold: Number(v) })}
            >
              <SelectTrigger id="jump-threshold" className="min-h-11">
                <SelectValue placeholder="Threshold" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="15">15</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="30">30</SelectItem>
                <SelectItem value="40">40</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between rounded-md border p-3">
            <Label htmlFor="shuffle-mode">Shuffle mode</Label>
            <Switch
              id="shuffle-mode"
              checked={settings.shuffleMode}
              onCheckedChange={(v) => set({ shuffleMode: v })}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button className="min-h-11" onClick={copyPlaylist} disabled={ordered.length === 0}>
          Copy playlist
        </Button>
        <Button variant="outline" className="min-h-11" onClick={handleDownload} disabled={ordered.length === 0}>
          Download M3U
        </Button>
      </div>

      {ordered.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Sorted playlist</h3>
            <Badge variant="secondary">{ordered.length} tracks</Badge>
          </div>
          <ol className="space-y-1">
            {ordered.map((s, i) => (
              <li key={i} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                <span className="text-muted-foreground">{i + 1}.</span>
                <span className="flex-1 truncate">{s.title}</span>
                {s.bpm ? (
                  <Badge variant="outline">{s.bpm} BPM</Badge>
                ) : (
                  <Badge variant="secondary">no BPM</Badge>
                )}
                {s.diff !== null && (
                  <Badge variant="outline" className="text-muted-foreground">+{s.diff}</Badge>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      {hasOnlyMissing && (
        <p className="text-sm text-muted-foreground">Add BPM values to enable tempo sorting — songs without BPM are listed at the end.</p>
      )}
    </div>
  )
}