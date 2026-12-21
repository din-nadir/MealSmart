import { Button } from './ui/button.jsx'

export default function StoreCatalogLink({ store, label = store.name }) {
  return (
    <Button asChild variant="link" className="min-h-11 min-w-11 max-w-full px-2 text-label underline whitespace-normal">
      <a href={store.catalogUrl} target="_blank" rel="noopener noreferrer" aria-label={label === store.name ? undefined : 'Сверить цену на сайте ' + store.name}>{label}</a>
    </Button>
  )
}
