'use client'

// Maps registry icon keys to lucide icons.

import { cn } from '@/lib/utils'
import {
  AppWindow,
  Archive,
  ArrowRightLeft,
  AudioLines,
  Award,
  LayoutTemplate,
  Baby,
  Banknote,
  Barcode,
  BookMarked,
  BookOpen,
  Bot,
  Braces,
  Webhook,
  Brush,
  Briefcase,
  BriefcaseBusiness,
  Car,
  Repeat,
  UserCheck,
  Calculator,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Camera,
  CaseSensitive,
  Captions,
  CircleDot,
  Clock,
  Code,
  Coins,
  Database,
  Dices,
  Diff,
  Divide,
  Dumbbell,
  Expand,
  Eraser,
  Flame,
  FileOutput,
  ReceiptIndianRupee,
  ImageMinus,
  FileCog,
  FileCode2,
  FileDown,
  FileImage,
  FileJson,
  FileKey,
  FileSearch,
  FileSpreadsheet,
  FileStack,
  FileText,
  FileUser,
  Fingerprint,
  Film,
  Footprints,
  FolderUp,
  Frame,
  Gauge,
  Globe2,
  GraduationCap,
  HandHelping,
  HeartPulse,
  Image,
  ImageDown,
  Images,
  KeyRound,
  Keyboard,
  Landmark,
  Languages,
  Layers,
  LifeBuoy,
  Link2,
  ListChecks,
  ListTodo,
  Lock,
  Mail,
  MapPin,
  MessageSquareText,
  MessagesSquare,
  Binary,
  CalendarPlus,
  ChartColumn,
  ChartLine,
  Contact,
  Laugh,
  Ruler,
  Shapes,
  Mic,
  Monitor,
  MonitorSmartphone,
  MonitorUp,
  MousePointerClick,
  Network,
  NotebookPen,
  Paintbrush,
  PaintRoller,
  Palette,
  Percent,
  Phone,
  Pointer,
  Presentation,
  PenTool,
  Pill,
  Printer,
  Projector,
  QrCode,
  Rocket,
  Sprout,
  Radio,
  RadioTower,
  ReceiptText,
  Regex,
  Scale,
  ScanSearch,
  ScanText,
  SendHorizontal,
  Server,
  Shuffle,
  Signature,
  Smartphone,
  Smile,
  Sparkles,
  Speech,
  Terminal,
  SpellCheck,
  SquareKanban,
  Stamp,
  Sunrise,
  Sigma,
  FunctionSquare,
  Fuel,
  Volume2,
  Wallet,
  Moon,
  TableProperties,
  Table2,
  Tags,
  TextQuote,
  Timer,
  Type,
  Users,
  Video,
  Waves,
  Waypoints,
  Webcam,
  WashingMachine,
  Weight,
  Wind,
  Zap,
  ClipboardList,
  Clapperboard,
  Coffee,
  Dog,
  IdCard,
  GanttChart,
  Grid2x2,
  PartyPopper,
  Lightbulb,
  Ghost,
  Gamepad2,
  CreditCard,
  Workflow,
  PencilRuler,
  GalleryHorizontalEnd,
  MapPinned,
  LayoutGrid,
  Armchair,
  Utensils,
  BookUser,
  CalendarRange,
  House,
  type LucideIcon,
} from 'lucide-react'

