export default function Header({ title, subtitle }) {
  return (
    <header className="mb-8">
      <h1 className="m-0 text-display">{title}</h1>
      {subtitle && <p className="m-0 mt-2 text-body text-on-surface-variant">{subtitle}</p>}
    </header>
  )
}
