'use client'

// Maps registry icon keys to lucide icons.

import { cn } from '@/lib/utils'
import {
  Archive,
  ArrowRightLeft,
  AudioLines,
  Award,
  Baby,
  Banknote,
  Barcode,
  BookOpen,
  Braces,
  Brush,
  Briefcase,
  Calculator,
  CalendarClock,
  CalendarDays,
  Camera,
  CaseSensitive,
  Captions,
  CircleDot,
  Clock,
  Code,
  Dices,
  Diff,
  Divide,
  Dumbbell,
  Expand,
  Eraser,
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
  LifeBuoy,
  ListChecks,
  ListTodo,
  Lock,
  MapPin,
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
  Paintbrush,
  Palette,
  Percent,
  Phone,
  Pointer,
  Presentation,
  Projector,
  QrCode,
  Radio,
  RadioTower,
  ReceiptText,
  Regex,
  Scale,
  Shuffle,
  Signature,
  Smartphone,
  Smile,
  Sparkles,
  Speech,
  Stamp,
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
  Zap,
  type LucideIcon,
} from 'lucide-react'

const ICON_MAP: Record<string, LucideIcon> = {
  video: Video,
  users: Users,
  phone: Phone,
  briefcase: Briefcase,
  school: GraduationCap,
  presentation: Presentation,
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
  // category + brand icons
  way: Waypoints,
  screencast: Monitor,
}

export function AppIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name] ?? Sparkles
  return <Icon className={className} aria-hidden="true" />
}

// The ShareOnWeb mark (v9): "the S+W share network" — redrawn from the
// owner's outline inspiration (the SW sketch): seven share nodes joined by
// DOUBLE parallel lines (the 2-line/3-dot share glyph DNA, repeated), two
// diamonds sharing the central hub — the serpentine reads S, the mirrored
// lower pair reads W, and the globe (meridian + equator + ring) sits at the
// very center of the canvas behind the hub, exactly as the owner described
// ("contains S and W and the globe icon in very center"). Paint order
// matches the sketch: globe first, connectors over it (they pass through the
// ring band and terminate at the hub), nodes on top. The composition fills
// the canvas far better than v8 (4 nodes + 3 strokes + corner globe) — the
// owner's "so empty" note. Drawn inline (not an <img>) so the favicon, the
// PWA icons and the in-app marks are the same drawing. Source of truth:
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
      {/* the double-line connectors: eight edges, two parallel strokes each */}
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
        <path d="M98.7 344.5 L250.7 440.5" />
        <path d="M109.3 327.5 L261.3 423.5" />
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
