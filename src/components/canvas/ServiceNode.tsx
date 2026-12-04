import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import { AppWindow, Fingerprint, Globe, HardDrive, Stack } from '@phosphor-icons/react'

export interface ServiceNodeData extends Record<string, unknown> {
  label: string
  detail: string
  kind: 'client' | 'api' | 'database' | 'auth' | 'webhook' | 'worker' | 'external'
  onRename?: (value: string) => void
  onChangeDetail?: (value: string) => void
}

export type ServiceNodeType = Node<ServiceNodeData, 'service'>

const icons = { client: AppWindow, api: Stack, database: HardDrive, auth: Fingerprint, webhook: Globe, worker: Stack, external: Globe }

export function ServiceNode({ data }: NodeProps<ServiceNodeType>) {
  const Icon = icons[data.kind]
  return <div className={`service-node service-${data.kind}`}>
    <Handle type="target" position={Position.Left} className="service-handle" />
    <div className="service-icon"><Icon size={16} weight="regular" /></div>
    <div className="service-copy"><input aria-label="Service name" className="erd-inline-edit service-name-input nodrag" value={data.label} onChange={(event) => data.onRename?.(event.target.value)} onPointerDown={(event) => event.stopPropagation()} onMouseDown={(event) => event.stopPropagation()} /><input aria-label="Service description" className="erd-inline-edit service-detail-input nodrag" value={data.detail} onChange={(event) => data.onChangeDetail?.(event.target.value)} onPointerDown={(event) => event.stopPropagation()} onMouseDown={(event) => event.stopPropagation()} /></div>
    <Handle type="source" position={Position.Right} className="service-handle" />
  </div>
}