const ICON_MAP: Record<string, LucideIcon> = {
  video: Video,
  users: Users,
  phone: Phone,
  briefcase: Briefcase,
  school: GraduationCap,
  presentation: Presentation,
  'layout-template': LayoutTemplate,
  'pen-tool': PenTool,
  monitor: MonitorUp,
  zap: Zap,
  transfer: ArrowRightLeft,
  folder: FolderUp,
  qr: QrCode,
  brush: Brush,
  chat: MessagesSquare,
  doc: FileText,
  code: Code,
  slides: Projector,
  help: HandHelping,
  'pointer-click': MousePointerClick,
  pointer: Pointer,
  lifesaver: LifeBuoy,
  radio: Radio,
  mic: Mic,
  camera: Camera,
  baby: Baby,
  tower: RadioTower,
  mappin: MapPin,
  captions: Captions,
  webcam: Webcam,
  audiolines: AudioLines,
  smartphone: Smartphone,
  monitorsmartphone: MonitorSmartphone,
  // instant tool icons
  image: Image,
  fingerprint: Fingerprint,
  braces: Braces,
  // R23: the AI theme's icon (the category rail, the shelf and the stat
  // band's child cards all read it from here)
  sparkles: Sparkles,
  webhook: Webhook,
  type: Type,
  key: KeyRound,
  'file-stack': FileStack,
  'file-scan': FileSearch,
  images: Images,
  sheet: Table2,
  'book-open': BookOpen,
  film: Film,
  frame: Frame,
  'circle-dot': CircleDot,
  expand: Expand,
  archive: Archive,
  'file-tools': FileCog,
  encrypt: Lock,
  'meta-scrub': Eraser,
  'image-minus': ImageMinus,
  gauge: Gauge,
  jwt: FileKey,
  'hash-file-batch': ListChecks,
  cron: Clock,
  diff: Diff,
  dices: Dices,
  uuid: Dices,
  'convert-units': Scale,
  lorem: TextQuote,
  'fake-data': TableProperties,
  'css-tools': Paintbrush,
  'meta-tags': Tags,
  barcode: Barcode,
  calculator: Calculator,
  percentage: Percent,
  'calendar-days': CalendarDays,
  'heart-pulse': HeartPulse,
  landmark: Landmark,
  timer: Timer,
  shuffle: Shuffle,
  regex: Regex,
  'file-spreadsheet': FileSpreadsheet,
  palette: Palette,
  signature: Signature,
  receipt: ReceiptText,
  globe: Globe2,
  'file-image': FileImage,
  'file-code': FileCode2,
  'image-down': ImageDown,
  stamp: Stamp,
  keyboard: Keyboard,
  'file-text': FileText,
  sigma: Sigma,
  banknote: Banknote,
  waves: Waves,
  'case-sensitive': CaseSensitive,
  smile: Smile,
  'file-json': FileJson,
  'file-down': FileDown,
  'calendar-clock': CalendarClock,
  award: Award,
  'list-todo': ListTodo,
  laugh: Laugh,
  shapes: Shapes,
  'key-round': KeyRound,
  'chart-column': ChartColumn,
  'line-chart': ChartLine,
  'file-user': FileUser,
  'table-2': Table2,
  contact: Contact,
  'calendar-plus': CalendarPlus,
  ruler: Ruler,
  'file-search': FileSearch,
  binary: Binary,
  'volume-2': Volume2,
  speech: Speech,
  fuel: Fuel,
  wallet: Wallet,
  moon: Moon,
  footprints: Footprints,
  dumbbell: Dumbbell,
  divide: Divide,
  'function-square': FunctionSquare,
  // Q26 — the settle-up five: the term's marks, the rent book, whose things,
  // the way out of the balances, the pass/fail ledger.
  coins: Coins,
  'list-checks': ListChecks,
  // R17 catalog expansion
  'scan-text': ScanText,
  'scan-search': ScanSearch,
  terminal: Terminal,
  // Q15 — the command translation and the breath clock.
  'arrow-right-left': ArrowRightLeft,
  wind: Wind,
  // Q16 — the agent string teardown, the courier's weight, the paint math.
  'app-window': AppWindow,
  weight: Weight,
  'paint-roller': PaintRoller,
  // Q17 — the care tag, the pet's chart, the status reference, the brew, the paper.
  'washing-machine': WashingMachine,
  dog: Dog,
  server: Server,
  coffee: Coffee,
  printer: Printer,
  'book-marked': BookMarked,
  'send-horizontal': SendHorizontal,
  database: Database,
  'link-2': Link2,
  bot: Bot,
  'message-square-text': MessageSquareText,
  mail: Mail,
  // Q18 — the builder five: the bio page, the timeline, the collage, the event, the form.
  'id-card': IdCard,
  'gantt-chart': GanttChart,
  'grid-2x2': Grid2x2,
  'party-popper': PartyPopper,
  // Q27 — the everyday five: the currency bench, the tax question, the
  // calorie math, the photo sheet, the docx door.
  flame: Flame,
  'file-output': FileOutput,
  'receipt-indian-rupee': ReceiptIndianRupee,
  // R17 phase 2 — the day-2 AI batch and the freelancer tools
  'notebook-pen': NotebookPen,
  languages: Languages,
  'spell-check': SpellCheck,
  layers: Layers,
  'square-kanban': SquareKanban,
  'clipboard-list': ClipboardList,
  'calendar-check': CalendarCheck,
  network: Network,
  // category + brand icons
  way: Waypoints,
  screencast: Monitor,
  // R36 batch — the inspiration-parity tools
  lightbulb: Lightbulb,
  ghost: Ghost,
  'gamepad-2': Gamepad2,
  'credit-card': CreditCard,
  sunrise: Sunrise,
  // Q20 — the long-form five: the book, the screenplay, the schema, the specimen, the newsletter.
  clapperboard: Clapperboard,
  // Q21 — the plan-before-the-thing five: the API contract, the floor plan,
  // the storyboard, the itinerary, the catalog.
  api: Workflow,
  'pencil-ruler': PencilRuler,
  storyboard: GalleryHorizontalEnd,
  'map-pinned': MapPinned,
  'layout-grid': LayoutGrid,
  // Q22 — the life-admin five: the seating chart, the family tree, the meal
  // plan, the workout week, the content month. The tree, the dumbbell and the
  // calendar-days keys already exist above; two new icons join here.
  armchair: Armchair,
  utensils: Utensils,
  // Q23 — the running-record five: the story bible, the roster, the
  // syllabus, the home inventory, the baby log. The school and baby keys
  // already exist above; three new icons join here.
  'book-user': BookUser,
  'calendar-range': CalendarRange,
  house: House,
  // Q24 — the honest-bookkeeping five: the habit month, the recurring
  // charges, the vehicle's history, the attendance grid, the hunt. The
  // wallet key already exists above; four new icons join here.
  repeat: Repeat,
  car: Car,
  'user-check': UserCheck,
  'briefcase-business': BriefcaseBusiness,
  // Q25 — the caretaker five: the season planned before the seed order, the
  // medicines tended, the notes that ship with a version, the fields'
  // meanings written down, the labels composed onto sheets.
  sprout: Sprout,
  pill: Pill,
  rocket: Rocket,
  'table-properties': TableProperties,
  tags: Tags,
}

