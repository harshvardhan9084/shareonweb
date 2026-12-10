'use client'

// Emoji Translator — add emoji to everyday English words, live, three ways.
//
// The dictionary below is this tool's honest product: ~150 hand-curated
// entries (the exact count is computed and shown on the page) covering the
// words people actually write day to day — food, animals, weather, objects,
// feelings. It is NOT a full emoji set, and the coverage line says so every
// time it renders: unmatched words pass through untouched.
//
// Matching rules, stated on the page too:
//  - Whole words only, case-insensitive: "Coffee" matches, "coffeee" does not.
//  - One light stem rule for plurals — after an exact miss, trailing
//    "ies"→"y" (cherries → cherry), then "es" (boxes → box), then "s"
//    (dogs → dog). That is ALL the stemming: "running" matches only if the
//    entry lists it in also[] (run lists "ran", not "running" — unless listed).
//  - Word boundaries come free: the tokenizer matches letter runs, so
//    punctuation and digits stay glued where they were.
//
// The text is TAB MEMORY ONLY — no payload autosave. Reload the page and it
// is gone; nothing is ever transmitted. Only the mode choice persists
// (sow-emoji-translator-settings-v1).

import { useMemo, useState } from 'react'
import { Check, Copy, Languages } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type TranslateMode = 'append' | 'replace' | 'below'

const MODE_LABELS: Array<[TranslateMode, string]> = [
  ['append', 'Append after each matched word'],
  ['replace', 'Replace matched words'],
  ['below', 'Emoji-only line below the text'],
]

// Module-scope DEFAULTS constant — useToolSettings requires a stable identity.
const DEFAULTS = {
  mode: 'append' as TranslateMode,
}

interface DictEntry {
  /** The headword — matched case-insensitively, with the light plural rule. */
  word: string
  emoji: string
  /** Extra whole words that map to the same emoji. */
  also: string[]
}

