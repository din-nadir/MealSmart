export default function MealCard({ name, mealType, cookTime }) {
  return (
    <article className="flex h-full box-border flex-col gap-2 rounded-xl border border-solid border-outline-variant bg-surface-container-lowest p-4 shadow-level-1">
      <p className="m-0 text-label text-primary">{mealType}</p>
      <h2 className="m-0 text-title">{name}</h2>
      <p className="m-0 mt-auto text-body text-on-surface-variant">{cookTime} мин</p>
    </article>
  )
}
