import { useEffect, useState } from 'react'
import Header from './components/Header.jsx'
import MealCard from './components/MealCard.jsx'
import MealForm from './components/MealForm.jsx'

const initialMeals = [
  { id: 'oatmeal', name: 'Овсянка с яблоком', mealType: 'Завтрак', cookTime: 15 },
  { id: 'chicken', name: 'Курица с гречкой', mealType: 'Обед', cookTime: 30 },
  { id: 'omelet', name: 'Омлет с овощами', mealType: 'Ужин', cookTime: 20 },
]

export default function App() {
  const [showMeals, setShowMeals] = useState(true)
  const [meals, setMeals] = useState(() => {
    try {
      const savedMeals = JSON.parse(localStorage.getItem('mealsmart-react-meals'))
      return Array.isArray(savedMeals) ? savedMeals : initialMeals
    } catch {
      return initialMeals
    }
  })

  useEffect(() => {
    localStorage.setItem('mealsmart-react-meals', JSON.stringify(meals))
  }, [meals])

  function addMeal(meal) {
    setMeals((currentMeals) => [...currentMeals, meal])
    setShowMeals(true)
  }

  function deleteMeal(id) {
    setMeals((currentMeals) => currentMeals.filter((meal) => meal.id !== id))
  }

  return (
    <main className="mx-auto max-w-[70rem] px-4 py-8 sm:px-8 sm:py-12">
      <Header title="MealSmart на React" subtitle="" />
      <MealForm onAdd={addMeal} />
      <p className="mb-4 text-title" aria-live="polite">Всего блюд: {meals.length}</p>
      <button
        type="button"
        className="mb-4 min-h-12 rounded-2xl bg-primary px-6 py-2 text-label text-on-primary"
        aria-expanded={showMeals}
        onClick={() => setShowMeals((visible) => !visible)}
      >
        {showMeals ? 'Скрыть блюда' : 'Показать блюда'}
      </button>
      {showMeals && (
        <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-3">
          {meals.map((meal) => (
            <li key={meal.id} className="min-w-0 wrap-anywhere">
              <MealCard
                name={meal.name}
                mealType={meal.mealType}
                cookTime={meal.cookTime}
                onDelete={() => deleteMeal(meal.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