// 150 curated entries. Emoji appear ONLY as dictionary values (the tool's
// product) — never in buttons, labels or headers.
const DICTIONARY: DictEntry[] = [
  // food & drink
  { word: 'coffee', emoji: '☕', also: ['espresso', 'latte', 'cappuccino', 'mocha'] },
  { word: 'tea', emoji: '🍵', also: ['chai', 'matcha'] },
  { word: 'pizza', emoji: '🍕', also: ['slice'] },
  { word: 'burger', emoji: '🍔', also: ['hamburger', 'cheeseburger'] },
  { word: 'sandwich', emoji: '🥪', also: ['sub'] },
  { word: 'bread', emoji: '🍞', also: ['toast', 'loaf', 'baguette'] },
  { word: 'cheese', emoji: '🧀', also: ['cheddar'] },
  { word: 'egg', emoji: '🥚', also: ['omelette'] },
  { word: 'milk', emoji: '🥛', also: ['milkshake'] },
  { word: 'juice', emoji: '🧃', also: ['smoothie', 'juices'] },
  { word: 'soda', emoji: '🥤', also: ['coke', 'cola', 'lemonade', 'pop'] },
  { word: 'beer', emoji: '🍺', also: ['lager', 'ale', 'pub'] },
  { word: 'wine', emoji: '🍷', also: ['vino', 'merlot'] },
  { word: 'fries', emoji: '🍟', also: ['chips'] },
  { word: 'cake', emoji: '🍰', also: ['cupcake', 'cupcakes', 'dessert'] },
  { word: 'cookie', emoji: '🍪', also: ['biscuit', 'biscuits', 'cookies'] },
  { word: 'donut', emoji: '🍩', also: ['doughnut', 'doughnuts'] },
  { word: 'chocolate', emoji: '🍫', also: ['cocoa', 'chocolates'] },
  { word: 'candy', emoji: '🍬', also: ['sweet', 'sweets', 'lollipop'] },
  { word: 'popcorn', emoji: '🍿', also: [] },
  { word: 'apple', emoji: '🍎', also: ['apples'] },
  { word: 'banana', emoji: '🍌', also: ['bananas'] },
  { word: 'orange', emoji: '🍊', also: ['oranges', 'tangerine'] },
  { word: 'grape', emoji: '🍇', also: ['grapes'] },
  { word: 'strawberry', emoji: '🍓', also: ['strawberries'] },
  { word: 'lemon', emoji: '🍋', also: ['lemons', 'citrus'] },
  { word: 'watermelon', emoji: '🍉', also: ['melon', 'melons'] },
  { word: 'peach', emoji: '🍑', also: ['peaches'] },
  { word: 'cherry', emoji: '🍒', also: ['cherries'] },
  { word: 'mango', emoji: '🥭', also: ['mangoes'] },
  { word: 'pineapple', emoji: '🍍', also: ['pineapples'] },
  { word: 'avocado', emoji: '🥑', also: ['guacamole', 'avocados'] },
  { word: 'carrot', emoji: '🥕', also: ['carrots'] },
  { word: 'corn', emoji: '🌽', also: ['maize'] },
  { word: 'mushroom', emoji: '🍄', also: ['mushrooms'] },
  { word: 'salad', emoji: '🥗', also: ['salads', 'greens'] },
  { word: 'soup', emoji: '🍲', also: ['stew', 'broth', 'chowder', 'soups'] },
  { word: 'rice', emoji: '🍚', also: [] },
  { word: 'noodle', emoji: '🍜', also: ['noodles', 'ramen', 'pasta', 'spaghetti', 'pho', 'udon', 'macaroni'] },
  { word: 'sushi', emoji: '🍣', also: ['sashimi', 'maki'] },
  // animals
  { word: 'cat', emoji: '🐱', also: ['kitty', 'kitten', 'kittens', 'cats'] },
  { word: 'dog', emoji: '🐶', also: ['puppy', 'puppies', 'pup', 'dogs', 'doggo'] },
  { word: 'mouse', emoji: '🐭', also: ['mice'] },
  { word: 'rabbit', emoji: '🐰', also: ['bunny', 'bunnies', 'rabbits'] },
  { word: 'squirrel', emoji: '🐿️', also: ['squirrels'] },
  { word: 'bear', emoji: '🐻', also: ['bears', 'teddy'] },
  { word: 'panda', emoji: '🐼', also: ['pandas'] },
  { word: 'tiger', emoji: '🐯', also: ['tigers'] },
  { word: 'lion', emoji: '🦁', also: ['lions'] },
  { word: 'cow', emoji: '🐮', also: ['cattle', 'cows', 'bull'] },
  { word: 'pig', emoji: '🐷', also: ['pigs', 'piglet', 'hog', 'hogs'] },
  { word: 'sheep', emoji: '🐑', also: ['lamb', 'lambs', 'ewe'] },
  { word: 'goat', emoji: '🐐', also: ['goats'] },
  { word: 'horse', emoji: '🐴', also: ['pony', 'ponies', 'horses', 'mare', 'stallion'] },
  { word: 'elephant', emoji: '🐘', also: ['elephants'] },
  { word: 'monkey', emoji: '🐵', also: ['monkeys', 'ape', 'apes', 'chimp', 'gorilla'] },
  { word: 'frog', emoji: '🐸', also: ['toad', 'toads', 'frogs'] },
  { word: 'snake', emoji: '🐍', also: ['serpent', 'snakes', 'cobra'] },
  { word: 'bird', emoji: '🐦', also: ['birds', 'birdie', 'sparrow', 'robin'] },
  { word: 'owl', emoji: '🦉', also: ['owls'] },
  { word: 'duck', emoji: '🦆', also: ['ducks', 'duckling'] },
  { word: 'penguin', emoji: '🐧', also: ['penguins'] },
  { word: 'turtle', emoji: '🐢', also: ['tortoise', 'tortoises', 'turtles'] },
  { word: 'bee', emoji: '🐝', also: ['bees', 'honeybee', 'bumblebee'] },
  { word: 'butterfly', emoji: '🦋', also: ['butterflies', 'moth', 'moths'] },
  { word: 'spider', emoji: '🕷️', also: ['spiders', 'tarantula'] },
  { word: 'shark', emoji: '🦈', also: ['sharks'] },
  { word: 'whale', emoji: '🐋', also: ['whales'] },
  { word: 'dolphin', emoji: '🐬', also: ['dolphins', 'porpoise'] },
  { word: 'fish', emoji: '🐟', also: ['fishes', 'salmon', 'tuna', 'trout'] },
  // nature & weather
  { word: 'sun', emoji: '☀️', also: ['sunny', 'sunshine', 'sunlight'] },
  { word: 'moon', emoji: '🌙', also: ['moonlight'] },
  { word: 'star', emoji: '⭐', also: ['stars', 'starry'] },
  { word: 'cloud', emoji: '☁️', also: ['clouds', 'cloudy'] },
  { word: 'rain', emoji: '🌧️', also: ['rainy', 'raining', 'rains', 'drizzle', 'downpour'] },
  { word: 'storm', emoji: '⛈️', also: ['thunderstorm', 'stormy', 'storms'] },
  { word: 'lightning', emoji: '⚡', also: ['thunder', 'bolt'] },
  { word: 'snow', emoji: '❄️', also: ['snowy', 'snowing', 'snowflake', 'snowflakes'] },
  { word: 'rainbow', emoji: '🌈', also: ['rainbows'] },
  { word: 'wind', emoji: '💨', also: ['windy', 'breeze', 'breezy'] },
  { word: 'fog', emoji: '🌫️', also: ['foggy', 'mist', 'misty', 'haze'] },
  { word: 'fire', emoji: '🔥', also: ['flame', 'burn', 'burning', 'blaze', 'lit'] },
  { word: 'wave', emoji: '🌊', also: ['waves', 'ocean', 'sea', 'tide', 'tides'] },
  { word: 'mountain', emoji: '⛰️', also: ['mountains', 'hill', 'hills', 'peak', 'cliff'] },
  { word: 'tree', emoji: '🌳', also: ['forest', 'forests', 'woods', 'trees'] },
  { word: 'flower', emoji: '🌸', also: ['blossom', 'bloom', 'flowers', 'floral', 'bouquet', 'blossoms'] },
  { word: 'rose', emoji: '🌹', also: ['roses'] },
  { word: 'leaf', emoji: '🍃', also: ['leaves'] },
  { word: 'earth', emoji: '🌍', also: ['planet', 'world', 'globe'] },
  { word: 'sunset', emoji: '🌇', also: ['dusk', 'sunsets'] },
  { word: 'night', emoji: '🌃', also: ['midnight', 'nighttime'] },
  // objects, tech & places
  { word: 'phone', emoji: '📱', also: ['mobile', 'cellphone', 'smartphone', 'phones', 'iphone'] },
  { word: 'computer', emoji: '💻', also: ['laptop', 'desktop', 'macbook'] },
  { word: 'camera', emoji: '📷', also: ['photo', 'photos', 'photograph', 'picture', 'pictures', 'pic', 'selfie'] },
  { word: 'video', emoji: '📹', also: ['videos', 'movie', 'movies', 'film', 'clip', 'recording'] },
  { word: 'tv', emoji: '📺', also: ['television', 'telly'] },
  { word: 'music', emoji: '🎵', also: ['song', 'songs', 'tune', 'tunes', 'audio', 'melody', 'playlist'] },
  { word: 'guitar', emoji: '🎸', also: ['guitars'] },
  { word: 'headphones', emoji: '🎧', also: ['earphones', 'earbuds'] },
  { word: 'book', emoji: '📚', also: ['books', 'novel', 'novels', 'read', 'reading'] },
  { word: 'newspaper', emoji: '📰', also: ['news', 'press'] },
  { word: 'mail', emoji: '✉️', also: ['letter', 'letters', 'post', 'envelope'] },
  { word: 'email', emoji: '📧', also: ['emails', 'inbox'] },
  { word: 'money', emoji: '💰', also: ['cash', 'dollars', 'bucks', 'funds', 'rich'] },
  { word: 'gift', emoji: '🎁', also: ['present', 'presents'] },
  { word: 'key', emoji: '🔑', also: ['keys'] },
  { word: 'lock', emoji: '🔒', also: ['locked', 'padlock', 'locks'] },
  { word: 'lightbulb', emoji: '💡', also: ['idea', 'ideas', 'bulb'] },
  { word: 'battery', emoji: '🔋', also: ['batteries', 'charging'] },
  { word: 'rocket', emoji: '🚀', also: ['rockets', 'launch'] },
  { word: 'airplane', emoji: '✈️', also: ['plane', 'planes', 'flight', 'flights', 'jet', 'flying', 'airport'] },
  { word: 'car', emoji: '🚗', also: ['cars', 'auto', 'drive', 'driving', 'sedan'] },
  { word: 'taxi', emoji: '🚕', also: ['cab', 'cabs'] },
  { word: 'train', emoji: '🚆', also: ['trains', 'railway', 'subway', 'metro'] },
  { word: 'bike', emoji: '🚲', also: ['bicycle', 'bicycles', 'cycling', 'biking'] },
  { word: 'boat', emoji: '⛵', also: ['ship', 'ships', 'sail', 'sailing', 'yacht', 'cruise', 'boats'] },
  { word: 'map', emoji: '🗺️', also: ['maps', 'gps', 'directions'] },
  { word: 'house', emoji: '🏠', also: ['home', 'houses', 'cottage'] },
  { word: 'school', emoji: '🏫', also: ['class', 'classroom', 'classes'] },
  { word: 'store', emoji: '🏪', also: ['shop', 'market', 'mall', 'shopping', 'stores'] },
  // feelings & everyday actions
  { word: 'love', emoji: '❤️', also: ['heart', 'hearts', 'adore', 'loving', 'loved'] },
  { word: 'happy', emoji: '😊', also: ['glad', 'cheerful', 'joy', 'happiness'] },
  { word: 'smile', emoji: '😄', also: ['smiling', 'grin', 'grinning', 'smiles'] },
  { word: 'laugh', emoji: '😂', also: ['laughing', 'lol', 'hilarious'] },
  { word: 'sad', emoji: '😢', also: ['unhappy', 'sorrow', 'tears'] },
  { word: 'cry', emoji: '😭', also: ['crying', 'sob', 'sobbing', 'weep'] },
  { word: 'angry', emoji: '😠', also: ['mad', 'furious', 'rage', 'annoyed'] },
  { word: 'surprised', emoji: '😮', also: ['shocked', 'stunned', 'wow', 'gasp'] },
  { word: 'tired', emoji: '😫', also: ['exhausted', 'weary'] },
  { word: 'sleep', emoji: '😴', also: ['sleeping', 'asleep', 'slept', 'nap', 'zzz', 'sleepy'] },
  { word: 'think', emoji: '🤔', also: ['thinking', 'ponder', 'hmm', 'wondering'] },
  { word: 'hello', emoji: '👋', also: ['hi', 'hey', 'bye', 'goodbye'] },
  { word: 'thanks', emoji: '🙏', also: ['thank', 'grateful', 'gratitude', 'appreciated'] },
  { word: 'like', emoji: '👍', also: ['likes', 'liked', 'approve', 'agree'] },
  { word: 'good', emoji: '👍', also: ['nice'] },
  { word: 'run', emoji: '🏃', also: ['running', 'ran', 'jog', 'jogging', 'sprint'] },
  { word: 'walk', emoji: '🚶', also: ['walking', 'stroll', 'walked'] },
  { word: 'dance', emoji: '💃', also: ['dancing', 'dancer', 'danced'] },
  { word: 'swim', emoji: '🏊', also: ['swimming', 'swam'] },
  { word: 'sing', emoji: '🎶', also: ['singing', 'sang', 'sings'] },
  { word: 'eat', emoji: '🍽️', also: ['eating', 'food', 'meal', 'meals', 'lunch', 'dinner', 'breakfast', 'hungry', 'dining'] },
  { word: 'work', emoji: '💼', also: ['working', 'job', 'career', 'meeting'] },
  { word: 'party', emoji: '🎉', also: ['celebrate', 'celebration', 'confetti', 'yay', 'partying'] },
  { word: 'birthday', emoji: '🎂', also: ['bday'] },
  { word: 'trophy', emoji: '🏆', also: ['win', 'won', 'winner', 'victory', 'champion', 'award', 'prize'] },
  // colors
  { word: 'red', emoji: '🟥', also: [] },
  { word: 'green', emoji: '🟩', also: [] },
  { word: 'yellow', emoji: '🟨', also: [] },
  { word: 'purple', emoji: '🟪', also: [] },
  { word: 'blue', emoji: '🟦', also: [] },
]

