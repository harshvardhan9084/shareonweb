'use client'

// Coin Collection Value List — catalogs US coins with built-in rarity tables,
// estimates values by condition, and exports a sortable CSV. All client-side.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { sortBy: 'value' }

const CONDITIONS = ['Poor', 'Fair', 'Good', 'Very Good', 'Fine', 'Very Fine', 'Extremely Fine', 'About Uncirculated', 'Mint State']
const CONDITION_MULTIPLIER: Record<string, number> = {
  Poor: 0.2, Fair: 0.3, Good: 0.5, 'Very Good': 0.7, Fine: 1, 'Very Fine': 1.5,
  'Extremely Fine': 2.5, 'About Uncirculated': 4, 'Mint State': 8
}

const SERIES_BASE: Record<string, Record<number, number>> = {
  'Lincoln Cent': { 1909: 5, 1910: 0.5, 1911: 0.5, 1912: 0.5, 1913: 0.5, 1914: 3, 1915: 0.5, 1916: 0.5, 1917: 0.5, 1918: 0.5, 1919: 0.5, 1920: 0.5, 1921: 0.5, 1922: 15, 1923: 0.5, 1924: 0.5, 1925: 0.5, 1926: 0.5, 1927: 0.5, 1928: 0.5, 1929: 0.5, 1930: 0.5, 1931: 10, 1932: 0.5, 1933: 0.5, 1934: 0.5, 1935: 0.5, 1936: 0.5, 1937: 0.5, 1938: 0.5, 1939: 0.5, 1940: 0.5, 1941: 0.5, 1942: 0.5, 1943: 2, 1944: 0.5, 1945: 0.5, 1946: 0.5, 1947: 0.5, 1948: 0.5, 1949: 0.5, 1950: 0.5, 1951: 0.5, 1952: 0.5, 1953: 0.5, 1954: 0.5, 1955: 3, 1956: 0.5, 1957: 0.5, 1958: 0.5, 1959: 0.5, 1960: 0.5, 1961: 0.5, 1962: 0.5, 1963: 0.5, 1964: 0.5, 1965: 0.05, 1966: 0.05, 1967: 0.05, 1968: 0.05, 1969: 0.05, 1970: 0.05, 1971: 0.05, 1972: 0.05, 1973: 0.05, 1974: 0.05, 1975: 0.05, 1976: 0.05, 1977: 0.05, 1978: 0.05, 1979: 0.05, 1980: 0.05, 1981: 0.05, 1982: 0.05, 1983: 0.05, 1984: 0.05, 1985: 0.05, 1986: 0.05, 1987: 0.05, 1988: 0.05, 1989: 0.05, 1990: 0.05, 1991: 0.05, 1992: 0.05, 1993: 0.05, 1994: 0.05, 1995: 0.05, 1996: 0.05, 1997: 0.05, 1998: 0.05, 1999: 0.05, 2000: 0.05, 2001: 0.05, 2002: 0.05, 2003: 0.05, 2004: 0.05, 2005: 0.05, 2006: 0.05, 2007: 0.05, 2008: 0.05, 2009: 0.05, 2010: 0.05, 2011: 0.05, 2012: 0.05, 2013: 0.05, 2014: 0.05, 2015: 0.05, 2016: 0.05, 2017: 0.05, 2018: 0.05, 2019: 0.05, 2020: 0.05, 2021: 0.05, 2022: 0.05, 2023: 0.05, 2024: 0.05 },
  'Jefferson Nickel': { 1938: 0.5, 1939: 0.5, 1940: 0.5, 1941: 0.5, 1942: 0.5, 1943: 1, 1944: 1, 1945: 1, 1946: 0.5, 1947: 0.5, 1948: 0.5, 1949: 0.5, 1950: 2, 1951: 0.5, 1952: 0.5, 1953: 0.5, 1954: 0.5, 1955: 0.5, 1956: 0.5, 1957: 0.5, 1958: 0.5, 1959: 0.5, 1960: 0.5, 1961: 0.5, 1962: 0.5, 1963: 0.5, 1964: 0.5, 1965: 0.1, 1966: 0.1, 1967: 0.1, 1968: 0.1, 1969: 0.1, 1970: 0.1, 1971: 0.1, 1972: 0.1, 1973: 0.1, 1974: 0.1, 1975: 0.1, 1976: 0.1, 1977: 0.1, 1978: 0.1, 1979: 0.1, 1980: 0.1, 1981: 0.1, 1982: 0.1, 1983: 0.1, 1984: 0.1, 1985: 0.1, 1986: 0.1, 1987: 0.1, 1988: 0.1, 1989: 0.1, 1990: 0.1, 1991: 0.1, 1992: 0.1, 1993: 0.1, 1994: 0.1, 1995: 0.1, 1996: 0.1, 1997: 0.1, 1998: 0.1, 1999: 0.1, 2000: 0.1, 2001: 0.1, 2002: 0.1, 2003: 0.1, 2004: 0.1, 2005: 0.1, 2006: 0.1, 2007: 0.1, 2008: 0.1, 2009: 0.1, 2010: 0.1, 2011: 0.1, 2012: 0.1, 2013: 0.1, 2014: 0.1, 2015: 0.1, 2016: 0.1, 2017: 0.1, 2018: 0.1, 2019: 0.1, 2020: 0.1, 2021: 0.1, 2022: 0.1, 2023: 0.1, 2024: 0.1 },
  'Roosevelt Dime': { 1946: 0.5, 1947: 0.5, 1948: 0.5, 1949: 0.5, 1950: 0.5, 1951: 0.5, 1952: 0.5, 1953: 0.5, 1954: 0.5, 1955: 0.5, 1956: 0.5, 1957: 0.5, 1958: 0.5, 1959: 0.5, 1960: 0.5, 1961: 0.5, 1962: 0.5, 1963: 0.5, 1964: 0.5, 1965: 0.1, 1966: 0.1, 1967: 0.1, 1968: 0.1, 1969: 0.1, 1970: 0.1, 1971: 0.1, 1972: 0.1, 1973: 0.1, 1974: 0.1, 1975: 0.1, 1976: 0.1, 1977: 0.1, 1978: 0.1, 1979: 0.1, 1980: 0.1, 1981: 0.1, 1982: 0.1, 1983: 0.1, 1984: 0.1, 1985: 0.1, 1986: 0.1, 1987: 0.1, 1988: 0.1, 1989: 0.1, 1990: 0.1, 1991: 0.1, 1992: 0.1, 1993: 0.1, 1994: 0.1, 1995: 0.1, 1996: 0.1, 1997: 0.1, 1998: 0.1, 1999: 0.1, 2000: 0.1, 2001: 0.1, 2002: 0.1, 2003: 0.1, 2004: 0.1, 2005: 0.1, 2006: 0.1, 2007: 0.1, 2008: 0.1, 2009: 0.1, 2010: 0.1, 2011: 0.1, 2012: 0.1, 2013: 0.1, 2014: 0.1, 2015: 0.1, 2016: 0.1, 2017: 0.1, 2018: 0.1, 2019: 0.1, 2020: 0.1, 2021: 0.1, 2022: 0.1, 2023: 0.1, 2024: 0.1 },
  'Washington Quarter': { 1932: 5, 1933: 5, 1934: 2, 1935: 2, 1936: 2, 1937: 2, 1938: 2, 1939: 2, 1940: 2, 1941: 2, 1942: 2, 1943: 2, 1944: 2, 1945: 2, 1946: 2, 1947: 2, 1948: 2, 1949: 2, 1950: 2, 1951: 2, 1952: 2, 1953: 2, 1954: 2, 1955: 2, 1956: 2, 1957: 2, 1958: 2, 1959: 2, 1960: 2, 1961: 2, 1962: 2, 1963: 2, 1964: 2, 1965: 0.25, 1966: 0.25, 1967: 0.25, 1968: 0.25, 1969: 0.25, 1970: 0.25, 1971: 0.25, 1972: 0.25, 1973: 0.25, 1974: 0.25, 1975: 0.25, 1976: 0.25, 1977: 0.25, 1978: 0.25, 1979: 0.25, 1980: 0.25, 1981: 0.25, 1982: 0.25, 1983: 0.25, 1984: 0.25, 1985: 0.25, 1986: 0.25, 1987: 0.25, 1988: 0.25, 1989: 0.25, 1990: 0.25, 1991: 0.25, 1992: 0.25, 1993: 0.25, 1994: 0.25, 1995: 0.25, 1996: 0.25, 1997: 0.25, 1998: 0.25, 1999: 0.25, 2000: 0.25, 2001: 0.25, 2002: 0.25, 2003: 0.25, 2004: 0.25, 2005: 0.25, 2006: 0.25, 2007: 0.25, 2008: 0.25, 2009: 0.25, 2010: 0.25, 2011: 0.25, 2012: 0.25, 2013: 0.25, 2014: 0.25, 2015: 0.25, 2016: 0.25, 2017: 0.25, 2018: 0.25, 2019: 0.25, 2020: 0.25, 2021: 0.25, 2022: 0.25, 2023: 0.25, 2024: 0.25 },
  'Morgan Dollar': { 1878: 30, 1879: 25, 1880: 25, 1881: 25, 1882: 25, 1883: 25, 1884: 25, 1885: 25, 1886: 25, 1887: 25, 1888: 25, 1889: 25, 1890: 25, 1891: 25, 1892: 25, 1893: 30, 1894: 50, 1895: 500, 1896: 25, 1897: 25, 1898: 25, 1899: 25, 1900: 25, 1901: 25, 1902: 25, 1903: 25, 1904: 25, 1921: 25 }
}

