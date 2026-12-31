'use client'

// Sound Effect Tagger — organize podcast sound effects with names, categories,
// and color tags. Everything runs locally in this tab.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Play, Pause, Trash2, Download } from 'lucide-react'
import { DropZone, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { search: '' }

const CATEGORIES = ['applause', 'laugh', 'sting', 'transition', 'whoosh']
const COLORS = ['bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-purple-500', 'bg-pink-500']

interface Clip {
  id: string
  name: string
  category: string
  color: string
  url: string
}

export function PodcastSoundEffectTaggerTool() {
  const [clips, setClips] = useState<Clip[]>([])
  const [name, setName] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [color, setColor] = useState(COLORS[0])
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [settings, set] = useToolSettings('podcast-sound-effect-tagger', DEFAULTS)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const addClips = useCallback((files: File[]) => {
    const audioFiles = files.filter(f => f.type.startsWith('audio/'))
    if (!audioFiles.length) {
      toast.error('Please pick audio files.')
      return
    }
    const newClips = audioFiles.map((file, i) => ({
      id: `${Date.now()}-${i}`,
      name: file.name.replace(/\.[^.]+$/, ''),
      category: CATEGORIES[0],
      color: COLORS[i % COLORS.length],
      url: URL.createObjectURL(file),
    }))
    setClips(prev => [...prev, ...newClips])
    toast.success(`Added ${newClips.length} clip${newClips.length > 1 ? 's' : ''}.`)
  }, [])

  const stopPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    setPlayingId(null)
  }, [])

  const togglePlay = useCallback((clip: Clip) => {
    if (!clip.url) return
    if (playingId === clip.id) {
      stopPlayback()
      return
    }
    stopPlayback()
    const audio = new Audio(clip.url)
    audio.onended = () => setPlayingId(null)
    audio.play()
    audioRef.current = audio
    setPlayingId(clip.id)
  }, [playingId, stopPlayback])

  const updateClip = useCallback((id: string, patch: Partial<Clip>) => {
    setClips(prev => prev.map(c => c.id === id ? { ...c, ...patch } : c))
  }, [])

  const removeClip = useCallback((id: string) => {
    setClips(prev => prev.filter(c => c.id !== id))
    if (playingId === id) stopPlayback()
  }, [playingId, stopPlayback])

  const filtered = useMemo(() => {
    const q = settings.search.toLowerCase().trim()
    return clips.filter(c => !q || c.name.toLowerCase().includes(q) || c.category.includes(q))
  }, [clips, settings.search])

  const exportHTML = useCallback(() => {
    if (!clips.length) {
      toast.error('Add some clips first.')
      return
    }
    const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    const rows = clips.map(c => `<tr><td>${escapeHtml(c.name)}</td><td>${escapeHtml(c.category)}</td><td style="background:${c.color.replace('bg-', '#')}">${escapeHtml(c.color)}</td></tr>`).join('')
    const html = `<table border="1"><thead><tr><th>Name</th><th>Category</th><th>Color</th></tr></thead><tbody>${rows}</tbody></table>`
    downloadBlob(new Blob([html], { type: 'text/html' }), 'sound-effect-tags.html')
    toast.success('HTML table downloaded.')
  }, [clips])

  const exportJSON = useCallback(() => {
    if (!clips.length) {
      toast.error('Add some clips first.')
      return
    }
    const data = clips.map(c => ({ name: c.name, category: c.category, color: c.color }))
    const json = JSON.stringify(data, null, 2)
    downloadBlob(new Blob([json], { type: 'application/json' }), 'sound-effect-library.json')
    toast.success('JSON library downloaded.')
  }, [clips])

  const importJSON = useCallback((text: string) => {
    try {
      const data = JSON.parse(text)
      if (!Array.isArray(data)) throw new Error()
      const imported = data.map((item, i) => ({
        id: `${Date.now()}-import-${i}`,
        name: String(item.name || 'Unnamed').slice(0, 80),
        category: CATEGORIES.includes(item.category) ? item.category : CATEGORIES[0],
        color: COLORS.includes(item.color) ? item.color : COLORS[0],
        url: '',
      }))
      setClips(prev => [...prev, ...imported])
      toast.success(`Imported ${imported.length} clips.`)
    } catch {
      toast.error('Invalid JSON file.')
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All clips stay on this device. Nothing is uploaded." />
      <DropZone onFiles={addClips} title="Drop audio clips here" hint="MP3, WAV, or any audio file" accept="audio/*" multiple={true} />
      <div className="space-y-2">
        <Label htmlFor="clip-name">Clip name</Label>
        <Input id="clip-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Crowd laugh" className="min-h-11" />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="clip-category">Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="clip-category" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="clip-color">Color tag</Label>
          <Select value={color} onValueChange={setColor}>
            <SelectTrigger id="clip-color" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COLORS.map(c => <SelectItem key={c} value={c}>{c.replace('bg-', '')}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button className="min-h-11 w-full sm:w-auto" onClick={() => {
        if (!name.trim()) {
          toast.error('Enter a name first.')
          return
        }
        const clip: Clip = {
          id: `manual-${Date.now()}`,
          name: name.trim().slice(0, 80),
          category,
          color,
          url: '',
        }
        setClips(prev => [...prev, clip])
        setName('')
        toast.success('Clip added to library.')
      }}>Add to Library</Button>
      <div className="space-y-2">
        <Label htmlFor="search-clips">Search library</Label>
        <Input id="search-clips" value={settings.search} onChange={(e) => set({ search: e.target.value })} placeholder="Search by name or category..." className="min-h-11" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={exportHTML}><Download className="mr-2 h-4 w-4" />Export HTML</Button>
        <Button variant="outline" className="min-h-11" onClick={exportJSON}><Download className="mr-2 h-4 w-4" />Export JSON</Button>
        <TwoStepClear question="Clear the entire library?" onErase={() => { stopPlayback(); setClips([]) }} confirmLabel="Clear" keepLabel="Cancel" />
      </div>
      {filtered.length > 0 ? (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(clip => (
            <div key={clip.id} className="rounded-lg border p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{clip.name}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant="secondary">{clip.category}</Badge>
                    <span className={`h-3 w-3 rounded-full ${clip.color}`} />
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {clip.url && (
                    <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => togglePlay(clip)} aria-label={playingId === clip.id ? 'Pause' : 'Play'}>
                      {playingId === clip.id ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => removeClip(clip.id)} aria-label="Remove clip">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="mt-2 grid gap-2">
                <Input value={clip.name} onChange={(e) => updateClip(clip.id, { name: e.target.value.slice(0, 80) })} className="min-h-11 text-sm" aria-label={`Name for ${clip.name}`} />
                <Select value={clip.category} onValueChange={(v) => updateClip(clip.id, { category: v })}>
                  <SelectTrigger className="min-h-11 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={clip.color} onValueChange={(v) => updateClip(clip.id, { color: v })}>
                  <SelectTrigger className="min-h-11 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COLORS.map(c => <SelectItem key={c} value={c}>{c.replace('bg-', '')}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {clips.length ? 'No clips match your search.' : 'Your library is empty. Drop audio files above to get started.'}
        </p>
      )}
    </div>
  )
}