// One flat word → emoji map. First entry wins if a keyword repeats, so the
// headwords stay authoritative.
const EMOJI_MAP = new Map<string, string>()
for (const entry of DICTIONARY) {
  if (!EMOJI_MAP.has(entry.word.toLowerCase())) EMOJI_MAP.set(entry.word.toLowerCase(), entry.emoji)
  for (const kw of entry.also) {
    if (!EMOJI_MAP.has(kw.toLowerCase())) EMOJI_MAP.set(kw.toLowerCase(), entry.emoji)
  }
}

/** Letter-run tokenizer: whole words only, punctuation and digits stay put. */
const TOKEN_RE = /\p{L}+/gu

/**
 * Case-insensitive whole-word lookup with the one documented stem rule:
 * exact → ies→y → es → s. Nothing else, on purpose — heavier stemming would
 * silently translate words the dictionary never approved.
 */
function lookup(token: string): string | undefined {
  const t = token.toLowerCase()
  if (EMOJI_MAP.has(t)) return EMOJI_MAP.get(t)
  if (t.endsWith('ies') && t.length > 4) return EMOJI_MAP.get(t.slice(0, -3) + 'y')
  if (t.endsWith('es') && t.length > 3) return EMOJI_MAP.get(t.slice(0, -2))
  if (t.endsWith('s') && t.length > 2) return EMOJI_MAP.get(t.slice(0, -1))
  return undefined
}

