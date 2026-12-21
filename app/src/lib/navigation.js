import { Home, CalendarDays, BookOpen, Package, ShoppingBasket, Wallet, ChartNoAxesCombined, Settings2 } from 'lucide-react'

export const sections = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'weekly-menu', label: 'Меню на неделю', icon: CalendarDays },
  { id: 'recipes-panel', label: 'Рецепты', icon: BookOpen },
  { id: 'pantry', label: 'Домашние запасы', icon: Package },
  { id: 'shopping', label: 'Список покупок', icon: ShoppingBasket },
  { id: 'price-panel', label: 'Сравнение цен и бюджет', icon: Wallet },
  { id: 'nutrition', label: 'Питание и КБЖУ', icon: ChartNoAxesCombined },
  { id: 'settings', label: 'Настройки', icon: Settings2 },
]

