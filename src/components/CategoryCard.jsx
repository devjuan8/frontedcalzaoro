import { useState, useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, ArrowRight, ShoppingBag } from 'lucide-react'

const UPRIGHT_SANDAL = '1752613735788_1000050687'

const frameClass = 'isolate flex h-full w-full items-center justify-center overflow-hidden bg-[#F5F5F5] p-8 transition-colors duration-300 hover:bg-[#EFEFEF] group-hover:bg-[#EFEFEF] md:p-10'

function imageFrameClass(src) {
  const upright = typeof src === 'string' && src.includes(UPRIGHT_SANDAL)
  return [
    'h-full w-full max-h-[80%] max-w-[80%] object-contain object-center mix-blend-multiply transition-[opacity,transform] duration-300',
    upright ? 'rotate-[-90deg] scale-90 group-hover:scale-105' : 'group-hover:scale-105',
  ].join(' ')
}

function MarcoVacio() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <ShoppingBag className="h-10 w-10 text-neutral-300" strokeWidth={1.25} />
    </div>
  )
}

function FotoCategoria({ src, alt }) {
  const [vista, setVista] = useState({ src, lista: false, fallo: false })
  if (vista.src !== src) setVista({ src, lista: false, fallo: false })
  const lista = vista.lista && vista.src === src
  const fallo = vista.fallo && vista.src === src

  if (!src || fallo) return <MarcoVacio />

  return (
    <>
      <div
        className={`pointer-events-none absolute inset-0 bg-neutral-200/70 transition-opacity duration-300 ${lista ? 'opacity-0' : 'animate-pulse opacity-100'}`}
        aria-hidden="true"
      />
      <img
        src={src}
        alt={alt || 'Imagen producto'}
        loading="lazy"
        decoding="async"
        onLoad={() => setVista((actual) => ({ ...actual, lista: true }))}
        onError={() => setVista((actual) => ({ ...actual, fallo: true }))}
        className={`${imageFrameClass(src)} ${lista ? 'opacity-100' : 'opacity-0'}`}
      />
    </>
  )
}

function ProductCarousel({ images, alt, cargando }) {
  const [index, setIndex] = useState(0)
  const intervalRef = useRef(null)
  const lista = images || []
  const firma = lista.join('|')

  useEffect(() => {
    setIndex(0)
  }, [firma])

  useEffect(() => {
    if (lista.length <= 1) return undefined
    intervalRef.current = setInterval(() => {
      setIndex(prev => (prev + 1) % lista.length)
    }, 5000)
    return () => clearInterval(intervalRef.current)
  }, [firma, lista.length])

  if (cargando && lista.length === 0) {
    return (
      <div className={`relative ${frameClass}`}>
        <div className="absolute inset-0 animate-pulse bg-neutral-200/70" />
      </div>
    )
  }

  if (lista.length === 0) {
    return (
      <div className={`relative ${frameClass}`}>
        <MarcoVacio />
      </div>
    )
  }

  const handlePrev = (e) => {
    e.stopPropagation()
    setIndex(prev => (prev - 1 + images.length) % images.length)
    clearInterval(intervalRef.current)
  }
  const handleNext = (e) => {
    e.stopPropagation()
    setIndex(prev => (prev + 1) % images.length)
    clearInterval(intervalRef.current)
  }

  return (
    <div className={`relative ${frameClass}`}>
      <FotoCategoria key={images[index]} src={images[index]} alt={alt} />
      {images.length > 1 && (
        <>
          <button
            className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-black/10 bg-white/80 text-ink opacity-100 backdrop-blur-sm transition-all duration-300 ease-out hover:bg-white md:opacity-0 md:group-hover:opacity-100"
            onClick={handlePrev}
            aria-label="Anterior"
            type="button"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
          </button>
          <button
            className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-black/10 bg-white/80 text-ink opacity-100 backdrop-blur-sm transition-all duration-300 ease-out hover:bg-white md:opacity-0 md:group-hover:opacity-100"
            onClick={handleNext}
            aria-label="Siguiente"
            type="button"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
          </button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {images.map((_, i) => (
              <span
                key={i}
                className={`h-px transition-all duration-300 ${i === index ? 'w-5 bg-ink' : 'w-3 bg-ink/30'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function CategoryCard({ name, subcategories, description, images, cargando = false }) {
  return (
    <article className="group flex cursor-pointer flex-col">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#F5F5F5] transition-colors duration-300 group-hover:bg-[#EFEFEF]">
        <ProductCarousel images={images} alt={name} cargando={cargando} />
        {subcategories && subcategories.length > 0 && (
          <span className="absolute left-3 top-3 bg-white/70 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-ink backdrop-blur-md">
            {subcategories.length} {subcategories.length === 1 ? 'línea' : 'líneas'}
          </span>
        )}
      </div>
      <div className="mt-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-serif text-2xl font-medium tracking-wide text-ink transition-colors duration-300 group-hover:text-gold">
            {name}
          </h3>
          {description && (
            <p className="mt-1 line-clamp-2 text-xs font-light leading-relaxed text-warm-gray">
              {description}
            </p>
          )}
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition-all duration-300 ease-out group-hover:gap-2 group-hover:text-gold">
          Explorar
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
        </span>
      </div>
    </article>
  )
}

export default CategoryCard
