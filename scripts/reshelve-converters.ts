// Re-shelve the converters shelf after the mercury/m1 landing: the pipeline
// filed ratio guides, checkers, fitment lookups and life schedulers under
// converters, diluting a shelf whose identity is real conversions. This
// script moves an explicit, reviewed list to their proper homes. It fails
// loudly unless every id is found and every move applied exactly once.
// Run: bun scripts/reshelve-converters.ts
import { readFileSync, writeFileSync } from 'node:fs'

const FILE = 'src/lib/registry-fragments/mercury-m1.ts'

// id -> target category. Reviewed one by one against each tool's name and
// tagline; only converters -> calculators / everyday / text / developer.
const MOVES: Record<string, string> = {
  // aquarium and bike math
  'aquarium-co2-bubble': 'calculators',
  'aquarium-gallonage': 'calculators',
  'aquarium-light-par': 'calculators',
  'aquarium-salt-mix': 'calculators',
  'aquarium-substrate-depth': 'calculators',
  'bike-cassette-gear-ratio': 'calculators',
  'bike-chain-wear-checker': 'calculators',
  'bike-reach-stack-fitter': 'calculators',
  'bike-rotor-size-match': 'calculators',
  'bike-suspension-sag-setup': 'calculators',
  // vehicle and workshop reference sizing
  'crank-angle-timing-calc': 'calculators',
  'drive-belt-length-calc': 'calculators',
  'gear-ratio-cadence': 'calculators',
  'paint-mixing-ratio-calc': 'calculators',
  'inks-pot-life-timer': 'calculators',
  'car-battery-group-size': 'calculators',
  'car-oil-viscosity-guide': 'calculators',
  'car-tire-size-upgrade': 'calculators',
  'lug-nut-size-matrix': 'calculators',
  'bolt-pitch-gauge': 'calculators',
  'filter-thread-identifier': 'calculators',
  'starter-bolt-pattern': 'calculators',
  'valve-shim-thickness': 'calculators',
  'sewing-needle-size-match': 'calculators',
  'paper-kraft-weight-guide': 'calculators',
  // phone utilities with arithmetic
  'phone-battery-drain-estimator': 'calculators',
  'phone-storage-photo-size': 'calculators',
  'phone-notch-ratio-tester': 'calculators',
  'phone-contrast-reading-check': 'calculators',
  'phone-dark-mode-checker': 'calculators',
  'deposit-split-planner': 'calculators',
  // personal care, home and shared-life organizers
  'makeup-skincare-pairing': 'everyday',
  'skincare-patch-test-guide': 'everyday',
  'skincare-routine-scheduler': 'everyday',
  'spf-uv-index-advisor': 'everyday',
  'sun-exposure-recommender': 'everyday',
  'roommate-expense-divider': 'everyday',
  'shared-grocery-tally': 'everyday',
  'phone-app-usage-time-balancer': 'everyday',
  'expiry-date-tracker': 'everyday',
  'room-shuffle-picker': 'everyday',
  // text and study work
  'braille-text': 'text',
  'mnemonic-acronym-builder': 'text',
  'study-notes-compressor': 'text',
  // developer reference
  'ascii-table': 'developer',
}

const src = readFileSync(FILE, 'utf8')
let out = src
const applied = new Set<string>()
for (const [id, cat] of Object.entries(MOVES)) {
  const re = new RegExp(
    `(id: '${id}',\\n    name: '[^']*',\\n    category: ')converters(')`,
  )
  if (!re.test(out)) {
    console.error(`NOT FOUND or already moved: ${id}`)
    process.exit(1)
  }
  out = out.replace(re, `$1${cat}$2`)
  applied.add(id)
}
if (applied.size !== Object.keys(MOVES).length) {
  console.error(`applied ${applied.size} of ${Object.keys(MOVES).length} moves`)
  process.exit(1)
}
writeFileSync(FILE, out)
console.log(`moved ${applied.size} tools out of converters`)
