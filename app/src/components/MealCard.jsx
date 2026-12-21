import { Card, CardContent } from './ui/card.jsx'
import { Badge } from './ui/badge.jsx'
import { products } from '../lib/recipes.js'
import RecipeNutrition from './RecipeNutrition.jsx'
import { formatServings } from '../lib/format.js'

const productsById = new Map(products.map(product => [product.id, product]))
const mealLabels = { breakfast: 'Завтрак', lunch: 'Обед', dinner: 'Ужин' }
const quantityFormat = new Intl.NumberFormat('ru')
export default function MealCard({ recipe, people = recipe.baseServings }) {
  return (
    <Card className="min-w-0 gap-0 py-0 shadow-level-1">
      <details className="group">
        <summary className="min-h-11 cursor-pointer rounded-xl p-4 hover:bg-primary-container group-open:bg-primary-container">
          <span className="text-body font-semibold wrap-anywhere">{recipe.name}</span>
          <span className="mt-2 flex flex-wrap items-center gap-2 text-label font-normal text-on-surface-variant">
            {recipe.minutes} мин · {formatServings(people)}
            {recipe.tags.includes('healthy') && <Badge variant="secondary">ПП</Badge>}
          </span>
        </summary>
        <CardContent className="grid gap-4 border-t border-outline-variant py-4 text-body wrap-anywhere">
          <p className="text-label font-normal text-on-surface-variant">{recipe.mealTypes.map(meal => mealLabels[meal]).join(' · ')}</p>
          <RecipeNutrition recipe={recipe} people={people} />
          <h4 className="text-label">Ингредиенты</h4>
          <ul className="divide-y divide-outline-variant">
            {recipe.ingredients.map(({ productId, quantity }) => (
              <li key={productId} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 py-2">
                <span>{productsById.get(productId).name}</span>
                <span className="text-on-surface-variant tabular-nums">{quantityFormat.format(quantity * (people / recipe.baseServings))} {productsById.get(productId).unit}</span>
              </li>
            ))}
          </ul>
          <h4 className="text-label">Приготовление</h4>
          <ol className="grid list-decimal gap-2 ps-6">
            {recipe.steps.map(step => <li key={step}>{step}</li>)}
          </ol>
        </CardContent>
      </details>
    </Card>
  )
}
