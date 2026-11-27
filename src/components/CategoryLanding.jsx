import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFavorites } from '../context/FavoritesContext'
import { Heart, ShoppingBag } from 'lucide-react'
import CategoryCard from './CategoryCard'

function etiquetaCategoria(product, categoriasMap) {
  const hoja = product?.categoria
  if (!hoja?.nombre && !hoja?._id) return ''
  const ruta = []
  const vistos = new Set()
  let actual = hoja
  let intentos = 0
  while (actual && intentos < 8) {
    const id = String(actual._id || actual)
    if (vistos.has(id)) break
    vistos.add(id)
    const nodo = categoriasMap?.[id] || actual
    if (nodo?.nombre) ruta.unshift(nodo.nombre)
    const padreId = nodo?.padre?._id || nodo?.padre
    if (!padreId || !categoriasMap?.[String(padreId)]) break
    actual = categoriasMap[String(padreId)]
    intentos += 1
  }
  if (ruta.length <= 1) return ruta[0] || hoja.nombre || ''
  return ruta.slice(-2).join(' · ')
}

function ProductCard({ product, categoriasMap, tono = 'claro' }) {
  const navigate = useNavigate()
  const { favorites, toggleFavorite } = useFavorites()
  const imgRef = useRef(null)
  const [foto, setFoto] = useState({ src: product.imagen, lista: false, fallo: false })
  if (foto.src !== product.imagen) setFoto({ src: product.imagen, lista: false, fallo: false })
  const fotoLista = foto.lista && foto.src === product.imagen
  const fotoFallo = foto.fallo && foto.src === product.imagen
  const inFavorites = favorites.some(p => p._id === product._id)
  const irAlProducto = () => {
    const id = product?._id || product?.id
    if (!id) return
    navigate(`/producto/${id}`)
  }

  useEffect(() => {
    const img = imgRef.current
    if (img?.complete && img.naturalWidth > 0) {
      setFoto((actual) => ({ ...actual, lista: true }))
    }
  }, [product.imagen])

  const ACCION = 'Ver producto'
  const onSale = Boolean(product.precioOferta && product.precioOferta < product.precioNormal)
  const currentPrice = onSale ? product.precioOferta : product.precioNormal
  const discountValue = onSale
    ? (product.descuento || Math.round((1 - currentPrice / product.precioNormal) * 100))
    : 0
  const etiqueta = etiquetaCategoria(product, categoriasMap)

  const oscuro = tono === 'oscuro'
  const pozo = tono === 'crema'
    ? 'bg-white hover:bg-[#F6F4F0] group-hover:bg-[#F6F4F0]'
    : 'bg-[#F5F5F5] hover:bg-[#EFEFEF] group-hover:bg-[#EFEFEF]'

  return (
    <article
      className="group flex cursor-pointer flex-col text-left"
      onClick={irAlProducto}
      onKeyDown={(event) => { if (event.key === 'Enter') irAlProducto() }}
      tabIndex={0}
    >
      <div className={`relative isolate flex aspect-[4/3] items-center justify-center overflow-hidden p-3 transition-colors duration-300 sm:p-6 md:p-8 ${pozo} ${oscuro ? 'rounded-md' : ''}`}>
        {onSale && (
          <span className="absolute left-3 top-3 z-10 bg-[#C5A059] px-2 py-1 text-[11px] font-semibold text-[#111111]">
            -{discountValue}%
          </span>
        )}
        <button
          type="button"
          className="absolute right-3 top-3 z-10 bg-transparent p-1 text-ink transition-colors duration-300 hover:text-gold"
          onClick={(e) => { e.stopPropagation(); toggleFavorite(product) }}
          aria-label={inFavorites ? 'Quitar de favoritos' : 'Agregar a favoritos'}
        >
          <Heart className="h-[18px] w-[18px]" strokeWidth={1.5} fill={inFavorites ? 'currentColor' : 'none'} />
        </button>
        {product.imagen && !fotoFallo ? (
          <>
            <div
              className={`pointer-events-none absolute inset-0 bg-neutral-200/70 transition-opacity duration-300 ${fotoLista ? 'opacity-0' : 'animate-pulse opacity-100'}`}
              aria-hidden="true"
            />
            <img
              ref={imgRef}
              src={product.imagen}
              alt={product.nombre}
              loading="lazy"
              decoding="async"
              onLoad={() => setFoto((actual) => ({ ...actual, lista: true }))}
              onError={() => setFoto((actual) => ({ ...actual, fallo: true }))}
              className={`h-full w-full max-h-[88%] max-w-[88%] object-contain mix-blend-multiply transition-[opacity,transform] duration-300 group-hover:scale-105 sm:max-h-[80%] sm:max-w-[80%] ${fotoLista ? 'opacity-100' : 'opacity-0'}`}
            />
          </>
        ) : (
          <ShoppingBag className="h-10 w-10 text-neutral-300" strokeWidth={1.25} />
        )}
        <button
          type="button"
          className="absolute inset-x-0 bottom-0 z-10 translate-y-full bg-ink py-3 text-[11px] font-medium uppercase tracking-[0.18em] text-white transition-transform duration-300 ease-out group-hover:translate-y-0 max-md:hidden"
          onClick={irAlProducto}
        >
          {ACCION}
        </button>
      </div>
      <div className="pt-3 sm:pt-4">
        {etiqueta && (
          <p className="mb-1 truncate text-[10px] font-medium uppercase tracking-wider text-neutral-400 sm:text-[11px]">
            {etiqueta}
          </p>
        )}
        <h3 className={`text-sm font-medium ${oscuro ? 'text-white' : 'text-[#111111]'}`}>{product.nombre}</h3>
        <div className="mt-2 flex items-baseline gap-2">
          <span className={`text-sm font-semibold ${oscuro ? 'text-[#E6C785]' : 'text-ink'}`}>${currentPrice?.toLocaleString('es-CO')}</span>
          {onSale && (
            <span className="text-xs text-neutral-500 line-through">${product.precioNormal?.toLocaleString('es-CO')}</span>
          )}
        </div>
        <button
          type="button"
          className={`mt-3 hidden px-3 py-2 text-[11px] uppercase tracking-wider transition-all duration-300 ease-out sm:inline-block md:hidden ${oscuro ? 'border border-white/25 text-white hover:border-[#C5A059] hover:text-[#E6C785]' : 'border border-neutral-300 text-ink hover:border-ink'}`}
          onClick={irAlProducto}
        >
          {ACCION}
        </button>
      </div>
    </article>
  )
}

