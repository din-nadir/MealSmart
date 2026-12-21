export default function NutritionProgress({ progress, label, context }) {
  return (
    <progress className="h-2 w-full overflow-hidden rounded-md bg-surface-container accent-primary [&::-webkit-progress-bar]:bg-surface-container [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary" max={100} value={progress.value} aria-label={label + ': ' + progress.percentage + ' дневной цели, ' + context} />
  )
}
