import { Button } from './Button'
import { Popover } from '@base-ui/react/popover'
import { Check, CaretDown } from '@phosphor-icons/react'

const swatches = ['#0D1114', '#1A2227', '#EEF4F2', '#FFFFFF', '#22C55E', '#15803D', '#16A34A', '#5B9DB4', '#316F88', '#32B978', '#218653', '#F0B44D', '#A9640D', '#F07070', '#C83E45']

function checkColorOnSwatch(color: string) {
  const channels = [0, 2, 4].map((start) => parseInt(color.slice(start + 1, start + 3), 16) / 255)
  const [red, green, blue] = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue
  return luminance > 0.42 ? '#07130C' : '#FFFFFF'
}
interface Props { value: string; label: string; onChange: (value: string) => void }
export function ColorPicker({ value, label, onChange }: Props) {
  return <Popover.Root>
    <Popover.Trigger className="color-picker-trigger" aria-label={`${label} color picker`}><span className="color-picker-swatch" style={{ backgroundColor: /^#[\da-f]{6}$/i.test(value) ? value : 'transparent' }} /><CaretDown size={12} aria-hidden="true" /></Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner sideOffset={4}>
        <Popover.Popup className="color-picker-menu" aria-label={`${label} color options`}>
          <span className="sr-only">Choose a preset color for {label}</span>
          {swatches.map((color) => <Button key={color} type="button" className="color-picker-option focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)] hover:border-[var(--border-hover)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-55" aria-label={color} aria-pressed={value.toUpperCase() === color} title={color} style={{ backgroundColor: color }} onClick={() => onChange(color)}>{value.toUpperCase() === color && <Check size={12} color={checkColorOnSwatch(color)} />}</Button>)}
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
}