function getAllCategoryIds(cat, categoriasMap) {
  // Devuelve un array con el id de la categoría y todos sus descendientes
  let ids = [cat._id]
  if (cat.subcategories && cat.subcategories.length > 0) {
    cat.subcategories.forEach(sub => {
      ids = ids.concat(getAllCategoryIds(sub, categoriasMap))
    })
  } else if (categoriasMap && categoriasMap[cat._id] && categoriasMap[cat._id].hijos) {
    categoriasMap[cat._id].hijos.forEach(hijo => {
      ids = ids.concat(getAllCategoryIds(hijo, categoriasMap))
    })
  }
  return ids
}

function CategoryLanding({ category, onBack, initialSub, initialSubSub }) {
  const [selectedSub, setSelectedSub] = useState(initialSub || null)
  const [selectedSubSub, setSelectedSubSub] = useState(initialSubSub || null)
  const [productos, setProductos] = useState([])
  const [categoriasMap, setCategoriasMap] = useState({})
  const [cargando, setCargando] = useState(true)
  const categoriaId = category?._id
  const [vistaCategoria, setVistaCategoria] = useState(categoriaId)
  if (vistaCategoria !== categoriaId) {
    setVistaCategoria(categoriaId)
    setSelectedSub(initialSub || null)
    setSelectedSubSub(initialSubSub || null)
  }


  // Cargar productos y categorías de la API
  useEffect(() => {
    const fetchProductos = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/productos`)
        const data = await res.json()
        setProductos(Array.isArray(data) ? data : [])
      } catch (error) {
        console.error('Error cargando productos:', error)
      } finally {
        setCargando(false)
      }
    }
    const fetchCategorias = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias`)
        const data = await res.json()
        // Crear mapa para acceso rápido por id
        const map = {}
        data.forEach(cat => { map[cat._id] = { ...cat, hijos: [] } })
        data.forEach(cat => {
          if (cat.padre && map[cat.padre]) map[cat.padre].hijos.push(map[cat._id])
        })
        setCategoriasMap(map)
      } catch (error) {
        console.error('Error cargando categorías:', error)
      }
    }
    fetchProductos()
    fetchCategorias()
  }, [])

  // Si recibimos initialSub/initialSubSub, seleccionarlos automáticamente
  useEffect(() => {
    if (initialSub) {
      console.log('Estableciendo initialSub:', initialSub)
      setSelectedSub(initialSub)
    }
    if (initialSubSub) {
      console.log('Estableciendo initialSubSub:', initialSubSub)
      setSelectedSubSub(initialSubSub)
    }
  }, [initialSub, initialSubSub])

  // Log cuando selectedSub cambia
  useEffect(() => {
    console.log('selectedSub cambió a:', selectedSub)
  }, [selectedSub])

  // Si estamos en la raíz de la categoría
  if (!selectedSub) {
    console.log('Entrando en raíz de categoría')
    return (
      <div>
        <button
          onClick={onBack}
          className="mb-8 bg-transparent text-xs uppercase tracking-wider text-neutral-600 transition-colors duration-300 ease-out hover:text-ink"
          type="button"
        >
          ← Volver a categorías
        </button>
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#9A742E]">Colección</p>
        <h2 className="mt-2 font-serif text-4xl font-medium text-ink md:text-5xl">{category.nombre}</h2>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:gap-8 lg:grid-cols-3">
          {category.subcategories?.map((sub) => {
            // Obtener todos los ids de la subcategoría y descendientes
            const ids = getAllCategoryIds(sub, categoriasMap)
            const disponibles = productos.filter(p => p.categoria && ids.includes(p.categoria._id) && p.activa !== false)
            const images = disponibles.filter(p => p.imagen).map(p => p.imagen)
   
            return (
              <div
                key={sub._id}
                className="flex flex-col items-center cursor-pointer bg-transparent shadow-none border-none"
                onClick={() => {
                  console.log('Haciendo clic en subcategoría:', sub.nombre, sub)
                  setSelectedSub(sub)
                }}
              >
                <CategoryCard
                  name={sub.nombre}
                  description={sub.subcategories && sub.subcategories.length > 0 ? sub.subcategories.map(ssub => ssub.nombre).join(', ') : ''}
                  images={images}
                  total={disponibles.length}
                  cargando={cargando}
                />
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // Si estamos en una subcategoría con sub-subcategorías
  if (selectedSub && selectedSub.subcategories && selectedSub.subcategories.length > 0 && !selectedSubSub) {
  
    return (
      <div>
        <button
          onClick={() => setSelectedSub(null)}
          className="mb-8 bg-transparent text-xs uppercase tracking-wider text-neutral-600 transition-colors duration-300 ease-out hover:text-ink"
          type="button"
        >
          ← Volver a {category.nombre}
        </button>
        <h2 className="font-serif text-4xl font-medium text-ink md:text-5xl">{selectedSub.nombre}</h2>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:gap-8 lg:grid-cols-3">
          {selectedSub.subcategories.map((ssub) => {
            const ids = getAllCategoryIds(ssub, categoriasMap)
            const disponibles = productos.filter(p => p.categoria && ids.includes(p.categoria._id) && p.activa !== false)
            const images = disponibles.filter(p => p.imagen).map(p => p.imagen)
            console.log(`Sub-subcategoría ${ssub.nombre}:`, ssub)
            console.log(`IDs para ${ssub.nombre}:`, ids)
            console.log(`Productos para ${ssub.nombre}:`, disponibles.length)
            return (
              <div
                key={ssub._id}
                className="flex flex-col items-center cursor-pointer bg-transparent shadow-none border-none"
                onClick={() => setSelectedSubSub(ssub)}
              >
                <CategoryCard
                  name={ssub.nombre}
                  description=""
                  images={images}
                  total={disponibles.length}
                  cargando={cargando}
                />
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // Si estamos en una subcategoría SIN sub-subcategorías
  if (selectedSub && (!selectedSub.subcategories || selectedSub.subcategories.length === 0)) {
    console.log('Entrando en subcategoría SIN sub-subcategorías')
    // Obtener todos los ids de la subcategoría y descendientes
    const ids = getAllCategoryIds(selectedSub, categoriasMap)
    // Filtra productos por categoría incluyendo descendientes
    const filteredProducts = productos.filter(
      p => p.categoria && ids.includes(p.categoria._id) && p.activa
    )


    return (
      <div>
        <button
          onClick={() => setSelectedSub(null)}
          className="mb-8 bg-transparent text-xs uppercase tracking-wider text-neutral-600 transition-colors duration-300 ease-out hover:text-ink"
          type="button"
        >
          ← Volver a {category.nombre}
        </button>
        <h2 className="font-serif text-4xl font-medium text-ink md:text-5xl">{selectedSub.nombre}</h2>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:gap-8 lg:grid-cols-3">
          {filteredProducts.length > 0 ? (
            filteredProducts.map(product => (
              <ProductCard key={product._id} product={product} categoriasMap={categoriasMap} />
            ))
          ) : (
            <div className="col-span-full py-16 text-center text-sm font-light text-warm-gray">
              No hay productos en esta subcategoría.
            </div>
          )}
        </div>
      </div>
    )
  }

  // Si estamos en una sub-subcategoría, mostramos productos
  if (selectedSub && selectedSubSub) {
    console.log('Entrando en sub-subcategoría')
    console.log('SelectedSubSub:', selectedSubSub)
    // Obtener todos los ids de la sub-subcategoría y descendientes
    const ids = getAllCategoryIds(selectedSubSub, categoriasMap)
    // Filtra productos por sub-subcategoría incluyendo descendientes
    const filteredProducts = productos.filter(
      p => p.categoria && ids.includes(p.categoria._id) && p.activa
    )

    console.log('Filtered products for sub-sub:', filteredProducts.length)
    console.log('IDs for sub-sub:', ids)

    return (
      <div>
        <button
          onClick={() => setSelectedSubSub(null)}
          className="mb-8 bg-transparent text-xs uppercase tracking-wider text-neutral-600 transition-colors duration-300 ease-out hover:text-ink"
          type="button"
        >
          ← Volver a {selectedSub.nombre}
        </button>
        <h2 className="font-serif text-4xl font-medium text-ink md:text-5xl">{selectedSubSub.nombre}</h2>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:gap-8 lg:grid-cols-3">
          {filteredProducts.length > 0 ? (
            filteredProducts.map(product => (
              <ProductCard key={product._id} product={product} categoriasMap={categoriasMap} />
            ))
          ) : (
            <div className="col-span-full text-center text-black">No hay productos en esta subcategoría.</div>
          )}
        </div>
      </div>
    )
  }
}

export { ProductCard, etiquetaCategoria }
export default CategoryLanding