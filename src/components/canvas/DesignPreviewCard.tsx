import type { CSSProperties } from 'react'
import { ArrowUpRight, Circle, Database, Globe, Users } from '@phosphor-icons/react'
import { AESTHETIC_PRESETS } from '../../core/presets/aestheticPresets'
import type { ProjectSpec } from '../../types/spec.types'

interface Props { project: ProjectSpec }
type PreviewStyle = CSSProperties & Record<`--preview-${string}`, string | number>
const FALLBACK_INK = '#07130C'

function luminance(color: string) {
  const match = /^#([\da-f]{6})$/i.exec(color)
  if (!match) return null
  const channels = [0, 2, 4].map((start) => parseInt(match[1].slice(start, start + 2), 16) / 255)
  const linear = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}
function readableTextOn(color: string) {
  const value = luminance(color)
  if (value === null) return FALLBACK_INK
  return 1.05 / (value + 0.05) >= (value + 0.05) / ((luminance(FALLBACK_INK) ?? 0) + 0.05) ? '#FFFFFF' : FALLBACK_INK
}

export function DesignPreviewCard({ project }: Props) {
  const tokens = project.designTokens
  const presetName = AESTHETIC_PRESETS.find((preset) => preset.id === tokens.presetId)?.name ?? (tokens.presetId.replaceAll('-', ' ') || 'Custom tokens')
  const accent = tokens.colors.accent ?? '#22C55E'
  const style: PreviewStyle = {
    '--preview-bg': tokens.colors.canvas ?? '#0D1114', '--preview-panel': tokens.colors.panel ?? '#13191D', '--preview-surface': tokens.colors.surface ?? '#1A2227',
    '--preview-primary': tokens.colors.primary ?? '#EEF4F2', '--preview-secondary': tokens.colors.secondary ?? '#BCC9C8', '--preview-accent': accent, '--preview-accent-text': readableTextOn(accent),
    '--preview-blueprint': tokens.colors.blueprint ?? '#5B9DB4', '--preview-radius': `${tokens.geometry.borderRadius[1] ?? tokens.geometry.borderRadius[0] ?? 0}px`, '--preview-grid': `${Math.max(8, Math.min(48, tokens.geometry.gridSize))}px`,
    '--preview-heading': tokens.typography.heading, '--preview-body': tokens.typography.body, '--preview-mono': tokens.typography.mono,
    color: 'var(--preview-primary)', background: 'var(--preview-bg)',
  }
  const roles = project.scope.roles.slice(0, 4)
  const routes = project.scope.routes.slice(0, 5)
  const entities = project.data.entities.slice(0, 5)
  return <section className="design-preview" style={style} aria-label={`Live token preview for ${project.name}`}>
    <header className="preview-top"><span className="preview-brand"><span className="preview-mark"><Database size={13} /></span>{project.name || 'Untitled product'}</span><span className="preview-user">{project.stack.frontend || 'Application'}</span><span className="preview-avatar"><Users size={13} /></span></header>
    <div className="preview-body">
      <div className="preview-welcome"><div><span className="preview-kicker">PRODUCT PREVIEW / {presetName}</span><h2>{project.name || 'Your product name'}</h2><p>{project.scope.elevatorPitch || project.description || 'Your product brief will appear here as you plan.'}</p></div><span className="preview-action">Open app <ArrowUpRight size={12} /></span></div>
      <div className="preview-content-grid">
        <section className="preview-panel preview-entities"><div className="preview-panel-head"><div><strong>Data model</strong><span>{project.data.entities.length} entities in the blueprint</span></div><Database size={14} /></div>
          {entities.length ? <div className="preview-entity-list">{entities.map((entity) => <div className="preview-entity-row" key={entity.id}><span><Database size={12} />{entity.name}</span><small>{entity.fields.length} fields</small></div>)}</div> : <p className="preview-inline-empty">Add an entity to preview your app data.</p>}
        </section>
        <section className="preview-panel preview-routes"><div className="preview-panel-head"><div><strong>Routes</strong><span>Navigation and access</span></div><Globe size={14} /></div>
          {routes.length ? <div className="preview-route-list">{routes.map((route) => <div className="preview-route-row" key={route.path}><code>{route.path}</code><span>{route.authRequired ? 'Protected' : 'Public'}</span></div>)}</div> : <p className="preview-inline-empty">Add routes to see the planned navigation.</p>}
        </section>
        <section className="preview-panel preview-roles"><div className="preview-panel-head"><div><strong>People & access</strong><span>Roles defined for this product</span></div><Users size={14} /></div>
          {roles.length ? <div className="preview-role-list">{roles.map((role) => <div className="preview-role-row" key={role.name}><span className="preview-role-dot"><Circle size={8} weight="fill" /></span><span><strong>{role.name}</strong><small>{role.permissions.length} permissions</small></span></div>)}</div> : <p className="preview-inline-empty">Your user roles will appear here.</p>}
        </section>
      </div>
      <div className="preview-bottom"><span><i /> Token preview · {tokens.typography.body || 'Body font'} / {tokens.geometry.borderRadius[0] ?? 0}px radius</span><span>Grid {tokens.geometry.gridSize}px</span></div>
    </div>
  </section>
}
