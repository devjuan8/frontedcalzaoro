import { useEffect, useRef, useState } from 'react'
import { Loader2, RotateCcw, RotateCw, Wand2 } from 'lucide-react'

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatName(file) {
  const type = (file?.type || '').split('/')[1] || 'imagen'
  return `${type.toUpperCase()} · ${formatBytes(file.size)}`
}

function withExtension(name, extension) {
  const base = (name || 'producto').replace(/\.[^.]+$/, '')
  return `${base}.${extension}`
}

const MAX_EDGE = 1200

function supportsWebp() {
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    return canvas.toDataURL('image/webp').startsWith('data:image/webp')
  } catch {
    return false
  }
}

function canvasToBlob(canvas, mime, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, mime, quality))
}

async function optimizeFile(file, { transparent }) {
  const img = await loadImage(file)
  const longest = Math.max(img.naturalWidth, img.naturalHeight)
  const scale = longest > MAX_EDGE ? MAX_EDGE / longest : 1
  const width = Math.max(1, Math.round(img.naturalWidth * scale))
  const height = Math.max(1, Math.round(img.naturalHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, width, height)

  let mime = 'image/webp'
  let extension = 'webp'
  let label = 'WebP'
  let blob = null
  if (supportsWebp()) {
    blob = await canvasToBlob(canvas, 'image/webp', 0.82)
    if (!blob || (blob.type && blob.type !== 'image/webp')) blob = null
  }
  if (!blob) {
    if (transparent) {
      mime = 'image/png'
      extension = 'png'
      label = 'PNG'
      blob = await canvasToBlob(canvas, 'image/png')
    } else {
      mime = 'image/jpeg'
      extension = 'jpg'
      label = 'JPEG'
      blob = await canvasToBlob(canvas, 'image/jpeg', 0.82)
    }
  }
  if (!blob) throw new Error('No se pudo optimizar la imagen')
  return {
    file: new File([blob], withExtension(file.name, extension), { type: mime }),
    width,
    height,
    label,
  }
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('No se pudo leer la imagen'))
    }
    img.src = url
  })
}

async function rotateFile(file, degrees) {
  const img = await loadImage(file)
  const swap = Math.abs(degrees) % 180 !== 0
  const canvas = document.createElement('canvas')
  canvas.width = swap ? img.naturalHeight : img.naturalWidth
  canvas.height = swap ? img.naturalWidth : img.naturalHeight
  const ctx = canvas.getContext('2d')
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate((degrees * Math.PI) / 180)
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('No se pudo rotar la imagen')
  return new File([blob], withExtension(file.name, 'png'), { type: 'image/png' })
}

