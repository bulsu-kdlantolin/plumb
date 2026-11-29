import { TextInput, TextArea } from '../ui/TextInput'
import { Button } from '../ui/Button'
import { Dialog } from '@base-ui/react/dialog'
import { Copy, FilePlus, FolderOpen, Pencil, Trash, ArrowRight, Database, Gauge, Sparkle } from '@phosphor-icons/react'
import { useRef, useState, type FormEvent } from 'react'
import { runSlopLinter } from '../../core/linter/runSlopLinter'
import type { ProjectSpec } from '../../types/spec.types'

type TemplateId = 'full-stack' | 'local-first' | 'ai-agent-api' | 'pulseboard'
interface Props {
  projects: ProjectSpec[]
  onCreate: (name: string, idea: string, template?: TemplateId | 'blank') => void
  onOpen: (id: string) => void
  onRename: (id: string, name: string) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
}

const templates: { id: TemplateId; name: string; detail: string; idea: string }[] = [
  { id: 'full-stack', name: 'Full-Stack SaaS', detail: 'Web app · auth · relational data', idea: 'A full-stack product with secure accounts, shared workspaces, and a clear core workflow.' },
  { id: 'local-first', name: 'Local-First Web App', detail: 'Offline-ready · IndexedDB · sync', idea: 'A fast local-first app that works offline and synchronizes when a connection is available.' },
  { id: 'ai-agent-api', name: 'AI Agent + API Backend', detail: 'Agent runtime · API · jobs', idea: 'An AI agent product with a typed API, background work, and an operator console.' },
  { id: 'pulseboard', name: 'PulseBoard Sample', detail: 'Complete example · 3 entities · 2 APIs', idea: 'A shared studio for turning team activity into clear, actionable metrics.' },
]

export function ProjectStart({ projects, onCreate, onOpen, onRename, onDuplicate, onDelete }: Props) {
  const [name, setName] = useState('')
  const [idea, setIdea] = useState('')
  const [formError, setFormError] = useState('')
  const [dialogProject, setDialogProject] = useState<{ kind: 'rename' | 'delete'; project: ProjectSpec } | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const dialogInput = useRef<HTMLInputElement>(null)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim() || !idea.trim()) { setFormError('Add a plan name and a one-sentence idea to continue.'); return }
    setFormError('')
    onCreate(name, idea, 'blank')
  }
  const startTemplate = (template: (typeof templates)[number]) => onCreate(template.name, template.idea, template.id)
  const closeDialog = () => setDialogProject(null)

  return <main className="project-start">
    <section className="project-create">
      <span className="micro-label">LOCAL BLUEPRINT WORKSPACE</span>
      <h1>Plan the system before the first prompt.</h1>
      <p>Turn an early idea into a structured build brief. Start from a blank blueprint or load a scaffold, then shape the architecture and export the context for your coding agent.</p>
      <form noValidate onSubmit={submit} className="blueprint-form">
        <label>Plan name<TextInput value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Field Notes" /></label>
        <label>What are you building?<TextArea rows={2} value={idea} onChange={(event) => setIdea(event.target.value)} placeholder="Product, audience, and the problem it solves" /></label>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <Button type="submit" className="export-button"><FilePlus size={15} /> Create blank blueprint</Button>
      </form>
      <div className="template-section">
        <div className="template-heading"><span className="micro-label">START WITH A SCAFFOLD</span><span>Editable after launch</span></div>
        <div className="template-grid">{templates.map((template) => <Button type="button" className="template-card" key={template.id} onClick={() => startTemplate(template)}>
          <span className="template-card-icon">{template.id === 'pulseboard' ? <Sparkle size={15} /> : template.id === 'local-first' ? <Database size={15} /> : <FilePlus size={15} />}</span>
          <span className="template-card-copy"><strong>{template.name}</strong><small>{template.detail}</small></span><ArrowRight size={14} className="template-card-arrow" />
        </Button>)}</div>
      </div>
    </section>

    <section className="project-library">
      <div className="library-heading"><div><span className="micro-label">LOCAL PROJECTS</span><h2>Your blueprints</h2></div><span className="library-count">{String(projects.length).padStart(2, '0')}</span></div>
      {projects.length === 0 ? <div className="library-empty"><FolderOpen size={20} /><strong>No saved blueprints</strong><span>New plans are saved in this browser as you work.</span></div> : <div className="project-list">{projects.map((project) => {
        const score = runSlopLinter(project).alignmentScore
        return <article className="project-row" key={project.id}>
          <button type="button" className="project-open" onClick={() => onOpen(project.id)} title={project.name}>
            <span className="project-row-main"><strong>{project.name || 'Untitled plan'}</strong><span className="project-score"><Gauge size={12} /> {score}/100</span></span>
            <span className="project-row-pitch">{project.scope.elevatorPitch || project.description || 'Add a product brief to get started.'}</span>
            <span className="project-row-meta"><span><Database size={12} /> {project.data.entities.length} entities</span><span>Updated {new Date(project.updatedAt).toLocaleDateString()}</span></span>
          </button>
          <div className="project-actions">
            <Button aria-label={`Rename ${project.name}`} title="Rename" onClick={() => { setRenameValue(project.name); setDialogProject({ kind: 'rename', project }) }}><Pencil size={13} /></Button>
            <Button aria-label={`Duplicate ${project.name}`} title="Duplicate" onClick={() => onDuplicate(project.id)}><Copy size={13} /></Button>
            <Button aria-label={`Delete ${project.name}`} title="Delete" onClick={() => setDialogProject({ kind: 'delete', project })}><Trash size={13} /></Button>
          </div>
        </article>
      })}</div>}
    </section>

    <Dialog.Root open={dialogProject !== null} onOpenChange={(open) => { if (!open) closeDialog() }}>
      <Dialog.Portal><Dialog.Backdrop className="project-dialog-backdrop" /><Dialog.Popup className="project-dialog" initialFocus={dialogProject?.kind === 'rename' ? dialogInput : undefined}>
        <span className="micro-label">BLUEPRINT LIBRARY</span><Dialog.Title className="project-dialog-title">{dialogProject?.kind === 'rename' ? 'Rename blueprint' : 'Delete blueprint?'}</Dialog.Title>
        {dialogProject?.kind === 'rename' ? <form noValidate onSubmit={(event) => { event.preventDefault(); if (renameValue.trim()) { onRename(dialogProject.project.id, renameValue); closeDialog() } }}>
          <label>Plan name<TextInput ref={dialogInput} value={renameValue} onChange={(event) => setRenameValue(event.target.value)} /></label>
          <div className="project-dialog-actions"><Button type="button" className="flow-action" onClick={closeDialog}>Cancel</Button><Button type="submit" className="export-button">Save name</Button></div>
        </form> : dialogProject && <><Dialog.Description className="project-dialog-description">{dialogProject.project.name} will be removed from local plans in this browser.</Dialog.Description><div className="project-dialog-actions"><Button className="flow-action" onClick={closeDialog}>Keep plan</Button><Button className="export-button danger-action" onClick={() => { onDelete(dialogProject.project.id); closeDialog() }}>Delete plan</Button></div></>}
      </Dialog.Popup></Dialog.Portal>
    </Dialog.Root>
  </main>
}
