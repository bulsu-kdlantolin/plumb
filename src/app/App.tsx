import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import JSZip from 'jszip'
import { toast, Toaster } from 'sonner'
import { MotionConfig } from 'motion/react'
import { LeftRail } from '../components/layout/LeftRail'
import { ProjectStart } from '../components/layout/ProjectStart'
import { PlanStepView } from '../components/layout/PlanStepView'
import { TopBar, type LayoutMode } from '../components/layout/TopBar'
import { useSpecStore } from '../store/useSpecStore'
import { Loading } from 'loading-dev'
import { compileProject, projectSlug } from '../core/compiler/compileProject'
import { runSlopLinter } from '../core/linter/runSlopLinter'
import { CommandPalette } from '../components/ui/CommandPalette'
import { AESTHETIC_PRESETS } from '../core/presets/aestheticPresets'
import type { LinterDiagnostic } from '../types/spec.types'

const CenterCanvas = lazy(async () => {
  const module = await import('../components/layout/CenterCanvas')
  return { default: module.CenterCanvas }
})
const RightCompiler = lazy(async () => {
  const module = await import('../components/layout/RightCompiler')
  return { default: module.RightCompiler }
})

export default function App() {
  const project = useSpecStore((state) => state.project)
  const projects = useSpecStore((state) => state.projects)
  const hydrated = useSpecStore((state) => state.hydrated)
  const saveStatus = useSpecStore((state) => state.saveStatus)
  const activeStep = useSpecStore((state) => state.activeStep)
  const compilerTab = useSpecStore((state) => state.compilerTab)
  const hydrate = useSpecStore((state) => state.hydrate)
  const setActiveStep = useSpecStore((state) => state.setActiveStep)
  const setCompilerTab = useSpecStore((state) => state.setCompilerTab)
  const updateProject = useSpecStore((state) => state.updateProject)
  const createProject = useSpecStore((state) => state.createProject)
  const selectProject = useSpecStore((state) => state.selectProject)
  const renameProject = useSpecStore((state) => state.renameProject)
  const duplicateProject = useSpecStore((state) => state.duplicateProject)
  const deleteProject = useSpecStore((state) => state.deleteProject)
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [exporting, setExporting] = useState(false)
  const [compilerOpen, setCompilerOpen] = useState(true)
  const [commandOpen, setCommandOpen] = useState(false)
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('split')
  const [canvasView, setCanvasView] = useState<'erd' | 'topology' | 'preview'>('erd')
  const [mobileViewport, setMobileViewport] = useState(() => window.matchMedia('(max-width: 870px)').matches)
  const files = useMemo(() => project ? compileProject(project) : null, [project])
  const diagnostics = useMemo(() => project ? runSlopLinter(project) : null, [project])
  const selectStep = (step: number) => { setActiveStep(step) }
  const resetCanvas = () => { setLayoutMode('split'); setCanvasView('erd'); setCompilerOpen(true) }
  const openProject = (id: string) => { resetCanvas(); void selectProject(id) }
  const createPlan = (name: string, idea: string, template?: 'blank' | 'full-stack' | 'local-first' | 'ai-agent-api' | 'pulseboard') => {
    setCanvasView('erd')
    setLayoutMode('split')
    setCompilerOpen(true)
    void createProject(name, idea, template)
  }
  const selectMobileView = (view: 'plan' | 'canvas' | 'handoff') => {
    if (view === 'plan') { setLayoutMode('spec'); setCompilerOpen(false); return }
    if (view === 'canvas') { setLayoutMode('canvas'); setCompilerOpen(false); return }
    setCompilerTab('MASTER_PROMPT.md')
    setCompilerOpen(true)
    setLayoutMode('spec')
  }

  useEffect(() => { void hydrate() }, [hydrate])
  useEffect(() => {
    const query = window.matchMedia('(max-width: 870px)')
    const updateViewport = () => setMobileViewport(query.matches)
    query.addEventListener('change', updateViewport)
    return () => query.removeEventListener('change', updateViewport)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const canvasColor = getComputedStyle(document.documentElement).getPropertyValue('--bg-canvas').trim()
    if (themeColor && canvasColor) themeColor.content = canvasColor
  }, [theme])

  const exportBundle = useCallback(async () => {
    if (!project || !files) return
    setExporting(true)
    try {
      const zip = new JSZip()
      Object.entries(files).sort(([a], [b]) => a.localeCompare(b)).forEach(([name, content]) => zip.file(name, content, { date: new Date('2000-01-01T00:00:00.000Z') }))
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 9 } })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${projectSlug(project)}-context-bundle.zip`; anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast.success('Context bundle exported', { description: `${projectSlug(project)}-context-bundle.zip` })
    } catch { toast.error('Bundle export failed', { description: 'Check browser download permissions and try again.' }) }
    finally { setExporting(false) }
  }, [files, project])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return
      const target = event.target
      const editing = target instanceof HTMLElement && (target.isContentEditable || Boolean(target.closest('input, textarea, select, [contenteditable="true"]')))
      if (editing && event.key.toLowerCase() !== 'k') return
      if (event.key.toLowerCase() === 'e') { event.preventDefault(); void exportBundle() }
      else if (event.key.toLowerCase() === 'k') { event.preventDefault(); setCommandOpen((open) => !open) }
    }
    window.addEventListener('keydown', onKeyDown); return () => window.removeEventListener('keydown', onKeyDown)
  }, [exportBundle])

  const copyHandoff = async () => {
    if (!files) return
    try {
      await navigator.clipboard.writeText(files['MASTER_PROMPT.md'])
      toast.success('Master prompt copied', { description: 'Paste it into your coding agent to start the build.' })
    } catch { toast.error('Could not copy the master prompt', { description: 'Open MASTER_PROMPT.md and copy its text manually.' }) }
  }

  const fixDiagnostic = (diagnostic: LinterDiagnostic) => {
    if (!project) return
    if (diagnostic.code === 'SCOPE_NON_GOALS') {
      updateProject((current) => ({ ...current, scope: { ...current.scope, nonGoals: [...current.scope.nonGoals, 'Do not add features outside the agreed product scope.'] } }))
      toast.success('Added a scope boundary')
    } else if (diagnostic.code === 'AUTH_USERS_TABLE') {
      updateProject((current) => ({ ...current, data: { ...current.data, entities: [...current.data.entities, { id: crypto.randomUUID(), name: 'users', position: { x: 80, y: 80 }, rlsPolicy: 'id = auth.uid()', indexes: ['users_email_key'], fields: [{ id: crypto.randomUUID(), name: 'id', type: 'uuid', isPrimary: true, isNullable: false }, { id: crypto.randomUUID(), name: 'email', type: 'text', isPrimary: false, isNullable: false }] }] } }))
      toast.success('Added a basic users table', { description: 'Review its fields and access policy in Data & API.' })
    } else if (diagnostic.code === 'ROUTE_RECOVERY_STATES') {
      const routePath = /Route ([^ ]+)/.exec(diagnostic.message)?.[1]
      updateProject((current) => ({ ...current, scope: { ...current.scope, routes: current.scope.routes.map((route) => route.path === routePath ? { ...route, states: [...new Set([...route.states, 'empty' as const, 'error' as const])] } : route) } }))
      toast.success(`Added empty and error states to ${routePath ?? 'route'}`)
    } else if (diagnostic.code === 'DESIGN_SLOP_PALETTE') {
      const preset = AESTHETIC_PRESETS.find((item) => item.id === project.designTokens.presetId) ?? AESTHETIC_PRESETS[0]
      updateProject((current) => ({ ...current, designTokens: structuredClone(preset.tokens) }))
      setActiveStep(3)
      setLayoutMode('split')
      toast.success(`Applied ${preset.name}`, { description: 'You can adjust its tokens in UI & States.' })
      return
    } else {
      toast.info('Review the relationship in the schema canvas', { description: 'Connect the relevant fields directly to create a foreign key.' })
    }
    setActiveStep(diagnostic.stepIndex)
    setLayoutMode('split')
  }

  return <MotionConfig reducedMotion="user"><div className="workbench">
    <TopBar projects={projects} activeProjectId={project?.id ?? null} onSelectProject={openProject} alignmentScore={diagnostics?.alignmentScore ?? null} theme={theme} onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')} onExport={() => void exportBundle()} onShowShortcuts={() => setCommandOpen(true)} exporting={exporting} exportAvailable={hydrated && Boolean(project)} saveStatus={saveStatus} onProjects={() => { resetCanvas(); void selectProject(null) }} onToggleCompiler={() => { if (layoutMode === 'canvas') setLayoutMode('split'); if (!compilerOpen) setCompilerTab('MASTER_PROMPT.md'); setCompilerOpen((open) => !open) }} compilerOpen={compilerOpen} layoutMode={layoutMode} onLayoutModeChange={setLayoutMode} onMobileViewChange={selectMobileView} onOpenLinter={() => { setLayoutMode('spec'); setCompilerOpen(true) }} />
    {!hydrated ? <div className="loading-state" role="status" aria-live="polite"><Loading size={24} color="var(--accent-primary)" /><span>Opening local plans</span></div> : !project ? <ProjectStart projects={projects} onCreate={createPlan} onOpen={openProject} onRename={(id, name) => void renameProject(id, name)} onDuplicate={(id) => { resetCanvas(); void duplicateProject(id) }} onDelete={(id) => void deleteProject(id)} /> : <div className={`shell layout-${layoutMode} ${compilerOpen ? 'compiler-visible' : 'compiler-hidden'}`}>
      {layoutMode === 'split' && <LeftRail activeStep={activeStep} onSelectStep={selectStep} project={project} saveStatus={saveStatus} onUpdateProject={(next) => updateProject(() => next)} />}
      {layoutMode === 'spec' ? <PlanStepView project={project} activeStep={activeStep} onSelectStep={selectStep} onUpdateProject={(next) => updateProject(() => next)} onOpenCanvas={() => setLayoutMode('canvas')} onOpenHandoff={() => { setCompilerTab('MASTER_PROMPT.md'); setCompilerOpen(true); setLayoutMode('spec') }} /> : (layoutMode === 'canvas' || layoutMode === 'split' && !mobileViewport) && <Suspense fallback={<div className="async-panel-fallback" role="status"><Loading size={20} color="var(--accent-primary)" /><span>Opening canvas</span></div>}><CenterCanvas project={project} expanded={layoutMode === 'canvas'} activeStep={activeStep} onSelectStep={selectStep} onUpdateProject={(next) => updateProject(() => next)} view={canvasView} onModeChange={(mode) => setLayoutMode(mode === 'plan' ? 'spec' : 'split')} onViewChange={setCanvasView} /></Suspense>}
      {compilerOpen && layoutMode !== 'canvas' && (!mobileViewport || layoutMode === 'spec') && files && diagnostics && <Suspense fallback={<div className="async-panel-fallback" role="status"><Loading size={20} color="var(--accent-primary)" /><span>Compiling handoff</span></div>}><RightCompiler project={project} files={files} diagnostics={diagnostics} activeFile={compilerTab} theme={theme} onSelectFile={setCompilerTab} onFix={fixDiagnostic} /></Suspense>}
    </div>}
    <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} onStep={(step) => { selectStep(step); setLayoutMode('spec'); if (mobileViewport) setCompilerOpen(false) }} onCanvas={(view) => { setCanvasView(view); setActiveStep(2); setLayoutMode(mobileViewport ? 'canvas' : 'split') }} onOutput={() => { setCompilerTab('MASTER_PROMPT.md'); setCompilerOpen(true); setLayoutMode(mobileViewport ? 'spec' : layoutMode === 'canvas' ? 'split' : layoutMode) }} onTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')} onProjects={() => { resetCanvas(); void selectProject(null) }} onCopy={() => void copyHandoff()} onExport={() => void exportBundle()} projectAvailable={Boolean(project)} />
    <Toaster theme={theme} position="bottom-right" toastOptions={{ classNames: { toast: 'plumb-toast', title: 'plumb-toast-title', description: 'plumb-toast-description' } }} />
    <span className="sr-only" aria-live="polite">{exporting ? 'Exporting context bundle' : ''}</span>
  </div></MotionConfig>
}
