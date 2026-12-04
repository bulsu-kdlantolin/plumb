import { Button } from '../ui/Button'
import { Command, DownloadSimple, SidebarSimple } from '@phosphor-icons/react'
import { ThemeToggle } from '../ui/ThemeToggle'
import { Ring } from 'loading-dev'
import { AlignmentScore } from '../ui/AlignmentScore'
import { ProjectSwitcher } from '../ui/ProjectSwitcher'
import { PlumbLogo } from '../ui/PlumbLogo'
import type { ProjectSpec } from '../../types/spec.types'
import { SquaresFour, FrameCorners, TextT } from '@phosphor-icons/react'

export type LayoutMode = 'split' | 'canvas' | 'spec'

interface TopBarProps {
  projects: ProjectSpec[]
  activeProjectId: string | null
  alignmentScore: number | null
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  onExport: () => void
  onShowShortcuts: () => void
  exporting: boolean
  exportAvailable: boolean
  saveStatus: 'loading' | 'saving' | 'saved' | 'offline'
  onProjects: () => void
  onSelectProject: (id: string) => void
  onToggleCompiler: () => void
  compilerOpen: boolean
  layoutMode: LayoutMode
  onLayoutModeChange: (mode: LayoutMode) => void
  onOpenLinter: () => void
  onMobileViewChange: (view: 'plan' | 'canvas' | 'handoff') => void
}

export function TopBar({ projects, activeProjectId, alignmentScore, theme, onToggleTheme, onExport, onShowShortcuts, exporting, exportAvailable, saveStatus, onProjects, onSelectProject, onToggleCompiler, compilerOpen, layoutMode, onLayoutModeChange, onOpenLinter, onMobileViewChange }: TopBarProps) {
  const guidedMode = Boolean(activeProjectId && layoutMode === 'spec' && !compilerOpen)
  const mobileView = layoutMode === 'canvas' ? 'canvas' : layoutMode === 'spec' && compilerOpen ? 'handoff' : 'plan'
  const saveLabel = activeProjectId
    ? { loading: 'Loading local spec', saving: 'Saving local spec', saved: 'Local spec saved', offline: 'In-memory only' }[saveStatus]
    : saveStatus === 'loading' ? 'Loading local plans' : 'Plans saved locally'
  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand"><span className="brand-mark"><PlumbLogo /></span><span className="brand-name">plumb</span></div>
        {activeProjectId && <ProjectSwitcher projects={projects} activeProjectId={activeProjectId} onSelect={onSelectProject} onShowAll={onProjects} onNewPlan={onProjects} />}
      </div>
      {activeProjectId && <nav className="mobile-view-switch" aria-label="Blueprint views">{([{ id: 'plan', label: 'Plan' }, { id: 'canvas', label: 'Canvas' }, { id: 'handoff', label: 'Handoff' }] as const).map(({ id, label }) => <Button key={id} type="button" className={mobileView === id ? 'is-active' : ''} aria-pressed={mobileView === id} onClick={() => onMobileViewChange(id)}>{label}</Button>)}<Button type="button" className="mobile-export" aria-label="Export context bundle" title="Export context bundle" disabled={exporting || !exportAvailable} onClick={onExport}>{exporting ? <Ring size={15} color="var(--text-on-accent)" duration={700} /> : <DownloadSimple size={16} />}</Button></nav>}
      {activeProjectId && !guidedMode && <nav className="layout-mode-switch" aria-label="Studio layout">{([{ id: 'split', label: 'Studio', Icon: SquaresFour }, { id: 'canvas', label: 'Canvas Focus', Icon: FrameCorners }, { id: 'spec', label: 'Handoff Focus', Icon: TextT }] as const).map(({ id, label, Icon }) => <Button key={id} type="button" className={`layout-mode-button${layoutMode === id ? ' is-active' : ''}`} aria-pressed={layoutMode === id} onClick={() => onLayoutModeChange(id)}><Icon size={13} />{label}</Button>)}</nav>}
      <div className="topbar-right">
        <div className="status-line" role="status" aria-live="polite">{activeProjectId && <>{saveStatus === 'saving' && <Ring size={13} color="var(--accent-primary)" duration={700} />}<span className="status-dot" data-status={saveStatus} /></>}{saveLabel}</div>
        <div className="topbar-actions">
          {activeProjectId && !guidedMode && <><AlignmentScore score={alignmentScore} onClick={onOpenLinter} />
          <Button className="icon-button" onClick={onToggleCompiler} aria-pressed={compilerOpen} disabled={!exportAvailable} title={compilerOpen ? 'Hide handoff and linter panel' : 'Show handoff and linter panel'}><SidebarSimple size={14} /><span>Handoff</span></Button>
          <Button className="export-button focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 hover:bg-[var(--bg-elevated)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-[var(--bg-elevated)] disabled:text-[var(--text-primary)]" onClick={onExport} disabled={exporting || !exportAvailable}>{exporting ? <Ring size={14} color="var(--text-on-accent)" duration={700} /> : <DownloadSimple size={13} />}{exporting ? 'BUILDING ZIP' : 'EXPORT ZIP'}</Button></>}
          <Button className="icon-button shortcut-button focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 hover:bg-[var(--bg-elevated)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:bg-[var(--bg-elevated)] disabled:text-[var(--text-primary)]" onClick={onShowShortcuts} aria-label="Show keyboard shortcuts"><Command size={14} /><span>Cmd K</span></Button>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  )
}

