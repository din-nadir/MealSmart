import Header from './components/Header.jsx'
import MealCard from './components/MealCard.jsx'

const meals = [
  { id: 'oatmeal', name: 'Овсянка с яблоком', mealType: 'Завтрак', cookTime: 15 },
  { id: 'chicken', name: 'Курица с гречкой', mealType: 'Обед', cookTime: 30 },
  { id: 'omelet', name: 'Омлет с овощами', mealType: 'Ужин', cookTime: 20 },
]

export default function App() {
  return (
    <main className="mx-auto max-w-[70rem] px-4 py-8 sm:px-8 sm:py-12">
      <Header title="MealSmart на React" subtitle="" />
      <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-3">
        {meals.map((meal) => (
          <li key={meal.id}>
            <MealCard
              name={meal.name}
              mealType={meal.mealType}
              cookTime={meal.cookTime}
            />
          </li>
        ))}
      </ul>
    </main>
  )
}
