import type { AppDef } from '@/lib/registry'

// Q14 — the broader-thinking five, second count. The discovery pass walked
// every shelf first and checked each candidate against the full 244-tool
// registry before anything was written — the same dedupe discipline Q12 and
// Q13 ran, and it rejected five ideas in the same breath: a random team
// splitter (Random Picker Studio's Groups mode already deals names into
// balanced teams), a TDEE and calorie calculator (Body Metrics Studio computes
// BMR, TDEE and calorie targets by the published Mifflin-St Jeor math), a
// pomodoro timer (Timer Studio runs configurable pomodoro and tabata cycles on
// timestamp-accurate clocks), a tap-tempo BPM counter (Sound Tools' metronome
// already carries tap tempo, averaged over the last four taps) and a currency
// converter (it needs live exchange rates, and a tab with no network code
// cannot quote a rate honestly — Unit Converter's scope stays at exact
// published factors). Five jobs nobody owned: the script scroll for recording
// video, the training zones behind the searches heart-rate tools answer, the
// cash drawer tally small shops run by hand, the permission bits every
// developer meets in a terminal, and the moon's schedule — Sun Times owns the
// sun, this is the moon's page. All five are instant, all five compute in the
// tab with no network code, and none of them keeps a localStorage key —
// reload resets every panel, which for these jobs is the honest default.

