'use client'

// SPDX License Resolver — resolves SPDX license identifiers to full text,
// allowed use, and common variants. The license list is bundled in this page,
// so everything runs on the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'

type LicenseEntry = {
  id: string
  name: string
  text: string
  summary: string
  variants: string[]
  url: string
}

const LICENSES: LicenseEntry[] = [
  {
    id: 'MIT',
    name: 'MIT License',
    summary: 'Permission to use, copy, modify, and distribute the software for any purpose, free of charge, provided the copyright notice is included.',
    variants: ['MIT-0', 'MIT-Modern-Variant'],
    url: 'https://spdx.org/licenses/MIT.html',
    text: 'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.',
  },
  {
    id: 'Apache-2.0',
    name: 'Apache License 2.0',
    summary: 'Grants a broad patent license, allows commercial use and modification, and requires preserving the license notice and stating significant changes.',
    variants: ['Apache-1.1', 'Apache-1.0'],
    url: 'https://spdx.org/licenses/Apache-2.0.html',
    text: 'Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at\n\nhttp://www.apache.org/licenses/LICENSE-2.0\n\nUnless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.',
  },
  {
    id: 'BSD-3-Clause',
    name: 'BSD 3-Clause License',
    summary: 'Allows redistribution with conditions: retain the copyright notice, this list of conditions, and the disclaimer. No endorsement of derived products without permission.',
    variants: ['BSD-2-Clause', 'BSD-4-Clause'],
    url: 'https://spdx.org/licenses/BSD-3-Clause.html',
    text: 'Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:\n\n1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.\n2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.\n3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.\n\nTHIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED.',
  },
  {
    id: 'GPL-3.0-only',
    name: 'GNU General Public License v3.0 only',
    summary: 'Copyleft license: derivative works must be licensed under GPL-3.0, source code must be provided, and users must receive the same rights.',
    variants: ['GPL-3.0-or-later', 'GPL-2.0-only', 'GPL-2.0-or-later'],
    url: 'https://spdx.org/licenses/GPL-3.0-only.html',
    text: 'This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.\n\nThis program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.\n\nYou should have received a copy of the GNU General Public License along with this program. If not, see <https://www.gnu.org/licenses/>.',
  },
  {
    id: 'LGPL-3.0-only',
    name: 'GNU Lesser General Public License v3.0 only',
    summary: 'Weak copyleft: allows linking from non-copyleft code, but modifications to the library itself must be released under LGPL.',
    variants: ['LGPL-3.0-or-later', 'LGPL-2.1-only'],
    url: 'https://spdx.org/licenses/LGPL-3.0-only.html',
    text: 'This library is free software; you can redistribute it and/or modify it under the terms of the GNU Lesser General Public License as published by the Free Software Foundation; either version 3 of the License, or (at your option) any later version.\n\nThis library is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Lesser General Public License for more details.\n\nYou should have received a copy of the GNU Lesser General Public License along with this library; if not, see <https://www.gnu.org/licenses/>.',
  },
  {
    id: 'MPL-2.0',
    name: 'Mozilla Public License 2.0',
    summary: 'File-level copyleft: modifications to MPL-covered files must be released under MPL, but larger works can use other licenses.',
    variants: ['MPL-1.1', 'MPL-1.0'],
    url: 'https://spdx.org/licenses/MPL-2.0.html',
    text: 'This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.\n\nIf it is not possible or desirable to put the notice in a particular file, then You may include the notice in a location (such as a LICENSE file in a relevant directory) where a recipient would be likely to look for such a notice.',
  },
  {
    id: 'ISC',
    name: 'ISC License',
    summary: 'A permissive license similar to MIT but with simpler language. Allows use, copy, modify, and distribute with the copyright notice preserved.',
    variants: ['MIT'],
    url: 'https://spdx.org/licenses/ISC.html',
    text: 'Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.\n\nTHE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.',
  },
  {
    id: 'Unlicense',
    name: 'The Unlicense',
    summary: 'Public domain dedication: grants everyone permission to use, copy, modify, and distribute the software for any purpose, with no conditions.',
    variants: ['CC0-1.0'],
    url: 'https://spdx.org/licenses/Unlicense.html',
    text: 'This is free and unencumbered software released into the public domain.\n\nAnyone is free to copy, modify, publish, use, compile, sell, or distribute this software, either in source code form or as a compiled binary, for any purpose, commercial or non-commercial, and by any means.\n\nIn jurisdictions that recognize copyright laws, the author or authors of this software dedicate any and all copyright interest in the software to the public domain. We make this dedication for the benefit of the public at large and to the detriment of our heirs and successors. We intend this dedication to be an overt act of relinquishment in perpetuity of all present and future rights to this software under copyright law.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.',
  },
  {
    id: 'CC0-1.0',
    name: 'Creative Commons Zero v1.0 Universal',
    summary: 'Public domain dedication for creative works. Waives all rights to the extent possible under law, allowing unrestricted use.',
    variants: ['Unlicense'],
    url: 'https://spdx.org/licenses/CC0-1.0.html',
    text: 'The person who associated a work with this deed has dedicated the work to the public domain by waiving all of his or her rights to the work worldwide under copyright law, including all related and neighboring rights, to the extent allowed by law.\n\nYou can copy, modify, distribute and perform the work, even for commercial purposes, all without asking permission. See Other Information below.\n\nIn no way are the patent or trademark rights of any person affected by CC0, nor are the rights that other persons may have in the work or in how the work is used, such as publicity or privacy rights.\n\nUnless expressly stated otherwise, the person who associated a work with this deed makes no warranties about the work, and disclaims liability for all uses of the work, to the fullest extent permitted by applicable law.',
  },
  {
    id: 'EPL-2.0',
    name: 'Eclipse Public License 2.0',
    summary: 'A weak copyleft license used by Eclipse projects. Allows linking with other code, but modifications to EPL-covered files must be released under EPL.',
    variants: ['EPL-1.0'],
    url: 'https://spdx.org/licenses/EPL-2.0.html',
    text: 'This program and the accompanying materials are made available under the terms of the Eclipse Public License 2.0 which is available at https://www.eclipse.org/legal/epl-2.0/.\n\nThis Source Code may also be made available under the following Secondary Licenses when the conditions for such availability set forth in the Eclipse Public License 2.0 are satisfied: Secondary Licenses are GNU General Public License, version 2.0 with the GNU Classpath Exception.',
  },
  {
    id: 'Zlib',
    name: 'zlib License',
    summary: 'A permissive license for the zlib compression library. Allows use, modification, and distribution with the copyright notice preserved.',
    variants: ['libpng'],
    url: 'https://spdx.org/licenses/Zlib.html',
    text: 'This software is provided "as-is", without any express or implied warranty. In no event will the authors be held liable for any damages arising from the use of this software.\n\nPermission is granted to anyone to use this software for any purpose, including commercial applications, and to alter it and redistribute it freely, subject to the following restrictions:\n\n1. The origin of this software must not be misrepresented; you must not claim that you wrote the original software. If you use this software in a product, an acknowledgment in the product documentation would be appreciated but is not required.\n2. Altered source versions must be plainly marked as such, and must not be misrepresented as being the original software.\n3. This notice may not be removed or altered from any source distribution.',
  },
]

