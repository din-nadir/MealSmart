import MealCard from './MealCard.jsx'
import { readyRecipes } from '../lib/shopping.js'

export default function PantryRecipes({ pantry, preferences, settings }) {
  const ready = readyRecipes(pantry, preferences, settings)
  return (
    <section id="pantry-recipes" className="mb-8 min-w-0" aria-labelledby="pantry-recipes-heading">
      <h2 id="pantry-recipes-heading" className="mb-4 text-headline">Что можно приготовить</h2>
      {ready.length ? <div id="pantry-recipe-list" className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">{ready.map(({ recipe, servings }) => <MealCard key={recipe.id} recipe={recipe} people={servings} />)}</div> : <p className="text-label font-normal text-on-surface-variant">Пока нет блюд, для которых хватит домашних запасов.</p>}
    </section>
  )
}
