import type { ProjectSpec } from '../../types/spec.types'

export interface AestheticPreset { id: string; name: string; summary: string; tokens: ProjectSpec['designTokens'] }

const typography = { heading: 'Space Grotesk', body: 'IBM Plex Sans', mono: 'JetBrains Mono', scale: ['11px', '12px', '14px', '18px', '28px'] }
const banned = ['purple gradients', 'ambient glow', 'glass blur', 'decorative metrics', 'bouncy motion']
const darkColors = { canvas: '#09090B', panel: '#111114', surface: '#18181C', elevated: '#202025', primary: '#FAFAFA', secondary: '#D4D4D8', accent: '#38BDF8', blueprint: '#0EA5E9' }
const lightColors = { canvas: '#F4F4F5', panel: '#FFFFFF', surface: '#FFFFFF', elevated: '#F4F4F5', primary: '#09090B', secondary: '#3F3F46', accent: '#0369A1', blueprint: '#075985' }
const geometry = { borderRadius: [4, 12], borderWidth: 1, gridSize: 16 }

export const AESTHETIC_PRESETS: AestheticPreset[] = [
  { id: 'carbon-drafting-slate', name: 'Midnight Instrument', summary: 'Graphite surfaces, cyan focus, and emerald operational status.', tokens: { presetId: 'carbon-drafting-slate', themePolarity: 'dark', colors: darkColors, typography, geometry, bannedPatterns: banned } },
  { id: 'warm-vellum-editorial', name: 'Porcelain Workbench', summary: 'Cool paper, dark ink, and a measured blue action color.', tokens: { presetId: 'warm-vellum-editorial', themePolarity: 'light', colors: lightColors, typography, geometry, bannedPatterns: banned } },
  { id: 'high-density-terminal', name: 'Terminal Ledger', summary: 'Compact graphite layers with technical mono details.', tokens: { presetId: 'high-density-terminal', themePolarity: 'dark', colors: { ...darkColors, accent: '#10B981' }, typography, geometry: { ...geometry, borderRadius: [2, 6] }, bannedPatterns: banned } },
  { id: 'swiss-brutalist-grid', name: 'Swiss Blueprint', summary: 'Open porcelain grid with crisp cyan drafting marks.', tokens: { presetId: 'swiss-brutalist-grid', themePolarity: 'light', colors: { ...lightColors, accent: '#0369A1' }, typography, geometry: { ...geometry, borderRadius: [2, 6], gridSize: 20 }, bannedPatterns: banned } },
]
