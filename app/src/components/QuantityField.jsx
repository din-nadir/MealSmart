import { useEffect, useImperativeHandle, useRef } from 'react'
import { Input } from './ui/input.jsx'
import { Label } from './ui/label.jsx'

// A number input may discard letters or normalize commas before React receives onChange.
// Preserve attempted input in the controlled draft and display it beneath the field.
export default function QuantityField({ id, label, value, onChange, error, ref }) {
  const inputRef = useRef(null)
  const replaceSelection = useRef(false)
  const proposed = useRef('')
  const attempted = value !== '' && (/[^0-9.eE+-]/.test(value) || !Number.isFinite(Number(value)))

  useImperativeHandle(ref, () => ({
    focus() {
      inputRef.current?.focus()
      if (attempted) {
        inputRef.current?.select()
        replaceSelection.current = true
      }
    },
  }), [attempted])

  useEffect(() => {
    const input = inputRef.current

    function edit(event, text) {
      const selectedText = window.getSelection()?.toString()
      const replacing = replaceSelection.current || (selectedText && selectedText === input.value)
      replaceSelection.current = false
      const previous = replacing ? '' : value
      const deleting = event.inputType?.startsWith('delete')
      proposed.current = deleting ? previous.slice(0, -1) : previous + (text ?? '')
      const unsupported = text !== null && /[^0-9.eE+-]/.test(text)
      if (!attempted && !unsupported) return
      event.preventDefault()
      onChange(proposed.current)
    }

    function beforeInput(event) {
      edit(event, event.data)
    }

    function paste(event) {
      edit(event, event.clipboardData.getData('text'))
    }

    function preserveBadInput() {
      if (input.validity.badInput) onChange(proposed.current)
    }

    input.addEventListener('beforeinput', beforeInput)
    input.addEventListener('paste', paste)
    input.addEventListener('input', preserveBadInput)
    return () => {
      input.removeEventListener('beforeinput', beforeInput)
      input.removeEventListener('paste', paste)
      input.removeEventListener('input', preserveBadInput)
    }
  }, [attempted, value, onChange])

  function handleKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') replaceSelection.current = true
    else if (event.key.startsWith('Arrow') || event.key === 'Home' || event.key === 'End') replaceSelection.current = false
  }

  return (
    <div className="grid min-w-0 gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input ref={inputRef} id={id} type="number" min="0" step="any" required value={attempted ? '' : value} className="min-h-11 border-outline px-4 text-body" aria-invalid={Boolean(error)} aria-describedby={[error && id + '-error', attempted && id + '-draft'].filter(Boolean).join(' ') || undefined} onKeyDown={handleKeyDown} onPointerDown={() => { replaceSelection.current = false }} onChange={event => { if (!event.target.validity.badInput) onChange(event.target.value) }} />
      {error && <p id={id + '-error'} role="alert" className="text-label font-normal text-error">{error}</p>}
      {attempted && <p id={id + '-draft'} className="text-label text-on-surface-variant wrap-anywhere">Введено: {value}</p>}
    </div>
  )
}