export const Q14_APPS: AppDef[] = [
  {
    id: 'teleprompter',
    name: 'Teleprompter',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline:
      'Scroll your script at your own reading speed in a mirrorable, fullscreen reader \u2014 so the take happens in one pass, not eleven.',
    description:
      'Teleprompter is the reading surface for the recording you are about to make in another window: paste the script, set a speed, and the words scroll at a rate you can actually read while the camera rolls. The speed is words per minute, 60 to 300, adjustable mid-run \u2014 because the speed you rehearse at is not always the speed your mouth settles into. The scroll is driven by performance.now() timestamps in a requestAnimationFrame loop, the same throttle-proof discipline Timer Studio runs on, so a browser that throttles the tab mid-take cannot make the scroll drift or stall; the words keep moving at the rate you set. The estimate is printed before you press start: the word count and the running time at your current speed, so you know whether the script fits the video\u2019s length before the red light is on. Mirror mode flips the text horizontally for beam-splitter rigs that bounce the screen into the camera\u2019s lens, and fullscreen puts the words phone-sized and edge to edge for the propped-up-phone setup. A 3-2-1 countdown separates pressing start from the first word, live progress and words-remaining run down the side of the read, and a wake-lock keeps a phone\u2019s screen awake while rolling. The honest scope: this page is a reader, not a camera \u2014 the recorder runs elsewhere (the site\u2019s own Screen Recorder is one option), and the script lives in this tab and nowhere else. No upload code exists on the page, and no localStorage key does either: reload wipes the script, which for a draft you are about to read aloud is the honest default.',
    icon: 'scan-text',
    intents: [
      'teleprompter online',
      'teleprompter free',
      'script teleprompter',
      'autocue online',
      'video script reader',
      'prompter for youtube',
    ],
    features: [
      'Scroll speed in words per minute from 60 to 300, adjustable mid-run without losing your place',
      'Mirror mode for beam-splitter rigs and fullscreen for the phone propped beside the camera',
      'Timestamp-driven scrolling (performance.now + rAF), so a throttled tab cannot drift mid-read',
      'Word count and estimated running time printed before you start, recomputed live with the speed',
      'A 3-2-1 countdown, live progress and words remaining, and a wake-lock for the phone screen',
      'No storage: the script lives in the tab and vanishes on reload \u2014 nothing uploaded, nothing kept',
    ],
    howItWorks: [
      'Paste or type the script; the panel counts the words and estimates the run at your current speed',
      'Set words per minute, font size, width and mirror, press start, and read through the 3-2-1 countdown',
      'Nudge the speed while rolling if your pace changes, pause or restart, and fullscreen when the take begins',
    ],
    deviceNote:
      'Runs entirely on this device: the scroll is timestamp arithmetic in a requestAnimationFrame loop, with no network code and nothing recorded or uploaded. Nothing is stored \u2014 no localStorage key exists, so reload clears the script entirely. The wake-lock keeps a phone screen awake while the read is running.',
  },
  {
    id: 'heart-rate-zones',
    name: 'Heart Rate Zones',
    category: 'calculators',
    status: 'live',
    kind: 'instant',
    tagline:
      'Five training zones from your max-heart-rate estimate \u2014 percent-of-max or the Karvonen formula with resting HR, every formula printed beside its numbers.',
    description:
      'Heart Rate Zones answers the question every training plan assumes you already answered: where, in beats per minute, are zone 2 through zone 5 for your body? The inputs are yours to give \u2014 an age, an optional resting heart rate, and the choices that actually change the answer. Two published max-heart-rate estimates sit side by side: the classic 220 \u2212 age and the Tanaka equation (208 \u2212 0.7 \u00d7 age), which the research moved to because 220 \u2212 age drifts high for younger people and low for older ones \u2014 you see both numbers, pick the one your plan names, and the formula you chose is printed with your values in it. Two zone methods follow: the classic percent-of-max bands (50, 60, 70, 80, 90 percent boundaries) and the Karvonen formula, which works from heart-rate reserve \u2014 target = resting + (max \u2212 resting) \u00d7 intensity \u2014 the method that keeps a fitter heart\u2019s zones honest instead of flattened toward zero. The five zones land as a table with their conventional labels (recovery, aerobic, tempo, threshold, VO2 max), each boundary in beats per minute, and the arithmetic shown beside every row so the table is checkable rather than trusted. The honesty the page owes: a max-heart-rate formula is a population estimate with roughly \u00b110\u201312 bpm of individual scatter, the zone labels are conventions that shift between schools of training, and the resting rate you type matters more than any formula \u2014 this is a map for your own plan, not a prescription, and nothing here is medical advice. Out-of-range inputs are refused with the limit named, a sample fills the panel in one click, and nothing is stored \u2014 reload resets it.',
    icon: 'heart-pulse',
    intents: [
      'heart rate zones',
      'target heart rate calculator',
      'karvonen formula calculator',
      'max heart rate calculator',
      'training zones calculator',
      'fat burning heart rate zone',
    ],
    features: [
      'Two published max-HR estimates \u2014 Tanaka (208 \u2212 0.7 \u00d7 age) and the classic 220 \u2212 age \u2014 shown side by side with the chosen one driving the zones',
      'Percent-of-max zones at the 50/60/70/80/90 boundaries, or the Karvonen formula from your own resting heart rate',
      'Five zones with their conventional labels, every boundary in bpm, the arithmetic printed beside each row',
      'Resting HR guarded to a sensible range and refused with the limit named; a sample fills the panel',
      'The scatter stated plainly: a formula estimates max HR within roughly \u00b110\u201312 bpm for an individual',
      'No storage: reload resets the panel, and the zones belong to the plan they were computed for',
    ],
    howItWorks: [
      'Type your age, optionally your resting heart rate, and pick the max-HR estimate your plan uses',
      'Choose percent-of-max or Karvonen; the five-zone table fills with every formula shown beside its numbers',
      'Read the boundaries, use them as the map your plan assumes, and reset by closing the tab',
    ],
    deviceNote:
      'Runs entirely on this device: subtraction, multiplication and a table \u2014 plain arithmetic computed per keystroke with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the age, the resting rate and the table.',
  },
  {
    id: 'cash-denominations',
    name: 'Cash Denominations',
    category: 'business',
    status: 'live',
    kind: 'instant',
    tagline:
      'Tally a cash drawer by counting notes and coins, or split any amount into the fewest pieces \u2014 both directions on one page, with the math shown.',
    description:
      'Cash Denominations does the two jobs a cash drawer asks for, and neither one uploads anything. Count mode is the end-of-day tally small shops run by hand on paper: a row per denomination \u2014 the Indian series of 500, 200, 100, 50, 20, 10, 5, 2 and 1 rides as the default because that is who asked \u2014 type the piece count on each row, and the per-row subtotals, the piece count and the grand total fill live, with rows you can remove and custom denominations you can add, so any currency\u2019s series tallies on the same page in plain numbers with no symbol imposed. Split mode is the change drawer\u2019s other question: type an amount, and the greedy largest-first pass breaks it into the fewest pieces, each denomination\u2019s piece count shown with its subtotal \u2014 and the honesty is printed where it belongs: greedy is provably minimal for canonical systems like the Indian note series and US coins, and merely a convention elsewhere; a remainder that the rows present cannot represent is named, not swallowed. Non-integer or negative counts are refused with the reason named, a sample fills the sheet in one click, and the whole job is row-sum arithmetic in this tab. No storage \u2014 no localStorage key exists, so reload clears every count, and the drawer\u2019s numbers belong to the shift they were counted in.',
    icon: 'banknote',
    intents: [
      'cash denomination calculator',
      'cash counting sheet',
      'denomination breakdown',
      'money counting calculator',
      'cash drawer tally',
      'change breakdown calculator',
    ],
    features: [
      'Count mode: piece counts per denomination with per-row subtotals, piece totals and the grand total live',
      'Split mode: any amount broken into the fewest pieces, with a remainder the rows cannot represent named',
      'The Indian series rides as the default rows; rows are editable and removable, so any currency tallies',
      'Greedy largest-first stated as provably minimal for canonical series and merely a convention elsewhere',
      'Negative or non-integer counts refused with the reason named; a sample fills the sheet in one click',
      'No storage: reload clears every count, and nothing about the drawer is remembered',
    ],
    howItWorks: [
      'Pick Count or Split, then edit the rows \u2014 remove a denomination, add your own, match the cash in hand',
      'Count: type the pieces per row and read subtotals and the total; Split: type the amount and read the breakdown',
      'Clear and start the next drawer; close the tab and nothing remains',
    ],
    deviceNote:
      'Runs entirely on this device: row sums and a greedy breakdown \u2014 plain arithmetic with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears every count and the custom rows.',
  },
  {
    id: 'chmod-calculator',
    name: 'Chmod Calculator',
    category: 'developer',
    status: 'live',
    kind: 'instant',
    tagline:
      'Owner, group and other checkboxes flip the octal and the symbolic both ways \u2014 setuid, setgid and sticky included, the command line printed ready to paste.',
    description:
      'Chmod Calculator turns the permission question into the command, and it works in both directions because the question arrives both ways. Tick read, write and execute for owner, group and other \u2014 or type the octal digits \u2014 and the two views stay in sync, because they are the same three bits per class shown twice. Beside the octal sit the parts calculators usually skip: the numeric breakdown per class (4+2+1, shown so the octal is checkable), the symbolic string (rwxr-xr-x), and the ready-to-paste command in both of its forms \u2014 chmod 755 file and the symbolic chmod u=rwx,g=rx,o=rx file \u2014 with the filename yours to edit. The special bits are a fourth digit with their meanings stated one line at a time: setuid (run as the file\u2019s owner), setgid (run as the group, or inherit the directory\u2019s group), sticky (deletion restricted to owners \u2014 the /tmp behavior), rendered honestly in the symbolic string (s versus S when the execute bit is missing) and carrying the classic caveat that setuid on interpreted scripts is ignored on many systems. The presets cover the everyday numbers \u2014 755, 644, 600, 700, 640, 664 \u2014 and 777 sits on the list with its own warning on the button, because world-writable is how accidents ship. Malformed octal is refused with the reason named. The honest scope: this page computes permission bits; umask, ACLs, SELinux and Windows filesystems are different machinery it does not pretend to model. No storage \u2014 reload resets every bit.',
    icon: 'terminal',
    intents: [
      'chmod calculator',
      'chmod 755 meaning',
      'unix permissions calculator',
      'file permissions converter',
      'octal permissions',
      'rwx to octal',
    ],
    features: [
      'Checkboxes and octal digits edit both ways and never disagree \u2014 the sync is the tool',
      'The numeric breakdown (4+2+1 per class) and the symbolic string printed beside the octal',
      'The command in both forms: chmod 755 file and the u=,g=,o= symbolic equivalent, filename editable',
      'setuid, setgid and sticky as an honest fourth digit \u2014 meanings stated, s/S rendering exact, the script caveat named',
      'Everyday presets one click away, with 777 carrying its world-writable warning on the button itself',
      'No storage: reload resets every bit, and nothing about your files is known to the page',
    ],
    howItWorks: [
      'Tick the permission boxes or type the octal digits \u2014 the other view, the breakdown and the symbolic string update as you edit',
      'Toggle the special bits when the job needs them; the symbolic form and the commands follow honestly',
      'Copy the command you need, or start from a preset and adjust',
    ],
    deviceNote:
      'Runs entirely on this device: three-bit arithmetic per class, computed per keystroke with no library and no network code. Nothing is stored \u2014 no localStorage key exists, so reload clears the checkboxes, the digits and the filename.',
  },
  {
    id: 'moon-phase',
    name: 'Moon Phase',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    tagline:
      'The moon\u2019s phase, illumination and age for any date and time, plus the next four major phases \u2014 computed from the synodic arithmetic and labeled the approximation it is.',
    description:
      'Moon Phase computes the moon\u2019s schedule for a moment you pick \u2014 this one, or any date in the past or future \u2014 from the published synodic arithmetic rather than a lookup table: the days elapsed since a known new moon (2000-01-06 18:14 UTC) divided into the 29.53-day synodic month. The panel answers with the phase name from the conventional eight bands, the illuminated fraction from the trigonometric term (1 \u2212 cos 2\u03c0age) / 2 printed with its inputs, and the moon\u2019s age in days \u2014 how far into the current lunation the moment sits. Below it, the next four major phases \u2014 new moon, first quarter, full moon, last quarter \u2014 compute forward from the same age, each shown in UTC and in the device\u2019s timezone with the convention stated: the moon does not care about zones, so for a moment far from you, the UTC column is the ground truth. The accuracy is stated on the page instead of hidden: the mean-synodic arithmetic ignores the orbit\u2019s eccentricity, so phase boundaries carry roughly \u00b11 day of honest error, and an answer read at a boundary should be read as \u201cabout this phase\u201d \u2014 Sun Times runs the same disclosure for the sun\u2019s schedule, and this is its moon-facing sibling. A historical sample (the Apollo 11 landing moment, converted to your timezone for the field) and a copyable one-line summary ride along. Nothing is stored \u2014 reload resets the date, and the moon does not care what you asked it last time.',
    icon: 'moon',
    intents: [
      'moon phase today',
      'moon phase calculator',
      'current moon phase',
      'next full moon date',
      'next new moon',
      'lunar phase calendar',
    ],
    features: [
      'Phase name, illumination percent and moon age for any date and time, defaulting to this moment',
      'The next four major phases \u2014 new, first quarter, full, last quarter \u2014 in UTC and the device\u2019s timezone',
      'The anchor (2000-01-06 18:14 UTC) and the 29.53-day synodic month printed with the arithmetic',
      'The error named where it belongs: mean-synodic boundaries carry roughly \u00b11 day near the edges',
      'A historical sample (the Apollo 11 landing moment) and a copyable one-line summary',
      'No storage: reload resets the date, and nothing about your questions is remembered',
    ],
    howItWorks: [
      'Open the page for now, or pick any date and time \u2014 past or future',
      'Read the phase, the illumination, the age and the next four major phases in UTC and your timezone',
      'Copy the summary or change the date to watch the lunation move',
    ],
    deviceNote:
      'Runs entirely on this device: the synodic arithmetic is hand-written in this tab with no library and no network call \u2014 the same discipline as Sunrise & Sunset Times, its sun-facing sibling. Nothing is stored \u2014 no localStorage key exists, and reload clears the panel.',
  },
]

