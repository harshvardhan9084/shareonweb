'use client'

// Home Binder Index — generates a printable index of home-organization categories
// with suggested subfolders, descriptions, and storage locations. All data is
// generated locally in the browser; no server or network calls.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { downloadBlob, safeFilename } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PrivacyStrip } from '@/components/instant/instant-kit'

const DEFAULTS = { format: 'pdf' as 'pdf' | 'csv' }

const CATEGORIES = [
  { name: 'Warranty', subfolders: ['Electronics', 'Appliances', 'Tools', 'Furniture'] },
  { name: 'Appliance Manual', subfolders: ['Kitchen', 'Laundry', 'HVAC', 'Outdoor'] },
  { name: 'Insurance', subfolders: ['Home', 'Auto', 'Life', 'Health'] },
  { name: 'Lease/Mortgage', subfolders: ['Current Lease', 'Past Lease', 'Mortgage Docs', 'Property Tax'] },
  { name: 'Utilities', subfolders: ['Electric', 'Water', 'Internet', 'Gas'] },
  { name: 'Receipts', subfolders: ['Major Purchases', 'Repairs', 'Tax Deductions', 'Returns'] },
  { name: 'Family Records', subfolders: ['Birth Certificates', 'Passports', 'Marriage License', 'Social Security'] },
  { name: 'Pet Records', subfolders: ['Vaccinations', 'Vet Visits', 'Microchip', 'Grooming'] },
  { name: 'Renovation', subfolders: ['Permits', 'Contracts', 'Before/After Photos', 'Material Receipts'] },
  { name: 'Emergency Kit', subfolders: ['First Aid', 'Food & Water', 'Important Phone Numbers', 'Evacuation Plan'] },
]

const WHERE_TO_STORE = [
  'Binder tab 1',
  'Binder tab 2',
  'Binder tab 3',
  'Binder tab 4',
  'Binder tab 5',
  'Binder tab 6',
  'Binder tab 7',
  'Binder tab 8',
  'Binder tab 9',
  'Binder tab 10',
]

const DESCRIPTIONS: Record<string, string> = {
  'Warranty': 'Keep all product warranties in one place for easy access when something breaks.',
  'Appliance Manual': 'Store manuals for every appliance so you can troubleshoot or find part numbers.',
  'Insurance': 'Keep policy documents, contact numbers, and claim forms for all your coverage.',
  'Lease/Mortgage': 'File lease agreements, mortgage statements, and property tax records.',
  'Utilities': 'Track utility bills and account details for each service provider.',
  'Receipts': 'Organize receipts by purpose for returns, taxes, and big purchases.',
  'Family Records': 'Store important family documents like birth certificates and passports.',
  'Pet Records': 'Keep vaccination records, vet visit summaries, and identification info.',
  'Renovation': 'Document every home improvement project with permits and contracts.',
  'Emergency Kit': 'List emergency supplies and critical contact information for each household.',
}

export function HomeBinderIndexTool() {
  const [settings, set] = useToolSettings('home-binder-index', DEFAULTS)
  const [preview, setPreview] = useState(true)

  const generateCSV = useCallback(() => {
    const rows = [['Category', 'Subfolder', 'Description', 'Where to Store']]
    CATEGORIES.forEach((cat, i) => {
      cat.subfolders.forEach((sub) => {
        rows.push([cat.name, sub, DESCRIPTIONS[cat.name] ?? '', WHERE_TO_STORE[i]])
      })
    })
    return rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
  }, [])

  const generateHTML = useCallback(() => {
    const rows = CATEGORIES.map((cat, i) => {
      const subs = cat.subfolders.map((sub) => `<li>${sub}</li>`).join('')
      return `<tr><td>${cat.name}</td><td><ul>${subs}</ul></td><td>${DESCRIPTIONS[cat.name] ?? ''}</td><td>${WHERE_TO_STORE[i]}</td></tr>`
    }).join('')
    return `<html><head><style>table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:8px;text-align:left}th{background:#f0f0f0}</style></head><body><h1>Home Binder Index</h1><table><thead><tr><th>Category</th><th>Subfolders</th><th>Description</th><th>Where to Store</th></tr></thead><tbody>${rows}</tbody></table></body></html>`
  }, [])

  const handleExport = useCallback(() => {
    try {
      if (settings.format === 'csv') {
        const csv = generateCSV()
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        downloadBlob(blob, safeFilename('home-binder-index.csv', 'home-binder-index.csv'))
      } else {
        const html = generateHTML()
        const blob = new Blob([html], { type: 'text/html;charset=utf-8;' })
        downloadBlob(blob, safeFilename('home-binder-index.html', 'home-binder-index.html'))
      }
      toast.success('Export started.')
    } catch {
      toast.error('Could not generate the file.')
    }
  }, [settings.format, generateCSV, generateHTML])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All data is generated locally in this tab — nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="export-format">Export format</Label>
        <Select value={settings.format} onValueChange={(v) => set({ format: v as 'pdf' | 'csv' })}>
          <SelectTrigger id="export-format" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Format" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pdf">PDF</SelectItem>
            <SelectItem value="csv">CSV</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setPreview(!preview)} variant="outline" className="min-h-11">
          {preview ? 'Hide preview' : 'Show preview'}
        </Button>
        <Button onClick={handleExport} className="min-h-11">
          Export {settings.format.toUpperCase()}
        </Button>
      </div>
      {preview && (
        <div className="overflow-x-auto rounded-md border bg-background p-4">
          <h2 className="mb-4 text-lg font-semibold">Home Binder Index</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-left font-medium">Category</th>
                <th className="pb-2 text-left font-medium">Subfolders</th>
                <th className="pb-2 text-left font-medium">Description</th>
                <th className="pb-2 text-left font-medium">Where to Store</th>
              </tr>
            </thead>
            <tbody>
              {CATEGORIES.map((cat, i) => (
                <tr key={cat.name} className="border-b last:border-0">
                  <td className="py-2 pr-4 font-medium">{cat.name}</td>
                  <td className="py-2 pr-4">
                    <ul className="list-disc pl-4">
                      {cat.subfolders.map((sub) => (
                        <li key={sub}>{sub}</li>
                      ))}
                    </ul>
                  </td>
                  <td className="py-2 pr-4">{DESCRIPTIONS[cat.name]}</td>
                  <td className="py-2">{WHERE_TO_STORE[i]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
