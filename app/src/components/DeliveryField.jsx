import { useState } from 'react'
import { Label } from './ui/label.jsx'
import { Input } from './ui/input.jsx'
import EntryCheck from './EntryCheck.jsx'

export default function DeliveryField({ store, preference, onChange }) {
  const [draft, setDraft] = useState(String(preference.fee ?? ''))
  const [invalid, setInvalid] = useState(false)
  const id = 'delivery-fee-' + store.id

  function changeFee(event) {
    const { value, validity } = event.target
    const fee = value === '' ? null : Number(value)
    const valid = validity.valid && (fee === null || (Number.isFinite(fee) && fee >= 0))
    setDraft(value)
    setInvalid(!valid)
    if (valid) onChange({ ...preference, fee })
  }

  function changeNoDelivery(event) {
    setDraft(String(preference.fee ?? ''))
    setInvalid(false)
    onChange({ ...preference, noDelivery: event.target.checked })
  }

  return (
    <fieldset className="grid min-w-0 content-start gap-4 rounded-lg border border-outline-variant bg-surface-container p-4">
      <legend className="px-2 text-label text-primary">{store.name}</legend>
      <div className="grid min-w-0 gap-2">
        <Label htmlFor={id}>Стоимость доставки, ₸</Label>
        <Input id={id} type="number" min="0" step="any" placeholder="Не указана" value={draft} onChange={changeFee} disabled={preference.noDelivery} className="min-h-11 border-outline bg-card px-4 text-body" aria-invalid={invalid} aria-describedby={invalid ? 'delivery-error-' + store.id : undefined} />
        {invalid && <p id={'delivery-error-' + store.id} role="alert" className="text-label text-error">Введите сумму от 0 ₸.</p>}
      </div>
      <div className="justify-self-start"><EntryCheck label="Покупка без доставки" accessibleName={'Покупка без доставки — ' + store.name} checked={preference.noDelivery} onChange={changeNoDelivery} /></div>
    </fieldset>
  )
}
