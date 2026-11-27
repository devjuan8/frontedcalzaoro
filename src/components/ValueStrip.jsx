import { Truck, ShieldCheck, RefreshCw, Headset } from 'lucide-react'

const items = [
  { icon: Truck, title: 'Envíos seguros', text: 'A todo el país' },
  { icon: ShieldCheck, title: 'Pagos protegidos', text: 'Múltiples medios' },
  { icon: RefreshCw, title: 'Cambios fáciles', text: 'Te acompañamos' },
  { icon: Headset, title: 'Atención personalizada', text: 'Por WhatsApp' },
]

function ValueStrip() {
  return (
    <section className="border-y border-black/[0.06] bg-cream" aria-label="Propuesta de valor">
      <ul className="mx-auto grid w-full max-w-[1440px] grid-cols-2 gap-x-6 gap-y-8 px-4 py-8 pr-20 sm:px-6 md:grid-cols-4 md:py-10 lg:px-10 xl:px-12 2xl:max-w-[1600px]">
        {items.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-start gap-3">
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-gold" strokeWidth={1.5} aria-hidden="true" />
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-ink">{title}</p>
              <p className="mt-1 text-xs font-light text-warm-gray">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default ValueStrip
