import { recipes } from '../lib/recipes.js'
import MealCard from './MealCard.jsx'
import { Button } from './ui/button.jsx'
import PantryRecipes from './PantryRecipes.jsx'

const groups = [
  { type: 'breakfast', title: 'Завтраки' },
  { type: 'lunch', title: 'Обеды' },
  { type: 'dinner', title: 'Ужины' },
]

export default function RecipeCatalog({ pantry, preferences, settings }) {
  return (
    <section id="recipes-panel" className="min-w-0">
      <PantryRecipes pantry={pantry} preferences={preferences} settings={settings} />
      <div id="catalog" className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-headline">Каталог рецептов</h2>
          <p className="text-label text-on-surface-variant">{recipes.length} рецептов</p>
        </div>
        <nav aria-label="Приёмы пищи" className="flex flex-wrap gap-2">
          {groups.map(({ type, title }) => <Button key={type} asChild variant="outline" className="min-h-11 px-4 text-primary"><a href={'#' + type + '-recipes'}>{title}</a></Button>)}
        </nav>
      </div>
      <div className="grid gap-6 xl:grid-cols-3 xl:gap-4">
        {groups.map(({ type, title }) => (
          <section key={type} id={type + '-recipes'} className="grid min-w-0 content-start gap-2 scroll-mt-4">
            <h3 className="text-title font-semibold text-primary">{title}</h3>
            {recipes.filter(recipe => recipe.mealTypes[0] === type).map(recipe => <MealCard key={recipe.id} recipe={recipe} />)}
          </section>
        ))}
      </div>
    </section>
  )
}
