'use client'

// Card Deck Simulator — shuffle a standard or custom deck, deal hands to
// 1–8 players, and draw/discard/reshuffle. All logic stays in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Shuffle, RotateCcw, Plus } from 'lucide-react'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { deckType: 'standard', players: 2, handSize: 5 }

const STANDARD_SUITS = ['♠', '♥', '♦', '♣']
const STANDARD_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

function buildStandardDeck(): string[] {
  const cards: string[] = []
  for (const suit of STANDARD_SUITS) {
    for (const rank of STANDARD_RANKS) {
      cards.push(`${rank}${suit}`)
    }
  }
  return cards
}

function shuffleDeck(deck: string[]): string[] {
  const arr = [...deck]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function CardDeckSimulatorTool() {
  const [settings, set] = useToolSettings('card-deck-simulator', DEFAULTS)
  const [customCards, setCustomCards] = useState('')
  const [deck, setDeck] = useState<string[]>(() => shuffleDeck(buildStandardDeck()))
  const [hands, setHands] = useState<string[][]>(() => {
    const d = shuffleDeck(buildStandardDeck())
    return Array.from({ length: 2 }, (_, i) => d.slice(i * 5, (i + 1) * 5))
  })

  const remaining = deck.length

  const buildDeck = useCallback((): string[] => {
    if (settings.deckType === 'custom') {
      const names = customCards.split(/[\n,]+/).map(s => s.trim()).filter(Boolean)
      if (names.length === 0) {
        toast.error('Enter at least one card name for a custom deck.')
        return []
      }
      return names
    }
    return buildStandardDeck()
  }, [settings.deckType, customCards])

  const deal = useCallback(() => {
    const fullDeck = buildDeck()
    if (fullDeck.length === 0) return
    const shuffled = shuffleDeck(fullDeck)
    const totalNeeded = settings.players * settings.handSize
    if (totalNeeded > shuffled.length) {
      toast.error(`Not enough cards for ${settings.players} players × ${settings.handSize} cards.`)
      return
    }
    const newHands = Array.from({ length: settings.players }, (_, i) =>
      shuffled.slice(i * settings.handSize, (i + 1) * settings.handSize)
    )
    setHands(newHands)
    setDeck(shuffled.slice(totalNeeded))
    toast.success(`Dealt ${settings.players} hands of ${settings.handSize} cards.`)
  }, [buildDeck, settings.players, settings.handSize])

  const reshuffle = useCallback(() => {
    const fullDeck = buildDeck()
    if (fullDeck.length === 0) return
    const shuffled = shuffleDeck(fullDeck)
    setDeck(shuffled)
    setHands(Array.from({ length: settings.players }, () => []))
    toast.success('Deck reshuffled.')
  }, [buildDeck, settings.players])

  const drawCard = useCallback((playerIdx: number) => {
    if (deck.length === 0) {
      toast.error('No cards left in the deck.')
      return
    }
    const card = deck[0]
    setDeck(deck.slice(1))
    setHands(prev => prev.map((hand, i) => i === playerIdx ? [...hand, card] : hand))
  }, [deck])

  const discardCard = useCallback((playerIdx: number, cardIdx: number) => {
    setHands(prev => prev.map((hand, i) => i === playerIdx ? hand.filter((_, ci) => ci !== cardIdx) : hand))
    toast.success('Card discarded.')
  }, [])

  const dealAll = useCallback(() => {
    const fullDeck = buildDeck()
    if (fullDeck.length === 0) return
    const shuffled = shuffleDeck(fullDeck)
    const perPlayer = Math.floor(shuffled.length / settings.players)
    const newHands = Array.from({ length: settings.players }, (_, i) =>
      shuffled.slice(i * perPlayer, (i + 1) * perPlayer)
    )
    setHands(newHands)
    setDeck([])
  }, [buildDeck, settings.players])

  const clearAll = useCallback(() => {
    setCustomCards('')
    setDeck(shuffleDeck(buildStandardDeck()))
    setHands(Array.from({ length: settings.players }, () => []))
    toast.success('Reset to a fresh standard deck.')
  }, [settings.players])

  const cardCount = useMemo(() => {
    return hands.reduce((sum, hand) => sum + hand.length, 0) + remaining
  }, [hands, remaining])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This simulator runs entirely in your browser — no cards or settings are ever sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="deck-type">Deck type</Label>
          <Select value={settings.deckType} onValueChange={(v) => set({ deckType: v })}>
            <SelectTrigger id="deck-type" className="min-h-11">
              <span>{settings.deckType === 'standard' ? 'Standard 52-card' : 'Custom'}</span>
            </SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="players">Players (1–8)</Label>
          <Select value={String(settings.players)} onValueChange={(v) => set({ players: Number(v) })}>
            <SelectTrigger id="players" className="min-h-11">
              <span>{settings.players}</span>
            </SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="hand-size">Cards per hand</Label>
          <Select value={String(settings.handSize)} onValueChange={(v) => set({ handSize: Number(v) })}>
            <SelectTrigger id="hand-size" className="min-h-11">
              <span>{settings.handSize}</span>
            </SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Cards remaining</Label>
          <div className="flex h-11 items-center rounded-md border bg-background px-3 text-sm font-medium">
            {remaining} / {cardCount}
          </div>
        </div>
      </div>

      {settings.deckType === 'custom' && (
        <div className="space-y-2">
          <Label htmlFor="custom-cards">Custom cards (one per line or comma-separated)</Label>
          <textarea
            id="custom-cards"
            className="min-h-24 w-full rounded-md border border-border bg-background p-3 text-sm"
            value={customCards}
            onChange={(e) => setCustomCards(e.target.value)}
            placeholder="Ace of Spades, King of Hearts, 10 of Diamonds"
          />
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={deal} className="min-h-11">
          <Shuffle className="mr-2 h-4 w-4" /> Deal hands
        </Button>
        <Button variant="outline" onClick={dealAll} className="min-h-11">
          Deal all cards
        </Button>
        <Button variant="outline" onClick={reshuffle} className="min-h-11">
          <RotateCcw className="mr-2 h-4 w-4" /> Reshuffle
        </Button>
        <Button variant="outline" className="min-h-11" onClick={clearAll}>
          Reset deck
        </Button>
      </div>

      <Separator />

      <div className="grid gap-4 md:grid-cols-2">
        {hands.map((hand, playerIdx) => (
          <Card key={playerIdx}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-base">
                <span>Player {playerIdx + 1}</span>
                <Badge variant="secondary">{hand.length} cards</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {hand.length === 0 ? (
                  <span className="text-sm text-muted-foreground">No cards yet.</span>
                ) : (
                  hand.map((card, cardIdx) => (
                    <button
                      key={`${card}-${cardIdx}`}
                      onClick={() => discardCard(playerIdx, cardIdx)}
                      title="Click to discard"
                      className="min-h-11 rounded-md border border-border bg-background px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
                    >
                      {card}
                    </button>
                  ))
                )}
              </div>
              <Button variant="outline" size="sm" className="min-h-11 w-full" onClick={() => drawCard(playerIdx)}>
                <Plus className="mr-2 h-4 w-4" /> Draw card
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
