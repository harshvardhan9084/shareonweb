'use client'

// Game Box Inventory Viewer — upload a photo of an open game box,
// tag each visible component, and generate a printable teardown checklist.
// Everything happens on this device via Canvas and Blob APIs.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { DropZone, downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { showGrid: true }

type Tag = { id: number; x: number; y: number; text: string; checked: boolean }

export function GameBoxInventoryViewerTool() {
  const [image, setImage] = useState<string | null>(null)
  const [tags, setTags] = useState<Tag[]>([])
  const [tagText, setTagText] = useState('')
  const [activeTag, setActiveTag] = useState<number | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const nextId = useRef(1)
  const [settings, set] = useToolSettings('game-box-inventory-viewer', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      setImage(String(e.target?.result ?? ''))
      setTags([])
      setActiveTag(null)
    }
    reader.readAsDataURL(file)
  }, [])

  const handleImageClick = useCallback((e: React.MouseEvent<HTMLImageElement>) => {
    const img = imgRef.current
    if (!img || !tagText.trim()) return
    const rect = img.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setTags((prev) => [...prev, { id: nextId.current++, x, y, text: tagText.trim(), checked: false }])
    setTagText('')
    toast.success('Label added.')
  }, [tagText])

  const toggleTag = useCallback((id: number) => {
    setTags((prev) => prev.map((t) => (t.id === id ? { ...t, checked: !t.checked } : t)))
  }, [])

  const printChecklist = useCallback(() => {
    if (tags.length === 0) {
      toast.error('Add at least one label first.')
      return
    }
    const lines = tags.map((t) => `${t.checked ? '[x]' : '[ ]'} ${t.text}`).join('\n')
    const html = `<html><head><title>Game Box Checklist</title></head><body><h1>Game Box Checklist</h1><pre>${lines}</pre></body></html>`
    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(html)
    win.document.close()
    win.print()
  }, [tags])

  const exportJSON = useCallback(() => {
    if (tags.length === 0) {
      toast.error('Add at least one label first.')
      return
    }
    const data = { date: new Date().toISOString(), tags: tags.map((t) => ({ label: t.text, checked: t.checked })) }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    downloadBlob(blob, 'game-box-inventory.json')
    toast.success('JSON exported.')
  }, [tags])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs on this device. Your photo and labels never leave your browser." />
      {!image ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a photo of your open game box"
          hint="PNG or JPG — the image stays on your device."
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <Checkbox id="grid" checked={settings.showGrid} onCheckedChange={(v) => set({ showGrid: Boolean(v) })} />
              <Label htmlFor="grid" className="text-sm">Show grid</Label>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setImage(null); setTags([]); setActiveTag(null) }}>New photo</Button>
          </div>
          <div className="relative overflow-hidden rounded-lg border">
            <img
              ref={imgRef}
              src={image}
              alt="Open game box contents"
              className={`w-full ${settings.showGrid ? 'bg-grid' : ''}`}
              onClick={handleImageClick}
            />
            {tags.map((t) => (
              <button
                key={t.id}
                type="button"
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border bg-background px-2 py-1 text-xs shadow-sm min-h-11"
                style={{ left: `${t.x}%`, top: `${t.y}%` }}
                onClick={(e) => { e.stopPropagation(); setActiveTag(t.id) }}
              >
                {t.text}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            <Label htmlFor="tag-input">Label text (click the image to place it)</Label>
            <div className="flex gap-2">
              <Input
                id="tag-input"
                value={tagText}
                onChange={(e) => setTagText(e.target.value)}
                placeholder="e.g., tokens"
                className="min-h-11 flex-1"
                onKeyDown={(e) => { if (e.key === 'Enter' && tagText.trim()) { toast.info('Click on the image to place the label.') } }}
              />
              <Button className="min-h-11" onClick={() => { if (!tagText.trim()) { toast.error('Type a label first.'); return } toast.info('Click on the image to place the label.') }}>Place</Button>
            </div>
          </div>
          {tags.length > 0 && (
            <div className="space-y-2">
              <Label>Checklist</Label>
              <div className="space-y-1 rounded-md border p-3">
                {tags.map((t) => (
                  <div key={t.id} className="flex items-center gap-2 min-h-11">
                    <Checkbox id={`tag-${t.id}`} checked={t.checked} onCheckedChange={() => toggleTag(t.id)} />
                    <Label htmlFor={`tag-${t.id}`} className="flex-1 text-sm">{t.text}</Label>
                    <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setTags((prev) => prev.filter((x) => x.id !== t.id))}>Remove</Button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button className="min-h-11" onClick={printChecklist}>Print checklist</Button>
            <Button variant="outline" className="min-h-11" onClick={exportJSON}>Export JSON</Button>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(tags.map((t) => t.text).join('\n'))}>Copy labels</Button>
          </div>
        </div>
      )}
    </div>
  )
}
