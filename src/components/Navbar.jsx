import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useFavorites } from '../context/FavoritesContext'
import { useCart } from '../context/CartContext'
import logo from '../assets/logo.png'
import { etiquetaCategoria } from './CategoryLanding'
import { FaWhatsapp } from 'react-icons/fa'
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Footprints,
  Gem,
  House,
} from 'lucide-react'

const iconProps = { strokeWidth: 1.5, className: 'h-[18px] w-[18px]' }

function tokenVigente() {
  const token = localStorage.getItem('token')
  if (!token) return false
  try {
    const cuerpo = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const relleno = cuerpo + '='.repeat((4 - (cuerpo.length % 4)) % 4)
    const datos = JSON.parse(atob(relleno))
    if (!datos.exp || datos.exp * 1000 <= Date.now()) {
      localStorage.removeItem('token')
      return false
    }
    return true
  } catch {
    localStorage.removeItem('token')
    return false
  }
}

function Navbar({ onCategoryNav, onOpenProduct }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const ofertasActivas = location.pathname === '/productos' && params.get('oferta') === 'true'
  const todosActivo = location.pathname === '/productos' && !ofertasActivas
  const [open, setOpen] = useState(false)
  const [mobileMenuLevel, setMobileMenuLevel] = useState('main')
  const [mobileSelectedCat, setMobileSelectedCat] = useState(null)
  const [mobileSelectedSub, setMobileSelectedSub] = useState(null)
  const [hovered, setHovered] = useState(null)
  const [showCart, setShowCart] = useState(false)
  const [cartClosing, setCartClosing] = useState(false)
  const closeCartRef = useRef(() => {})
  const [showFavorites, setShowFavorites] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const [loginData, setLoginData] = useState({ email: '', password: '' })
  const [loginError, setLoginError] = useState('')
  const [loadingLogin, setLoadingLogin] = useState(false)
  const { favorites, toggleFavorite } = useFavorites();
  const { cart, removeFromCart, clearCart } = useCart();
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const searchInputRef = useRef(null)
  const closeMenuTimer = useRef(null)
  const ignoreMenuClick = useRef(false)

  const [categorias, setCategorias] = useState([])
  const [productos, setProductos] = useState([])
  const [categoriaTree, setCategoriaTree] = useState({})
  const [mainCategories, setMainCategories] = useState([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const catRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias`)
        const categoriasData = await catRes.json()
        setCategorias(categoriasData)

        const prodRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/productos`)
        const productosData = await prodRes.json()
        setProductos(productosData)
      } catch (error) {
        console.error('Error cargando datos:', error)
      }
    }

    fetchData()
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus()
  }, [searchOpen])

  useEffect(() => () => {
    if (closeMenuTimer.current) clearTimeout(closeMenuTimer.current)
  }, [])

  useEffect(() => {
    if (!hovered) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') closeMenu()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [hovered])

  useEffect(() => {
    if (!showCart) return
    const onKey = (e) => {
      if (e.key === 'Escape') closeCartRef.current()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [showCart])

  useEffect(() => {
    if (categorias.length > 0 && productos.length > 0) {
      const tree = buildCategoryTree(categorias)
      setCategoriaTree(tree)
      const mainCats = buildMainCategories(categorias, tree)
      setMainCategories(mainCats)
    }
  }, [categorias, productos])

  const buildCategoryTree = (categorias) => {
    const tree = {}
    categorias.forEach(cat => {
      tree[cat._id] = { ...cat, hijos: [] }
    })
    categorias.forEach(cat => {
      if (cat.padre && tree[cat.padre]) {
        tree[cat.padre].hijos.push(tree[cat._id])
      }
    })
    return tree
  }

  const buildMainCategories = (categorias, tree) => {
    const mainCats = []

    const hasActiveProducts = (categoryId) => {
      if (productos.some(p => p.categoria?._id === categoryId && p.activa)) {
        return true;
      }
      const categoryNode = tree[categoryId];
      if (categoryNode && categoryNode.hijos) {
        for (const hijo of categoryNode.hijos) {
          if (hijo.activa && hasActiveProducts(hijo._id)) {
            return true;
          }
        }
      }
      return false;
    };

    const rootCategories = categorias.filter(cat => !cat.padre && cat.activa && hasActiveProducts(cat._id));

    rootCategories.forEach(root => {
      const rootNode = tree[root._id];
      if (rootNode) {
        const subcategoriesWithProducts = rootNode.hijos
          .filter(hijo => hijo.activa && hasActiveProducts(hijo._id))
          .map(hijo => {
            const subSubcategoriesWithProducts = hijo.hijos
              .filter(nieto => nieto.activa && hasActiveProducts(nieto._id))
              .map(nieto => ({
                _id: nieto._id,
                nombre: nieto.nombre,
                activa: nieto.activa
              }));

            return {
              _id: hijo._id,
              nombre: hijo.nombre,
              activa: hijo.activa,
              subcategories: subSubcategoriesWithProducts
            };
          });

        if (subcategoriesWithProducts.length > 0) {
          mainCats.push({
            _id: root._id,
            nombre: root.nombre,
            activa: root.activa,
            subcategories: subcategoriesWithProducts
          });
        }
      }
    });

    return mainCats;
  }

  const cartTotal = cart.reduce((sum, p) => {
    if (p.precioOferta && p.precioOferta < p.precioNormal) {
      return sum + p.precioOferta;
    }
    return sum + (p.precioNormal || 0);
  }, 0);
  const precioPedido = (p) => (
    p.precioOferta && p.precioOferta < p.precioNormal ? p.precioOferta : (p.precioNormal || 0)
  )
  const formatoPedido = (valor) => `$${Number(valor || 0).toLocaleString('es-CO')}`
  const mensajePedido = [
    'Hola *CalzaOro*, quiero realizar el siguiente pedido:',
    '',
    cart.map((p, indice) => {
      const cantidad = p.cantidad || 1
      const lineas = [
        `*${indice + 1}. ${p.nombre}*`,
        `• Ref: ${p.referencia || 'Sin referencia'}`,
      ]
      if (p.variante?.talla) lineas.push(`• Talla: ${p.variante.talla}`)
      lineas.push(`• Cantidad: ${cantidad}`)
      lineas.push(`• Subtotal: ${formatoPedido(precioPedido(p) * cantidad)}`)
      if (typeof p.imagen === 'string' && /^https:\/\//i.test(p.imagen)) {
        lineas.push(`• Foto: ${p.imagen}`)
      }
      return lineas.join('\n')
    }).join('\n\n'),
    '',
    '---',
    `*Total a pagar: ${formatoPedido(cartTotal)}*`,
    '',
    'Quedo atento(a) para confirmar disponibilidad y datos de envío.',
  ].join('\n')
  const cartWppUrl = `https://api.whatsapp.com/send?phone=573022815927&text=${encodeURIComponent(mensajePedido)}`

  const handleMobileCatClick = (cat) => {
    setMobileSelectedCat(cat)
    setMobileMenuLevel('cat')
  }

  const handleMobileSubClick = (sub) => {
    setMobileSelectedSub(sub)
    setMobileMenuLevel('sub')
  }

  const handleMobileBack = () => {
    if (mobileMenuLevel === 'sub') {
      setMobileMenuLevel('cat')
      setMobileSelectedSub(null)
    } else if (mobileMenuLevel === 'cat') {
      setMobileMenuLevel('main')
      setMobileSelectedCat(null)
    }
  }

  const mapaCategorias = Object.fromEntries((categorias || []).map(cat => [String(cat._id), cat]))

  const closeMobile = () => {
    setOpen(false)
    setMobileMenuLevel('main')
    setMobileSelectedCat(null)
    setMobileSelectedSub(null)
  }

  const closeSearch = () => {
    setSearchOpen(false)
    setSearch('')
    setSearchResults([])
    setShowSearchResults(false)
  }

  const handleSearchChange = (e) => {
    const value = e.target.value
    setSearch(value)
    if (value.trim().length === 0) {
      setSearchResults([])
      setShowSearchResults(false)
      return
    }
    const results = productos.filter(p =>
      p.nombre.toLowerCase().includes(value.toLowerCase()) && p.activa
    )
    setSearchResults(results)
    setShowSearchResults(true)
  }

  const handleSearchSelect = (product) => {
    setShowSearchResults(false)
    setSearch('')
    setSearchOpen(false)
    setOpen(false)
    const id = product?._id || product?.id
    if (id) navigate(`/producto/${id}`)
  }

  const handleWhatsAppClick = async (e) => {
    e.preventDefault()
    if (cart.length === 0) return

    try {
      const items = cart.map(item => ({
        producto: item._id,
        cantidad: 1,
        variante: item.variante || null
      }))

      await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/ventas/whatsapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items })
      })

      window.open(cartWppUrl, '_blank')
    } catch (error) {
      console.error('Error al registrar venta:', error)
      window.open(cartWppUrl, '_blank')
    }
  }

  const abrirAdmin = () => {
    if (tokenVigente()) {
      window.location.href = '/admin'
      return
    }
    setShowLogin(true)
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoadingLogin(true)
    setLoginError('')
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginData),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error de autenticación')
      localStorage.setItem('token', data.token)
      setShowLogin(false)
      setLoginData({ email: '', password: '' })
      window.location.href = '/admin'
    } catch (err) {
      setLoginError(err.message)
    } finally {
      setLoadingLogin(false)
    }
  }

  const requestCloseCart = () => {
    if (cartClosing) return
    setCartClosing(true)
    window.setTimeout(() => {
      setShowCart(false)
      setCartClosing(false)
    }, 280)
  }
  closeCartRef.current = requestCloseCart

  const openMenu = (id) => {
    if (closeMenuTimer.current) {
      clearTimeout(closeMenuTimer.current)
      closeMenuTimer.current = null
    }
    setHovered(id)
    setSearchOpen(false)
  }

  const scheduleCloseMenu = (event) => {
    if (event?.pointerType === 'touch') return
    if (closeMenuTimer.current) clearTimeout(closeMenuTimer.current)
    closeMenuTimer.current = setTimeout(() => {
      setHovered(null)
      closeMenuTimer.current = null
    }, 200)
  }

  const closeMenu = () => {
    if (closeMenuTimer.current) {
      clearTimeout(closeMenuTimer.current)
      closeMenuTimer.current = null
    }
    setHovered(null)
  }

  const getCategoryIcon = (nombre) => {
    const lowerName = nombre.toLowerCase()
    const props = { strokeWidth: 1.5, className: 'mr-3 h-4 w-4 text-gold' }
    if (lowerName.includes('calzado') || lowerName.includes('zapato')) return <Footprints {...props} />
    if (lowerName.includes('accesorio')) return <Gem {...props} />
    if (lowerName.includes('hogar') || lowerName.includes('casa')) return <House {...props} />
    return <ShoppingBag {...props} />
  }

  return (
    <header className={`fixed left-0 top-0 z-[9999] w-full transition-all duration-300 ease-out ${scrolled ? 'shadow-[0_1px_0_rgba(17,17,17,0.06)]' : ''}`}>
      <div className="flex h-8 items-center justify-center bg-ink px-4 text-center">
        <p className="text-[10px] font-medium uppercase tracking-wider text-white sm:hidden">
          Envíos a todo el país
          <span className="mx-1.5 text-gold">·</span>
          Pedidos por WhatsApp
        </p>
        <p className="hidden truncate text-[11px] font-medium uppercase tracking-[0.22em] text-white sm:block">
          Nueva colección disponible
          <span className="mx-3 text-gold">·</span>
          <span className="text-gold">Pedidos por WhatsApp</span>
          <span className="mx-3 text-gold">·</span>
          Envíos a todo el país
        </p>
      </div>

      <nav className={`border-b border-black/[0.06] transition-all duration-300 ease-out ${scrolled ? 'bg-white/80 backdrop-blur-md' : 'bg-white'}`}>
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-4 sm:h-[72px] sm:px-6 lg:px-10 xl:px-12 2xl:max-w-[1600px]">
          <a href="/" onClick={() => { window.location.href = '/' }} className="flex min-w-0 items-center gap-2.5">
            <img src={logo} alt="CalzaOro" className="h-10 w-10 object-contain sm:h-12 sm:w-12" />
            <span className="font-serif text-2xl font-medium tracking-[0.12em] text-ink sm:text-[1.65rem]">
              CalzaOro
            </span>
          </a>

          <ul className="hidden h-full items-stretch gap-1 lg:flex">
            {mainCategories.map(cat => (
              <li
                key={cat._id}
                className="flex items-center"
                onMouseEnter={() => {
                  ignoreMenuClick.current = true
                  openMenu(cat._id)
                  setTimeout(() => { ignoreMenuClick.current = false }, 0)
                }}
                onPointerLeave={scheduleCloseMenu}
              >
                <button
                  className={`bg-transparent px-3 py-2 text-[11px] font-medium uppercase tracking-[0.18em] transition-all duration-300 ease-out ${
                    hovered === cat._id ? 'text-gold' : 'text-ink hover:text-gold'
                  }`}
                  onClick={() => {
                    if (ignoreMenuClick.current) return
                    if (closeMenuTimer.current) {
                      clearTimeout(closeMenuTimer.current)
                      closeMenuTimer.current = null
                    }
                    setSearchOpen(false)
                    setHovered(prev => prev === cat._id ? null : cat._id)
                  }}
                  type="button"
                  aria-expanded={hovered === cat._id}
                >
                  {cat.nombre}
                </button>

                {hovered === cat._id && !searchOpen && (
                  <div
                    className="absolute left-0 top-full w-full border-t border-black/[0.06] bg-white shadow-[0_24px_40px_rgba(17,17,17,0.06)]"
                    onMouseEnter={() => openMenu(cat._id)}
                    onPointerLeave={(event) => {
                      const next = event.relatedTarget
                      if (next instanceof Node && event.currentTarget.parentElement?.contains(next)) return
                      scheduleCloseMenu(event)
                    }}
                  >
                    <div className="mx-auto flex w-full max-w-[1440px] gap-12 px-4 py-10 sm:px-6 lg:px-10 xl:px-12 2xl:max-w-[1600px]">
                      <div className="hidden w-52 shrink-0 border-r border-black/[0.06] pr-10 md:block">
                        <p className="font-serif text-3xl text-ink">{cat.nombre}</p>
                        <p className="mt-3 text-xs font-light leading-relaxed text-warm-gray">
                          Explora las líneas de esta colección.
                        </p>
                        <button
                          type="button"
                          className="mt-6 bg-transparent text-[11px] font-medium uppercase tracking-[0.18em] text-gold"
                          onClick={() => { onCategoryNav(cat); closeMenu() }}
                        >
                          Ver todo
                        </button>
                      </div>

                      {cat.subcategories && cat.subcategories.length > 0 && (
                        <div
                          className="grid flex-1 gap-8"
                          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}
                        >
                          {cat.subcategories.map(sub => (
                            <div key={sub._id}>
                              {sub.subcategories && sub.subcategories.length > 0 ? (
                                <>
                                  <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.16em] text-ink">
                                    {sub.nombre}
                                  </p>
                                  <ul className="space-y-2">
                                    {sub.subcategories.map(ssub => (
                                      <li key={ssub._id}>
                                        <button
                                          className="bg-transparent p-0 text-left text-sm font-light text-warm-gray transition-all duration-300 ease-out hover:text-ink"
                                          onClick={() => {
                                            onCategoryNav(cat, sub, ssub)
                                            closeMenu()
                                          }}
                                          type="button"
                                        >
                                          {ssub.nombre}
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                </>
                              ) : (
                                <button
                                  className="bg-transparent p-0 text-left text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition-colors duration-300 hover:text-gold"
                                  onClick={() => {
                                    onCategoryNav(cat, sub)
                                    closeMenu()
                                  }}
                                  type="button"
                                >
                                  {sub.nombre}
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </li>
            ))}
            <li className="flex items-center">
              <Link
                to="/productos"
                className={`bg-transparent px-3 py-2 text-[11px] font-medium uppercase tracking-[0.18em] transition-colors duration-300 ${todosActivo ? 'font-semibold text-[#9A742E]' : 'text-ink hover:text-[#9A742E]'}`}
                onClick={() => setHovered(null)}
              >
                Todos
              </Link>
            </li>
            <li className="flex items-center">
              <Link
                to="/productos?oferta=true"
                className={`bg-transparent px-3 py-2 text-[11px] font-medium uppercase tracking-[0.18em] transition-colors duration-300 ${ofertasActivas ? 'font-semibold text-[#9A742E]' : 'text-ink hover:text-[#9A742E]'}`}
                onClick={() => setHovered(null)}
              >
                Ofertas
              </Link>
            </li>
          </ul>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              className="bg-transparent p-2 text-ink transition-colors duration-300 ease-out hover:text-gold"
              onClick={() => {
                closeMenu()
                setSearchOpen(v => !v)
              }}
              aria-label="Buscar"
            >
              <Search {...iconProps} />
            </button>
            <button
              type="button"
              className="relative bg-transparent p-2 text-ink transition-colors duration-300 ease-out hover:text-gold"
              onClick={() => setShowFavorites(true)}
              aria-label="Favoritos"
            >
              <Heart {...iconProps} />
              {favorites.length > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center bg-ink px-1 text-[9px] leading-none text-white">
                  {favorites.length}
                </span>
              )}
            </button>
            <button
              type="button"
              className="relative bg-transparent p-2 text-ink transition-colors duration-300 ease-out hover:text-gold"
              onClick={() => setShowCart(true)}
              aria-label="Carrito"
            >
              <ShoppingBag {...iconProps} />
              {cart.length > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center bg-gold px-1 text-[9px] leading-none text-ink">
                  {cart.length}
                </span>
              )}
            </button>
            <button
              type="button"
              className="hidden bg-transparent p-2 text-ink transition-colors duration-300 ease-out hover:text-gold sm:inline-flex"
              onClick={abrirAdmin}
              aria-label={tokenVigente() ? 'Ir al panel' : 'Iniciar sesión'}
            >
              <User {...iconProps} />
            </button>
            <button
              type="button"
              className="bg-transparent p-2 text-ink lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Abrir menú"
            >
              <Menu strokeWidth={1.5} className="h-5 w-5" />
            </button>
          </div>
        </div>
      </nav>

      {searchOpen && (
        <div className="absolute left-0 right-0 top-full border-b border-black/[0.06] bg-white/95 backdrop-blur-md">
          <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
            <div className="flex items-center gap-3 border-b border-ink/20 pb-2">
              <Search strokeWidth={1.5} className="h-4 w-4 text-warm-gray" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Buscar productos"
                className="w-full bg-transparent text-base font-light tracking-wide text-ink outline-none placeholder:text-neutral-400 md:text-sm"
                value={search}
                onChange={handleSearchChange}
                onFocus={() => search && setShowSearchResults(true)}
              />
              <button type="button" className="bg-transparent p-1 text-ink" onClick={closeSearch} aria-label="Cerrar búsqueda">
                <X strokeWidth={1.5} className="h-4 w-4" />
              </button>
            </div>
            {showSearchResults && searchResults.length > 0 && (
              <ul className="mt-3 max-h-72 overflow-y-auto">
                {searchResults.map(product => (
                  <li key={product._id}>
                    <button
                      type="button"
                      className="group flex w-full items-center gap-4 bg-transparent px-1 py-3 text-left transition-colors duration-300 hover:bg-cream"
                      onMouseDown={() => handleSearchSelect(product)}
                    >
                      <span className="isolate flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden bg-[#F6F6F6] transition-colors duration-300 group-hover:bg-[#EFEFEF]">
                        <img src={product.imagen} alt="" className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105" />
                      </span>
                      <span className="min-w-0">
                        {etiquetaCategoria(product, mapaCategorias) && (
                          <span className="block truncate text-[10px] font-medium uppercase tracking-wider text-neutral-400">
                            {etiquetaCategoria(product, mapaCategorias)}
                          </span>
                        )}
                        <span className="block truncate text-sm font-light text-ink">{product.nombre}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {showSearchResults && searchResults.length === 0 && (
              <p className="px-1 py-6 text-center text-sm font-light text-warm-gray">No se encontraron productos.</p>
            )}
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[10000] flex flex-col bg-white lg:hidden">
          <div className="flex h-16 items-center justify-between border-b border-black/[0.06] px-4">
            <span className="font-serif text-2xl tracking-[0.12em]">CalzaOro</span>
            <button type="button" className="bg-transparent p-2" onClick={closeMobile} aria-label="Cerrar menú">
              <X strokeWidth={1.5} className="h-5 w-5" />
            </button>
          </div>
          <div className="border-b border-black/[0.06] px-4 py-4">
            <div className="flex items-center gap-3 border-b border-ink/15 pb-2">
              <Search strokeWidth={1.5} className="h-4 w-4 text-warm-gray" />
              <input
                type="text"
                placeholder="Buscar productos"
                className="w-full bg-transparent text-base outline-none placeholder:text-neutral-400 md:text-sm"
                value={search}
                onChange={handleSearchChange}
                onFocus={() => search && setShowSearchResults(true)}
                onBlur={() => setTimeout(() => setShowSearchResults(false), 150)}
              />
            </div>
            {showSearchResults && searchResults.length > 0 && (
              <ul className="mt-2 max-h-48 overflow-y-auto">
                {searchResults.map(product => (
                  <li key={product._id}>
                    <button
                      type="button"
                      className="group flex w-full items-center gap-3 bg-transparent py-2 text-left text-sm"
                      onMouseDown={() => handleSearchSelect(product)}
                    >
                      <span className="isolate flex h-10 w-8 shrink-0 items-center justify-center overflow-hidden bg-[#F6F6F6] transition-colors duration-300 group-hover:bg-[#EFEFEF]">
                        <img src={product.imagen} alt="" className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105" />
                      </span>
                      <span className="min-w-0">
                        {etiquetaCategoria(product, mapaCategorias) && (
                          <span className="block truncate text-[10px] font-medium uppercase tracking-wider text-neutral-400">
                            {etiquetaCategoria(product, mapaCategorias)}
                          </span>
                        )}
                        <span className="block truncate text-sm">{product.nombre}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6">
            {mobileMenuLevel === 'main' && (
              <ul className="flex flex-col">
                {mainCategories.map(cat => (
                  <li key={cat._id} className="border-b border-black/[0.06]">
                    <button
                      type="button"
                      className="flex w-full items-center justify-between bg-transparent py-4 text-left text-[13px] font-medium uppercase tracking-[0.16em]"
                      onClick={() => handleMobileCatClick(cat)}
                    >
                      <span className="flex items-center">{getCategoryIcon(cat.nombre)}{cat.nombre}</span>
                      <ChevronRight strokeWidth={1.5} className="h-4 w-4" />
                    </button>
                  </li>
                ))}
                <li className="border-b border-black/[0.06]">
                  <Link
                    to="/productos"
                    className={`block py-4 text-[13px] font-medium uppercase tracking-[0.16em] ${todosActivo ? 'font-semibold text-[#9A742E]' : ''}`}
                    onClick={closeMobile}
                  >
                    Todos
                  </Link>
                </li>
                <li className="border-b border-black/[0.06]">
                  <Link
                    to="/productos?oferta=true"
                    className={`block py-4 text-[13px] font-medium uppercase tracking-[0.16em] ${ofertasActivas ? 'font-semibold text-[#9A742E]' : ''}`}
                    onClick={closeMobile}
                  >
                    Ofertas
                  </Link>
                </li>
              </ul>
            )}

            {mobileMenuLevel === 'cat' && mobileSelectedCat && (
              <div>
                <button
                  type="button"
                  className="mb-4 flex items-center gap-2 bg-transparent text-[11px] uppercase tracking-[0.16em] text-gold"
                  onClick={() => { setMobileMenuLevel('main'); setMobileSelectedCat(null) }}
                >
                  <ChevronLeft strokeWidth={1.5} className="h-4 w-4" /> {mobileSelectedCat.nombre}
                </button>
                <ul>
                  {mobileSelectedCat.subcategories?.map(sub => (
                    <li key={sub._id} className="border-b border-black/[0.06]">
                      {sub.subcategories && sub.subcategories.length > 0 ? (
                        <button
                          type="button"
                          className="flex w-full items-center justify-between bg-transparent py-4 text-left text-sm"
                          onClick={() => handleMobileSubClick(sub)}
                        >
                          {sub.nombre}
                          <ChevronRight strokeWidth={1.5} className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="w-full bg-transparent py-4 text-left text-sm"
                          onClick={() => {
                            closeMobile()
                            onCategoryNav(mobileSelectedCat, sub)
                          }}
                        >
                          {sub.nombre}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {mobileMenuLevel === 'sub' && mobileSelectedSub && (
              <div>
                <button
                  type="button"
                  className="mb-4 flex items-center gap-2 bg-transparent text-[11px] uppercase tracking-[0.16em] text-gold"
                  onClick={handleMobileBack}
                >
                  <ChevronLeft strokeWidth={1.5} className="h-4 w-4" /> {mobileSelectedSub.nombre}
                </button>
                <ul>
                  {mobileSelectedSub.subcategories?.map(ssub => (
                    <li key={ssub._id} className="border-b border-black/[0.06]">
                      <button
                        type="button"
                        className="w-full bg-transparent py-4 text-left text-sm"
                        onClick={() => {
                          closeMobile()
                          onCategoryNav(mobileSelectedCat, mobileSelectedSub, ssub)
                        }}
                      >
                        {ssub.nombre}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-8 border-t border-black/[0.06] py-5">
            <button type="button" className="relative bg-transparent text-ink" onClick={() => { closeMobile(); setShowCart(true) }} aria-label="Carrito">
              <ShoppingBag strokeWidth={1.5} className="h-5 w-5" />
              {cart.length > 0 && <span className="absolute -right-2 -top-2 bg-gold px-1 text-[9px] text-ink">{cart.length}</span>}
            </button>
            <button type="button" className="relative bg-transparent text-ink" onClick={() => { closeMobile(); setShowFavorites(true) }} aria-label="Favoritos">
              <Heart strokeWidth={1.5} className="h-5 w-5" />
              {favorites.length > 0 && <span className="absolute -right-2 -top-2 bg-ink px-1 text-[9px] text-white">{favorites.length}</span>}
            </button>
            <button type="button" className="bg-transparent text-ink" onClick={() => { closeMobile(); abrirAdmin() }} aria-label={tokenVigente() ? 'Ir al panel' : 'Iniciar sesión'}>
              <User strokeWidth={1.5} className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {showCart && (
        <div className="fixed inset-0 z-[10001]" role="dialog" aria-modal="true" aria-label="Tu carrito">
          <div
            className={`absolute inset-0 bg-black/50 backdrop-blur-sm ${cartClosing ? 'animate-fade-out' : 'animate-fade-in'}`}
            onClick={requestCloseCart}
          />
          <aside className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white ${cartClosing ? 'animate-drawer-out' : 'animate-drawer-in'}`}>
            <header className="flex items-center justify-between border-b border-neutral-200 px-6 py-5">
              <h3 className="font-serif text-3xl font-medium text-ink">
                Tu carrito
                <span className="ml-2 font-sans text-sm font-normal text-neutral-500">({cart.length})</span>
              </h3>
              <button type="button" className="bg-transparent p-1 text-ink transition-colors duration-300 hover:text-gold" onClick={requestCloseCart} aria-label="Cerrar">
                <X strokeWidth={1.5} className="h-5 w-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-6">
              {cart.length === 0 ? (
                <p className="py-16 text-center text-sm font-light text-neutral-500">Tu carrito está vacío.</p>
              ) : (
                <ul className="divide-y divide-neutral-200">
                  {cart.map(item => {
                    const onSale = item.precioOferta && item.precioOferta < item.precioNormal
                    const price = onSale ? item.precioOferta : item.precioNormal
                    const detail = [
                      item.referencia ? `Ref: ${item.referencia}` : null,
                      item.variante?.color || null,
                      item.variante?.talla ? `Talla ${item.variante.talla}` : null,
                    ].filter(Boolean).join(' · ')
                    return (
                      <li key={item._id + (item.variante ? `-${item.variante.color}-${item.variante.talla}` : '')} className="group flex gap-4 py-5">
                        <span className="isolate h-24 w-20 shrink-0 overflow-hidden bg-[#F6F6F6] transition-colors duration-300 group-hover:bg-[#EFEFEF]">
                          <img src={item.imagen} alt={item.nombre} className="h-full w-full object-contain mix-blend-multiply p-1 transition-transform duration-300 group-hover:scale-105" />
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <p className="text-sm font-semibold text-ink">{item.nombre}</p>
                          {detail && <p className="mt-1 text-xs text-neutral-500">{detail}</p>}
                          <div className="mt-2 flex items-baseline gap-2">
                            <span className="text-sm font-semibold text-ink">${price?.toLocaleString('es-CO')}</span>
                            {onSale && (
                              <span className="text-xs text-neutral-500 line-through">${item.precioNormal?.toLocaleString('es-CO')}</span>
                            )}
                          </div>
                          <button
                            type="button"
                            className="mt-3 inline-flex w-fit items-center gap-1.5 bg-transparent p-0 text-xs text-neutral-500 transition-colors duration-300 hover:text-red-700"
                            onClick={() => item.variante ? removeFromCart(item._id, item.variante) : removeFromCart(item._id)}
                          >
                            <Trash2 strokeWidth={1.5} className="h-3.5 w-3.5" />
                            Eliminar
                          </button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            {cart.length > 0 && (
              <footer className="border-t border-neutral-200 px-6 py-5">
                <div className="flex items-center justify-between text-sm text-neutral-500">
                  <span>Subtotal</span>
                  <span>${cartTotal.toLocaleString('es-CO')}</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-ink">Total</span>
                  <span className="font-serif text-3xl text-ink">${cartTotal.toLocaleString('es-CO')}</span>
                </div>
                <button
                  type="button"
                  onClick={handleWhatsAppClick}
                  className="mt-5 flex w-full items-center justify-center gap-2 bg-ink py-4 text-[11px] font-medium uppercase tracking-[0.16em] text-white transition-all duration-300 ease-out hover:bg-gold hover:text-ink"
                >
                  <FaWhatsapp className="text-base" />
                  Finalizar pedido por WhatsApp
                </button>
                <button
                  type="button"
                  className="mt-3 w-full bg-transparent py-2 text-xs text-neutral-500 transition-colors duration-300 hover:text-red-700"
                  onClick={clearCart}
                >
                  Vaciar carrito
                </button>
              </footer>
            )}
          </aside>
        </div>
      )}

      {showFavorites && (
        <div className="fixed inset-0 z-[10001] flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setShowFavorites(false)}>
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto bg-white p-6 animate-fade-in-up sm:p-8" onClick={e => e.stopPropagation()}>
            <button type="button" className="absolute right-4 top-4 bg-transparent p-1" onClick={() => setShowFavorites(false)} aria-label="Cerrar">
              <X strokeWidth={1.5} className="h-5 w-5" />
            </button>
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Guardados</p>
            <h3 className="mt-1 font-serif text-3xl font-medium text-ink">Favoritos</h3>
            {favorites.length === 0 ? (
              <p className="py-10 text-center text-sm font-light text-warm-gray">No tienes productos favoritos.</p>
            ) : (
              <ul className="mt-6 max-h-80 divide-y divide-black/[0.06] overflow-y-auto">
                {favorites.map(item => (
                  <li key={item._id} className="group flex items-center gap-4 py-4">
                    <button
                      type="button"
                      className="flex min-w-0 flex-1 items-center gap-4 bg-transparent text-left"
                      onClick={() => {
                        setShowFavorites(false)
                        const id = item?._id || item?.id
                        if (id) navigate(`/producto/${id}`)
                      }}
                    >
                      <span className="isolate h-16 w-14 shrink-0 overflow-hidden bg-[#F6F6F6] transition-colors duration-300 group-hover:bg-[#EFEFEF]">
                        <img src={item.imagen} alt="" className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm text-ink">{item.nombre}</span>
                        {item.referencia && <span className="block text-xs text-warm-gray">Ref: {item.referencia}</span>}
                        <span className="mt-1 block text-sm">${item.precioNormal?.toLocaleString()}</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="bg-transparent p-1 text-warm-gray hover:text-ink"
                      onClick={() => toggleFavorite(item)}
                      title="Eliminar de favoritos"
                      aria-label="Eliminar de favoritos"
                    >
                      <X strokeWidth={1.5} className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {showLogin && (
        <div className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/40 px-4" onClick={() => setShowLogin(false)}>
          <form
            className="relative w-full max-w-sm bg-white p-8 animate-fade-in-up"
            onSubmit={handleLogin}
            onClick={e => e.stopPropagation()}
          >
            <button type="button" className="absolute right-4 top-4 bg-transparent p-1" onClick={() => setShowLogin(false)} aria-label="Cerrar">
              <X strokeWidth={1.5} className="h-5 w-5" />
            </button>
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Acceso</p>
            <h3 className="mt-1 font-serif text-3xl font-medium text-ink">Iniciar sesión</h3>
            <input
              type="input"
              placeholder="Correo"
              className="mt-8 w-full border-0 border-b border-black/15 bg-transparent py-2 text-base outline-none md:text-sm"
              value={loginData.email}
              onChange={e => setLoginData({ ...loginData, email: e.target.value.toLowerCase() })}
              required
            />
            <input
              type="password"
              placeholder="Contraseña"
              className="mt-4 w-full border-0 border-b border-black/15 bg-transparent py-2 text-base outline-none md:text-sm"
              value={loginData.password}
              onChange={e => setLoginData({ ...loginData, password: e.target.value })}
              required
            />
            {loginError && <div className="mt-3 text-sm text-red-600">{loginError}</div>}
            <button
              type="submit"
              className="mt-8 w-full bg-ink py-3.5 text-[11px] font-medium uppercase tracking-[0.18em] text-white transition-all duration-300 ease-out hover:bg-gold hover:text-ink"
              disabled={loadingLogin}
            >
              {loadingLogin ? 'Ingresando...' : 'Ingresar'}
            </button>
          </form>
        </div>
      )}
    </header>
  )
}

export default Navbar
