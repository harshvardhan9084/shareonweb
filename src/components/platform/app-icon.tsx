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

// The ShareOnWeb mark (v7b): "the mirrored share S" — the owner's directive,
// followed literally this time: two standard 2-line/3-dot share icons,
// mirrored and staggered, forming an S; the top glyph's target node is a
// globe (🌐) — the web everything shares through. Top glyph reads "share INTO
// the web" (devices → globe), bottom glyph reads "the web hands off onward"
// (sources → node). Drawn inline (not an <img>) so the favicon, the PWA
// icons and the in-app marks are the same drawing. Source of truth:
// brand/*.svg (see brand/README.md); geometry mirrored there — keep in sync.
// Colours come from tokens.css (--brand-node / --brand-edge) so dark mode can
// brighten them; "mono" swaps everything for currentColor.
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
      {/* connectors first so nodes sit on top */}
      <g stroke={edge} strokeWidth={28} strokeLinecap="round" fill="none">
        <path d="M300 84 L192 158" />
        <path d="M300 232 L192 158" />
        <path d="M212 296 L372 362" />
        <path d="M212 428 L372 362" />
      </g>
      {/* the globe — the web, where the top share lands */}
      <g fill="none">
        <circle cx="160" cy="158" r="46" stroke={edge} strokeWidth={16} />
        <ellipse cx="160" cy="158" rx="20" ry="46" stroke={node} strokeWidth={13} />
        <path d="M114 158 H206" stroke={node} strokeWidth={13} />
      </g>
      {/* share nodes */}
      <circle cx="300" cy="84" r="30" fill={node} />
      <circle cx="300" cy="232" r="30" fill={node} />
      <circle cx="212" cy="296" r="30" fill={node} />
      <circle cx="212" cy="428" r="30" fill={node} />
      <circle cx="372" cy="362" r="30" fill={node} />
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
