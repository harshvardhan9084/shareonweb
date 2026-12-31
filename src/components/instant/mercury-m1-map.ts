import type React from 'react'

// Mercury batch m1 component map — spread into instant-tool-map.ts.
// Single-tool preview wiring (ohms-law); superseded by the full map at merge.

import { OhmsLawTool } from '@/components/instant/ohms-law-tool'

export const M1_TOOL_MAP: Record<string, React.ComponentType> = {
  'ohms-law': OhmsLawTool,
}
