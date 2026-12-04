import { Button } from '../ui/Button'
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { ReactFlow, Background, Controls, MiniMap, MarkerType, type Connection, type Edge, type EdgeChangeset, type NodeChangeset, type ReactFlowInstance } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import dagre from 'dagre'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowLineDown, ArrowsOutSimple, Database, GridFour, Graph, Palette, Plus, Rows } from '@phosphor-icons/react'
import { DesignPreviewCard } from '../canvas/DesignPreviewCard'
import { EntityNode, type EntityNodeData, type EntityNodeType } from '../canvas/EntityNode'
import { ServiceNode, type ServiceNodeData, type ServiceNodeType } from '../canvas/ServiceNode'
import type { EntityFieldSpec, ProjectSpec } from '../../types/spec.types'
import { ClickSpark } from '../ui/ClickSpark'

type View = 'erd' | 'topology' | 'preview'
type CanvasNode = EntityNodeType | ServiceNodeType
type CanvasEdge = Edge

const nodeTypes = { entity: EntityNode, service: ServiceNode }
const tabs: { id: View; label: string; icon: typeof Rows }[] = [
  { id: 'erd', label: 'ERD SCHEMA', icon: Rows },
  { id: 'topology', label: 'System topology', icon: Graph },
  { id: 'preview', label: 'UI token preview', icon: Palette },
]

interface CenterCanvasProps {
  project: ProjectSpec
  expanded: boolean
  activeStep: number
  onSelectStep: (step: number) => void
  onUpdateProject: (project: ProjectSpec) => void
  view: View
  onModeChange: (mode: 'plan' | 'canvas') => void
  onViewChange: (view: View) => void
}

function getErdNodes(entities: ProjectSpec['data']['entities'], onAddField?: (entityId: string) => void, onRename?: (id: string, name: string) => void, onUpdateField?: (entityId: string, fieldId: string, patch: { name?: string; type?: string; isPrimary?: boolean }) => void, onDeleteField?: (entityId: string, fieldId: string) => void): CanvasNode[] {
  return entities.map((entity) => ({
    id: entity.id,
    type: 'entity',
    position: entity.position,
    data: { label: entity.name, rlsPolicy: entity.rlsPolicy, indexes: entity.indexes, fields: entity.fields, onAddField: () => onAddField?.(entity.id), onRename: (name: string) => onRename?.(entity.id, name), onUpdateField: (fieldId: string, patch: { name?: string; type?: string; isPrimary?: boolean }) => onUpdateField?.(entity.id, fieldId, patch), onDeleteField: (fieldId: string) => onDeleteField?.(entity.id, fieldId) },
  }))
}

function getErdEdges(entities: ProjectSpec['data']['entities'], showDeleteLabels = true): CanvasEdge[] {
  return entities.flatMap((source) => source.fields.flatMap((field) => {
    if (!field.references) return []
    const target = entities.find((entity) => entity.name === field.references?.entity)
    if (!target) return []
    const targetField = target.fields.find((candidate) => candidate.name === field.references?.field)
    if (!targetField) return []
    return [{
      id: `${source.id}-${field.id}-${target.id}-${targetField.id}`,
      source: source.id,
      sourceHandle: `${field.id}-source`,
      target: target.id,
      targetHandle: `${targetField.id}-target`,
      type: 'smoothstep',
      label: showDeleteLabels && field.onDelete ? field.onDelete.replace('-', ' ').toUpperCase() : undefined,
      className: 'erd-edge',
      markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--text-muted)', width: 12, height: 12 },
      labelStyle: { fill: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: 10 },
      labelBgStyle: { fill: 'var(--bg-panel)', stroke: 'var(--border-strong)', strokeWidth: 1 },
      labelBgPadding: [6, 3],
      labelBgBorderRadius: 2,
    }]
  }))
}

