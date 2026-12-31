'use client'

// Post-Move Address List — track who needs your new address before a move.
// All data stays in this tab; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { downloadBlob, safeFilename, copyWithFeedback, PrivacyStrip, DownloadAllButton, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { moveDate: '' }

interface Contact {
  id: string
  name: string
  type: 'person' | 'company'
  category: 'change' | 'notify'
  oldAddress: string
  newAddress: string
  done: boolean
}

const COMPANY_FORM_URL = 'https://www.usps.com/manage/change-address.htm'

export function PostMoveAddressListTool() {
  const [settings, set] = useToolSettings('post-move-address-list', DEFAULTS)
  const [contacts, setContacts] = useState<Contact[]>([])
  const [name, setName] = useState('')
  const [type, setType] = useState<'person' | 'company'>('person')
  const [category, setCategory] = useState<'change' | 'notify'>('change')
  const [oldAddress, setOldAddress] = useState('')
  const [newAddress, setNewAddress] = useState('')

  const moveDate = useMemo(() => {
    const d = settings.moveDate ? new Date(settings.moveDate) : new Date()
    return isNaN(d.getTime()) ? new Date() : d
  }, [settings.moveDate])

  const addContact = useCallback(() => {
    if (!name.trim()) {
      toast.error('Enter a name.')
      return
    }
    if (category === 'change' && (!oldAddress.trim() || !newAddress.trim())) {
      toast.error('Old and new addresses are required for a change of address.')
      return
    }
    if (category === 'notify' && !newAddress.trim()) {
      toast.error('New address is required to notify.')
      return
    }
    const contact: Contact = {
      id: crypto.randomUUID(),
      name: name.trim(),
      type,
      category,
      oldAddress: oldAddress.trim(),
      newAddress: newAddress.trim(),
      done: false,
    }
    setContacts((prev) => [...prev, contact])
    setName('')
    setOldAddress('')
    setNewAddress('')
    toast.success('Contact added.')
  }, [name, type, category, oldAddress, newAddress])

  const toggleDone = useCallback((id: string) => {
    setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, done: !c.done } : c)))
  }, [])

  const removeContact = useCallback((id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id))
  }, [])

  const deadlineFor = useCallback((c: Contact) => {
    const days = c.category === 'change' ? 14 : 7
    const d = new Date(moveDate)
    d.setDate(d.getDate() - days)
    return d.toLocaleDateString()
  }, [moveDate])

  const summaryFor = useCallback((c: Contact) => {
    const lines = [
      `${c.name} — ${c.category === 'change' ? 'Change of address' : 'Notify only'}`,
      `Deadline: ${deadlineFor(c)}`,
    ]
    if (c.oldAddress) lines.push(`Old: ${c.oldAddress}`)
    lines.push(`New: ${c.newAddress}`)
    if (c.type === 'company' && c.category === 'change') {
      lines.push(`Official form: ${COMPANY_FORM_URL}`)
    }
    return lines.join('\n')
  }, [deadlineFor])

  const exportCSV = useCallback(() => {
    if (!contacts.length) {
      toast.error('Add at least one contact first.')
      return
    }
    const header = 'Name,Type,Category,Old Address,New Address,Done\n'
    const rows = contacts
      .map((c) =>
        [c.name, c.type, c.category, c.oldAddress, c.newAddress, c.done ? 'yes' : 'no']
          .map((v) => `"${v.replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n')
    downloadBlob(new Blob([header + rows], { type: 'text/csv' }), safeFilename('post-move-address-list.csv'))
  }, [contacts])

  const importCSV = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      const lines = text.split(/\r?\n/).filter((l) => l.trim())
      if (lines.length < 2) {
        toast.error('CSV needs a header row and at least one contact.')
        return
      }
      const parsed: Contact[] = []
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map((s) => s.replace(/^"|"$/g, '').replace(/""/g, '"'))
        if (cols.length < 5) continue
        const [n, t, cat, oldA, newA] = cols
        if (!n.trim()) continue
        parsed.push({
          id: crypto.randomUUID(),
          name: n.trim(),
          type: t.trim() === 'company' ? 'company' : 'person',
          category: cat.trim() === 'notify' ? 'notify' : 'change',
          oldAddress: (oldA || '').trim(),
          newAddress: (newA || '').trim(),
          done: false,
        })
      }
      if (!parsed.length) {
        toast.error('No valid rows found in CSV.')
        return
      }
      setContacts((prev) => [...prev, ...parsed])
      toast.success(`Imported ${parsed.length} contact(s).`)
    }
    reader.readAsText(file)
  }, [])

  const { pick, input } = useFilePick('text/csv', false, false, importCSV)

  const changeContacts = useMemo(() => contacts.filter((c) => c.category === 'change'), [contacts])
  const notifyContacts = useMemo(() => contacts.filter((c) => c.category === 'notify'), [contacts])

  const checklistBlobs = useMemo(
    () =>
      contacts.map((c) => ({
        name: safeFilename(`${c.name}-summary.txt`),
        blob: new Blob([summaryFor(c)], { type: 'text/plain' }),
      })),
    [contacts, summaryFor]
  )

  const renderContactRow = (c: Contact) => (
    <div key={c.id} className="flex flex-col gap-2 rounded-md border border-border p-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        <Checkbox checked={c.done} onCheckedChange={() => toggleDone(c.id)} aria-label={`Mark ${c.name} as done`} className="mt-1 h-5 w-5" />
        <div className="min-w-0">
          <p className="font-medium">{c.name} <span className="text-xs text-muted-foreground">({c.type})</span></p>
          <p className="text-sm text-muted-foreground">Deadline: {deadlineFor(c)}</p>
          {c.oldAddress && <p className="text-xs break-words">Old: {c.oldAddress}</p>}
          <p className="text-xs break-words">New: {c.newAddress}</p>
          {c.type === 'company' && c.category === 'change' && (
            <a href={COMPANY_FORM_URL} target="_blank" rel="noreferrer" className="text-xs text-primary underline">Official form</a>
          )}
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(summaryFor(c))}>Copy</Button>
        <Button variant="ghost" size="sm" className="min-h-11 text-destructive" onClick={() => removeContact(c.id)}>Remove</Button>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All contacts and move details stay in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="move-date">Move date</Label>
          <Input id="move-date" type="date" value={settings.moveDate} onChange={(e) => set({ moveDate: e.target.value })} className="min-h-11" />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a contact</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="contact-name">Name</Label>
              <Input id="contact-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contact-type">Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as 'person' | 'company')}>
                <SelectTrigger id="contact-type" className="min-h-11"><span>{type === 'person' ? 'Person' : 'Company'}</span></SelectTrigger>
                <SelectContent>
                  <SelectItem value="person">Person</SelectItem>
                  <SelectItem value="company">Company</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="contact-category">Purpose</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as 'change' | 'notify')}>
              <SelectTrigger id="contact-category" className="min-h-11"><span>{category === 'change' ? 'Change of address' : 'Notify only'}</span></SelectTrigger>
              <SelectContent>
                <SelectItem value="change">Change of address</SelectItem>
                <SelectItem value="notify">Notify only</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {category === 'change' && (
            <div className="space-y-2">
              <Label htmlFor="old-address">Old address</Label>
              <Input id="old-address" value={oldAddress} onChange={(e) => setOldAddress(e.target.value)} placeholder="123 Main St, Springfield" className="min-h-11" />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="new-address">New address</Label>
            <Input id="new-address" value={newAddress} onChange={(e) => setNewAddress(e.target.value)} placeholder="456 Oak Ave, Springfield" className="min-h-11" />
          </div>
          <Button onClick={addContact} className="min-h-11 w-full sm:w-auto">Add contact</Button>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={pick}>Import CSV</Button>
        {input}
        <Button variant="outline" className="min-h-11" onClick={exportCSV}>Export CSV</Button>
        <TwoStepClear
          question="Clear all contacts?"
          onErase={() => { setContacts([]); toast.success('List cleared.') }}
          confirmLabel="Clear all?"
          className="min-h-11"
        />
      </div>

      {contacts.length > 0 && (
        <>
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Change of address ({changeContacts.length})</h2>
            {changeContacts.map(renderContactRow)}
            {changeContacts.length === 0 && <p className="text-sm text-muted-foreground">None yet.</p>}
          </div>
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Notify only ({notifyContacts.length})</h2>
            {notifyContacts.map(renderContactRow)}
            {notifyContacts.length === 0 && <p className="text-sm text-muted-foreground">None yet.</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <DownloadAllButton files={checklistBlobs} archiveName="address-change-summaries.zip" />
            <Button variant="outline" className="min-h-11" onClick={() => window.print()}>Print checklist</Button>
          </div>
        </>
      )}
    </div>
  )
}