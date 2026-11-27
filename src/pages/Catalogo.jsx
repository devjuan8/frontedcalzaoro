import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { LayoutGrid, Loader2, Search, Square } from 'lucide-react'
import { ProductCard } from '../components/CategoryLanding'

const LOTE = 20

function normalizar(valor) {
  return (valor || '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function precioActual(producto) {
  if (producto.esOferta && producto.precioOferta && producto.precioOferta < producto.precioNormal) {
    return producto.precioOferta
  }
  return producto.precioNormal || 0
}

function enOferta(producto) {
  const base = Number(producto.precioNormal) || 0
  const oferta = Number(producto.precioOferta) || 0
  return Boolean(producto.esOferta && oferta > 0 && oferta < base)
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

function Catalogo({ productos, categorias, categoriasMap, familias, cargando }) {
  const [params] = useSearchParams()
  const soloOferta = params.get('oferta') === 'true'
  const [busqueda, setBusqueda] = useState('')
  const [orden, setOrden] = useState('recientes')
  const [familia, setFamilia] = useState('todos')
  const [visibleCount, setVisibleCount] = useState(LOTE)
  const [vista, setVista] = useState('dos')
  const [cargandoMas, setCargandoMas] = useState(false)
  const sentinelRef = useRef(null)
  const cargandoMasRef = useRef(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (params.get('oferta') === 'true') {
      setOrden((actual) => (actual === 'oferta' ? actual : 'oferta'))
      return
    }
    const ordenUrl = params.get('orden')
    if (['recientes', 'precio-asc', 'precio-desc', 'oferta'].includes(ordenUrl)) {
      setOrden((actual) => (actual === ordenUrl ? actual : ordenUrl))
    } else {
      setOrden((actual) => (actual === 'recientes' ? actual : 'recientes'))
    }
  }, [params])

  useEffect(() => {
    setVisibleCount(LOTE)
    setCargandoMas(false)
    cargandoMasRef.current = false
  }, [busqueda, orden, familia, soloOferta])

  const idsFamilia = useMemo(() => {
    if (familia === 'todos') return null
    return new Set(idsDeRama(familia, categorias))
  }, [familia, categorias])

  const filtrados = useMemo(() => {
    const q = normalizar(busqueda.trim())
    const lista = productos.filter((producto) => {
      if (!producto.activa) return false
      if (soloOferta && !enOferta(producto)) return false
      if (idsFamilia && !idsFamilia.has(String(producto.categoria?._id))) return false
      if (!q) return true
      return normalizar(producto.nombre).includes(q) || normalizar(producto.referencia).includes(q)
    })
    const copia = [...lista]
    if (orden === 'precio-asc') copia.sort((a, b) => precioActual(a) - precioActual(b))
    else if (orden === 'precio-desc') copia.sort((a, b) => precioActual(b) - precioActual(a))
    else if (orden === 'oferta') {
      copia.sort((a, b) => Number(Boolean(b.esOferta)) - Number(Boolean(a.esOferta)) || precioActual(a) - precioActual(b))
    }
    return copia
  }, [productos, busqueda, orden, idsFamilia, soloOferta])

  const visibles = useMemo(() => filtrados.slice(0, visibleCount), [filtrados, visibleCount])
  const quedan = visibles.length < filtrados.length

  useEffect(() => {
    const nodo = sentinelRef.current
    if (!nodo || !quedan) return undefined
    const observador = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting || cargandoMasRef.current) return
      cargandoMasRef.current = true
      setCargandoMas(true)
    }, { rootMargin: '480px' })
    observador.observe(nodo)
    return () => observador.disconnect()
  }, [quedan, visibles.length])

  useEffect(() => {
    if (!cargandoMas) return undefined
    const timer = window.setTimeout(() => {
      setVisibleCount((actual) => actual + LOTE)
      cargandoMasRef.current = false
      setCargandoMas(false)
    }, 220)
    return () => window.clearTimeout(timer)
  }, [cargandoMas])

  return (
    <section className="mx-auto w-full max-w-[1440px] px-3 py-10 sm:px-6 lg:px-10 lg:py-14 xl:px-12 2xl:max-w-[1600px]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#9A742E]">Colección</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-serif text-4xl font-medium text-[#111111] md:text-6xl">{soloOferta ? 'Ofertas' : 'Todos los productos'}</h1>
        <p className="pb-1 text-sm text-neutral-400">
          {cargando ? 'Cargando…' : `${filtrados.length} ${filtrados.length === 1 ? 'producto' : 'productos'}`}
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <label className="flex h-11 w-full items-center gap-2 border-b border-black/10 md:max-w-sm">
          <Search className="h-4 w-4 shrink-0 text-neutral-400" strokeWidth={1.5} />
          <input
            type="search"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            placeholder="Buscar por nombre o referencia"
            className="w-full bg-transparent text-base text-[#111111] outline-none placeholder:text-neutral-400 md:text-sm"
          />
        </label>
        <label className="flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-neutral-500">
          Ordenar
          <select
            value={orden}
            onChange={(event) => setOrden(event.target.value)}
            className="h-10 bg-transparent text-base normal-case tracking-normal text-[#111111] outline-none md:text-sm"
          >
            <option value="recientes">Más recientes</option>
            <option value="precio-asc">Menor precio</option>
            <option value="precio-desc">Mayor precio</option>
            <option value="oferta">En oferta</option>
          </select>
        </label>
      </div>

      <div className="mt-4 flex justify-end gap-1 md:hidden" role="group" aria-label="Vista de productos">
        <button
          type="button"
          aria-label="Dos columnas"
          aria-pressed={vista === 'dos'}
          onClick={() => setVista('dos')}
          className={`flex h-10 w-10 items-center justify-center rounded-md border transition-colors ${vista === 'dos' ? 'border-[#111111] bg-[#111111] text-white' : 'border-neutral-300 bg-white text-[#111111]'}`}
        >
          <LayoutGrid className="h-4 w-4" strokeWidth={1.5} />
        </button>
        <button
          type="button"
          aria-label="Una columna"
          aria-pressed={vista === 'una'}
          onClick={() => setVista('una')}
          className={`flex h-10 w-10 items-center justify-center rounded-md border transition-colors ${vista === 'una' ? 'border-[#111111] bg-[#111111] text-white' : 'border-neutral-300 bg-white text-[#111111]'}`}
        >
          <Square className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>

      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pr-6 pb-1">
        <button
          type="button"
          onClick={() => setFamilia('todos')}
          className={`shrink-0 rounded-full px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] transition ${familia === 'todos' ? 'bg-[#111111] text-white' : 'bg-[#F5F5F5] text-[#111111] hover:text-[#C5A059]'}`}
        >
          Todos
        </button>
        {familias.map((cat) => (
          <button
            key={cat._id}
            type="button"
            onClick={() => setFamilia(cat._id)}
            className={`shrink-0 rounded-full px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] transition ${familia === cat._id ? 'bg-[#111111] text-white' : 'bg-[#F5F5F5] text-[#111111] hover:text-[#C5A059]'}`}
          >
            {cat.nombre}
          </button>
        ))}
      </div>

      {cargando ? (
        <div className={vista === 'una' ? 'mt-8 grid grid-cols-1 gap-6 md:grid-cols-3 lg:grid-cols-4' : 'mt-8 grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-6 md:grid-cols-3 lg:grid-cols-4'}>
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="aspect-[4/3] animate-pulse bg-[#F5F5F5]" />
          ))}
        </div>
      ) : filtrados.length === 0 ? (
        <p className="py-20 text-center text-sm text-neutral-500">No se encontraron productos.</p>
      ) : (
        <>
          <div className={vista === 'una' ? 'mt-8 grid grid-cols-1 gap-6 md:grid-cols-3 lg:grid-cols-4' : 'mt-8 grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-6 md:grid-cols-3 lg:grid-cols-4'}>
            {visibles.map((producto) => (
              <ProductCard key={producto._id} product={producto} categoriasMap={categoriasMap} />
            ))}
          </div>
          {quedan && (
            <div ref={sentinelRef} className="flex justify-center py-10">
              {cargandoMas && <Loader2 className="h-5 w-5 animate-spin text-neutral-400" strokeWidth={1.5} />}
            </div>
          )}
          {!quedan && (
            <p className="py-10 text-center text-xs uppercase tracking-[0.16em] text-neutral-400">Has visto todos los productos</p>
          )}
        </>
      )}
    </section>
  )
}

export default Catalogo