function defaultTopology(project: ProjectSpec) {
  const nodes = [
    { id: 'client', name: 'Client App', kind: 'client' as const, detail: project.stack.frontend || 'Frontend client', position: { x: 60, y: 120 } },
    { id: 'api', name: 'API Layer', kind: 'api' as const, detail: project.stack.backend || 'API service', position: { x: 360, y: 120 } },
    { id: 'database', name: 'Database', kind: 'database' as const, detail: project.stack.database || 'Data store', position: { x: 660, y: 120 } },
    { id: 'auth', name: 'Auth Provider', kind: 'auth' as const, detail: project.stack.authStrategy || 'Authentication', position: { x: 360, y: 330 } },
    ...project.apis.webhooks.map((hook, index) => ({ id: `webhook-${index}`, name: hook.provider || `Webhook ${index + 1}`, kind: 'webhook' as const, detail: `${hook.event || 'External event'} to ${hook.path || '/webhook'}`, position: { x: 60, y: 330 + index * 150 } })),
  ]
  const connections = [
    { id: 'client-api', source: 'client', target: 'api', label: 'HTTPS' },
    { id: 'api-database', source: 'api', target: 'database', label: 'SQL' },
    { id: 'client-auth', source: 'client', target: 'auth', label: 'Sign in' },
    ...project.apis.webhooks.map((_, index) => ({ id: `webhook-${index}-api`, source: `webhook-${index}`, target: 'api', label: 'Webhook' })),
  ]
  return project.topology ?? { nodes, connections }
}

