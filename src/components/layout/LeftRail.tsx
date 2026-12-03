import { Button } from '../ui/Button'
import { Check, Circle } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import type { ProjectSpec } from '../../types/spec.types'
import { Step1ScopeForm } from '../pipeline/Step1ScopeForm'
import { Step2StackForm } from '../pipeline/Step2StackForm'
import { Step3DataApiForm } from '../pipeline/Step3DataApiForm'
import { Step4DesignForm } from '../pipeline/Step4DesignForm'

const steps = ['Product', 'Stack', 'Data & API', 'Design & handoff']
const layers = ['Scope, roles & routes', 'Architecture, folder & environment', 'Data, storage, APIs, jobs & security', 'UI states, design tokens & playbook']
interface LeftRailProps { activeStep: number; onSelectStep: (step: number) => void; project: ProjectSpec; saveStatus: 'loading' | 'saving' | 'saved' | 'offline'; onUpdateProject: (project: ProjectSpec) => void }
export function LeftRail({ activeStep, onSelectStep, project, saveStatus, onUpdateProject }: LeftRailProps) {
  const reduceMotion = useReducedMotion()
  const done = [Boolean(project.scope.elevatorPitch || project.scope.targetUser), Boolean(project.stack.frontend || project.stack.backend || project.stack.database), Boolean(project.data.entities.length || project.apis.endpoints.length || project.securityRules.length), Boolean(project.uiStateMachines.length || project.designTokens.presetId || project.buildPlaybook.length)]
  const editors = [<Step1ScopeForm key="scope" project={project} onChange={onUpdateProject} />, <Step2StackForm key="stack" project={project} onChange={onUpdateProject} />, <Step3DataApiForm key="data-api" project={project} onChange={onUpdateProject} />, <Step4DesignForm key="design" project={project} onChange={onUpdateProject} />]
  return <aside className="left-rail">
    <div className="pane-heading"><span className="pane-title">Blueprint</span><span className="pane-index">8 layers</span></div>
    <nav className="pipeline-list" aria-label="Plan phases">{steps.map((step, index) => <Button key={step} className="pipeline-tab focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" aria-current={activeStep === index ? 'step' : undefined} onClick={() => onSelectStep(index)}>{activeStep === index && <motion.span aria-hidden="true" className="pipeline-active-indicator" layoutId="pipeline-active" transition={reduceMotion ? { duration: 0 } : { duration: 0.14, ease: [0.25, 0.46, 0.45, 0.94] }} />}<span className="step-number">[0{index + 1}]</span><span className="step-title">{step}</span>{done[index] ? <Check className="step-check" size={13} /> : <Circle size={10} />}</Button>)}</nav>
    <div className="phase-summary"><h2>{steps[activeStep]}</h2><p>{layers[activeStep]}</p><div className="phase-count">{done.filter(Boolean).length} / 4 phases started</div></div>
    <div className="rail-editor-scroll">{editors[activeStep]}</div>
    <div className="rail-footer"><span>Local-first · saved in this browser</span><span className="rail-save-status" role="status"><i className="status-dot" data-status={saveStatus} />{{ loading: 'Loading', saving: 'Saving', saved: 'Saved locally', offline: 'Memory only' }[saveStatus]}</span></div>
  </aside>
}