// The Q14 SEO layer, same fragment discipline as Q8, Q11, Q12 and Q13 and the
// same honesty rule: every sentence here mirrors behavior the page actually
// ships.
export const Q14_SEO_TITLES: Record<string, string> = {
  teleprompter: 'Teleprompter \u2014 scroll your script, mirrored, fullscreen',
  'heart-rate-zones': 'Heart Rate Zones \u2014 Karvonen and percent-of-max ranges',
  'cash-denominations': 'Cash Denominations \u2014 tally a drawer or split an amount',
  'chmod-calculator': 'Chmod Calculator \u2014 octal, symbolic and the command',
  'moon-phase': 'Moon Phase \u2014 phase, illumination and next major phases',
}

export const Q14_SEO_DESCRIPTIONS: Record<string, string> = {
  teleprompter:
    'Scroll a script at your own words-per-minute in a mirrorable fullscreen reader, with a countdown, live progress and a throttle-proof clock. Runs in this tab.',
  'heart-rate-zones':
    'Five training zones from your age and resting heart rate, by percent-of-max or the Karvonen formula, with every formula printed beside its numbers. Computed in this tab.',
  'cash-denominations':
    'Count a cash drawer denomination by denomination or split an amount into the fewest pieces. Editable rows fit any currency. Nothing uploaded, nothing stored.',
  'chmod-calculator':
    'Tick the permission boxes or type the octal \u2014 symbolic string, numeric breakdown, special bits and the ready-to-paste command, computed in this tab.',
  'moon-phase':
    'The moon phase, illumination and age for any date, plus the next four major phases in UTC and your timezone. Honest arithmetic, computed in this tab.',
}