// Sample text — every dictionary word in it is real, so the live coverage
// line lands around half the words, which is the honest typical number.
const SAMPLE_TEXT =
  'I had coffee at home, then ran to work under the rain. The pizza was fire and the cat slept all day. ' +
  'Good book, happy heart, big smile — thanks for the music and the dance. Love this city.'

interface Translation {
  /** The mode's full output text. */
  output: string
  /** One emoji per matched word occurrence, in reading order. */
  emojiLine: string
  matched: number
  words: number
}

function translate(text: string, mode: TranslateMode): Translation {
  let out = ''
  let last = 0
  const emojis: string[] = []
  let matched = 0
  for (const m of text.matchAll(TOKEN_RE)) {
    const start = m.index ?? 0
    const end = start + m[0].length
    out += text.slice(last, start)
    const emoji = lookup(m[0])
    if (emoji) {
      matched++
      emojis.push(emoji)
      if (mode === 'append') out += m[0] + ' ' + emoji
      else if (mode === 'replace') out += emoji
      else out += m[0]
    } else {
      out += m[0]
    }
    last = end
  }
  out += text.slice(last)
  if (mode === 'below' && emojis.length > 0) {
    // Appended after one blank line; trailing whitespace is trimmed so the
    // line does not ride on stray newlines.
    out = out.trimEnd() + '\n\n' + emojis.join(' ')
  }
  return { output: out, emojiLine: emojis.join(' '), matched, words: matched + countUnmatched(text) }
}

