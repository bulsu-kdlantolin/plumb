import type { CSSProperties } from 'react'
import { ArrowUpRight, Circle, Database, Globe, Users } from '@phosphor-icons/react'
import { AESTHETIC_PRESETS } from '../../core/presets/aestheticPresets'
import type { ProjectSpec } from '../../types/spec.types'
import { useState } from 'react'

interface Props { project: ProjectSpec }
type PreviewStyle = CSSProperties & Record<`--preview-${string}`, string | number>
const FALLBACK_INK = '#09090B'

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
  const [screen, setScreen] = useState<'dashboard' | 'data' | 'auth'>('dashboard')
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const tokens = project.designTokens
  const presetName = AESTHETIC_PRESETS.find((preset) => preset.id === tokens.presetId)?.name ?? (tokens.presetId.replaceAll('-', ' ') || 'Custom tokens')
  const accent = tokens.colors.accent ?? '#38BDF8'
  const style: PreviewStyle = {
    '--preview-bg': tokens.colors.canvas ?? '#09090B', '--preview-panel': tokens.colors.panel ?? '#111114', '--preview-surface': tokens.colors.surface ?? '#18181C',
    '--preview-primary': tokens.colors.primary ?? '#FAFAFA', '--preview-secondary': tokens.colors.secondary ?? '#D4D4D8', '--preview-accent': accent, '--preview-accent-text': readableTextOn(accent),
    '--preview-blueprint': tokens.colors.blueprint ?? '#0EA5E9', '--preview-radius': `${tokens.geometry.borderRadius[1] ?? tokens.geometry.borderRadius[0] ?? 0}px`, '--preview-grid': `${Math.max(8, Math.min(48, tokens.geometry.gridSize))}px`,
    '--preview-heading': tokens.typography.heading, '--preview-body': tokens.typography.body, '--preview-mono': tokens.typography.mono,
    color: 'var(--preview-primary)', background: 'var(--preview-bg)',
  }
  const roles = project.scope.roles.slice(0, 4)
  const routes = project.scope.routes.slice(0, 5)
  const entities = project.data.entities.slice(0, 5)
  return <section className={`design-preview${device === 'mobile' ? ' preview-mobile-device' : ''}`} style={style} aria-label={`Live token preview for ${project.name}`}>
    <nav className="preview-controls" aria-label="Preview controls"><div role="tablist" aria-label="Preview screen">{(['dashboard', 'data', 'auth'] as const).map((tab) => <button type="button" role="tab" aria-selected={screen === tab} key={tab} onClick={() => setScreen(tab)}>{tab === 'data' ? 'Data table' : tab === 'auth' ? 'Auth screen' : 'Dashboard'}</button>)}</div><div aria-label="Preview viewport">{(['desktop', 'mobile'] as const).map((size) => <button type="button" aria-pressed={device === size} key={size} onClick={() => setDevice(size)}>{size}</button>)}</div></nav>
    <header className="preview-top"><span className="preview-brand"><span className="preview-mark"><Database size={13} /></span>{project.name || 'Untitled product'}</span><span className="preview-user">{project.stack.frontend || 'Application'}</span><span className="preview-avatar"><Users size={13} /></span></header>
    <div className="preview-body">
      <div className="preview-welcome"><div><span className="preview-kicker">PRODUCT PREVIEW / {presetName}</span><h2>{project.name || 'Your product name'}</h2><p>{project.scope.elevatorPitch || project.description || 'Your product brief will appear here as you plan.'}</p></div><span className="preview-action">Open app <ArrowUpRight size={12} /></span></div>
      {screen === 'dashboard' ? <div className="preview-content-grid">
        <section className="preview-panel preview-entities"><div className="preview-panel-head"><div><strong>Data model</strong><span>{project.data.entities.length} entities in the blueprint</span></div><Database size={14} /></div>
          {entities.length ? <div className="preview-entity-list">{entities.map((entity) => <div className="preview-entity-row" key={entity.id}><span><Database size={12} />{entity.name}</span><small>{entity.fields.length} fields</small></div>)}</div> : <p className="preview-inline-empty">Add an entity to preview your app data.</p>}
        </section>
        <section className="preview-panel preview-routes"><div className="preview-panel-head"><div><strong>Routes</strong><span>Navigation and access</span></div><Globe size={14} /></div>
          {routes.length ? <div className="preview-route-list">{routes.map((route) => <div className="preview-route-row" key={route.path}><code>{route.path}</code><span>{route.authRequired ? 'Protected' : 'Public'}</span></div>)}</div> : <p className="preview-inline-empty">Add routes to see the planned navigation.</p>}
        </section>
        <section className="preview-panel preview-roles"><div className="preview-panel-head"><div><strong>People & access</strong><span>Roles defined for this product</span></div><Users size={14} /></div>
          {roles.length ? <div className="preview-role-list">{roles.map((role) => <div className="preview-role-row" key={role.name}><span className="preview-role-dot"><Circle size={8} weight="fill" /></span><span><strong>{role.name}</strong><small>{role.permissions.length} permissions</small></span></div>)}</div> : <p className="preview-inline-empty">Your user roles will appear here.</p>}
        </section>
      </div> : screen === 'data' ? <section className="preview-panel preview-screen-panel"><div className="preview-panel-head"><div><strong>Data explorer</strong><span>Project schema rendered as an application table</span></div><Database size={14} /></div>{entities.length ? entities.map((entity) => <div className="preview-entity-row preview-data-table" key={entity.id}><strong>{entity.name}</strong><span>{entity.fields.map((field) => field.name).join(' · ')}</span><small>{entity.fields.length} columns</small></div>) : <p className="preview-inline-empty">Add a data entity to populate the table view.</p>}</section> : <section className="preview-panel preview-screen-panel"><div className="preview-auth-mark"><Users size={20} /></div><h3>Welcome to {project.name || 'your product'}</h3><p>{project.scope.elevatorPitch || 'Sign in to continue to your workspace.'}</p><label>Email address<input value="teammate@example.com" readOnly /></label><button type="button">Continue with email</button><small>{roles.map((role) => role.name).join(' · ') || 'Access roles will be shown here'}</small></section>}
      <div className="preview-bottom"><span><i /> Token preview · {tokens.typography.body || 'Body font'} / {tokens.geometry.borderRadius[0] ?? 0}px radius</span><span>Grid {tokens.geometry.gridSize}px</span></div>
    </div>
  </section>
}
