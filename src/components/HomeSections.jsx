import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Clock, MapPin, ShoppingBag } from 'lucide-react'
import { ProductCard } from './CategoryLanding'

const WHATSAPP = '573022815927'
const MENSAJE_SEPARADO = 'Hola CalzaOro, quiero información sobre el sistema de separado.'

const TIENDAS = [
  {
    nombre: 'Alfonso López',
    direccion: 'Calle 76 # 7P-14, 3ra etapa, Cali',
    mapa: 'https://www.google.com/maps/search/?api=1&query=Calle%2076%20%237P-14%20Alfonso%20L%C3%B3pez%20Cali',
  },
  {
    nombre: 'Barrio Panamericano',
    direccion: 'Calle 13 # 43A-29, junto a La Sevillana, Cali',
    mapa: 'https://www.google.com/maps/search/?api=1&query=Calle%2013%20%2343A-29%20Barrio%20Panamericano%20Cali',
  },
]

function normalizar(valor) {
  return (valor || '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function idsDeRama(raizId, categorias) {
  const hijos = new Map()
  categorias.forEach((cat) => {
    const padre = cat.padre ? String(cat.padre) : ''
    if (!hijos.has(padre)) hijos.set(padre, [])
    hijos.get(padre).push(String(cat._id))
  })
  const ids = []
  const pila = [String(raizId)]
  const vistos = new Set()
  while (pila.length) {
    const id = pila.pop()
    if (vistos.has(id)) continue
    vistos.add(id)
    ids.push(id)
    ;(hijos.get(id) || []).forEach((hijo) => pila.push(hijo))
  }
  return ids
}

function contarFotos(id, categorias, productos) {
  const set = new Set(idsDeRama(id, categorias))
  return productos.filter((p) => p.activa !== false && p.imagen && set.has(String(p.categoria?._id))).length
}

function contarActivos(ids, productos) {
  const set = new Set(ids.map(String))
  return productos.filter((p) => p.activa !== false && set.has(String(p.categoria?._id))).length
}

const FRASE_CINTA = 'Nueva colección  ✦  Envíos a todo el país  ✦  Sistema de separado  ✦  Compra segura por WhatsApp  ✦'

function bloqueCinta(clave) {
  return (
    <span className="flex shrink-0">
      {Array.from({ length: 4 }, (_, i) => (
        <span key={`${clave}-${i}`} className="px-4 text-[11px] font-medium uppercase tracking-[0.28em]">
          {FRASE_CINTA}
        </span>
      ))}
    </span>
  )
}

function CintaEditorial() {
  return (
    <div className="overflow-hidden bg-[#111111] py-3 text-[#E6C785]">
      <p className="sr-only">Nueva colección. Envíos a todo el país. Sistema de separado. Compra segura por WhatsApp.</p>
      <div className="animate-marquee flex w-max" aria-hidden="true">
        {bloqueCinta('a')}
        {bloqueCinta('b')}
      </div>
    </div>
  )
}

function mejorCategoria(categorias, productos, nombres) {
  const objetivos = nombres.map(normalizar)
  const candidatos = categorias.filter((cat) => objetivos.includes(normalizar(cat.nombre)))
  return [...candidatos].sort((a, b) => contarFotos(b._id, categorias, productos) - contarFotos(a._id, categorias, productos))[0] || null
}

function fotoEn(ids, productos) {
  const set = new Set(ids)
  return productos.find((p) => p.activa !== false && p.imagen && set.has(String(p.categoria?._id)))?.imagen || ''
}

function enOferta(producto) {
  return Boolean(producto.esOferta && producto.precioOferta && producto.precioOferta < producto.precioNormal)
}

function Carrusel({ titulo, extra, enlace, textoEnlace, items, categoriasMap, cargando, tono = 'crema' }) {
  const pista = useRef(null)
  const oscuro = tono === 'oscuro'
  const mover = (direccion) => {
    const nodo = pista.current
    if (!nodo) return
    const tarjeta = nodo.firstElementChild
    const estilo = getComputedStyle(nodo)
    const espacio = parseFloat(estilo.columnGap || estilo.gap) || 0
    const ancho = tarjeta ? tarjeta.getBoundingClientRect().width + espacio : nodo.clientWidth
    const visibles = Math.max(1, Math.round(nodo.clientWidth / ancho))
    nodo.scrollBy({ left: direccion * ancho * visibles, behavior: 'smooth' })
  }

  if (!cargando && items.length === 0) return null

  const flecha = oscuro
    ? 'border-white/20 bg-[#141210]/90 text-white shadow-md hover:bg-[#C5A059] hover:text-black'
    : 'border-black/10 bg-white/90 text-[#111111] backdrop-blur-sm hover:text-[#C5A059]'

  return (
    <section className={oscuro ? 'bg-[#141210] text-white' : 'bg-[#F8F6F2]'}>
      <div className={`mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 xl:px-12 2xl:max-w-[1600px] ${oscuro ? 'py-14' : 'py-10 lg:py-14'}`}>
      <div className="mb-8 flex items-end justify-between gap-4">
        <div className="min-w-0">
          {oscuro && extra}
          <h2 className={`font-serif text-4xl font-medium md:text-5xl ${oscuro ? 'mt-3 text-white' : 'text-[#111111]'}`}>{titulo}</h2>
        </div>
        <Link
          to={enlace}
          className={`relative inline-flex shrink-0 items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] transition-colors duration-300 after:absolute after:-bottom-1 after:left-0 after:h-px after:w-0 after:bg-[#C5A059] after:transition-all after:duration-300 hover:after:w-full ${oscuro ? 'text-white hover:text-[#E6C785]' : 'text-[#111111] hover:text-[#C5A059]'}`}
        >
          {textoEnlace}
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
        </Link>
      </div>
      <div className="relative">
        <button
          type="button"
          aria-label="Anterior"
          onClick={() => mover(-1)}
          className={`absolute left-0 top-[34%] z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center border transition-colors duration-300 md:flex ${flecha}`}
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
        </button>
        <button
          type="button"
          aria-label="Siguiente"
          onClick={() => mover(1)}
          className={`absolute right-0 top-[34%] z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center border transition-colors duration-300 md:flex ${flecha}`}
        >
          <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
        </button>
        <div
          ref={pista}
          className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth md:gap-6 xl:gap-8"
        >
          {cargando
            ? Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-[calc((100%-4.5rem)/4)] xl:w-[calc((100%-6rem)/4)] 2xl:w-[calc((100%-8rem)/5)]">
                <div className={`aspect-[4/3] animate-pulse ${oscuro ? 'rounded-md bg-[#F5F5F5]' : 'bg-white'}`} />
              </div>
            ))
            : items.map((producto) => (
              <div key={producto._id} className="w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-[calc((100%-4.5rem)/4)] xl:w-[calc((100%-6rem)/4)] 2xl:w-[calc((100%-8rem)/5)]">
                <ProductCard product={producto} categoriasMap={categoriasMap} tono={oscuro ? 'oscuro' : 'crema'} />
              </div>
            ))}
        </div>
      </div>
      </div>
    </section>
  )
}