export function AppIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name] ?? Sparkles
  return <Icon className={className} aria-hidden="true" />
}

// The ShareOnWeb mark (v10): v9's S+W share network with ONE stroke removed,
// per the owner's final note on it — the bottom shape used to be a full V
// (two arms converging on the bottom node); its LEFT arm is gone entirely,
// so the left side now spells S cleanly: top node → upper-left → hub →
// lower-left, one continuous double-line serpentine, nothing else on the
// left edge. The right side keeps the W half: lower-left → hub → lower-right
// → bottom node. The globe (meridian + equator + ring) stays at the very
// center behind the hub. Paint order matches the sketch: globe first,
// connectors over it (they pass through the ring band and terminate at the
// hub), nodes on top. Drawn inline (not an <img>) so the favicon, the PWA
// icons and the in-app marks are the same drawing. Source of truth:
// brand/*.svg (see brand/README.md); geometry mirrored there — keep in
// sync. Colours come from tokens.css (--brand-node / --brand-edge) so dark
// mode can brighten them; "mono" swaps everything for currentColor.
export function BrandMark({
  className,
  variant = 'color',
}: {
  className?: string
  variant?: 'color' | 'mono'
}) {
  const node = variant === 'mono' ? 'currentColor' : 'var(--brand-node)'
  const edge = variant === 'mono' ? 'currentColor' : 'var(--brand-edge)'
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true" focusable="false">
      {/* the globe at the center (painted first: the connectors cross it) */}
      <g fill="none">
        <ellipse cx={256} cy={256} rx={26} ry={66} stroke={node} strokeWidth={10} />
        <path d="M190 256 H322" stroke={node} strokeWidth={10} />
        <circle cx={256} cy={256} r={66} stroke={edge} strokeWidth={13} />
      </g>
      {/* the double-line connectors: seven edges, two parallel strokes each
          (the bottom V's left arm is intentionally absent — v10) */}
      <g stroke={edge} strokeWidth={13} strokeLinecap="round" fill="none">
        <path d="M250.7 71.5 L98.7 167.5" />
        <path d="M261.3 88.5 L109.3 184.5" />
        <path d="M250.7 88.5 L402.7 184.5" />
        <path d="M261.3 71.5 L413.3 167.5" />
        <path d="M99.3 184.8 L251.3 264.8" />
        <path d="M108.7 167.2 L260.7 247.2" />
        <path d="M403.3 167.2 L251.3 247.2" />
        <path d="M412.7 184.8 L260.7 264.8" />
        <path d="M251.3 247.2 L99.3 327.2" />
        <path d="M260.7 264.8 L108.7 344.8" />
        <path d="M251.3 264.8 L403.3 344.8" />
        <path d="M260.7 247.2 L412.7 327.2" />
        <path d="M402.7 327.5 L250.7 423.5" />
        <path d="M413.3 344.5 L261.3 440.5" />
      </g>
      {/* share nodes: six satellites in cyan, the hub in green */}
      <circle cx={256} cy={80} r={28} fill={node} />
      <circle cx={104} cy={176} r={28} fill={node} />
      <circle cx={408} cy={176} r={28} fill={node} />
      <circle cx={256} cy={256} r={40} fill={edge} />
      <circle cx={104} cy={336} r={28} fill={node} />
      <circle cx={408} cy={336} r={28} fill={node} />
      <circle cx={256} cy={432} r={28} fill={node} />
    </svg>
  )
}

// Full lockup: mark + wordmark, for brand-forward surfaces (hero, OG sheet,
// empty states). The wordmark renders in the app display face — the same
// pairing as the favicon tile + header wordmark.
export function BrandLockup({
  className,
  markClassName = 'size-8',
  wordClassName = 'font-display text-xl font-bold tracking-tight',
}: {
  className?: string
  markClassName?: string
  wordClassName?: string
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <BrandMark className={markClassName} />
      <span className={cn(wordClassName, 'text-[var(--brand-wordmark)]')}>ShareOnWeb</span>
    </span>
  )
}