const DEFAULTS = {
  lastQuery: '' as string,
}

export function DeveloperSpdxLicenseResolverTool() {
  const [query, setQuery] = useState('')
  const [resolved, setResolved] = useState<LicenseEntry | null>(null)

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return LICENSES.slice(0, 5)
    return LICENSES.filter(
      (l) =>
        l.id.toLowerCase().includes(q) ||
        l.name.toLowerCase().includes(q) ||
        l.variants.some((v) => v.toLowerCase().includes(q)),
    ).slice(0, 8)
  }, [query])

  const resolve = useCallback(
    (input?: string) => {
      const raw = (input ?? query).trim()
      if (!raw) {
        toast.error('Type a license identifier or name first.')
        return
      }
      const lower = raw.toLowerCase()
      const found = LICENSES.find(
        (l) =>
          l.id.toLowerCase() === lower ||
          l.name.toLowerCase() === lower ||
          l.variants.some((v) => v.toLowerCase() === lower),
      )
      if (found) {
        setResolved(found)
      } else {
        setResolved(null)
        toast.error(`No SPDX license found for "${raw}".`)
      }
    },
    [query],
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The full SPDX license list is bundled in this page, so lookups run on this device." />
      <div className="space-y-2">
        <Label htmlFor="license-query">License identifier or name</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="license-query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') resolve()
            }}
            placeholder="e.g. MIT, Apache-2.0, GPL-3.0-only"
            className="min-h-11 flex-1"
            autoComplete="off"
          />
          <Button onClick={() => resolve()} className="min-h-11 sm:w-auto">
            Resolve
          </Button>
        </div>
        {suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {suggestions.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  setQuery(l.id)
                  resolve(l.id)
                }}
                className="min-h-11 rounded-md border border-border bg-background px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                {l.id}
              </button>
            ))}
          </div>
        )}
      </div>

      {resolved && (
        <div className="space-y-4 rounded-lg border border-border p-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold">{resolved.name}</h3>
              <Badge variant="secondary">{resolved.id}</Badge>
            </div>
            {resolved.variants.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Variants: {resolved.variants.join(', ')}
              </p>
            )}
          </div>
          <Separator />
          <div className="space-y-2">
            <h4 className="text-sm font-medium">What it allows</h4>
            <p className="text-sm text-muted-foreground">{resolved.summary}</p>
          </div>
          <Separator />
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-medium">Full license text</h4>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyWithFeedback(resolved.text)}
                >
                  Copy text
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  asChild
                >
                  <a href={resolved.url} target="_blank" rel="noopener noreferrer">
                    Official page
                  </a>
                </Button>
              </div>
            </div>
            <pre className="max-h-64 overflow-auto rounded-md border border-border bg-background p-3 text-xs leading-relaxed text-muted-foreground">
              {resolved.text}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}
