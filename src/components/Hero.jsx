import heroImg from '../assets/hero-editorial.jpg'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

function Hero({ descuentoMaximo = 0 }) {
  const hayOferta = descuentoMaximo > 0
  return (
    <section className="relative w-full aspect-[16/8.5] min-h-[480px] max-h-[78vh] overflow-hidden bg-ink">
      <img
        src={heroImg}
        alt="Colección CalzaOro"
        className="absolute inset-0 h-full w-full object-cover object-[center_15%]"
      />
      <div className="absolute inset-0 bg-black/55 md:bg-transparent md:bg-gradient-to-r md:from-black/80 md:via-black/45 md:to-transparent" />

      <div className="relative z-10 flex h-full flex-col justify-center px-6 pt-24 pb-12 sm:px-12 md:py-0 lg:px-20">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#E6C785]">
          Final de temporada
        </p>
        <h1 className="max-w-xl font-serif text-4xl font-medium leading-[0.95] tracking-tight text-white drop-shadow-sm sm:text-5xl md:text-7xl">
          {hayOferta ? `Hasta ${descuentoMaximo}% off` : 'Nueva Colección'}
        </h1>
        <p className="mt-5 max-w-md text-sm font-light leading-relaxed text-white/90 sm:text-base">
          {hayOferta
            ? 'Tus estilos favoritos, ahora con precios especiales. Encuentra calzado, bolsos y accesorios de la nueva colección.'
            : 'Tus estilos favoritos con precios especiales. Calzado, bolsos y accesorios con envío a todo el país.'}
        </p>
        <Link
          to="/productos"
          className="group mt-8 inline-flex w-fit items-center gap-3 bg-white px-7 py-3.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#111111] transition-colors duration-300 hover:bg-[#C5A059] hover:text-white"
        >
          Comprar ahora
          <ArrowRight
            className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-1"
            strokeWidth={1.5}
          />
        </Link>
      </div>
    </section>
  )
}

export default Hero
