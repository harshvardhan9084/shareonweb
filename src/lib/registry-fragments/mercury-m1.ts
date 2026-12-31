import type { AppDef } from '@/lib/registry'

// Mercury batch m1 — generated on-device instant tools.
// Single-tool preview wiring (ohms-law): the full 1,243-tool fragment
// lives on the mercury/m1 branch and replaces this file wholesale
// at the full merge.

export const M1_APPS: AppDef[] = [
  {
    id: 'ohms-law',
    name: 'Ohm\'s Law Calculator',
    category: 'calculators',
    status: 'live',
    kind: 'instant',
    tagline: 'Solve voltage, current, resistance, or power from any two known values.',
    description: 'I built this Ohm\'s Law calculator to help you solve for voltage, current, resistance, or power when you know any two of them. Just enter two values and I\'ll compute the other two instantly using Ohm\'s Law and the power formula. Everything runs entirely in this browser tab — no data is ever sent anywhere. The results update when you click Calculate, and you can copy the full solution to your clipboard in one click.',
    icon: 'zap',
    intents: [
      'ohms law calculator',
      'voltage current resistance calculator',
      'calculate power from voltage and current',
      'find resistance from voltage and power',
      'ohms law triangle calculator',
      'solve for current given power and resistance',
      'calculate voltage from current and resistance',
      'power voltage current calculator',
      'ohms law formula calculator',
      'find watts from volts and amps',
    ],
    features: [
      'Solve any two of voltage, current, resistance, power',
      'Live results after clicking Calculate',
      'Copy full solution to clipboard in one click',
      'Clear all fields with a single button',
      'Supports decimal and scientific notation values',
      'Works entirely on-device with no data leaving the tab',
    ],
    howItWorks: [
      'Enter any two known electrical values (voltage, current, resistance, or power).',
      'Click Calculate — the remaining two values are computed instantly using Ohm\'s Law and the power formula.',
      'Copy the complete solution or clear the fields to start a new calculation.',
    ],
    deviceNote: 'This calculator runs entirely on your device using plain browser math. Your values never leave this tab.',
  },
]

export const M1_SEO_TITLES: Record<string, string> = {
  'ohms-law': 'Ohm\'s Law Calculator — solve voltage, current, resistance & power',
}

export const M1_SEO_DESCRIPTIONS: Record<string, string> = {
  'ohms-law': 'Enter any two electrical values and instantly get voltage, current, resistance, and power. Runs 100% in your browser — no upload, no account.',
}

export const M1_SEO_FAQS: Record<string, { q: string; a: string }[]> = {
  'ohms-law': [
    { q: 'How does the Ohm\'s Law calculator work?', a: 'You enter any two known values — voltage, current, resistance, or power — and the tool computes the remaining two when you click Calculate. It uses Ohm\'s Law (V = I × R) and the power formula (P = V × I) to derive the missing values, all within your browser.' },
    { q: 'Do I need to create an account to use this?', a: 'No. This calculator runs entirely on your device using plain browser math. There is no account, no sign-up, and no data is ever transmitted anywhere. Your inputs and results stay in this tab.' },
    { q: 'Can I copy the results?', a: 'Yes. Once you have a solution, the Copy button copies the complete result — voltage, current, resistance, and power — to your clipboard as neatly formatted text you can paste anywhere.' },
    { q: 'What if I enter invalid or negative values?', a: 'The calculator requires two positive numbers. If you enter zero, a negative number, a value that is too large, or leave a field empty, it will show an error toast asking you to enter two positive values before calculating.' },
  ],
}
