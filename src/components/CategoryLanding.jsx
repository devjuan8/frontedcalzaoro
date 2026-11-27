import { useState, useEffect, useRef } from 'react'
import { useCart } from '../context/CartContext'
import { useFavorites } from '../context/FavoritesContext'
import { Heart, ShoppingBag, X } from 'lucide-react'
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

function ProductCard({ product, categoriasMap, modalOnly = false, onCloseDetail, tono = 'claro' }) {
  const { cart, addToCart, removeFromCart } = useCart()
  const { favorites, toggleFavorite } = useFavorites()
  const [detailOpen, setDetailOpen] = useState(modalOnly)
  const imgRef = useRef(null)
  const [foto, setFoto] = useState({ src: product.imagen, lista: false, fallo: false })
  if (foto.src !== product.imagen) setFoto({ src: product.imagen, lista: false, fallo: false })
  const fotoLista = foto.lista && foto.src === product.imagen
  const fotoFallo = foto.fallo && foto.src === product.imagen
  const [manualTalla, setManualTalla] = useState("")
  const [error, setError] = useState("")
  const tallas = [...new Set((product.variantes || []).map(v => v.talla).filter(Boolean))]

  // Mejorada: busca "calzado" en toda la jerarquía usando categoriasMap
  function isCalzado(prod) {
    let cat = prod.categoria
    let intentos = 0
    while (cat && intentos < 10) {
      if (cat.nombre && cat.nombre.toLowerCase().includes("calzado")) return true
      // Si tiene padre, busca en categoriasMap
      if (cat.padre && categoriasMap && categoriasMap[cat.padre]) {
        cat = categoriasMap[cat.padre]
      } else {
        break
      }
      intentos++
    }
    return false
  }

  // Toggle: si está en el carrito, lo quita; si no, lo agrega
  const inCart = cart.some(p => {
    if (isCalzado(product)) {
      return p._id === product._id && p.variante && p.variante.talla === manualTalla
    } else {
      return p._id === product._id && !p.variante
    }
  })
  const inFavorites = favorites.some(p => p._id === product._id)

  const handleAddToCart = () => {
    if (isCalzado(product)) {
      if (!manualTalla.trim()) {
        setError("Por favor escribe la talla")
        return
      }
      addToCart({ ...product, variante: { talla: manualTalla } })
      closeDetail()
      setError("")
      setManualTalla("")
    } else {
      addToCart(product)
    }
  }

  const openDetail = () => {
    setDetailOpen(true)
    setError("")
    setManualTalla("")
  }

  const closeDetail = () => {
    setDetailOpen(false)
    onCloseDetail?.()
  }

  // Nuevo: toggle del carrito
  const handleCartClick = () => {
    if (isCalzado(product)) {
      openDetail()
    } else {
      // Si ya está en el carrito, quitarlo
      if (cart.some(p => p._id === product._id && !p.variante)) {
        removeFromCart(product._id)
        return
      }
      handleAddToCart()
    }
  }

  // En el modal, si ya está en el carrito con esa talla, quitarlo; si no, agregarlo
  const handleAddOrRemoveCalzado = () => {
    if (!manualTalla.trim()) {
      setError("Por favor escribe la talla")
      return
    }
    const yaEnCarrito = cart.some(p => p._id === product._id && p.variante && p.variante.talla === manualTalla)
    if (yaEnCarrito) {
      removeFromCart(product._id, { talla: manualTalla })
      closeDetail()
      setManualTalla("")
      setError("")
    } else {
      addToCart({ ...product, variante: { talla: manualTalla } })
      closeDetail()
      setManualTalla("")
      setError("")
    }
  }

  useEffect(() => {
    const img = imgRef.current
    if (img?.complete && img.naturalWidth > 0) {
      setFoto((actual) => ({ ...actual, lista: true }))
    }
  }, [product.imagen])

  useEffect(() => {
    if (!detailOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') closeDetail()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [detailOpen])

  const onSale = Boolean(product.precioOferta && product.precioOferta < product.precioNormal)
  const currentPrice = onSale ? product.precioOferta : product.precioNormal
  const discountValue = onSale
    ? (product.descuento || Math.round((1 - currentPrice / product.precioNormal) * 100))
    : 0
  const etiqueta = etiquetaCategoria(product, categoriasMap)
  const actionLabel = isCalzado(product)
    ? 'Ver opciones'
    : (inCart ? 'Quitar del carrito' : 'Añadir al carrito')

  const onAction = (e) => {
    e.stopPropagation()
    if (isCalzado(product)) openDetail()
    else handleCartClick()
  }

  const sizeInCart = cart.some(p => p._id === product._id && p.variante && p.variante.talla === manualTalla)
  const modalCta = isCalzado(product)
    ? (sizeInCart ? 'Quitar del carrito' : 'Añadir al carrito')
    : (inCart ? 'Quitar del carrito' : 'Añadir al carrito')

  const confirmDetail = () => {
    if (isCalzado(product)) handleAddOrRemoveCalzado()
    else {
      handleCartClick()
      closeDetail()
    }
  }

  const oscuro = tono === 'oscuro'
  const pozo = tono === 'crema'
    ? 'bg-white hover:bg-[#F6F4F0] group-hover:bg-[#F6F4F0]'
    : 'bg-[#F5F5F5] hover:bg-[#EFEFEF] group-hover:bg-[#EFEFEF]'

  return (
    <article className="group flex flex-col text-left">
      <div className={`relative isolate flex aspect-[4/3] items-center justify-center overflow-hidden p-8 transition-colors duration-300 md:p-10 ${pozo} ${oscuro ? 'rounded-md' : ''} ${modalOnly ? 'hidden' : ''}`}>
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
              className={`h-full w-full max-h-[80%] max-w-[80%] cursor-zoom-in object-contain mix-blend-multiply transition-[opacity,transform] duration-300 group-hover:scale-105 ${fotoLista ? 'opacity-100' : 'opacity-0'}`}
              onClick={openDetail}
            />
          </>
        ) : (
          <ShoppingBag className="h-10 w-10 text-neutral-300" strokeWidth={1.25} />
        )}
        <button
          type="button"
          className="absolute inset-x-0 bottom-0 z-10 translate-y-full bg-ink py-3 text-[11px] font-medium uppercase tracking-[0.18em] text-white transition-transform duration-300 ease-out group-hover:translate-y-0 max-md:hidden"
          onClick={onAction}
        >
          {actionLabel}
        </button>
      </div>
      <div className={`pt-4 ${modalOnly ? 'hidden' : ''}`}>
        {etiqueta && (
          <p className="mb-1 truncate text-[10px] font-medium uppercase tracking-wider text-neutral-400 sm:text-[11px]">
            {etiqueta}
          </p>
        )}
        <h3 className={`text-sm font-medium ${oscuro ? 'text-white' : 'text-[#111111]'}`}>{product.nombre}</h3>
        <div className="mt-2 flex items-baseline gap-2">
          <span className={`text-sm font-semibold ${oscuro ? 'text-[#E6C785]' : 'text-ink'}`}>${currentPrice?.toLocaleString('es-CO')}</span>
          {onSale && (
            <span className="text-xs text-neutral-400 line-through">${product.precioNormal?.toLocaleString('es-CO')}</span>
          )}
        </div>
        <button
          type="button"
          className={`mt-3 px-3 py-2 text-[11px] uppercase tracking-wider transition-all duration-300 ease-out md:hidden ${oscuro ? 'border border-white/25 text-white hover:border-[#C5A059] hover:text-[#E6C785]' : 'border border-neutral-300 text-ink hover:border-ink'}`}
          onClick={onAction}
        >
          {actionLabel}
        </button>
      </div>

      {detailOpen && (
        <div
          className="fixed inset-0 z-[10002] flex items-end justify-center bg-black/50 backdrop-blur-sm md:items-center md:p-8"
          onClick={closeDetail}
          role="dialog"
          aria-modal="true"
          aria-label={product.nombre}
        >
          <div
            className="relative flex max-h-[92vh] w-full flex-col overflow-y-auto bg-white md:max-h-[85vh] md:max-w-5xl md:flex-row"
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              className="absolute right-4 top-4 z-10 bg-transparent p-1 text-ink transition-colors duration-300 hover:text-gold"
              onClick={closeDetail}
              aria-label="Cerrar"
            >
              <X strokeWidth={1.5} className="h-5 w-5" />
            </button>
            <div className="group/photo isolate flex items-center justify-center bg-[#F6F6F6] transition-colors duration-300 hover:bg-[#EFEFEF] md:w-[55%]">
              {product.imagen && !fotoFallo ? (
                <img
                  src={product.imagen}
                  alt={product.nombre}
                  onError={() => setFoto((actual) => ({ ...actual, fallo: true }))}
                  className="max-h-[46vh] w-full object-contain mix-blend-multiply p-8 transition-transform duration-300 group-hover/photo:scale-105 md:max-h-[78vh]"
                />
              ) : (
                <ShoppingBag className="h-10 w-10 text-neutral-300" strokeWidth={1.25} />
              )}
            </div>
            <div className="flex flex-col px-6 py-8 md:w-[45%] md:px-10 md:py-12">
              <p className="pr-8 text-xs uppercase tracking-wider text-neutral-500">
                {product.categoria?.nombre}
                {product.referencia ? ` · Ref. ${product.referencia}` : ''}
              </p>
              <h3 className="mt-3 font-serif text-4xl font-medium leading-none text-ink">{product.nombre}</h3>
              <div className="mt-4 flex items-baseline gap-3">
                <span className="text-lg font-semibold text-ink">${currentPrice?.toLocaleString('es-CO')}</span>
                {onSale && (
                  <>
                    <span className="text-sm text-neutral-400 line-through">${product.precioNormal?.toLocaleString('es-CO')}</span>
                    <span className="bg-ink px-2 py-0.5 text-[11px] font-medium text-white">-{discountValue}%</span>
                  </>
                )}
              </div>
              {product.descripcion && (
                <p className="mt-5 text-sm leading-relaxed text-neutral-500">{product.descripcion}</p>
              )}

              {isCalzado(product) && (
                <div className="mt-8">
                  <p className="text-xs uppercase tracking-wider text-neutral-500">Talla</p>
                  {tallas.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {tallas.map(talla => (
                        <button
                          key={talla}
                          type="button"
                          onClick={() => { setManualTalla(talla); setError("") }}
                          className={`h-11 min-w-11 border px-2 text-sm transition-all duration-300 ease-out ${manualTalla === talla ? 'border-2 border-ink text-ink' : 'border-neutral-300 text-neutral-600 hover:border-ink'}`}
                        >
                          {talla}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input
                      type="text"
                      className="mt-3 w-full border-0 border-b border-neutral-300 bg-transparent py-2 text-sm text-ink outline-none"
                      placeholder="Ej: 38, 39, 40"
                      value={manualTalla}
                      onChange={e => { setManualTalla(e.target.value); setError("") }}
                    />
                  )}
                  {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
                </div>
              )}

              <button
                type="button"
                className="mt-8 w-full bg-ink py-4 text-[11px] font-medium uppercase tracking-[0.2em] text-white transition-all duration-300 ease-out hover:bg-gold hover:text-ink"
                onClick={confirmDetail}
              >
                {modalCta}
              </button>
            </div>
          </div>
        </div>
      )}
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
  const [selectedSub, setSelectedSub] = useState(null)
  const [selectedSubSub, setSelectedSubSub] = useState(null)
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
        <p className="text-[11px] uppercase tracking-[0.28em] text-gold">Colección</p>
        <h2 className="mt-2 font-serif text-4xl font-medium text-ink md:text-5xl">{category.nombre}</h2>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:gap-8 lg:grid-cols-3">
          {category.subcategories?.map((sub) => {
            // Obtener todos los ids de la subcategoría y descendientes
            const ids = getAllCategoryIds(sub, categoriasMap)
            // Filtrar productos que pertenezcan a esos ids
            const subProducts = productos.filter(p => p.categoria && ids.includes(p.categoria._id) && p.imagen)
            const images = subProducts.map(p => p.imagen)
   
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
                  subcategories={sub.subcategories}
                  description={sub.subcategories && sub.subcategories.length > 0 ? sub.subcategories.map(ssub => ssub.nombre).join(', ') : ''}
                  images={images}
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
            const subProducts = productos.filter(p => p.categoria && ids.includes(p.categoria._id) && p.imagen)
            const images = subProducts.map(p => p.imagen)
            console.log(`Sub-subcategoría ${ssub.nombre}:`, ssub)
            console.log(`IDs para ${ssub.nombre}:`, ids)
            console.log(`Productos para ${ssub.nombre}:`, subProducts.length)
            return (
              <div
                key={ssub._id}
                className="flex flex-col items-center cursor-pointer bg-transparent shadow-none border-none"
                onClick={() => setSelectedSubSub(ssub)}
              >
                <CategoryCard
                  name={ssub.nombre}
                  subcategories={ssub.subcategories}
                  description={''}
                  images={images}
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