const SERIES_OPTIONS = Object.keys(SERIES_BASE)
const MINT_MARKS = ['P', 'D', 'S', 'O', 'CC', 'None']

interface CoinEntry {
  id: number
  series: string
  year: string
  mint: string
  condition: string
  value: number
}

let nextId = 1

export function CoinCollectionValueListTool() {
  const [settings, set] = useToolSettings('coin-collection-value-list', DEFAULTS)
  const [coins, setCoins] = useState<CoinEntry[]>([])
  const [series, setSeries] = useState(SERIES_OPTIONS[0])
  const [year, setYear] = useState('1921')
  const [mint, setMint] = useState('P')
  const [condition, setCondition] = useState('Fine')

  const addCoin = useCallback(() => {
    const y = Number(year)
    if (!year || !Number.isInteger(y) || y < 1792 || y > new Date().getFullYear()) {
      toast.error('Enter a valid year between 1792 and today.')
      return
    }
    const table = SERIES_BASE[series]
    if (!table || !table[y]) {
      toast.error(`No rarity data for ${series} ${year}.`)
      return
    }
    const value = Math.round(table[y] * CONDITION_MULTIPLIER[condition] * 100) / 100
    setCoins((prev) => [...prev, { id: nextId++, series, year, mint, condition, value }])
    toast.success(`Added ${series} ${year} — est. $${value.toFixed(2)}`)
  }, [series, year, mint, condition])

  const removeCoin = useCallback((id: number) => {
    setCoins((prev) => prev.filter((c) => c.id !== id))
  }, [])

  const sortedCoins = useMemo(() => {
    const arr = [...coins]
    switch (settings.sortBy) {
      case 'year': return arr.sort((a, b) => Number(a.year) - Number(b.year))
      case 'series': return arr.sort((a, b) => a.series.localeCompare(b.series))
      case 'mint': return arr.sort((a, b) => a.mint.localeCompare(b.mint))
      default: return arr.sort((a, b) => b.value - a.value)
    }
  }, [coins, settings.sortBy])

  const total = useMemo(() => coins.reduce((sum, c) => sum + c.value, 0), [coins])

  const downloadCsv = useCallback(() => {
    if (coins.length === 0) {
      toast.error('Add at least one coin first.')
      return
    }
    const header = 'Series,Year,Mint Mark,Condition,Estimated Value\n'
    const rows = coins.map((c) => `${c.series},${c.year},${c.mint},${c.condition},$${c.value.toFixed(2)}`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('coin-collection-values.csv', 'coin-collection-values.csv'))
  }, [coins])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All rarity lookups and calculations happen in this tab. No coin data leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="series">Denomination / Series</Label>
          <Select value={series} onValueChange={setSeries}>
            <SelectTrigger id="series" className="min-h-11">
              {series}
            </SelectTrigger>
            {SERIES_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="year">Year</Label>
          <Input id="year" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="mint">Mint Mark</Label>
          <Select value={mint} onValueChange={setMint}>
            <SelectTrigger id="mint" className="min-h-11">
              {mint}
            </SelectTrigger>
            {MINT_MARKS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="condition">Condition</Label>
          <Select value={condition} onValueChange={setCondition}>
            <SelectTrigger id="condition" className="min-h-11">
              {condition}
            </SelectTrigger>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
        </div>
      </div>
      <Button onClick={addCoin} className="min-h-11 w-full sm:w-auto">Add Coin</Button>
      {coins.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="sort" className="sr-only">Sort by</Label>
              <Select value={settings.sortBy} onValueChange={(v) => set({ sortBy: v })}>
                <SelectTrigger id="sort" className="min-h-11 w-40">
                  Sort: {settings.sortBy}
                </SelectTrigger>
                <option value="value">Value</option>
                <option value="year">Year</option>
                <option value="series">Series</option>
                <option value="mint">Mint</option>
              </Select>
            </div>
            <Button variant="outline" className="min-h-11" onClick={downloadCsv}>Download CSV</Button>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Series</TableHead>
                  <TableHead>Year</TableHead>
                  <TableHead>Mint</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead className="text-right">Est. Value</TableHead>
                  <TableHead className="w-12"> </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedCoins.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>{c.series}</TableCell>
                    <TableCell>{c.year}</TableCell>
                    <TableCell>{c.mint}</TableCell>
                    <TableCell>{c.condition}</TableCell>
                    <TableCell className="text-right">${c.value.toFixed(2)}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" className="min-h-11 h-8 w-8 p-0" onClick={() => removeCoin(c.id)} aria-label={`Remove ${c.series} ${c.year}`}>✕</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="rounded-md border bg-muted p-4 text-sm font-medium">
            Total Collection Value: ${total.toFixed(2)}
          </div>
        </>
      )}
    </div>
  )
}
