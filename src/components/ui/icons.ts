import { Bomb, Rocket, ScrollText, Shield, Snowflake, Swords, type LucideIcon } from 'lucide-react'
import type { GameMode, PowerUpType } from '../../types'

export const MODE_ICONS: Record<GameMode, LucideIcon> = {
  alphabet: Rocket,
  word: Swords,
  sentence: ScrollText,
}

export const POWERUP_ICONS: Record<PowerUpType, LucideIcon> = {
  slow: Snowflake,
  shield: Shield,
  blast: Bomb,
}
