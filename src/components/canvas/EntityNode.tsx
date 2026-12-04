import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import { Key, LinkSimple, Plus, Trash } from '@phosphor-icons/react'

export interface EntityNodeData extends Record<string, unknown> {
  label: string
  rlsPolicy: string
  indexes: string[]
  fields: { id: string; name: string; type: string; isPrimary: boolean; isNullable: boolean; references?: { entity: string; field: string } }[]
  onAddField?: () => void
  onRename?: (name: string) => void
  onUpdateField?: (fieldId: string, patch: { name?: string; type?: string; isPrimary?: boolean }) => void
  onDeleteField?: (fieldId: string) => void
}

export type EntityNodeType = Node<EntityNodeData, 'entity'>

export function EntityNode({ data, selected }: NodeProps<EntityNodeType>) {
  return <div className={`erd-node${selected ? ' is-selected' : ''}`}>
    <div className="erd-node-top" />
    <header className="erd-node-head"><input aria-label="Table name" className="erd-inline-edit erd-node-name nodrag" value={data.label} onChange={(event) => data.onRename?.(event.target.value)} onMouseDown={(event) => event.stopPropagation()} /><button type="button" className="erd-add-field nodrag" onClick={(event) => { event.stopPropagation(); data.onAddField?.() }} aria-label={`Add field to ${data.label}`} title="Add field"><Plus size={13} /></button></header>
    <div className="erd-node-fields">
      {data.fields.map((field) => <div className="erd-node-field" key={field.id}>
        <Handle id={`${field.id}-target`} type="target" position={Position.Left} className="erd-handle" />
        <button type="button" className={`erd-key-badge${field.isPrimary ? ' primary' : field.references ? ' foreign' : ''}`} title={field.isPrimary ? 'Remove primary key' : 'Set as primary key'} aria-label={field.isPrimary ? `Remove primary key from ${field.name}` : `Set ${field.name} as primary key`} aria-pressed={field.isPrimary} onClick={(event) => { event.stopPropagation(); data.onUpdateField?.(field.id, { isPrimary: !field.isPrimary }) }}>{field.isPrimary ? <Key size={9} /> : field.references ? <LinkSimple size={9} /> : ''}{field.isPrimary ? 'PK' : field.references ? 'FK' : '··'}</button>
        <input aria-label={`${field.name} field name`} className="erd-inline-edit erd-field-name nodrag" value={field.name} onChange={(event) => data.onUpdateField?.(field.id, { name: event.target.value })} onMouseDown={(event) => event.stopPropagation()} />
        <input aria-label={`${field.name} SQL type`} className="erd-inline-edit erd-field-type nodrag" value={field.type} onChange={(event) => data.onUpdateField?.(field.id, { type: event.target.value })} onMouseDown={(event) => event.stopPropagation()} />
        <button type="button" className="erd-delete-field nodrag" aria-label={`Delete ${field.name}`} title={`Delete ${field.name}`} onClick={(event) => { event.stopPropagation(); data.onDeleteField?.(field.id) }}><Trash size={11} /></button>
        <Handle id={`${field.id}-source`} type="source" position={Position.Right} className="erd-handle" />
      </div>)}
    </div>
    <footer className="erd-node-foot"><span>RLS · {data.rlsPolicy ? 'Active' : 'Unset'}</span><span>{data.indexes.length} indexes</span></footer>
  </div>
}