function FotoEstilo({ src, alt }) {
  const [lista, setLista] = useState(false)
  if (!src) {
    return <ShoppingBag className="h-8 w-8 text-neutral-300" strokeWidth={1.25} />
  }
  return (
    <>
      {!lista && <div className="pointer-events-none absolute inset-0 animate-pulse bg-neutral-200/70" />}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setLista(true)}
        className={`h-full w-full max-h-[80%] max-w-[80%] object-contain mix-blend-multiply transition-opacity duration-300 ${lista ? 'opacity-100' : 'opacity-0'}`}
      />
    </>
  )
}

function HomeSections({ productos, categorias, mainCategories, categoriasMap, cargando, onAbrir, onAbrirGrupo }) {
  const activos = productos.filter((p) => p.activa !== false && p.imagen)
  const porReciente = (a, b) => {
    const fa = new Date(a.createdAt || 0).getTime()
    const fb = new Date(b.createdAt || 0).getTime()
    if (fb !== fa) return fb - fa
    return String(b._id).localeCompare(String(a._id))
  }
  const recientes = [...activos].sort(porReciente).slice(0, 10)
  const yaVistos = new Set(recientes.slice(0, 4).map((p) => String(p._id)))
  const nombreRaiz = (producto) => {
    let actual = categorias.find((cat) => String(cat._id) === String(producto.categoria?._id))
    const vistos = new Set()
    while (actual?.padre && !vistos.has(String(actual._id))) {
      vistos.add(String(actual._id))
      const padre = categorias.find((cat) => String(cat._id) === String(actual.padre))
      if (!padre) break
      actual = padre
    }
    return normalizar(actual?.nombre || 'otros')
  }
  const descuentoDe = (producto) => {
    const base = Number(producto.precioNormal) || 0
    const oferta = Number(producto.precioOferta) || 0
    if (!base || oferta >= base) return 0
    return (base - oferta) / base
  }
  const candidatos = activos
    .filter((p) => enOferta(p) && !yaVistos.has(String(p._id)))
    .sort((a, b) => descuentoDe(b) - descuentoDe(a) || porReciente(a, b))
  const grupos = new Map()
  candidatos.forEach((producto) => {
    const clave = nombreRaiz(producto)
    if (!grupos.has(clave)) grupos.set(clave, [])
    grupos.get(clave).push(producto)
  })
  const ofertas = []
  const colas = [...grupos.values()]
  while (ofertas.length < 10 && colas.some((cola) => cola.length)) {
    colas.forEach((cola) => {
      if (ofertas.length < 10 && cola.length) ofertas.push(cola.shift())
    })
  }

  const porRaiz = (fragmento) => mainCategories.find((cat) => normalizar(cat.nombre).includes(fragmento))
  const nodoEnRaiz = (cat) => {
    if (!cat) return null
    const subDe = (origen) => {
      const hijos = categorias
        .filter((item) => String(item.padre) === String(origen._id))
        .map((item) => ({ _id: item._id, nombre: item.nombre, subcategories: [] }))
      return { _id: origen._id, nombre: origen.nombre, subcategories: hijos }
    }
    let actual = cat
    const vistos = new Set()
    while (actual && !vistos.has(String(actual._id))) {
      vistos.add(String(actual._id))
      const raiz = mainCategories.find((item) => String(item._id) === String(actual._id))
      if (raiz && String(raiz._id) !== String(cat._id)) {
        const sub = raiz.subcategories?.find((item) => String(item._id) === String(cat._id)) || subDe(cat)
        return { raiz, sub }
      }
      if (raiz && String(raiz._id) === String(cat._id)) return { raiz, sub: null }
      const padre = actual.padre ? categorias.find((item) => String(item._id) === String(actual.padre)) : null
      if (!padre) break
      actual = padre
    }
    const padre = cat.padre ? categorias.find((item) => String(item._id) === String(cat.padre)) : null
    if (!padre) return null
    const sub = subDe(cat)
    return {
      raiz: { _id: padre._id, nombre: padre.nombre, subcategories: [sub] },
      sub,
    }
  }

  const dama = mejorCategoria(categorias, productos, ['Dama'])
  const caballero = mejorCategoria(categorias, productos, ['Caballero'])
  const nino = mejorCategoria(categorias, productos, ['Niño', 'Niños'])
  const nina = mejorCategoria(categorias, productos, ['Niña', 'Niñas'])
  const bolsos = porRaiz('bolso')
  const accesorios = porRaiz('accesorio')

  const abrirSimple = (cat) => {
    const destino = nodoEnRaiz(cat)
    if (!destino) return
    if (destino.sub) onAbrir(destino.raiz, destino.sub)
    else onAbrir(destino.raiz)
  }

  const abrirNinos = () => {
    const encontrados = [nino, nina].filter(Boolean)
    if (encontrados.length === 0) return
    if (encontrados.length === 1) {
      abrirSimple(encontrados[0])
      return
    }
    const subs = encontrados
      .map((cat) => nodoEnRaiz(cat)?.sub || nodoEnRaiz(cat)?.raiz)
      .filter(Boolean)
    if (subs.length === 0) return
    onAbrirGrupo({
      _id: 'nino-nina',
      nombre: 'Niño / Niña',
      subcategories: subs,
    })
  }

  const abrirBolsos = () => {
    const raices = [bolsos, accesorios].filter(Boolean)
    if (raices.length === 0) return
    if (raices.length === 1) {
      onAbrir(raices[0])
      return
    }
    onAbrirGrupo({
      _id: 'bolsos-accesorios',
      nombre: 'Bolsos y accesorios',
      subcategories: raices.map((cat) => ({
        _id: cat._id,
        nombre: cat.nombre,
        subcategories: cat.subcategories || [],
      })),
    })
  }

  const idsNinos = [...(nino ? idsDeRama(nino._id, categorias) : []), ...(nina ? idsDeRama(nina._id, categorias) : [])]
  const idsBolsos = [
    ...(bolsos ? idsDeRama(bolsos._id, categorias) : []),
    ...(accesorios ? idsDeRama(accesorios._id, categorias) : []),
  ]
  const estilos = [
    { key: 'dama', nombre: 'Dama', foto: dama ? fotoEn(idsDeRama(dama._id, categorias), productos) : '', total: dama ? contarActivos(idsDeRama(dama._id, categorias), productos) : 0, abrir: () => abrirSimple(dama) },
    { key: 'caballero', nombre: 'Caballero', foto: caballero ? fotoEn(idsDeRama(caballero._id, categorias), productos) : '', total: caballero ? contarActivos(idsDeRama(caballero._id, categorias), productos) : 0, abrir: () => abrirSimple(caballero) },
    {
      key: 'ninos',
      nombre: 'Niño / Niña',
      foto: fotoEn(idsNinos, productos),
      total: contarActivos(idsNinos, productos),
      abrir: abrirNinos,
    },
    {
      key: 'bolsos',
      nombre: 'Bolsos y accesorios',
      foto: fotoEn(idsBolsos, productos),
      total: contarActivos(idsBolsos, productos),
      abrir: abrirBolsos,
    },
  ]

  const descuentoMaximo = activos.reduce((max, producto) => {
    const base = Number(producto.precioNormal) || 0
    const oferta = Number(producto.precioOferta) || 0
    if (!base || oferta <= 0 || oferta >= base) return max
    const guardado = Number(producto.descuento)
    const porcentaje = guardado > 0 && guardado <= 100 ? Math.round(guardado) : Math.round((1 - oferta / base) * 100)
    return Math.max(max, porcentaje)
  }, 0)
  const consulta = `https://api.whatsapp.com/send?phone=${WHATSAPP}&text=${encodeURIComponent(MENSAJE_SEPARADO)}`

  return (
    <>
      <CintaEditorial />
      <Carrusel
        titulo="Lo más nuevo"
        enlace="/productos"
        textoEnlace="Ver todos"
        items={recientes}
        categoriasMap={categoriasMap}
        cargando={cargando}
      />

      <section className="bg-white">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14 xl:px-12 2xl:max-w-[1600px]">
        <div className="mb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#9A742E]">Acceso rápido</p>
          <h2 className="mt-3 font-serif text-4xl font-medium text-[#111111] md:text-5xl">Compra por estilo</h2>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {estilos.map((estilo) => (
            <button
              key={estilo.key}
              type="button"
              onClick={estilo.abrir}
              className="group bg-transparent p-0 text-left"
            >
              <div className="relative isolate flex aspect-[4/3] items-center justify-center overflow-hidden border border-[#E6E0D6] bg-[#F4F1EC] p-6 transition-colors duration-300 group-hover:border-[#C5A059]">
                {estilo.total > 0 && (
                  <span className="absolute right-3 top-3 z-10 bg-white px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#111111]">
                    {estilo.total} {estilo.total === 1 ? 'producto' : 'productos'}
                  </span>
                )}
                <FotoEstilo src={estilo.foto} alt={estilo.nombre} />
              </div>
              <span className="mt-3 block font-serif text-2xl font-medium text-[#111111] transition-colors duration-300 group-hover:text-[#C5A059]">
                {estilo.nombre}
              </span>
              <span className="relative mt-2 inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#111111] transition-colors duration-300 after:absolute after:-bottom-1 after:left-0 after:h-px after:w-0 after:bg-[#C5A059] after:transition-all after:duration-300 group-hover:text-[#C5A059] group-hover:after:w-full">
                Explorar
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" strokeWidth={1.5} />
              </span>
            </button>
          ))}
        </div>
        </div>
      </section>

      <Carrusel
        titulo="Ofertas destacadas"
        tono="oscuro"
        extra={descuentoMaximo > 0 ? <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#E6C785]">Hasta {descuentoMaximo}% off</p> : null}
        enlace="/productos?oferta=true"
        textoEnlace="Ver ofertas"
        items={ofertas}
        categoriasMap={categoriasMap}
        cargando={cargando}
      />

      <section className="border-y border-neutral-200/70 bg-[#F8F7F4] py-10 lg:py-14">
        <div className="mx-auto grid w-full max-w-[1440px] items-center gap-10 px-4 sm:px-6 md:grid-cols-2 md:gap-16 lg:px-10 xl:px-12 2xl:max-w-[1600px]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#9A742E]">CalzaOro</p>
            <h2 className="mt-3 font-serif text-4xl font-medium leading-tight text-[#111111] md:text-5xl">
              Reserva tu estilo con nuestro Sistema de Separado
            </h2>
            <p className="mt-4 max-w-md text-sm font-light leading-relaxed text-[#5C5C5C]">
              Separa el par o el bolso que te gustó y págalo con Nequi, Addi, Sistecrédito o tarjeta. Te confirmamos disponibilidad y el abono por WhatsApp.
            </p>
            <a
              href={consulta}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-8 inline-flex items-center gap-2 bg-[#C5A059] px-6 py-3.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#111111] transition-colors duration-300 hover:bg-[#111111] hover:text-white"
            >
              Consultar por WhatsApp
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.5} />
            </a>
          </div>
          <div className="bg-white p-6 sm:p-8">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#111111]">Tiendas en Cali</p>
            <ul className="mt-5 space-y-5">
              {TIENDAS.map((tienda) => (
                <li key={tienda.nombre}>
                  <p className="text-sm font-medium text-[#111111]">{tienda.nombre}</p>
                  <p className="mt-1 flex items-start gap-2 text-sm font-light text-[#5C5C5C]">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A059]" strokeWidth={1.5} />
                    {tienda.direccion}
                  </p>
                  <a
                    href={tienda.mapa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex text-[11px] font-medium uppercase tracking-[0.16em] text-[#111111] transition-colors duration-300 hover:text-[#C5A059]"
                  >
                    Cómo llegar
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-6 flex items-center gap-2 text-sm font-light text-[#5C5C5C]">
              <Clock className="h-4 w-4 text-[#C5A059]" strokeWidth={1.5} />
              Lunes a sábado, 9 am – 7 pm
            </p>
            <a
              href={consulta}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex text-[11px] font-medium uppercase tracking-[0.16em] text-[#111111] transition-colors duration-300 hover:text-[#C5A059]"
            >
              Escribir
            </a>
          </div>
        </div>
      </section>
    </>
  )
}

export default HomeSections
