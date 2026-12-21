import { useEffect, useState } from 'react'
import Header from './components/Header.jsx'
import { sections } from './lib/navigation.js'
import Settings from './components/Settings.jsx'
import RecipeCatalog from './components/RecipeCatalog.jsx'
import WeekMenu from './components/WeekMenu.jsx'
import Pantry from './components/Pantry.jsx'
import ShoppingList from './components/ShoppingList.jsx'
import PricePanel from './components/PricePanel.jsx'
import NutritionPanel from './components/NutritionPanel.jsx'
import Home from './components/Home.jsx'
import { modes, validWeekValue } from './lib/settings.js'
import { recipesById, weekMealTypes } from './lib/menu.js'
import { loadPantry, loadShopping, reconcileShopping, calculatedShoppingEntries, shoppingQuantities } from './lib/shopping.js'
import { loadPriceCatalog } from './lib/priceCatalog.js'
import { products } from './lib/recipes.js'
import { loadGoals, loadDiary, today, mondayIndex } from './lib/diary.js'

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
  if (['prices', 'price-city', 'price-product', 'price-comparison', 'multi-store-basket'].includes(hash)) return 'price-panel'
  if (hash.startsWith('nutrition-') || hash.startsWith('diary-')) return 'nutrition'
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
  const [weekMenu, setWeekMenu] = useState(() => {
    const saved = readSettings('mealsmart.weekMenu')
    if (!Array.isArray(saved)) return null
    return weekMealTypes.map((type, index) => recipesById.get(saved[index])?.mealTypes.includes(type) ? saved[index] : null)
  })
  const [weekDraft, setWeekDraft] = useState(() => ({
    people: String(weekSettings.people),
    budget: String(weekSettings.budget ?? ''),
    maxTime: String(weekSettings.maxTime ?? ''),
  }))
  const [weekErrors, setWeekErrors] = useState({})
  const [pantry, setPantry] = useState(() => loadPantry(readSettings('mealsmart.pantry')))
  const [shopping, setShopping] = useState(() => loadShopping(readSettings('mealsmart.shopping')))
  const [priceCatalog, setPriceCatalog] = useState(() => loadPriceCatalog(readSettings('mealsmart.priceCatalog')))
  const [delivery, setDelivery] = useState(() => readSettings('mealsmart.delivery'))
  const [priceProduct, setPriceProduct] = useState(products[0].id)
  const [goals, setGoals] = useState(() => loadGoals(readSettings('mealsmart.nutritionGoals')))
  const [diary, setDiary] = useState(() => loadDiary(readSettings('mealsmart.nutritionDiary')))
  const [diaryDate, setDiaryDate] = useState(today)
  const [planView, setPlanView] = useState('week')
  const [planDay, setPlanDay] = useState(() => mondayIndex(new Date()))
  const quantities = shoppingQuantities(weekMenu, weekSettings)
  const reconciledShopping = reconcileShopping(shopping, quantities, pantry)
  // Expire overrides as soon as their source deficit changes, even on other screens.
  if (reconciledShopping !== shopping) setShopping(reconciledShopping)
  const calculated = calculatedShoppingEntries(quantities, pantry, reconciledShopping)

  useEffect(() => {
    try {
      localStorage.setItem('mealsmart.preferences', JSON.stringify(preferences))
      localStorage.setItem('mealsmart.weekSettings', JSON.stringify(weekSettings))
      if (weekMenu !== null) localStorage.setItem('mealsmart.weekMenu', JSON.stringify(weekMenu))
      localStorage.setItem('mealsmart.pantry', JSON.stringify(pantry))
      localStorage.setItem('mealsmart.shopping', JSON.stringify(shopping))
      localStorage.setItem('mealsmart.priceCatalog', JSON.stringify(priceCatalog))
      localStorage.setItem('mealsmart.delivery', JSON.stringify(delivery))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }, [preferences, weekSettings, weekMenu, pantry, shopping, priceCatalog, delivery])

  useEffect(() => {
    function navigate(event) {
      setActive(currentSection())
      requestAnimationFrame(() => {
        const target = document.getElementById(window.location.hash.slice(1))
        const nested = target && !sections.some(({ id }) => id === target.id)
        if (nested) target.scrollIntoView()
        else if (event) window.scrollTo(0, 0)
        if (event) {
          const focusTarget = nested ? target : document.getElementById(currentSection())?.querySelector('h1, h2')
          if (focusTarget) {
            if (focusTarget.tabIndex < 0) focusTarget.tabIndex = -1
            focusTarget.focus({ preventScroll: true })
          }
        }
      })
    }
    window.addEventListener('hashchange', navigate)
    navigate()
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  function saveNutrition(key, data, setter) {
    try {
      localStorage.setItem(key, JSON.stringify(data))
      setter(data)
      setStorageError(false)
      return true
    } catch {
      setStorageError(true)
      return false
    }
  }

  function checkWeekSettings() {
    const invalid = ['people', 'budget', 'maxTime'].find(name => weekErrors[name])
    if (!invalid) return true
    const id = invalid === 'maxTime' ? 'max-time' : invalid
    window.location.hash = id
    setActive('settings')
    requestAnimationFrame(() => document.getElementById(id)?.focus())
    return false
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <Header active={active} />
      <main className="mx-auto w-full min-w-0 max-w-[70rem] px-4 py-8 md:px-8">
        {storageError && <p role="alert" className="mb-4 text-error">Браузер не смог сохранить данные.</p>}
        {active === 'settings' && <Settings preferences={preferences} onPreferencesChange={setPreferences} weekSettings={weekSettings} onWeekChange={setWeekSettings} draft={weekDraft} onDraftChange={setWeekDraft} errors={weekErrors} onErrorsChange={setWeekErrors} />}
        {active === 'recipes-panel' && <RecipeCatalog pantry={pantry} preferences={preferences} settings={weekSettings} />}
        {active === 'weekly-menu' && <WeekMenu menu={weekMenu} onMenuChange={setWeekMenu} preferences={preferences} settings={weekSettings} checkSettings={checkWeekSettings} />}
        {active === 'pantry' && <Pantry pantry={pantry} onChange={setPantry} />}
        {active === 'shopping' && <ShoppingList calculated={calculated} shopping={reconciledShopping} onChange={setShopping} hasMenu={Boolean(weekMenu?.some(Boolean))} />}
        {active === 'price-panel' && <PricePanel catalog={priceCatalog} onCatalogChange={setPriceCatalog} delivery={delivery} onDeliveryChange={setDelivery} calculated={calculated} manual={reconciledShopping.manual} budget={weekSettings.budget} selectedProduct={priceProduct} onProductChange={setPriceProduct} />}
        {active === 'home' && <Home menu={weekMenu} quantities={quantities} pantry={pantry} purchases={[...calculated, ...reconciledShopping.manual]} settings={weekSettings} />}
        {active === 'nutrition' && <NutritionPanel menu={weekMenu} goals={goals} onGoalsSave={next => saveNutrition('mealsmart.nutritionGoals', next, setGoals)} entries={diary} onDiarySave={next => saveNutrition('mealsmart.nutritionDiary', next, setDiary)} date={diaryDate} onDateChange={setDiaryDate} view={planView} onViewChange={setPlanView} dayIndex={planDay} onDayChange={setPlanDay} />}
      </main>
    </div>
  )
}