function getTopology(project: ProjectSpec, onRename: (id: string, value: string) => void, onDetail: (id: string, value: string) => void): { nodes: CanvasNode[]; edges: CanvasEdge[] } {
  const topologySpec = defaultTopology(project)
  if (project.topology || topologySpec.nodes.length) {
    return {
      nodes: topologySpec.nodes.map((node) => ({ id: node.id, type: 'service', position: node.position, data: { label: node.name, detail: node.detail, kind: node.kind, onRename: (value: string) => onRename(node.id, value), onChangeDetail: (value: string) => onDetail(node.id, value) } })),
      edges: topologySpec.connections.map((edge) => ({ id: edge.id, source: edge.source, target: edge.target, label: edge.label, type: 'smoothstep', className: 'topology-edge', markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--text-muted)', width: 12, height: 12 } })),
    }
  }
  const nodes: CanvasNode[] = []
  const links: [string, string][] = []
  const push = (id: string, label: string, detail: string, kind: ServiceNodeData['kind']) => {
    nodes.push({ id, type: 'service', position: { x: 0, y: 0 }, data: { label, detail, kind } })
  }
  push('client', 'Client App', project.stack.frontend || 'Frontend client', 'client')
  push('api', 'API Layer', project.stack.backend || 'API service', 'api')
  push('database', 'Database', project.stack.database || 'Data store', 'database')
  push('auth', 'Auth Provider', project.stack.authStrategy || 'Authentication', 'auth')
  links.push(['client', 'api'], ['api', 'database'], ['client', 'auth'], ['api', 'auth'])
  project.apis.webhooks.forEach((hook, index) => {
    const id = `webhook-${index}`
    push(id, hook.provider || `Webhook ${index + 1}`, `${hook.event || 'External event'} to ${hook.path || '/webhook'}`, 'webhook')
    links.push([id, 'api'])
  })
  return { nodes: nodes.map((node) => ({ ...node, data: { ...node.data, onRename: (value: string) => onRename(node.id, value), onChangeDetail: (value: string) => onDetail(node.id, value) } })) as ServiceNodeType[], edges: links.map(([source, target], index) => ({ id: `topology-${index}`, source, target, type: 'smoothstep', className: 'topology-edge', markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--text-muted)', width: 12, height: 12 } })) }
}

function layoutNodes(nodes: CanvasNode[], edges: CanvasEdge[], direction: 'LR' | 'RL' | 'TB'): CanvasNode[] {
  const graph = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}))
  graph.setGraph({ rankdir: direction, nodesep: 65, ranksep: 170, marginx: 36, marginy: 36 })
  nodes.forEach((node) => graph.setNode(node.id, { width: node.type === 'entity' ? 260 : 260, height: node.type === 'entity' ? 74 + ((node.data as EntityNodeData).fields.length * 29) : 104 }))
  edges.forEach((edge) => graph.setEdge(edge.source, edge.target))
  dagre.layout(graph)
  return nodes.map((node) => {
    const point = graph.node(node.id)
    const width = 260
    const height = node.type === 'entity' ? 74 + ((node.data as EntityNodeData).fields.length * 29) : 104
    return { ...node, position: { x: point.x - width / 2, y: point.y - height / 2 } }
  })
}

export function CenterCanvas({ project, expanded, activeStep, onSelectStep, onUpdateProject, view, onModeChange, onViewChange }: CenterCanvasProps) {
  const [localNodes, setLocalNodes] = useState<{ view: View; nodes: CanvasNode[] } | null>(null)
  const [localEdges, setLocalEdges] = useState<{ view: View; edges: CanvasEdge[] } | null>(null)
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null)
  const reduceMotion = useReducedMotion()
  const tabRefs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({})
  const flowInstance = useRef<ReactFlowInstance<CanvasNode, CanvasEdge> | null>(null)
  const [viewports, setViewports] = useState<Partial<Record<View, { x: number; y: number; zoom: number }>>>({})
  const addField = useCallback((entityId: string) => {
    const next = project.data.entities.map((entity) => entity.id === entityId ? { ...entity, fields: [...entity.fields, { id: crypto.randomUUID(), name: `new_field_${entity.fields.length + 1}`, type: 'text', isPrimary: false, isNullable: true }] } : entity)
    onUpdateProject({ ...project, data: { ...project.data, entities: next } })
  }, [onUpdateProject, project])
  const renameEntity = useCallback((id: string, name: string) => {
    const entity = project.data.entities.find((item) => item.id === id)
    const nextName = name.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() || entity?.name || 'table'
    const entities = project.data.entities.map((item) => ({
      ...item,
      ...(item.id === id ? { name: nextName } : {}),
      fields: item.fields.map((field) => {
        const reference = field.references
        return reference && reference.entity === entity?.name ? { ...field, references: { entity: nextName, field: reference.field } } : field
      }),
    }))
    onUpdateProject({ ...project, data: { ...project.data, entities } })
  }, [onUpdateProject, project])
  const updateField = useCallback((entityId: string, fieldId: string, patch: { name?: string; type?: string; isPrimary?: boolean }) => {
    const entity = project.data.entities.find((item) => item.id === entityId)
    const current = entity?.fields.find((field) => field.id === fieldId)
    const nextName = patch.name?.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() || current?.name
    const entities = project.data.entities.map((item) => ({ ...item, fields: item.fields.map((field) => {
      if (item.id === entityId) return field.id === fieldId ? { ...field, ...patch, ...(nextName ? { name: nextName } : {}), ...(patch.type ? { type: patch.type.replace(/[^a-zA-Z0-9_(), ]/g, '').toLowerCase() || field.type } : {}) } : field
      const reference = field.references
      return reference && reference.entity === entity?.name && reference.field === current?.name && nextName ? { ...field, references: { entity: reference.entity, field: nextName } } : field
    }) }))
    onUpdateProject({ ...project, data: { ...project.data, entities } })
  }, [onUpdateProject, project])
  const deleteField = useCallback((entityId: string, fieldId: string) => {
    const entity = project.data.entities.find((item) => item.id === entityId)
    const field = entity?.fields.find((item) => item.id === fieldId)
    const entities = project.data.entities.map((item) => ({ ...item, fields: item.id === entityId ? item.fields.filter((candidate) => candidate.id !== fieldId) : item.fields.map((candidate) => {
      const reference = candidate.references
      return reference && reference.entity === entity?.name && reference.field === field?.name ? { ...candidate, references: undefined, onDelete: undefined } : candidate
    }) }))
    onUpdateProject({ ...project, data: { ...project.data, entities } })
  }, [onUpdateProject, project])
  const baseErdNodes = useMemo(() => getErdNodes(project.data.entities, addField, renameEntity, updateField, deleteField), [addField, deleteField, project.data.entities, renameEntity, updateField])
  const baseErdEdges = useMemo(() => getErdEdges(project.data.entities, !expanded), [expanded, project.data.entities])
  const expandedErdNodes = useMemo(() => layoutNodes(baseErdNodes, baseErdEdges, 'RL'), [baseErdEdges, baseErdNodes])
  const updateTopology = useCallback((id: string, patch: { name?: string; detail?: string; position?: { x: number; y: number } }) => {
    const topology = defaultTopology(project)
    onUpdateProject({ ...project, topology: { ...topology, nodes: topology.nodes.map((node) => node.id === id ? { ...node, ...(patch.name !== undefined ? { name: patch.name } : {}), ...(patch.detail !== undefined ? { detail: patch.detail } : {}), ...(patch.position ? { position: patch.position } : {}) } : node) } })
  }, [onUpdateProject, project])
  const topology = useMemo(() => getTopology(project, (id, name) => updateTopology(id, { name }), (id, detail) => updateTopology(id, { detail })), [project, updateTopology])
  const nodes = view === 'erd' ? expanded ? expandedErdNodes : baseErdNodes : topology.nodes
  const edges = view === 'erd' ? baseErdEdges : topology.edges
  const selectedEntity = project.data.entities.find((entity) => entity.id === selectedEntityId) ?? project.data.entities[0] ?? null
  const localNodeMap = localNodes?.view === view ? new Map(localNodes.nodes.map((node) => [node.id, node])) : null
  const currentNodes = localNodeMap ? nodes.map((node) => localNodeMap.get(node.id) ?? node) : nodes
  const latestNodeData = useMemo(() => new Map(nodes.map((node) => [node.id, node.data])), [nodes])
  const flowNodes = currentNodes.map((node) => ({ ...node, selected: view === 'erd' && node.id === selectedEntity?.id, data: latestNodeData.get(node.id) ?? node.data })) as CanvasNode[]
  const localEdgeMap = localEdges?.view === view ? new Map(localEdges.edges.map((edge) => [edge.id, edge])) : null
  const flowEdges = localEdgeMap ? edges.map((edge) => localEdgeMap.get(edge.id) ?? edge) : edges
  const selectedEntityRef = useRef(selectedEntity)
  const expandedNodesRef = useRef(expandedErdNodes)
  useEffect(() => {
    selectedEntityRef.current = selectedEntity
    expandedNodesRef.current = expandedErdNodes
  }, [expandedErdNodes, selectedEntity])
  const relationships = selectedEntity ? project.data.entities.flatMap((entity) => entity.fields.flatMap((field) => {
    if (entity.id === selectedEntity.id && field.references) return [{ label: `${field.name} → ${field.references.entity}.${field.references.field}`, detail: `ON DELETE ${(field.onDelete ?? 'restrict').toUpperCase()}` }]
    if (field.references?.entity === selectedEntity.name) return [{ label: `${entity.name}.${field.name}`, detail: `ON DELETE ${(field.onDelete ?? 'restrict').toUpperCase()}` }]
    return []
  })) : []

  useEffect(() => {
    if (!expanded || view !== 'erd') return
    const fitCanvas = () => window.requestAnimationFrame(() => {
      const instance = flowInstance.current
      if (!instance) return
      if (window.innerWidth <= 700) {
        const entity = selectedEntityRef.current
        const node = expandedNodesRef.current.find((candidate) => candidate.id === entity?.id)
        if (node) instance.setCenter(node.position.x + 130, node.position.y + 55, { zoom: 0.85, duration: 0 })
      } else instance.fitView({ padding: 0.14, maxZoom: 0.84, duration: reduceMotion ? 0 : 140 })
    })
    fitCanvas()
    window.addEventListener('resize', fitCanvas)
    return () => window.removeEventListener('resize', fitCanvas)
  }, [expanded, project.data.entities.length, reduceMotion, view])

  const onNodesChange = useCallback((changes: NodeChangeset<CanvasNode>) => {
    setLocalNodes((current) => ({ view, nodes: changes.applyTo(current?.view === view ? current.nodes : nodes) }))
  }, [nodes, setLocalNodes, view])
  const onEdgesChange = useCallback((changes: EdgeChangeset<CanvasEdge>) => {
    setLocalEdges((current) => ({ view, edges: changes.applyTo(current?.view === view ? current.edges : edges) }))
  }, [edges, setLocalEdges, view])

  const onDelete = useCallback(({ nodes: deletedNodes, edges: deletedEdges }: { nodes: CanvasNode[]; edges: CanvasEdge[] }) => {
    if (view === 'topology') {
      const topologySpec = defaultTopology(project)
      const nodeIds = new Set(deletedNodes.map((node) => node.id))
      const edgeIds = new Set(deletedEdges.map((edge) => edge.id))
      if (nodeIds.size || edgeIds.size) onUpdateProject({ ...project, topology: { nodes: topologySpec.nodes.filter((node) => !nodeIds.has(node.id)), connections: topologySpec.connections.filter((edge) => !edgeIds.has(edge.id) && !nodeIds.has(edge.source) && !nodeIds.has(edge.target)) } })
      return
    }
    if (view !== 'erd') return
    if (deletedNodes.length) {
      const ids = new Set(deletedNodes.map((node) => node.id))
      const names = new Set(project.data.entities.filter((entity) => ids.has(entity.id)).map((entity) => entity.name))
      const entities = project.data.entities.filter((entity) => !ids.has(entity.id)).map((entity) => ({ ...entity, fields: entity.fields.map((field) => field.references && names.has(field.references.entity) ? { ...field, references: undefined, onDelete: undefined } : field) }))
      onUpdateProject({ ...project, data: { ...project.data, entities } })
      if (selectedEntityId && ids.has(selectedEntityId)) setSelectedEntityId(entities[0]?.id ?? null)
      return
    }
    if (deletedEdges.length === 0) return
    const ids = new Set(deletedEdges.map((edge) => edge.id))
    const refs = new Set(baseErdEdges.filter((edge) => ids.has(edge.id)).map((edge) => `${edge.source}:${edge.sourceHandle?.replace(/-source$/, '')}`))
    if (refs.size) onUpdateProject({ ...project, data: { ...project.data, entities: project.data.entities.map((entity) => ({ ...entity, fields: entity.fields.map((field) => refs.has(`${entity.id}:${field.id}`) ? { ...field, references: undefined, onDelete: undefined } : field) })) } })
  }, [baseErdEdges, onUpdateProject, project, selectedEntityId, view])

  const onConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target) return
    if (view === 'topology') {
      if (connection.source === connection.target) return
      const topologySpec = defaultTopology(project)
      if (!topologySpec.nodes.find((node) => node.id === connection.source) || !topologySpec.nodes.find((node) => node.id === connection.target)) return
      if (topologySpec.connections.some((edge) => edge.source === connection.source && edge.target === connection.target)) return
      onUpdateProject({ ...project, topology: { ...topologySpec, connections: [...topologySpec.connections, { id: crypto.randomUUID(), source: connection.source, target: connection.target }] } })
      return
    }
    if (view !== 'erd' || !connection.sourceHandle || !connection.targetHandle) return
    const sourceFieldId = connection.sourceHandle.replace(/-source$/, '')
    const targetFieldId = connection.targetHandle.replace(/-target$/, '')
    const sourceEntity = project.data.entities.find((entity) => entity.id === connection.source)
    const targetEntity = project.data.entities.find((entity) => entity.id === connection.target)
    const sourceField = sourceEntity?.fields.find((field) => field.id === sourceFieldId)
    const targetField = targetEntity?.fields.find((field) => field.id === targetFieldId)
    if (!sourceEntity || !targetEntity || !sourceField || !targetField || sourceField.id === targetField.id) return
    const nextField: EntityFieldSpec = { ...sourceField, references: { entity: targetEntity.name, field: targetField.name }, onDelete: sourceField.onDelete ?? 'restrict' }
    const nextProject = { ...project, data: { ...project.data, entities: project.data.entities.map((entity) => entity.id === sourceEntity.id ? { ...entity, fields: entity.fields.map((field) => field.id === sourceField.id ? nextField : field) } : entity) } }
    onUpdateProject(nextProject)
  }, [onUpdateProject, project, view])

  const autoLayout = () => {
    const laidOut = layoutNodes(nodes, edges, view === 'erd' ? 'RL' : 'TB')
    if (view === 'erd') {
      const positions = new Map(laidOut.map((node) => [node.id, node.position]))
      setLocalNodes({ view, nodes: laidOut })
      onUpdateProject({ ...project, data: { ...project.data, entities: project.data.entities.map((entity) => ({ ...entity, position: positions.get(entity.id) ?? entity.position })) } })
    } else {
      setLocalNodes({ view, nodes: laidOut })
      const topologySpec = defaultTopology(project)
      onUpdateProject({ ...project, topology: { ...topologySpec, nodes: topologySpec.nodes.map((node) => ({ ...node, position: laidOut.find((placed) => placed.id === node.id)?.position ?? node.position })) } })
    }
    setLocalEdges({ view, edges })
  }

  const addTable = () => {
    const number = project.data.entities.length + 1
    const entity = { id: crypto.randomUUID(), name: `new_table_${number}`, position: { x: 120 + ((number - 1) % 3) * 280, y: 120 + Math.floor((number - 1) / 3) * 220 }, rlsPolicy: '', indexes: [], fields: [{ id: crypto.randomUUID(), name: 'id', type: 'uuid', isPrimary: true, isNullable: false }] }
    onUpdateProject({ ...project, data: { ...project.data, entities: [...project.data.entities, entity] } })
    setSelectedEntityId(entity.id)
    setLocalNodes(null)
    setLocalEdges(null)
    setViewports((current) => ({ ...current, erd: undefined }))
  }

  const addService = () => {
    const topologySpec = defaultTopology(project)
    const node = { id: crypto.randomUUID(), name: `Service ${topologySpec.nodes.length + 1}`, kind: 'external' as const, detail: 'Describe this system component', position: { x: 60 + (topologySpec.nodes.length % 3) * 300, y: 120 + Math.floor(topologySpec.nodes.length / 3) * 210 } }
    onUpdateProject({ ...project, topology: { ...topologySpec, nodes: [...topologySpec.nodes, node] } })
    onViewChange('topology')
    setLocalNodes(null)
    setLocalEdges(null)
    setViewports((current) => ({ ...current, topology: undefined }))
  }

  const selectEntity = (entityId: string) => {
    setSelectedEntityId(entityId)
    const node = flowNodes.find((candidate) => candidate.id === entityId)
    if (node) flowInstance.current?.setCenter(node.position.x + 130, node.position.y + 55, { zoom: 1, duration: 140 })
  }

  const flowContent = view === 'preview' ? <DesignPreviewCard project={project} /> : view === 'erd' && project.data.entities.length === 0 ? <div className="canvas-empty-state"><Database size={22} /><h2>No entities in the schema</h2><p>Add your first entity to map fields and relationships.</p><Button className="flow-action" onClick={() => onSelectStep(2)}>Open data editor</Button></div> : <ReactFlow<CanvasNode, CanvasEdge>
    key={`${view}-${nodes.length}`}
    nodes={flowNodes}
    edges={flowEdges}
    nodeTypes={nodeTypes}
    onNodesChange={onNodesChange}
    onEdgesChange={onEdgesChange}
    onDelete={onDelete}
    onConnect={onConnect}
    onNodeClick={(_, node) => { if (view === 'erd') { setSelectedEntityId(node.id); if (expanded && window.innerWidth <= 700) flowInstance.current?.setCenter(node.position.x + 130, node.position.y + 55, { zoom: 0.85, duration: reduceMotion ? 0 : 140 }) } }}
    onNodeDragStop={(_, node) => { if (view === 'erd') onUpdateProject({ ...project, data: { ...project.data, entities: project.data.entities.map((entity) => entity.id === node.id ? { ...entity, position: node.position } : entity) } }); else if (view === 'topology') updateTopology(node.id, { position: node.position }) }}
    nodesDraggable
    nodesConnectable
    elementsSelectable
    fitView={viewports[view] === undefined}
    fitViewOptions={{ padding: expanded ? 0.14 : 0.08, maxZoom: expanded ? 0.84 : undefined }}
    defaultViewport={viewports[view]}
    onMoveEnd={(_, viewport) => setViewports((current) => ({ ...current, [view]: viewport }))}
    minZoom={0.25}
    maxZoom={2}
    onInit={(instance) => { flowInstance.current = instance }}
  ><Background gap={16} size={1} color="var(--border-strong)" /><Controls showInteractive={false} />{expanded && view === 'erd' && <MiniMap ariaLabel="Schema minimap" nodeColor={(node) => node.selected ? 'var(--accent-primary)' : 'var(--border-strong)'} maskColor="color-mix(in srgb, var(--bg-canvas) 72%, transparent)" pannable zoomable />}</ReactFlow>

  const bottomToolbar = view !== 'preview' && <div className="canvas-bottom-toolbar"><Button className="flow-action" onClick={view === 'topology' ? addService : addTable}><Plus size={13} /> {view === 'topology' ? 'Add service' : 'Add table'}</Button><Button className="flow-action" onClick={autoLayout}><GridFour size={13} /> Auto-layout</Button><Button className="flow-action" onClick={() => flowInstance.current?.fitView({ padding: 0.12, duration: 140 })}><ArrowsOutSimple size={13} /> Fit view</Button></div>

  const changeView = (next: View) => { onViewChange(next); setLocalNodes(null); setLocalEdges(null) }
  const handleViewTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, current: View) => {
    const currentIndex = tabs.findIndex((tab) => tab.id === current)
    let nextIndex: number | undefined
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % tabs.length
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = tabs.length - 1
    if (nextIndex === undefined) return
    event.preventDefault()
    const nextView = tabs[nextIndex].id
    changeView(nextView)
    tabRefs.current[nextView]?.focus()
  }
  const activeTabId = `canvas-tab-${view}`
  const currentLabel = ['SCOPE', 'STACK', 'DATA', 'UI'][activeStep] ?? 'DATA'

  return <main className={`center-canvas${expanded ? ' is-expanded' : ''}`}>
    <div className="canvas-toolbar canvas-toolbar-views">
      <div className="canvas-context"><Button type="button" className="canvas-view-tab" onClick={() => onModeChange('plan')}>← Back to plan</Button>{expanded ? <strong>Map your data</strong> : <><span>[0{activeStep + 1} // {currentLabel}]</span><span>/</span><strong>{view === 'erd' ? 'Relational schema' : view === 'topology' ? 'System topology' : 'Token verification'}</strong></>}</div>
      <div className="canvas-view-switcher" role="tablist" aria-label="Canvas view">
        {tabs.map(({ id, label, icon: Icon }) => <Button key={id} ref={(element) => { tabRefs.current[id] = element }} id={`canvas-tab-${id}`} type="button" role="tab" aria-selected={view === id} aria-controls="canvas-panel" tabIndex={view === id ? 0 : -1} className="canvas-view-tab focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 hover:bg-[var(--bg-elevated)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:bg-[var(--bg-elevated)] disabled:text-[var(--text-primary)]" onKeyDown={(event) => handleViewTabKeyDown(event, id)} onClick={() => changeView(id)}><Icon size={13} />{label}{view === id && <motion.span aria-hidden="true" className="tab-active-indicator" layoutId="canvas-active-tab" transition={reduceMotion ? { duration: 0 } : { duration: 0.14, ease: [0.25, 0.46, 0.45, 0.94] }} />}</Button>)}
      </div>
    </div>
    <div className="canvas-flow-tools">
      <span className="canvas-coordinate">{expanded && view === 'erd' ? 'Arrange tables and connect related fields' : view === 'erd' ? `${project.data.entities.length} Tables / ${baseErdEdges.length} RELATIONS` : view === 'topology' ? `${topology.nodes.length} SERVICES / ${topology.edges.length} LINKS` : 'DESIGN TOKENS / LIVE'}</span>
      {view !== 'preview' && <div className="canvas-quick-actions">{expanded && <ClickSpark><Button className="flow-action" onClick={view === 'topology' ? addService : addTable}><Plus size={13} /> {view === 'topology' ? 'Add service' : 'Add table'}</Button></ClickSpark>}<ClickSpark><Button className="flow-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 hover:bg-[var(--bg-elevated)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:bg-[var(--bg-elevated)] disabled:text-[var(--text-primary)]" onClick={autoLayout}><GridFour size={13} /> Auto layout</Button></ClickSpark>{expanded && <Button className="flow-action" onClick={() => flowInstance.current?.fitView({ padding: 0.14, maxZoom: 0.84, duration: 140 })}><ArrowsOutSimple size={13} /> Fit view</Button>}</div>}
      {view === 'preview' && <span className="canvas-coordinate"><ArrowLineDown size={12} /> Export preview</span>}
    </div>
    {expanded && view === 'erd' ? <div className="schema-workspace">
      <aside className="schema-explorer" aria-label="Schema objects"><div className="schema-side-heading"><strong>Schema objects</strong><Button className="schema-add" onClick={() => onSelectStep(2)} aria-label="Edit schema entities">＋</Button></div><div className="schema-object-list">{project.data.entities.map((entity) => <Button key={entity.id} className={`schema-object${selectedEntity?.id === entity.id ? ' is-selected' : ''}`} aria-pressed={selectedEntity?.id === entity.id} onClick={() => selectEntity(entity.id)}><span className="schema-object-icon">T</span><span className="schema-object-name">{entity.name}</span><span className="schema-object-count">{entity.fields.length}</span></Button>)}</div><div className="schema-explorer-foot"><span>{project.data.entities.length} tables</span><span>{baseErdEdges.length} relations</span></div></aside>
      <div className="schema-canvas-region"><div id="canvas-panel" role="tabpanel" aria-labelledby={activeTabId} tabIndex={0} className="canvas-scroll canvas-flow-area">{flowContent}</div></div>
      <aside className="schema-inspector" aria-label="Selected table details">{selectedEntity ? <><div className="schema-inspector-head"><strong>Selected table</strong><span>{selectedEntity.name}</span></div><section className="schema-inspector-section"><h2>Table details</h2><dl><div><dt>Name</dt><dd>{selectedEntity.name}</dd></div><div><dt>Fields</dt><dd>{selectedEntity.fields.length} columns</dd></div><div><dt>Indexes</dt><dd>{selectedEntity.indexes.length} {selectedEntity.indexes.length === 1 ? 'index' : 'indexes'}</dd></div><div><dt>Access control</dt><dd className={selectedEntity.rlsPolicy ? 'is-enabled' : ''}>{selectedEntity.rlsPolicy ? 'RLS enabled' : 'RLS not set'}</dd></div></dl></section><section className="schema-inspector-section"><h2>Row-level policy</h2><p className="schema-policy">{selectedEntity.rlsPolicy || 'No row-level policy is defined yet.'}</p><Button className="schema-secondary-action" onClick={() => onSelectStep(2)}>Edit data rules</Button></section><section className="schema-inspector-section"><h2>Connected relationships <span>{relationships.length}</span></h2>{relationships.length ? relationships.map((relationship) => <div className="schema-relationship" key={`${relationship.label}-${relationship.detail}`}><span aria-hidden="true" /><div><strong>{relationship.label}</strong><small>{relationship.detail}</small></div></div>) : <p className="schema-no-relations">No connected tables yet.</p>}</section><div className="schema-inspector-footer"><span className="schema-readiness-mark">{project.data.entities.length ? '✓' : '—'}</span><div><strong>Schema overview</strong><small>{project.data.entities.length} tables · {baseErdEdges.length} relations</small></div></div></> : <div className="schema-inspector-empty"><Database size={18} /><span>Select a table to inspect its details.</span></div>}</aside>
    </div> : <><div id="canvas-panel" role="tabpanel" aria-labelledby={activeTabId} tabIndex={0} className={`canvas-scroll canvas-flow-area ${view === 'preview' ? 'preview-area' : ''}`}>{flowContent}</div>{bottomToolbar}</>}
  </main>
}

