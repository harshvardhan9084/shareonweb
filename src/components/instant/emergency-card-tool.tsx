'use client'

// Emergency Info Card — builds a single printable card with blood group,
// emergency contacts, and allergies. Everything stays on this device.

import { useCallback, useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Contact = { name: string; phone: string }

export function EmergencyCardTool() {
  const [settings, setSettings] = useToolSettings('emergency-card', {
    blood: '',
    allergies: '',
    contacts: [{ name: '', phone: '' }, { name: '', phone: '' }, { name: '', phone: '' }] as Contact[],
  })

  const [blood, setBlood] = useState<string>(settings.blood)
  const [allergies, setAllergies] = useState<string>(settings.allergies)
  const [contacts, setContacts] = useState<Contact[]>(settings.contacts)

  const updateContact = useCallback((index: number, field: keyof Contact, value: string) => {
    setContacts((prev) => prev.map((c, i) => (i === index ? { ...c, [field]: value } : c)))
  }, [])

  const handlePrint = useCallback(() => {
    if (!blood.trim()) {
      toast.error('Please enter your blood group.')
      return
    }
    if (!contacts.some((c) => c.name.trim() && c.phone.trim())) {
      toast.error('Add at least one contact with name and phone.')
      return
    }
    window.print()
  }, [blood, contacts])

  const handleDownload = useCallback(() => {
    if (!blood.trim()) {
      toast.error('Please enter your blood group.')
      return
    }
    if (!contacts.some((c) => c.name.trim() && c.phone.trim())) {
      toast.error('Add at least one contact with name and phone.')
      return
    }
    window.print()
    toast.success('Use the print dialog to save as PDF.')
  }, [blood, contacts])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This card is built entirely in your browser. Nothing is sent anywhere." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="blood">Blood Group</Label>
            <Select value={blood} onValueChange={setBlood}>
              <SelectTrigger id="blood" className="min-h-11">
                <SelectValue placeholder="Select blood group" />
              </SelectTrigger>
              <SelectContent>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'].map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="allergies">Allergies & Conditions</Label>
            <Textarea
              id="allergies"
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
              placeholder="e.g. Penicillin, peanuts, asthma"
              className="min-h-24"
            />
          </div>

          <div className="space-y-3">
            <Label>Emergency Contacts</Label>
            {contacts.map((c, i) => (
              <div key={i} className="grid grid-cols-2 gap-2">
                <Input
                  value={c.name}
                  onChange={(e) => updateContact(i, 'name', e.target.value)}
                  placeholder={`Contact ${i + 1} name`}
                  aria-label={`Contact ${i + 1} name`}
                  className="min-h-11"
                />
                <Input
                  value={c.phone}
                  onChange={(e) => updateContact(i, 'phone', e.target.value)}
                  placeholder="Phone number"
                  aria-label={`Contact ${i + 1} phone`}
                  className="min-h-11"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={handlePrint} className="min-h-11 flex-1">
              <Printer className="mr-2 h-4 w-4" /> Print Card
            </Button>
            <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" /> Save as PDF
            </Button>
          </div>
        </div>

        <div className="print-area">
          <Card className="border-2 border-primary shadow-lg">
            <CardHeader className="bg-primary text-primary-foreground">
              <CardTitle className="text-xl font-bold">Emergency Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Blood Group</p>
                <p className="text-3xl font-bold tracking-tight">{blood || '—'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Allergies & Conditions</p>
                <p className="text-lg font-medium">{allergies || 'None listed'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Emergency Contacts</p>
                <div className="space-y-2">
                  {contacts.map((c, i) => (
                    c.name.trim() || c.phone.trim() ? (
                      <div key={i} className="flex justify-between gap-2 border-b pb-1 last:border-0">
                        <span className="font-medium">{c.name || 'Unnamed'}</span>
                        <span>{c.phone || '—'}</span>
                      </div>
                    ) : null
                  ))}
                  {!contacts.some((c) => c.name.trim() || c.phone.trim()) && (
                    <p className="text-muted-foreground">No contacts added</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print-area, .print-area * {
            visibility: visible;
          }
          .print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>
    </div>
  )
}