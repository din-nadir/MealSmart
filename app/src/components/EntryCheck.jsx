import { Label } from './ui/label.jsx'

export default function EntryCheck({ label, accessibleName, checked, onChange, id }) {
  return (
    <Label className="min-h-11 min-w-11 cursor-pointer gap-2 rounded-lg border border-outline px-2 py-2 text-label has-checked:border-primary has-checked:bg-primary-container has-checked:text-on-primary-container sm:px-4">
      <input id={id} type="checkbox" checked={checked} onChange={onChange} aria-label={accessibleName} className="size-4 shrink-0 accent-primary" />
      <span>{label}</span>
    </Label>
  )
}
