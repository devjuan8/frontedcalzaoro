import React, { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Footer from './components/Footer'
import CategoryCard from './components/CategoryCard'
import CategoryLanding, { ProductCard } from './components/CategoryLanding'
import ValueStrip from './components/ValueStrip'
import Catalogo from './pages/Catalogo'
import HomeSections from './components/HomeSections'
import logo from './assets/logo.png'
function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const enCatalogo = location.pathname === '/productos'
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [categorias, setCategorias] = useState([])
  const [categoriaTree, setCategoriaTree] = useState({})
  const [mainCategories, setMainCategories] = useState([])
  const [productos, setProductos] = useState([])
  const [showInfoModal, setShowInfoModal] = useState(true)
  const [productoDetalle, setProductoDetalle] = useState(null)
  const [datosListos, setDatosListos] = useState(false)

  // Cargar datos de la API
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Cargar categorías
        const catRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias`)
        const categoriasData = await catRes.json()
        setCategorias(categoriasData)

        // Cargar productos
        const prodRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/productos`)
        const productosData = await prodRes.json()
        setProductos(productosData)
        setDatosListos(true)
      } catch (error) {
        console.error('Error cargando datos:', error)
        setDatosListos(true)
      }
    }

    fetchData()
  }, [])

  // Construir árbol de categorías y categorías principales cuando ambos arrays estén disponibles
  useEffect(() => {
    if (categorias.length > 0 && productos.length > 0) {
      // Construir árbol de categorías
      const tree = buildCategoryTree(categorias)
      setCategoriaTree(tree)

      // Construir categorías principales
      const mainCats = buildMainCategories(categorias, tree)
      setMainCategories(mainCats)
    }
  }, [categorias, productos])

  // Construir árbol de categorías
  const buildCategoryTree = (categorias) => {
    const tree = {}
    
    // Crear mapa de categorías
    categorias.forEach(cat => {
      tree[cat._id] = { ...cat, hijos: [] }
    })
    
    // Construir jerarquía
    categorias.forEach(cat => {
      if (cat.padre && tree[cat.padre]) {
        tree[cat.padre].hijos.push(tree[cat._id])
      }
    })
    
    return tree
  }

  // Construir categorías principales para mostrar en la página principal
  const buildMainCategories = (categorias, tree) => {
    console.log('🔍 buildMainCategories ejecutándose con:', {
      totalCategorias: categorias.length,
      totalProductos: productos.length,
      productosActivos: productos.filter(p => p.activa).length
    })
    
    const mainCats = []
    
    // Helper function to check if a category or its descendants have active products
    const hasActiveProducts = (categoryId) => {
      // Check if the category itself has active products
      if (productos.some(p => p.categoria?._id === categoryId && p.activa)) {
        return true;
      }
      // Check if any of its direct children have active products
      const categoryNode = tree[categoryId];
      if (categoryNode && categoryNode.hijos) {
        for (const hijo of categoryNode.hijos) {
          if (hijo.activa && hasActiveProducts(hijo._id)) { // Recursively check children
            return true;
          }
        }
      }
      return false;
    };
    
    // Encontrar categorías raíz (sin padre) y filtrar por activa y si tienen productos
    const rootCategories = categorias.filter(cat => !cat.padre && cat.activa && hasActiveProducts(cat._id));
    
    console.log('📊 Categorías raíz encontradas:', rootCategories.map(cat => ({
      nombre: cat.nombre,
      activa: cat.activa,
      tieneProductos: hasActiveProducts(cat._id)
    })))
    
    // Para cada categoría raíz, construir su estructura
    rootCategories.forEach(root => {
      const rootNode = tree[root._id];
      if (rootNode) {
        // Build subcategories, filtering them based on active products
        const subcategoriesWithProducts = rootNode.hijos
          .filter(hijo => hijo.activa && hasActiveProducts(hijo._id)) // Filter active children that have products
          .map(hijo => {
            // Build sub-subcategories, filtering them based on active products
            const subSubcategoriesWithProducts = hijo.hijos
              .filter(nieto => nieto.activa && hasActiveProducts(nieto._id)) // Filter active grandchildren that have products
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
        
        // Only include root categories that have active subcategories with products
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
    
    console.log('✅ Categorías principales finales:', mainCats.map(cat => ({
      nombre: cat.nombre,
      subcategorias: cat.subcategories.length
    })))
    
    return mainCats;
  }

  // Nuevo handler para navegación desde el Navbar
  const handleCategoryNav = (cat, sub, subsub) => {
    if (location.pathname !== '/') navigate('/')
    if (cat && sub && subsub) {
      // Para categorías con sub-subcategorías
      setSelectedCategory({
        ...cat,
        _initialSub: sub,
        _initialSubSub: subsub,
      })
    } else if (cat && sub) {
      // Para categorías con solo subcategorías
      setSelectedCategory({
        ...cat,
        _initialSub: sub,
      })
    } else {
      setSelectedCategory(cat)
    }
    // Scroll al main
    setTimeout(() => {
      document.getElementById('categorias')?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  const abrirProducto = (product) => {
    const catId = product?.categoria?._id || product?.categoria
    const chain = []
    const vistos = new Set()
    let actual = categorias.find(cat => String(cat._id) === String(catId))
    while (actual && !vistos.has(String(actual._id))) {
      vistos.add(String(actual._id))
      chain.unshift(actual)
      actual = actual.padre ? categorias.find(cat => String(cat._id) === String(actual.padre)) : null
    }
    const raiz = mainCategories.find(cat => String(cat._id) === String(chain[0]?._id))
    if (raiz) {
      const sub = chain[1]
        ? raiz.subcategories?.find(item => String(item._id) === String(chain[1]._id)) || { _id: chain[1]._id, nombre: chain[1].nombre, subcategories: [] }
        : null
      const subsub = chain[2] && sub
        ? (sub.subcategories || []).find(item => String(item._id) === String(chain[2]._id)) || { _id: chain[2]._id, nombre: chain[2].nombre }
        : null
      if (sub && subsub) handleCategoryNav(raiz, sub, subsub)
      else if (sub) handleCategoryNav(raiz, sub)
      else handleCategoryNav(raiz)
    }
    setShowInfoModal(false)
    setProductoDetalle(product)
  }

  const mapaCategorias = Object.fromEntries(categorias.map(cat => [cat._id, cat]))

  return (
    <div className="bg-white min-h-screen flex flex-col">
      {/* Modal informativo al ingresar */}
      {showInfoModal && !enCatalogo && (
        <div className="fixed inset-0 z-[10002] flex items-center justify-center bg-black/50 px-4 animate-fade-in-up">
          <div className="relative flex w-full max-w-sm flex-col items-center bg-white px-8 py-10">
            <button
              className="absolute right-3 top-3 bg-transparent p-2 text-xl text-ink transition-colors duration-300 hover:text-gold"
              onClick={() => setShowInfoModal(false)}
              aria-label="Cerrar"
              type="button"
            >
              ×
            </button>
            <img src={logo} alt="CalzaOro" className="mb-5 h-16 w-16 object-contain" />
            <p className="text-[11px] uppercase tracking-[0.28em] text-gold">CalzaOro</p>
            <h2 className="mt-2 text-center font-serif text-4xl font-medium text-ink">
              Cómo comprar
            </h2>
            <p className="mt-4 text-center text-sm font-light leading-relaxed text-warm-gray">
              Agrega los productos al carrito y envía tu pedido por WhatsApp. Si tienes dudas, escríbenos.
            </p>
            <button
              onClick={() => setShowInfoModal(false)}
              className="mt-8 bg-ink px-8 py-3 text-[11px] font-medium uppercase tracking-[0.2em] text-white transition-all duration-300 ease-out hover:bg-gold hover:text-ink"
              type="button"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
      <Navbar onCategoryNav={handleCategoryNav} onOpenProduct={abrirProducto} />
      {productoDetalle && (
        <ProductCard
          product={productoDetalle}
          categoriasMap={mapaCategorias}
          modalOnly
          onCloseDetail={() => setProductoDetalle(null)}
        />
      )}
      <main className="flex-1 pt-24 sm:pt-[104px]">
        {enCatalogo ? (
          <Catalogo
            productos={productos}
            categorias={categorias}
            categoriasMap={mapaCategorias}
            familias={mainCategories}
            cargando={!datosListos}
          />
        ) : (
        <>
        <Hero />
        <ValueStrip />
        <section id="categorias" className="scroll-mt-28 bg-white">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14 xl:px-12 2xl:max-w-[1600px]">
          {!selectedCategory ? (
            <>
              <div className="mb-12 md:mb-16">
                <p className="text-[11px] font-medium uppercase tracking-[0.32em] text-gold">Colección</p>
                <h2 className="mt-3 font-serif text-4xl font-medium text-ink md:text-6xl">
                  Categorías
                </h2>
                <p className="mt-4 max-w-md text-sm font-light leading-relaxed text-warm-gray">
                  Calzado, bolsos y accesorios organizados para que encuentres tu próximo esencial.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:gap-8 lg:grid-cols-3">
                {mainCategories.map(cat => {
                  const subIds = [cat._id]
                  cat.subcategories?.forEach(sub => {
                    subIds.push(sub._id)
                    sub.subcategories?.forEach(ssub => {
                      subIds.push(ssub._id)
                    })
                  })
                  const catProducts = productos.filter(p => p.categoria && subIds.includes(p.categoria._id) && p.imagen)
                  const images = catProducts.map(p => p.imagen)
                  return (
                    <div
                      key={cat._id}
                      className="cursor-pointer focus:outline-none bg-transparent shadow-none border-none p-0 group"
                      onClick={() => setSelectedCategory(cat)}
                      tabIndex={0}
                      role="button"
                      onKeyPress={e => { if (e.key === 'Enter') setSelectedCategory(cat) }}
                    >
                      <CategoryCard
                        name={cat.nombre}
                        subcategories={cat.subcategories}
                        description={`Explora nuestra colección de ${cat.nombre.toLowerCase()}`}
                        images={images}
                        cargando={!datosListos}
                      />
                    </div>
                  )
                })}
              </div>
              <div className="mt-12 flex justify-center">
                <Link
                  to="/productos"
                  className="relative inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#111111] transition-colors duration-300 hover:text-[#C5A059] after:absolute after:-bottom-1 after:left-0 after:h-px after:w-0 after:bg-[#C5A059] after:transition-all after:duration-300 hover:after:w-full"
                >
                  Ver todo el catálogo
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </Link>
              </div>
            </>
          ) : (
            <CategoryLanding
              category={selectedCategory}
              onBack={() => setSelectedCategory(null)}
              initialSub={selectedCategory._initialSub}
              initialSubSub={selectedCategory._initialSubSub}
            />
          )}
        </div>
        </section>
        {!selectedCategory && (
          <HomeSections
            productos={productos}
            categorias={categorias}
            mainCategories={mainCategories}
            categoriasMap={mapaCategorias}
            cargando={!datosListos}
            onAbrir={handleCategoryNav}
            onAbrirGrupo={(grupo) => {
              if (location.pathname !== '/') navigate('/')
              setSelectedCategory(grupo)
              setTimeout(() => {
                document.getElementById('categorias')?.scrollIntoView({ behavior: 'smooth' })
              }, 100)
            }}
          />
        )}
        </>
        )}
      </main>
      <Footer />
    </div>
  )
}

export default App
