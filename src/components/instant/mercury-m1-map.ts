import type React from 'react'

// Mercury batch m1 component map — spread into instant-tool-map.ts.

import { XmlFormatterTool } from '@/components/instant/xml-formatter-tool'
import { XmlToJsonTool } from '@/components/instant/xml-to-json-tool'
import { XorCipherTool } from '@/components/instant/xor-cipher-tool'
import { XssEscapeTool } from '@/components/instant/xss-escape-tool'
import { YamlFormatterTool } from '@/components/instant/yaml-formatter-tool'
import { ZalgoTextTool } from '@/components/instant/zalgo-text-tool'

export const M1_TOOL_MAP: Record<string, React.ComponentType> = {
  'xml-formatter': XmlFormatterTool,
  'xml-to-json': XmlToJsonTool,
  'xor-cipher': XorCipherTool,
  'xss-escape': XssEscapeTool,
  'yaml-formatter': YamlFormatterTool,
  'zalgo-text': ZalgoTextTool,
}
