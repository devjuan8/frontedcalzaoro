import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Share2 } from 'lucide-react'
import { FaWhatsapp } from 'react-icons/fa'
import { useCart } from '../context/CartContext'
import { ProductCard, etiquetaCategoria } from '../components/CategoryLanding'

const WHATSAPP = '573022815927'
const RESPALDO = 'Envíos a todo el país · Sistema de separado disponible · Cambios fáciles'
const RANGOS = {
  dama: ['35', '36', '37', '38', '39', '40'],
  caballero: ['38', '39', '40', '41', '42', '43'],
  nino: ['22', '24', '26', '28', '30', '32', '34'],
}

function normalizar(valor) {
  return (valor || '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function cadenaCategoria(producto, categoriasMap) {
  const hoja = producto?.categoria
  if (!hoja?.nombre && !hoja?._id) return []
  const ruta = []
  const vistos = new Set()
  let actual = hoja
  let intentos = 0
  while (actual && intentos < 8) {
    const id = String(actual._id || actual)
    if (vistos.has(id)) break
    vistos.add(id)
    const nodo = categoriasMap?.[id] || actual
    if (nodo?.nombre) ruta.unshift({ _id: id, nombre: nodo.nombre })
    const padreId = nodo?.padre?._id || nodo?.padre
    if (!padreId || !categoriasMap?.[String(padreId)]) break
    actual = categoriasMap[String(padreId)]
    intentos += 1
  }
  return ruta
}

function publicoDe(nombres) {
  const texto = normalizar(nombres.join(' '))
  if (/(bolso|accesorio)/.test(texto)) return 'otro'
  if (/(nino|nina)/.test(texto)) return 'nino'
  if (texto.includes('caballero')) return 'caballero'
  if (texto.includes('dama')) return 'dama'
  if (texto.includes('calzado')) return 'dama'
  return 'otro'
}

function opcionesTalla(producto, categoriasMap) {
  const variantes = Array.isArray(producto?.variantes) ? producto.variantes : []
  const conTalla = variantes.filter((v) => v?.talla)
  const manejaStock = conTalla.some((v) => Number(v.stock) > 0)
  if (conTalla.length > 0) {
    const tallas = [...new Set(conTalla.map((v) => String(v.talla)))]
    return tallas.map((talla) => ({
      talla,
      agotada: manejaStock && conTalla.filter((v) => String(v.talla) === talla).every((v) => Number(v.stock) <= 0),
    }))
  }
  const publico = publicoDe(cadenaCategoria(producto, categoriasMap).map((nodo) => nodo.nombre))
  if (!RANGOS[publico]) return []
  return RANGOS[publico].map((talla) => ({ talla, agotada: false }))
}

function fotosDe(producto) {
  const lista = []
  if (Array.isArray(producto?.imagenes)) lista.push(...producto.imagenes)
  if (producto?.imagen) lista.push(producto.imagen)
  return [...new Set(lista.filter((src) => typeof src === 'string' && src))]
}

function ProductDetail({ productoId, productos, categoriasMap, onIrACategoria }) {
  const { addToCart } = useCart()
  const [remoto, setRemoto] = useState(null)
  const [estado, setEstado] = useState('cargando')
  const [fotoActiva, setFotoActiva] = useState(0)
  const [talla, setTalla] = useState('')
  const [aviso, setAviso] = useState('')
  const [copiado, setCopiado] = useState(false)
  const [agregado, setAgregado] = useState(false)
  const enLista = productos.find((item) => String(item._id) === String(productoId))
  const producto = enLista || remoto

  useEffect(() => {
    window.scrollTo(0, 0)
    setFotoActiva(0)
    setTalla('')
    setAviso('')
    setCopiado(false)
    setAgregado(false)
  }, [productoId])

  useEffect(() => {
    if (enLista) {
      setEstado('listo')
      return undefined
    }
    let vivo = true
    setEstado('cargando')
    setRemoto(null)
    fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/productos/${productoId}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        if (!vivo) return
        setRemoto(data)
        setEstado('listo')
      })
      .catch(() => {
        if (vivo) setEstado('error')
      })
    return () => { vivo = false }
  }, [productoId, enLista])

  useEffect(() => {
    document.title = producto?.nombre ? `${producto.nombre} | CalzaOro` : 'CalzaOro'
    return () => { document.title = 'CalzaOro' }
  }, [producto?.nombre])

  if (estado === 'cargando' && !producto) {
    return (
      <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14 xl:px-12 2xl:max-w-[1600px]">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="aspect-square animate-pulse rounded-xl bg-[#F5F5F5]" />
          <div className="space-y-4 pt-4">
            <div className="h-3 w-32 animate-pulse bg-[#F5F5F5]" />
            <div className="h-10 w-2/3 animate-pulse bg-[#F5F5F5]" />
            <div className="h-6 w-24 animate-pulse bg-[#F5F5F5]" />
          </div>
        </div>
      </div>
    )
  }

  if (!producto || estado === 'error') {
    return (
      <div className="mx-auto w-full max-w-[1440px] px-4 py-20 text-center sm:px-6">
        <h1 className="font-serif text-4xl text-[#111111]">No encontramos este producto</h1>
        <Link to="/productos" className="mt-6 inline-flex text-[11px] font-medium uppercase tracking-[0.18em] text-[#C5A059]">
          Ver el catálogo
        </Link>
      </div>
    )
  }

  const ruta = cadenaCategoria(producto, categoriasMap)
  const volverA = ruta[ruta.length - 1]
  const fotos = fotosDe(producto)
  const foto = fotos[fotoActiva] || fotos[0]
  const tallas = opcionesTalla(producto, categoriasMap)
  const onSale = Boolean(producto.precioOferta && producto.precioOferta < producto.precioNormal)
  const precio = onSale ? producto.precioOferta : producto.precioNormal
  const descuento = onSale
    ? (producto.descuento || Math.round((1 - precio / producto.precioNormal) * 100))
    : 0
  const descripcion = (producto.descripcion || '').trim() || RESPALDO
  const relacionados = productos
    .filter((item) => item.activa !== false && String(item._id) !== String(producto._id) && String(item.categoria?._id || item.categoria) === String(producto.categoria?._id || producto.categoria))
    .slice(0, 4)

  const exigirTalla = () => {
    if (tallas.length === 0) return true
    if (!talla) {
      setAviso('Elige una talla para continuar')
      return false
    }
    const opcion = tallas.find((item) => item.talla === talla)
    if (opcion?.agotada) {
      setAviso('Esa talla está agotada')
      return false
    }
    setAviso('')
    return true
  }

  const agregar = () => {
    if (!exigirTalla()) return
    addToCart(talla ? { ...producto, variante: { talla } } : producto)
    setAgregado(true)
  }

  const pedirWhatsApp = () => {
    if (!exigirTalla()) return
    const lineas = [
      'Hola CalzaOro, quiero este producto:',
      '',
      `*${producto.nombre}*`,
      `• Ref: ${producto.referencia || 'Sin referencia'}`,
    ]
    if (talla) lineas.push(`• Talla: ${talla}`)
    lineas.push(`• Precio: $${Number(precio || 0).toLocaleString('es-CO')}`)
    if (typeof foto === 'string' && /^https:\/\//i.test(foto)) lineas.push(`• Foto: ${foto}`)
    lineas.push(`• Link: ${window.location.href}`)
    const url = `https://api.whatsapp.com/send?phone=${WHATSAPP}&text=${encodeURIComponent(lineas.join('\n'))}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const compartir = async () => {
    const url = window.location.href
    const datos = { title: `${producto.nombre} | CalzaOro`, text: producto.nombre, url }
    if (navigator.share) {
      try {
        await navigator.share(datos)
        return
      } catch (error) {
        if (error?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 2000)
    } catch {
      setAviso('No se pudo copiar el enlace')
    }
  }

  return (
    <article className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12 xl:px-12 2xl:max-w-[1600px]">
      <button
        type="button"
        onClick={() => (volverA ? onIrACategoria?.(volverA._id) : window.history.back())}
        className="mb-6 bg-transparent text-xs uppercase tracking-wider text-neutral-600 transition-colors duration-300 ease-out hover:text-[#111111]"
      >
        ← Volver{volverA ? ` a ${volverA.nombre}` : ''}
      </button>
      <nav aria-label="Miga de pan" className="mb-8 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] uppercase tracking-[0.14em] text-neutral-400">
        <Link to="/" className="transition-colors duration-300 hover:text-[#111111]">Inicio</Link>
        {ruta.map((nodo) => (
          <span key={nodo._id} className="inline-flex items-center gap-2">
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onIrACategoria?.(nodo._id)}
              className="bg-transparent uppercase tracking-[0.14em] transition-colors duration-300 hover:text-[#111111]"
            >
              {nodo.nombre}
            </button>
          </span>
        ))}
        <span className="inline-flex items-center gap-2 text-[#111111]">
          <span aria-hidden="true">/</span>
          <span>{producto.nombre}</span>
        </span>
      </nav>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <div className="flex aspect-square items-center justify-center rounded-xl bg-[#F5F5F5] p-8">
            {foto ? (
              <img
                src={foto}
                alt={producto.nombre}
                className="h-full w-full object-contain mix-blend-multiply"
              />
            ) : null}
          </div>
          {fotos.length > 1 && (
            <div className="mt-4 flex gap-3">
              {fotos.map((src, indice) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setFotoActiva(indice)}
                  className={`h-16 w-16 overflow-hidden rounded-md border bg-[#F5F5F5] p-1 ${indice === fotoActiva ? 'border-[#111111]' : 'border-transparent'}`}
                  aria-label={`Foto ${indice + 1}`}
                >
                  <img src={src} alt="" className="h-full w-full object-contain mix-blend-multiply" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          {etiquetaCategoria(producto, categoriasMap) && (
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-neutral-400">
              {etiquetaCategoria(producto, categoriasMap)}
            </p>
          )}
          <h1 className="mt-3 font-serif text-2xl font-medium text-[#111111] sm:text-3xl">{producto.nombre}</h1>
          {producto.referencia && (
            <p className="mt-2 text-sm text-neutral-400">Ref: {producto.referencia}</p>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="text-xl font-semibold text-[#111111]">${Number(precio || 0).toLocaleString('es-CO')}</span>
            {onSale && (
              <>
                <span className="text-sm text-neutral-500 line-through">${Number(producto.precioNormal || 0).toLocaleString('es-CO')}</span>
                <span className="bg-[#C5A059] px-2 py-1 text-[11px] font-semibold text-[#111111]">-{descuento}%</span>
              </>
            )}
          </div>
          <p className="mt-6 max-w-md text-sm font-light leading-relaxed text-[#5C5C5C]">{descripcion}</p>

          {tallas.length > 0 && (
            <div className="mt-8">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#111111]">Talla</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {tallas.map((opcion) => (
                  <button
                    key={opcion.talla}
                    type="button"
                    disabled={opcion.agotada}
                    onClick={() => { setTalla(opcion.talla); setAviso('') }}
                    className={`min-h-[44px] min-w-[48px] rounded-md border px-3 text-sm transition-colors ${
                      opcion.agotada
                        ? 'cursor-not-allowed border-neutral-300 bg-white text-[#111111] opacity-40 line-through'
                        : talla === opcion.talla
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-neutral-300 bg-white text-[#111111] hover:border-[#111111]'
                    }`}
                  >
                    {opcion.talla}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3">
            <button
              type="button"
              onClick={agregar}
              className="min-h-[48px] w-full bg-[#111111] text-[11px] font-medium uppercase tracking-[0.18em] text-white transition-colors duration-300 hover:bg-[#C5A059] hover:text-[#111111]"
            >
              {agregado ? 'Añadido al carrito' : 'Añadir al carrito'}
            </button>
            <button
              type="button"
              onClick={pedirWhatsApp}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 border border-[#111111] text-[11px] font-medium uppercase tracking-[0.18em] text-[#111111] transition-colors duration-300 hover:border-[#C5A059] hover:text-[#C5A059]"
            >
              <FaWhatsapp className="text-base" />
              Pedir directo por WhatsApp
            </button>
            <button
              type="button"
              onClick={compartir}
              className="inline-flex items-center gap-2 self-start bg-transparent py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500 transition-colors duration-300 hover:text-[#111111]"
            >
              {copiado ? <Check className="h-3.5 w-3.5" strokeWidth={1.5} /> : <Share2 className="h-3.5 w-3.5" strokeWidth={1.5} />}
              {copiado ? 'Enlace copiado' : 'Compartir'}
            </button>
            {aviso && <p className="text-sm text-[#A68545]">{aviso}</p>}
          </div>
        </div>
      </div>

      {relacionados.length > 0 && (
        <section className="mt-16 border-t border-black/[0.06] pt-12">
          <h2 className="font-serif text-3xl font-medium text-[#111111] sm:text-4xl">También te puede interesar</h2>
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {relacionados.map((item) => (
              <ProductCard key={item._id} product={item} categoriasMap={categoriasMap} />
            ))}
          </div>
        </section>
      )}
    </article>
  )
}

export default ProductDetail