function ProductImageEditor({ file, onFile, required = false, onBusyChange, currentSrc, hint }) {
  const [previewUrl, setPreviewUrl] = useState('')
  const [size, setSize] = useState(null)
  const [removedBg, setRemovedBg] = useState(false)
  const [edited, setEdited] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [rotating, setRotating] = useState(false)
  const [optimizing, setOptimizing] = useState(false)
  const [sourceBytes, setSourceBytes] = useState(0)
  const [outputLabel, setOutputLabel] = useState('')
  const [error, setError] = useState('')
  const originalRef = useRef(null)
  const previewRef = useRef('')
  const inputRef = useRef(null)

  const busy = removing || rotating || optimizing

  useEffect(() => {
    onBusyChange?.(busy)
  }, [busy, onBusyChange])

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    onBusyChange?.(false)
  }, [onBusyChange])

  useEffect(() => {
    if (file) return
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current)
      previewRef.current = ''
    }
    setPreviewUrl('')
    setSize(null)
    setRemovedBg(false)
    setEdited(false)
    setError('')
    setSourceBytes(0)
    setOutputLabel('')
    originalRef.current = null
    if (inputRef.current) inputRef.current.value = ''
  }, [file])

  const showFile = (nextFile, { backgroundRemoved, markEdited }) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    const url = URL.createObjectURL(nextFile)
    previewRef.current = url
    setPreviewUrl(url)
    setRemovedBg(backgroundRemoved)
    if (markEdited) setEdited(true)
    onFile(nextFile)
  }

  const applyOptimized = async (source, { backgroundRemoved, markEdited, transparent }) => {
    setOptimizing(true)
    try {
      const optimized = await optimizeFile(source, { transparent })
      setSize({ width: optimized.width, height: optimized.height })
      setOutputLabel(optimized.label)
      showFile(optimized.file, { backgroundRemoved, markEdited })
      if (!markEdited) setEdited(false)
    } finally {
      setOptimizing(false)
    }
  }

  const onPick = async (event) => {
    const picked = event.target.files?.[0]
    if (!picked) return
    setError('')
    originalRef.current = picked
    setSourceBytes(picked.size)
    setEdited(false)
    setRemovedBg(false)
    try {
      await applyOptimized(picked, {
        backgroundRemoved: false,
        markEdited: false,
        transparent: picked.type === 'image/png',
      })
    } catch {
      setError('No se pudo leer la imagen seleccionada.')
    }
  }

  const onRotate = async (degrees) => {
    if (!file || busy) return
    setRotating(true)
    setError('')
    try {
      const rotated = await rotateFile(file, degrees)
      await applyOptimized(rotated, {
        backgroundRemoved: removedBg,
        markEdited: true,
        transparent: removedBg || file.type === 'image/png',
      })
    } catch {
      setError('No se pudo rotar la imagen.')
    } finally {
      setRotating(false)
    }
  }

  const onRemoveBackground = async () => {
    if (!file || busy) return
    setRemoving(true)
    setError('')
    try {
      const { removeBackground } = await import('@imgly/background-removal')
      const blob = await removeBackground(file)
      const next = new File([blob], withExtension(originalRef.current?.name || file.name, 'png'), { type: 'image/png' })
      await applyOptimized(next, { backgroundRemoved: true, markEdited: true, transparent: true })
    } catch {
      setError('No se pudo quitar el fondo. Revisa la conexión e inténtalo de nuevo.')
    } finally {
      setRemoving(false)
    }
  }

  const onRestore = async () => {
    const original = originalRef.current
    if (!original || busy) return
    setError('')
    try {
      await applyOptimized(original, {
        backgroundRemoved: false,
        markEdited: false,
        transparent: original.type === 'image/png',
      })
    } catch {
      setError('No se pudo restaurar la imagen original.')
    }
  }

  const shown = previewUrl || currentSrc
  const vertical = size && size.height > size.width
  const actionBtn = 'inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50'

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        required={required && !file}
        disabled={busy}
        className="h-10 w-full rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none file:mr-3 file:rounded-md file:border-0 file:bg-neutral-100 file:px-2 file:py-1 file:text-base file:font-medium file:text-neutral-700 focus:ring-2 focus:ring-neutral-900/10 md:text-sm md:file:text-xs"
        onChange={onPick}
      />
      {hint && !file && <p className="text-sm text-neutral-500">{hint}</p>}

      {shown && (
        <div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[#F5F5F5]">
            <img src={shown} alt="Vista previa del producto" className="h-full w-full object-contain" />
            {file && (
              <span className={`absolute left-3 top-3 rounded-md px-2 py-1 text-[11px] font-medium ${removedBg ? 'bg-emerald-50 text-emerald-700' : 'bg-white/90 text-neutral-600'}`}>
                {removedBg ? `Sin fondo · ${outputLabel || 'WebP'}` : formatName(file)}
              </span>
            )}
            {(removing || optimizing) && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm font-medium text-neutral-700">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={1.75} />
                {removing ? 'Eliminando fondo...' : 'Optimizando imagen...'}
              </div>
            )}
          </div>

          {file && sourceBytes > 0 && (
            <p className="mt-2 text-xs text-neutral-500">
              {formatBytes(sourceBytes)} → {formatBytes(file.size)} ({outputLabel || 'WebP'})
            </p>
          )}

          {vertical && (
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Esta imagen está en formato vertical. Recomendamos rotarla a horizontal para que encaje mejor en el catálogo.
            </p>
          )}

          {file && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={actionBtn} onClick={() => onRotate(-90)} disabled={busy}>
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                Rotar 90° izquierda
              </button>
              <button type="button" className={actionBtn} onClick={() => onRotate(90)} disabled={busy}>
                <RotateCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                Rotar 90° derecha
              </button>
              <button type="button" className={actionBtn} onClick={onRemoveBackground} disabled={busy}>
                {removing ? <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} /> : <Wand2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                Quitar fondo
              </button>
              {edited && (
                <button type="button" className="inline-flex h-9 items-center rounded-lg px-3 text-xs font-medium text-neutral-500 transition hover:text-neutral-900 disabled:opacity-50" onClick={onRestore} disabled={busy}>
                  Restaurar original
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}

export default ProductImageEditor
