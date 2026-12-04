import { TextInput, TextArea } from '../ui/TextInput'
import { Button } from '../ui/Button'
import { Dialog } from '@base-ui/react/dialog'
import { Copy, FilePlus, Pencil, Trash, ArrowRight, Database, Gauge, Sparkle, Check } from '@phosphor-icons/react'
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

const templates: { id: TemplateId; name: string; detail: string; idea?: string }[] = [
  { id: 'full-stack', name: 'Full-stack product', detail: 'Accounts, API, relational data' },
  { id: 'local-first', name: 'Local-first app', detail: 'Offline workflow with sync' },
  { id: 'ai-agent-api', name: 'AI agent + API', detail: 'Agent service and operator console' },
  { id: 'pulseboard', name: 'PulseBoard sample', detail: 'A complete plan to explore', idea: 'A shared studio for turning team activity into clear, actionable metrics.' },
]

export function ProjectStart({ projects, onCreate, onOpen, onRename, onDuplicate, onDelete }: Props) {
  const [name, setName] = useState('')
  const [idea, setIdea] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId | null>(null)
  const [formError, setFormError] = useState('')
  const [dialogProject, setDialogProject] = useState<{ kind: 'rename' | 'delete'; project: ProjectSpec } | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const dialogInput = useRef<HTMLInputElement>(null)

  const startBlueprint = () => {
    if (!name.trim() || !idea.trim()) { setFormError('Add a plan name and a short description to continue.'); return }
    setFormError('')
    onCreate(name, idea, selectedTemplate ?? 'blank')
  }
  const submit = (event: FormEvent) => { event.preventDefault(); startBlueprint() }
  const selectTemplate = (template: (typeof templates)[number]) => {
    setSelectedTemplate((current) => current === template.id ? null : template.id)
    if (template.idea) setIdea((current) => current || template.idea || '')
  }
  const closeDialog = () => setDialogProject(null)

  return <>
    <main className="project-start guided-start mx-auto max-w-[1440px]">
      <nav className="guided-progress guided-start-progress" aria-label="Blueprint setup">
        {['Product', 'Stack', 'Data & API', 'Design & handoff'].map((label, index) => <div key={label} className={`guided-progress-step${index === 0 ? ' is-current' : ''}`} aria-current={index === 0 ? 'step' : undefined}>
          <span className="guided-progress-number">{String(index + 1).padStart(2, '0')}</span><span className="guided-progress-copy"><strong>{label}</strong></span>
        </div>)}
      </nav>
      <div className="guided-start-grid">
        <section className="project-create guided-create">
          <span className="guided-kicker">BLUEPRINT SETUP · STEP 1 OF 4</span>
          <h1>Start with the product</h1>
          <p>A clear first sentence gives your agent the right frame for every decision that follows.</p>
          <form noValidate onSubmit={submit} className="blueprint-form">
            <label>What are you building?<span>Name the product and the person it helps. You can refine the brief at any time.</span><TextInput value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Field Notes" /></label>
            <label>Describe the outcome<TextArea rows={3} value={idea} onChange={(event) => setIdea(event.target.value)} placeholder="What should become easier for the people who use it?" /></label>
            {formError && <p className="form-error" role="alert">{formError}</p>}
          </form>
          <div className="template-section">
            <div className="template-heading"><strong>Start from a blueprint</strong><span>Optional · editable later</span></div>
            <div className="template-grid">{templates.map((template) => <Button type="button" aria-pressed={selectedTemplate === template.id} className={`template-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55${selectedTemplate === template.id ? ' is-selected' : ''}`} key={template.id} onClick={() => selectTemplate(template)}>
              <span className="template-card-icon">{template.id === 'pulseboard' ? <Sparkle size={15} /> : template.id === 'local-first' ? <Database size={15} /> : <FilePlus size={15} />}</span>
              <span className="template-card-copy"><strong>{template.name}</strong><small>{template.detail}</small></span>{selectedTemplate === template.id ? <Check size={14} className="template-card-arrow" /> : <ArrowRight size={14} className="template-card-arrow" />}
            </Button>)}</div>
          </div>
        </section>

        <aside className="guided-aside">
          <section className="guided-map" aria-labelledby="guided-map-title">
            <h2 id="guided-map-title">Your blueprint map</h2>
            <p>Four short passes, one usable handoff.</p>
            <ol>{[
              ['Product & users', 'Define the opening of your agent brief.'],
              ['Stack & environment', 'Choose tools and credentials.'],
              ['Data & behavior', 'Map tables, access, and APIs.'],
              ['Design & handoff', 'Set the UI direction, then copy your prompt.'],
            ].map(([title, detail], index) => <li key={title} className={index === 0 ? 'is-current' : ''}><span className="guided-map-marker">{index === 0 ? <Check size={12} /> : index + 1}</span><span><strong>{title}</strong><small>{detail}</small></span></li>)}</ol>
            <div className="guided-map-output"><span>WHAT YOU'LL GET</span><ul><li>A structured product spec</li><li>A live schema and API map</li><li>A ready-to-paste agent brief</li></ul></div>
          </section>
          {projects.length > 0 && <details className="project-library guided-library">
            <summary><span>Your saved blueprints</span><span className="library-count">{String(projects.length).padStart(2, '0')}</span></summary>
            <div className="project-list">{projects.map((project) => {
              const score = runSlopLinter(project).alignmentScore
              return <article className="project-row" key={project.id}>
                <button type="button" className="project-open focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" onClick={() => onOpen(project.id)} title={project.name}>
                  <span className="project-row-main"><strong>{project.name || 'Untitled plan'}</strong><span className="project-score"><Gauge size={12} /> {score}/100</span></span>
                  <span className="project-row-pitch">{project.scope.elevatorPitch || project.description || 'Add a product brief to get started.'}</span>
                  <span className="project-row-meta"><span><Database size={12} /> {project.data.entities.length} entities</span><span>Updated {new Date(project.updatedAt).toLocaleDateString()}</span></span>
                </button>
                <div className="project-actions">
                  <Button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" aria-label={`Rename ${project.name}`} title="Rename" onClick={() => { setRenameValue(project.name); setDialogProject({ kind: 'rename', project }) }}><Pencil size={13} /></Button>
                  <Button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" aria-label={`Duplicate ${project.name}`} title="Duplicate" onClick={() => onDuplicate(project.id)}><Copy size={13} /></Button>
                  <Button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" aria-label={`Delete ${project.name}`} title="Delete" onClick={() => setDialogProject({ kind: 'delete', project })}><Trash size={13} /></Button>
                </div>
              </article>
            })}</div>
          </details>}
        </aside>
      </div>
      <footer className="guided-start-footer"><span>No technical decisions needed yet.</span><Button type="button" className="guided-continue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" onClick={startBlueprint}>Continue <ArrowRight size={15} /></Button></footer>
    </main>
    <Dialog.Root open={dialogProject !== null} onOpenChange={(open) => { if (!open) closeDialog() }}>
      <Dialog.Portal><Dialog.Backdrop className="project-dialog-backdrop" /><Dialog.Popup className="project-dialog" initialFocus={dialogProject?.kind === 'rename' ? dialogInput : undefined}>
        <span className="micro-label">BLUEPRINT LIBRARY</span><Dialog.Title className="project-dialog-title">{dialogProject?.kind === 'rename' ? 'Rename blueprint' : 'Delete blueprint?'}</Dialog.Title>
        {dialogProject?.kind === 'rename' ? <form noValidate onSubmit={(event) => { event.preventDefault(); if (renameValue.trim()) { onRename(dialogProject.project.id, renameValue); closeDialog() } }}>
          <label>Plan name<TextInput ref={dialogInput} value={renameValue} onChange={(event) => setRenameValue(event.target.value)} /></label>
          <div className="project-dialog-actions"><Button type="button" className="flow-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" onClick={closeDialog}>Cancel</Button><Button type="submit" className="export-button focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55">Save name</Button></div>
        </form> : dialogProject && <><Dialog.Description className="project-dialog-description">{dialogProject.project.name} will be removed from local plans in this browser.</Dialog.Description><div className="project-dialog-actions"><Button className="flow-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" onClick={closeDialog}>Keep plan</Button><Button className="export-button danger-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" onClick={() => { onDelete(dialogProject.project.id); closeDialog() }}>Delete plan</Button></div></>}
      </Dialog.Popup></Dialog.Portal>
    </Dialog.Root>
  </>
}
