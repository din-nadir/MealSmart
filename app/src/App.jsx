import { useEffect, useState } from 'react'
import Header from './components/Header.jsx'
import { sections } from './lib/navigation.js'
import Settings from './components/Settings.jsx'
import RecipeCatalog from './components/RecipeCatalog.jsx'
import { modes, validWeekValue } from './lib/settings.js'

function readSettings(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? {}
  } catch {
    return {}
  }
}

function currentSection() {
  const hash = window.location.hash.slice(1)
  if (hash.endsWith('-recipes') || hash === 'catalog') return 'recipes-panel'
  if (['preferences', 'people', 'budget', 'max-time'].includes(hash)) return 'settings'
  return sections.some(({ id }) => id === hash) ? hash : 'home'
}

export default function App() {
  const [active, setActive] = useState(currentSection)
  const [preferences, setPreferences] = useState(() => {
    const saved = readSettings('mealsmart.preferences')
    return {
      favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
      exclusions: Array.isArray(saved.exclusions) ? saved.exclusions : [],
    }
  })
  const [weekSettings, setWeekSettings] = useState(() => {
    const saved = readSettings('mealsmart.weekSettings')
    return {
      mode: Object.hasOwn(modes, saved.mode) ? saved.mode : 'balanced',
      people: validWeekValue('people', saved.people) ? saved.people : 1,
      budget: validWeekValue('budget', saved.budget) ? saved.budget : null,
      maxTime: validWeekValue('maxTime', saved.maxTime) ? saved.maxTime : null,
    }
  })
  const [storageError, setStorageError] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem('mealsmart.preferences', JSON.stringify(preferences))
      localStorage.setItem('mealsmart.weekSettings', JSON.stringify(weekSettings))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }, [preferences, weekSettings])

  useEffect(() => {
    function navigate() {
      setActive(currentSection())
      requestAnimationFrame(() => {
        const target = document.getElementById(window.location.hash.slice(1))
        if (target && !sections.some(({ id }) => id === target.id)) target.scrollIntoView()
        else window.scrollTo(0, 0)
      })
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <Header active={active} />
      <main className="mx-auto w-full min-w-0 max-w-[70rem] px-4 py-8 md:px-8">
        {storageError && <p role="alert" className="mb-4 text-error">Браузер не смог сохранить данные.</p>}
        {active === 'settings' && <Settings preferences={preferences} onPreferencesChange={setPreferences} weekSettings={weekSettings} onWeekChange={setWeekSettings} />}
        {active === 'recipes-panel' && <RecipeCatalog />}
        {active !== 'settings' && active !== 'recipes-panel' && (
          <section id={active} className="min-w-0">
            <h2 className="mb-4 text-display">{sections.find(({ id }) => id === active).label}</h2>
            <p className="text-on-surface-variant">Этот раздел будет перенесён на следующих этапах.</p>
          </section>
        )}
      </main>
    </div>
  )
}
