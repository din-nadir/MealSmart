import { useRef, useState } from 'react'
import { Leaf } from 'lucide-react'
import { Button } from './ui/button.jsx'
import { sections } from '../lib/navigation.js'

export default function Header({ active }) {
  const [expanded, setExpanded] = useState(false)
  const toggle = useRef(null)

  function handleKeyDown(event) {
    if (event.key === 'Escape' && expanded) {
      setExpanded(false)
      toggle.current?.focus()
    }
  }

  return (
    <header className="min-w-0 border-b border-outline-variant bg-surface-container lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-e lg:border-b-0" onKeyDown={handleKeyDown}>
      <div className="flex min-h-[72px] items-center gap-2 px-4 lg:px-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-on-primary"><Leaf aria-hidden="true" /></span>
        <span className="text-title font-bold">MealSmart</span>
        <Button ref={toggle} variant="outline" className="ms-auto min-h-11 min-w-11 lg:hidden" aria-controls="app-navigation" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>Разделы</Button>
      </div>
      <nav id="app-navigation" aria-label="Разделы MealSmart" className={expanded ? 'block px-2 pb-4 lg:px-4' : 'hidden px-2 pb-4 lg:block lg:px-4'}>
        <ul className="grid gap-2 md:grid-cols-2 lg:grid-cols-1">
          {sections.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <Button asChild variant={active === id ? 'secondary' : 'ghost'} className="h-auto min-h-12 w-full justify-start gap-2 rounded-2xl px-4 py-2 text-label whitespace-normal">
                <a href={'#' + id} aria-current={active === id ? 'page' : undefined} onClick={() => setExpanded(false)}><Icon className="size-6" aria-hidden="true" />{label}</a>
              </Button>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