/** Words the dictionary did NOT catch — the coverage line's honest half. */
function countUnmatched(text: string): number {
  let n = 0
  for (const m of text.matchAll(TOKEN_RE)) {
    if (!lookup(m[0])) n++
  }
  return n
}

export function EmojiTranslatorTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('emoji-translator', DEFAULTS)
  const { mode } = settings
  const [copied, setCopied] = useState<'main' | 'line' | null>(null)

  const result = useMemo(() => translate(text, mode), [text, mode])

  async function copyOut(which: 'main' | 'line') {
    const payload = which === 'main' ? result.output : result.emojiLine
    const ok = await copyWithFeedback(payload)
    if (ok) {
      setCopied(which)
      setTimeout(() => setCopied(null), 1600)
    }
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1">
        <Label htmlFor="emoji-translator-input">Your text</Label>
        <PasteButton target="the emoji translator" onPaste={setText} />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto min-h-[44px]"
          data-testid="emoji-translator-sample"
          onClick={() => setText(SAMPLE_TEXT)}
          title="Loads a built-in sample sentence — nothing is fetched"
        >
          <Languages className="size-3.5" aria-hidden="true" /> Try a sample
        </Button>
      </div>
      <Textarea
        id="emoji-translator-input"
        data-testid="emoji-translator-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type or paste a sentence — everyday words get emoji as you type."
        aria-label="Text to translate with emoji"
        className="min-h-40 text-sm"
      />

      <div className="mt-4">
        <Label htmlFor="emoji-translator-mode" className="text-xs text-muted-foreground">
          How the emoji land
        </Label>
        <Select value={mode} onValueChange={(v) => set({ mode: v as TranslateMode })}>
          <SelectTrigger id="emoji-translator-mode" data-testid="emoji-translator-mode" className="mt-1.5 min-h-[44px] w-full sm:w-80">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MODE_LABELS.map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4" role="status" aria-live="polite">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Label htmlFor="emoji-translator-output" className="text-sm font-medium">
            Translated (live)
          </Label>
          <span className="text-xs text-muted-foreground" data-testid="emoji-translator-count">
            {result.matched} match{result.matched === 1 ? '' : 'es'}
          </span>
        </div>
        <Textarea
          id="emoji-translator-output"
          data-testid="emoji-translator-output"
          readOnly
          value={result.output}
          aria-label="Translated text"
          className="min-h-40 bg-muted/30 text-sm"
        />

        <p className="mt-2 text-xs leading-relaxed text-muted-foreground" data-testid="emoji-translator-coverage">
          Matched {result.matched} of {result.words} words — this page&rsquo;s dictionary is {DICTIONARY.length}{' '}
          entries built for everyday words, not a full emoji set; unmatched words pass through untouched.
        </p>

        {result.emojiLine && (
          <div className="mt-3 rounded-xl border bg-card p-4">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <Label htmlFor="emoji-translator-line" className="text-xs text-muted-foreground">
                Emoji-only line (one per matched word, in reading order)
              </Label>
            </div>
            <p
              id="emoji-translator-line"
              data-testid="emoji-translator-line"
              className="min-h-8 break-words text-lg leading-relaxed"
            >
              {result.emojiLine}
            </p>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            className="min-h-[44px]"
            data-testid="emoji-translator-copy"
            onClick={() => copyOut('main')}
            disabled={!result.output}
          >
            {copied === 'main' ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
            {copied === 'main' ? 'Copied' : 'Copy translated'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="min-h-[44px]"
            data-testid="emoji-translator-copy-line"
            onClick={() => copyOut('line')}
            disabled={!result.emojiLine}
          >
            {copied === 'line' ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
            {copied === 'line' ? 'Copied' : 'Copy emoji line'}
          </Button>
        </div>
      </div>

      <details className="mt-4 rounded-xl border bg-card">
        <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium" data-testid="emoji-translator-dictionary-toggle">
          View the built-in dictionary ({DICTIONARY.length} words, {EMOJI_MAP.size} keywords)
        </summary>
        <div className="max-h-64 overflow-y-auto px-4 pb-4 [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
          <div className="flex flex-wrap gap-1.5" data-testid="emoji-translator-dictionary">
            {DICTIONARY.map((entry) => (
              <span key={entry.word} className="rounded-full border bg-muted/50 px-2.5 py-1 text-xs">
                {entry.word} {entry.emoji}
                {entry.also.length > 0 && <span className="ml-1 text-muted-foreground">+{entry.also.length}</span>}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Each chip is a headword; &ldquo;+N&rdquo; counts the extra keywords that map to the same emoji. Matching is
            whole-word and case-insensitive, with one plural rule (cherries → cherry, boxes → box, dogs → dog). No
            other stemming, no network lookup — what you see here is everything the tool knows.
          </p>
        </div>
      </details>

      <PrivacyStrip detail="The text you paste lives in this tab's memory only — it does not autosave, a reload clears it, and nothing is ever transmitted. Only the mode choice persists in this browser (sow-emoji-translator-settings-v1)." />
    </div>
  )
}
