import { TextInput, TextArea } from '../ui/TextInput'
import { Button } from '../ui/Button'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight } from '@phosphor-icons/react'
import type { ProjectSpec } from '../../types/spec.types'
import { Step1ScopeForm } from '../pipeline/Step1ScopeForm'
import { Step2StackForm } from '../pipeline/Step2StackForm'
import { Step3DataApiForm } from '../pipeline/Step3DataApiForm'
import { Step4DesignForm } from '../pipeline/Step4DesignForm'

interface PlanStepViewProps {
  project: ProjectSpec
  activeStep: number
  onSelectStep: (step: number) => void
  onUpdateProject: (project: ProjectSpec) => void
  onOpenCanvas: () => void
  onOpenHandoff: () => void
}

const steps = [
  ['Product', 'Describe the people and outcome'],
  ['Stack', 'Choose tools and credentials'],
  ['Data & API', 'Map data, access, and behavior'],
  ['Design & handoff', 'Set the UI direction and prepare the prompt'],
]

export function PlanStepView({ project, activeStep, onSelectStep, onUpdateProject, onOpenCanvas, onOpenHandoff }: PlanStepViewProps) {
  const reduceMotion = useReducedMotion()
  const editors = [
    <Step1ScopeForm key="scope" project={project} onChange={onUpdateProject} />,
    <Step2StackForm key="stack" project={project} onChange={onUpdateProject} />,
    <Step3DataApiForm key="data-api" project={project} onChange={onUpdateProject} />,
    <div key="design-handoff" className="contents"><Step4DesignForm project={project} onChange={onUpdateProject} /><ResourceLinks project={project} onChange={onUpdateProject} /></div>,
  ]

  return <main className="center-canvas plan-canvas guided-editor mx-auto max-w-[1440px]">
    <nav className="guided-progress" aria-label="Blueprint setup">
      {steps.map(([label, detail], index) => <button key={label} type="button" className={`guided-progress-step focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55${activeStep === index ? ' is-current' : ''}${activeStep > index ? ' is-complete' : ''}`} aria-current={activeStep === index ? 'step' : undefined} onClick={() => onSelectStep(index)}>
        <span className="guided-progress-number">{String(index + 1).padStart(2, '0')}</span><span className="guided-progress-copy"><strong>{label}</strong><small>{detail}</small></span>
      </button>)}
    </nav>
    <div className="guided-phase-heading"><div><span className="guided-kicker">BLUEPRINT SETUP · STEP {activeStep + 1} OF 4</span><h1>{['Start with the product', 'Choose your stack', 'Map data and behavior', 'Set the design and handoff'][activeStep]}</h1><p className="max-w-[65ch] leading-relaxed">{[
      'A clear first sentence gives your agent the right frame for every decision that follows.',
      'Choose a starting architecture. Every selection stays editable as your plan takes shape.',
      'Make the data model and integrations clear before your coding agent starts building.',
      'Set the visual guardrails, then review the exact context your agent will receive.',
    ][activeStep]}</p></div><Button type="button" className="flow-action guided-canvas-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" onClick={onOpenCanvas}>Open live canvas</Button></div>
    <div className="plan-editor-scroll guided-editor-scroll"><AnimatePresence mode="wait" initial={false}><motion.div key={activeStep} initial={{ opacity: 0, x: reduceMotion ? 0 : 5 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduceMotion ? 0 : -3 }} transition={{ duration: 0.14, ease: [0.25, 0.46, 0.45, 0.94] }}>{editors[activeStep]}</motion.div></AnimatePresence></div>
    <footer className="guided-step-footer"><Button type="button" className="flow-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" disabled={activeStep === 0} onClick={() => onSelectStep(activeStep - 1)}>Back</Button><span>Changes save in this browser as you work.</span>{activeStep < 3 ? <Button type="button" className="guided-continue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" onClick={() => onSelectStep(activeStep + 1)}>Continue <ArrowRight className="guided-next-icon" size={14} /></Button> : <Button type="button" className="guided-continue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" onClick={onOpenHandoff}>Review agent handoff <ArrowRight className="guided-next-icon" size={14} /></Button>}</footer>
  </main>
}

function ResourceLinks({ project, onChange }: { project: ProjectSpec; onChange: (project: ProjectSpec) => void }) {
  const resources = project.resources ?? []
  return <section className="step-editor editor-section"><div className="editor-title">Project resources<span>Links and notes</span></div><p className="editor-empty">Keep useful documentation, repositories, and references beside the plan. Links and notes are included in the handoff bundle.</p>{resources.map((item) => <div className="editor-block" key={item.id}><label className="editor-field"><span>Label</span><TextInput value={item.label} onChange={(event) => onChange({ ...project, resources: resources.map((resource) => resource.id === item.id ? { ...resource, label: event.target.value } : resource) })} /></label><label className="editor-field"><span>URL</span><TextInput type="url" value={item.url} onChange={(event) => onChange({ ...project, resources: resources.map((resource) => resource.id === item.id ? { ...resource, url: event.target.value } : resource) })} /></label><label className="editor-field"><span>Notes</span><TextArea value={item.notes} rows={2} onChange={(event) => onChange({ ...project, resources: resources.map((resource) => resource.id === item.id ? { ...resource, notes: event.target.value } : resource) })} /></label><Button className="editor-add focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" onClick={() => onChange({ ...project, resources: resources.filter((resource) => resource.id !== item.id) })}>Remove link</Button></div>)}<Button className="editor-add focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" onClick={() => onChange({ ...project, resources: [...resources, { id: crypto.randomUUID(), label: '', url: '', notes: '' }] })}>+ Add resource</Button></section>
}
