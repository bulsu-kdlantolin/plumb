import { Popover } from '@base-ui/react/popover'
import { Button } from './Button'
import { CaretDown, Check, FolderOpen, MagnifyingGlass, Plus } from '@phosphor-icons/react'
import { useState } from 'react'
import type { ProjectSpec } from '../../types/spec.types'

interface ProjectSwitcherProps {
  projects: ProjectSpec[]
  activeProjectId: string | null
  onSelect: (id: string) => void
  onShowAll: () => void
  onNewPlan: () => void
}

export function ProjectSwitcher({ projects, activeProjectId, onSelect, onShowAll, onNewPlan }: ProjectSwitcherProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const visibleProjects = projects.filter((project) => `${project.name} ${project.description}`.toLowerCase().includes(query.toLowerCase())).slice(0, 8)

  return <Popover.Root open={open} onOpenChange={setOpen}>
    <Popover.Trigger className="icon-button project-switch-button" aria-label="Switch blueprint" onClick={() => setQuery('')}>
      <FolderOpen size={13} /><span className="project-switch-label">{projects.find((project) => project.id === activeProjectId)?.name || 'PLAN'}</span><CaretDown size={11} aria-hidden="true" />
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner sideOffset={5} align="start" className="project-switch-positioner">
        <Popover.Popup className="project-switch-menu" aria-label="Saved projects">
          <div className="project-switch-heading"><span>BLUEPRINTS</span><span>{projects.length}</span></div>
          <label className="project-switch-search"><MagnifyingGlass size={14} /><input autoFocus={open} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a plan" aria-label="Search saved plans" /></label>
          <div className="project-switch-list">{visibleProjects.length === 0 ? <p className="project-switch-empty">No matching plans.</p> : visibleProjects.map((project) => <Button key={project.id} className="project-switch-item" aria-current={project.id === activeProjectId ? 'page' : undefined} title={project.name} onClick={() => { setOpen(false); onSelect(project.id) }}>
            <span className="project-switch-copy"><strong>{project.name || 'Untitled plan'}</strong><span>{project.description || 'No one-sentence idea yet'}</span></span>
            {project.id === activeProjectId && <Check size={14} aria-hidden="true" />}
          </Button>)}</div>
          <div className="project-switch-footer"><Button className="project-switch-all" onClick={() => { setOpen(false); onShowAll() }}>All plans</Button><Button className="project-switch-new" onClick={() => { setOpen(false); onNewPlan() }}><Plus size={13} /> New plan</Button></div>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
}
