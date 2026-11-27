import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import ProductImageEditor from "../components/ProductImageEditor";
import Swal from 'sweetalert2';
import {
  Package,
  Plus,
  Tags,
  ExternalLink,
  Menu,
  X,
  Search,
  Pencil,
  Trash2,
  ImageOff,
  CircleCheck,
  Percent,
  Check,
  ChevronDown,
} from 'lucide-react';

function AdminThumb({ src, nombre, referencia }) {
  const [preview, setPreview] = useState(null);
  const hideTimer = useRef(null);

  useEffect(() => () => clearTimeout(hideTimer.current), []);

  useEffect(() => {
    if (!preview) return undefined;
    const hide = () => setPreview(null);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [preview]);

  const showPreview = (event) => {
    clearTimeout(hideTimer.current);
    const rect = event.currentTarget.getBoundingClientRect();
    const width = 224;
    const height = 312;
    const gap = 12;
    let left = rect.right + gap;
    if (left + width > window.innerWidth - gap) left = Math.max(gap, rect.left - width - gap);
    let top = rect.top;
    if (top + height > window.innerHeight - gap) top = Math.max(gap, window.innerHeight - height - gap);
    setPreview({ top, left, visible: true });
  };

  const hidePreview = () => {
    setPreview((current) => (current ? { ...current, visible: false } : null));
    hideTimer.current = setTimeout(() => setPreview(null), 150);
  };

  return (
    <>
      <span
        className="isolate flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-200/80 bg-[#F5F5F5] p-1.5"
        onMouseEnter={showPreview}
        onMouseLeave={hidePreview}
      >
        <img src={src} alt="" className="h-full w-full object-contain mix-blend-multiply" />
      </span>
      {preview && (
        <div
          className={`pointer-events-none fixed z-50 w-56 rounded-xl border border-neutral-200 bg-white p-3 shadow-xl transition-opacity duration-150 ${preview.visible ? "opacity-100" : "opacity-0"}`}
          style={{ top: preview.top, left: preview.left }}
        >
          <div className="isolate flex h-56 w-full items-center justify-center rounded-lg bg-[#F5F5F5] p-3">
            <img src={src} alt="" className="h-full w-full object-contain mix-blend-multiply" />
          </div>
          {nombre && <p className="mt-2 truncate text-xs text-neutral-500">{nombre}</p>}
          {referencia && <p className="truncate text-xs text-neutral-500">{referencia}</p>}
        </div>
      )}
    </>
  );
}

function normalizeText(value) {
  return (value || "")
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function pageItems(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) items.push("…");
  for (let i = start; i <= end; i += 1) items.push(i);
  if (end < total - 1) items.push("…");
  items.push(total);
  return items;
}

function PaginationBar({ page, pageSize, total, onPage, onPageSize, noun }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);
  const items = pageItems(Math.min(page, totalPages), totalPages);
  const btn = "inline-flex h-8 items-center justify-center rounded-lg px-2.5 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent";

  return (
    <div className="flex flex-col gap-3 border-t border-neutral-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3 text-sm text-neutral-500">
        <p>
          Mostrando <span className="font-medium tabular-nums text-neutral-900">{start}–{end}</span> de <span className="font-medium tabular-nums text-neutral-900">{total}</span> {noun}
        </p>
        <select
          className="h-8 rounded-lg border border-neutral-200 bg-white px-2 text-base text-neutral-700 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
          value={pageSize}
          onChange={(e) => onPageSize(Number(e.target.value))}
          aria-label="Cantidad por página"
        >
          {[10, 20, 50].map(n => (
            <option key={n} value={n}>{n} por página</option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <button type="button" className={btn} onClick={() => onPage(page - 1)} disabled={page <= 1}>
          Anterior
        </button>
        {items.map((item, index) => (
          item === "…" ? (
            <span key={`ellipsis-${index}`} className="px-1 text-sm text-neutral-400">…</span>
          ) : (
            <button
              key={item}
              type="button"
              className={`${btn} min-w-8 tabular-nums ${item === page ? "bg-[#111111] text-white hover:bg-[#111111]" : ""}`}
              onClick={() => onPage(item)}
              aria-current={item === page ? "page" : undefined}
            >
              {item}
            </button>
          )
        ))}
        <button type="button" className={btn} onClick={() => onPage(page + 1)} disabled={page >= totalPages}>
          Siguiente
        </button>
      </div>
    </div>
  );
}

function CategoryCombobox({ value, onChange, options, required = false }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const selected = options.find(option => option._id === value);
  const selectedLabel = selected ? selected.path.join(" > ") : "";

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return options;
    return options.filter(option => normalizeText(option.path.join(" ")).includes(q));
  }, [options, query]);

  return (
    <div ref={rootRef} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" strokeWidth={1.75} />
        <input
          ref={inputRef}
          type="text"
          value={open ? query : selectedLabel}
          placeholder="Buscar categoría"
          className="h-10 w-full rounded-lg border border-neutral-200/80 bg-white pl-9 pr-9 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
          onFocus={() => {
            setOpen(true);
            setQuery("");
          }}
          onChange={(e) => {
            setOpen(true);
            setQuery(e.target.value);
          }}
          aria-expanded={open}
          aria-autocomplete="list"
          autoComplete="off"
        />
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" strokeWidth={1.75} />
      </div>
      {open && (
        <ul className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-neutral-200 bg-white p-1 shadow-sm">
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-neutral-500">No se encontraron categorías</li>
          ) : filtered.map(option => {
            const active = option._id === value;
            return (
              <li key={option._id}>
                <button
                  type="button"
                  className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm ${active ? "bg-[#C5A059]/10 text-neutral-900" : "text-neutral-700 hover:bg-neutral-50"}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(option._id);
                    setQuery("");
                    setOpen(false);
                  }}
                >
                  <span className="min-w-0 truncate">{option.path.join(" > ")}</span>
                  {active && <Check className="h-4 w-4 shrink-0 text-[#C5A059]" strokeWidth={1.75} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <input
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute h-0 w-0 opacity-0"
        value={value}
        required={required}
        onChange={() => {}}
        onInvalid={(event) => {
          event.preventDefault();
          setOpen(true);
          inputRef.current?.focus();
        }}
      />
    </div>
  );
}

function AdminDashboard() {
  const [categorias, setCategorias] = useState([]);
  const [productos, setProductos] = useState([]);
  const [catNombre, setCatNombre] = useState("");
  const [catPadre, setCatPadre] = useState("");
  const [prodData, setProdData] = useState({
    nombre: "",
    referencia: "",
    descripcion: "",
    precioNormal: "",
    precioOferta: "",
    descuento: "",
    esOferta: false,
    categoria: "",
    variantes: [{ color: "", talla: "", stock: 0 }],
  });
  const [prodImagen, setProdImagen] = useState(null);
  const [editProdImagen, setEditProdImagen] = useState(null);
  const [imageBusy, setImageBusy] = useState(false);
  const onImageBusy = useCallback((busy) => setImageBusy(busy), []);
  const [mensaje, setMensaje] = useState("");
  const [checking, setChecking] = useState(true);
  const [view, setView] = useState("productos"); // productos | crearProducto | crearCategoria | editarProducto
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editCatId, setEditCatId] = useState(null);
  const [editCatNombre, setEditCatNombre] = useState("");
  const [editandoProducto, setEditandoProducto] = useState(null);
  const [busquedaProducto, setBusquedaProducto] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");
  const [filtroOferta, setFiltroOferta] = useState("todos");
  const [paginaProducto, setPaginaProducto] = useState(1);
  const [porPaginaProducto, setPorPaginaProducto] = useState(20);
  const [paginaCategoria, setPaginaCategoria] = useState(1);
  const [porPaginaCategoria, setPorPaginaCategoria] = useState(20);
  const [totalFiltrados, setTotalFiltrados] = useState(0);
  const [resumenProductos, setResumenProductos] = useState({ total: 0, activos: 0, oferta: 0 });
  const [cargandoProductos, setCargandoProductos] = useState(false);
  const [categoriasTabla, setCategoriasTabla] = useState([]);
  const [totalCategorias, setTotalCategorias] = useState(0);
  const filtrosRef = useRef("");

  // Validar token
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/";
      return;
    }
    fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/auth/validate`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data.valid) window.location.href = "/";
        else setChecking(false);
      })
      .catch(() => window.location.href = "/");
  }, []);

  // Cargar el árbol completo de categorías (selectores y combobox)
  useEffect(() => {
    const cargarCategorias = async () => {
      try {
        const categoriasRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias`);
        const categoriasData = await categoriasRes.json();
        if (Array.isArray(categoriasData)) setCategorias(categoriasData);
      } catch (error) {
        console.error('Error cargando categorías:', error);
      }
    };
    cargarCategorias();
  }, [mensaje]);

  // Crear categoría
  const handleCrearCategoria = async (e) => {
    e.preventDefault();
    setMensaje("");
    const token = localStorage.getItem("token");
    const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ nombre: catNombre, padre: catPadre || null }),
    });
    if (res.ok) {
      setCatNombre("");
      setCatPadre("");
      setMensaje("Categoría creada");
      showSuccess("Categoría creada correctamente");
      // Recargar datos
      const categoriasRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias`);
      const categoriasData = await categoriasRes.json();
      if (Array.isArray(categoriasData)) setCategorias(categoriasData);
    } else {
      setMensaje("Error al crear categoría");
      showError("Error al crear categoría");
    }
  };

  // Crear producto (con archivo)
  const handleCrearProducto = async (e) => {
    e.preventDefault();
    setMensaje("");
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("nombre", prodData.nombre);
    formData.append("referencia", prodData.referencia);
    formData.append("descripcion", prodData.descripcion);
    formData.append("precioNormal", Number(prodData.precioNormal));
    formData.append("precioOferta", prodData.precioOferta ? Number(prodData.precioOferta) : "");
    formData.append("descuento", prodData.descuento ? Number(prodData.descuento) : "");
    formData.append("esOferta", prodData.esOferta);
    formData.append("categoria", prodData.categoria);
    formData.append("variantes", JSON.stringify(prodData.variantes));
    if (prodImagen) formData.append("imagen", prodImagen);

    const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/productos`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (res.ok) {
      setProdData({
        nombre: "",
        referencia: "",
        descripcion: "",
        precioNormal: "",
        precioOferta: "",
        descuento: "",
        esOferta: false,
        categoria: "",
        variantes: [{ color: "", talla: "", stock: 0 }],
      });
      setProdImagen(null);
      setMensaje("Producto creado");
      showSuccess("Producto creado correctamente");
      // Recargar datos
      const categoriasRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias`);
      const categoriasData = await categoriasRes.json();
      if (Array.isArray(categoriasData)) setCategorias(categoriasData);
    } else {
      setMensaje("Error al crear producto");
      showError("Error al crear producto");
    }
  };

  // Editar producto
  const handleEditarProducto = async (e) => {
    e.preventDefault();
    setMensaje("");
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("nombre", prodData.nombre);
    formData.append("referencia", prodData.referencia);
    formData.append("descripcion", prodData.descripcion);
    formData.append("precioNormal", Number(prodData.precioNormal));
    formData.append("precioOferta", prodData.precioOferta ? Number(prodData.precioOferta) : "");
    formData.append("descuento", prodData.descuento ? Number(prodData.descuento) : "");
    formData.append("esOferta", prodData.esOferta);
    formData.append("categoria", prodData.categoria);
    formData.append("variantes", JSON.stringify(prodData.variantes));
    if (editProdImagen) formData.append("imagen", editProdImagen);

    const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/productos/${editandoProducto._id}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (res.ok) {
      setProdData({
        nombre: "",
        referencia: "",
        descripcion: "",
        precioNormal: "",
        precioOferta: "",
        descuento: "",
        esOferta: false,
        categoria: "",
        variantes: [{ color: "", talla: "", stock: 0 }],
      });
      setEditProdImagen(null);
      setEditandoProducto(null);
      setView("productos");
      setMensaje("Producto actualizado");
      showSuccess("Producto actualizado correctamente");
      // Recargar datos
      const categoriasRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias`);
      const categoriasData = await categoriasRes.json();
      if (Array.isArray(categoriasData)) setCategorias(categoriasData);
    } else {
      setMensaje("Error al actualizar producto");
      showError("Error al actualizar producto");
    }
  };

  // Eliminar producto
  const handleEliminarProducto = async (producto) => {
    const confirm = await Swal.fire({
      title: '¿Estás seguro?',
      text: `¿Quieres eliminar el producto "${producto.nombre}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (confirm.isConfirmed) {
      const token = localStorage.getItem("token");
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/productos/${producto._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        showSuccess("Producto eliminado correctamente");
        setMensaje("Producto eliminado");
        const categoriasRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias`);
        const categoriasData = await categoriasRes.json();
        if (Array.isArray(categoriasData)) setCategorias(categoriasData);
      } else {
        showError("Error al eliminar producto");
      }
    }
  };

  // Iniciar edición de producto
  const iniciarEdicion = (producto) => {
    setEditandoProducto(producto);
    setProdData({
      nombre: producto.nombre,
      referencia: producto.referencia,
      descripcion: producto.descripcion || "",
      precioNormal: producto.precioNormal?.toString() || "",
      precioOferta: producto.precioOferta?.toString() || "",
      descuento: producto.descuento?.toString() || "",
      esOferta: producto.esOferta || false,
      categoria: producto.categoria?._id || "",
      variantes: producto.variantes?.length > 0 ? producto.variantes : [{ color: "", talla: "", stock: 0 }],
    });
    setEditProdImagen(null);
    setView("editarProducto");
  };

  // Cancelar edición
  const cancelarEdicion = () => {
    setEditandoProducto(null);
    setProdData({
      nombre: "",
      referencia: "",
      descripcion: "",
      precioNormal: "",
      precioOferta: "",
      descuento: "",
      esOferta: false,
      categoria: "",
      variantes: [{ color: "", talla: "", stock: 0 }],
    });
    setEditProdImagen(null);
    setView("productos");
  };

  // Manejar variantes dinámicas
  const handleVarianteChange = (i, field, value) => {
    const nuevas = prodData.variantes.map((v, idx) =>
      idx === i ? { ...v, [field]: value } : v
    );
    setProdData({ ...prodData, variantes: nuevas });
  };

  const agregarVariante = () => {
    setProdData({
      ...prodData,
      variantes: [...prodData.variantes, { color: "", talla: "", stock: 0 }],
    });
  };

  const quitarVariante = (i) => {
    setProdData({
      ...prodData,
      variantes: prodData.variantes.filter((_, idx) => idx !== i),
    });
  };

  // Construir árbol de categorías y obtener hojas con su camino
  function getCategoryLeavesWithPath(categorias) {
    const map = {};
    categorias.forEach(cat => { map[cat._id] = { ...cat, hijos: [] }; });
    categorias.forEach(cat => {
      if (cat.padre && map[cat.padre]) map[cat.padre].hijos.push(map[cat._id]);
    });

    const leaves = [];
    function dfs(cat, path) {
      const newPath = [...path, cat.nombre];
      if (!cat.hijos || cat.hijos.length === 0) {
        leaves.push({ ...cat, path: newPath });
      } else {
        cat.hijos.forEach(hijo => dfs(hijo, newPath));
      }
    }
    categorias.filter(cat => !cat.padre).forEach(root => dfs(map[root._id], []));
    return leaves;
  }

  function getCategoryPaths(categorias) {
    const map = {};
    categorias.forEach(cat => { map[cat._id] = { ...cat, hijos: [] }; });
    categorias.forEach(cat => {
      if (cat.padre && map[cat.padre]) map[cat.padre].hijos.push(map[cat._id]);
    });

    const paths = [];
    function dfs(cat, path) {
      const newPath = [...path, cat.nombre];
      paths.push({ ...cat, path: newPath });
      cat.hijos.forEach(hijo => dfs(hijo, newPath));
    }
    categorias.filter(cat => !cat.padre).forEach(root => dfs(map[root._id], []));
    return paths;
  }

  const categoriaLeaves = useMemo(() => getCategoryLeavesWithPath(categorias), [categorias]);
  const categoriaPaths = useMemo(() => getCategoryPaths(categorias), [categorias]);

  // ALERTAS CON SWAL
  const showSuccess = (msg) => Swal.fire({ icon: 'success', title: msg, timer: 1500, showConfirmButton: false });
  const showError = (msg) => Swal.fire({ icon: 'error', title: msg, timer: 2000, showConfirmButton: false });

  // EDITAR CATEGORÍA
  const handleGuardarEdit = async (id, nuevoNombre) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ nombre: nuevoNombre }),
    });
    if (res.ok) {
      showSuccess("Categoría actualizada");
      setEditCatId(null);
      setEditCatNombre("");
      setMensaje("Categoría actualizada");
      // Recargar datos
      const categoriasRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias`);
      const categoriasData = await categoriasRes.json();
      if (Array.isArray(categoriasData)) setCategorias(categoriasData);
    } else {
      showError("Error al actualizar categoría");
    }
  };

  // BORRAR CATEGORÍA
  const handleBorrarCategoria = async (id) => {
    const token = localStorage.getItem("token");
    const confirm = await Swal.fire({
      title: '¿Estás seguro?',
      text: "¡No podrás revertir esto!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, borrar',
      cancelButtonText: 'Cancelar'
    });
    if (confirm.isConfirmed) {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        showSuccess("Categoría eliminada");
        setMensaje("Categoría eliminada");
        const categoriasRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias`);
        const categoriasData = await categoriasRes.json();
        if (Array.isArray(categoriasData)) setCategorias(categoriasData);
      } else {
        showError("Error al eliminar categoría");
      }
    }
  };

  // CAMBIAR ESTADO
  const handleToggleActiva = async (id, activa) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias/${id}/estado`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ activa }),
    });
    if (res.ok) {
      showSuccess("Estado actualizado");
      setMensaje("Estado actualizado");
      // Recargar datos
      const categoriasRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias`);
      const categoriasData = await categoriasRes.json();
      if (Array.isArray(categoriasData)) setCategorias(categoriasData);
    } else {
      showError("Error al cambiar estado");
    }
  };

  // Función para poner la primera letra en mayúscula
  function capitalizeFirst(str) {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  useEffect(() => {
    const filtros = [busquedaProducto, filtroCategoria, filtroEstado, filtroOferta, porPaginaProducto].join("|");
    const cambiaron = filtrosRef.current !== filtros;
    filtrosRef.current = filtros;
    if (cambiaron && paginaProducto !== 1) {
      setPaginaProducto(1);
      return undefined;
    }

    const controlador = new AbortController();
    const timer = setTimeout(async () => {
      setCargandoProductos(true);
      try {
        const params = new URLSearchParams({
          page: String(paginaProducto),
          limit: String(porPaginaProducto),
        });
        if (busquedaProducto.trim()) params.set("q", busquedaProducto.trim());
        if (filtroCategoria) params.set("categoria", filtroCategoria);
        if (filtroEstado !== "todos") params.set("estado", filtroEstado);
        if (filtroOferta !== "todos") params.set("oferta", filtroOferta);
        const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/productos?${params}`, { signal: controlador.signal });
        const data = await res.json();
        if (!Array.isArray(data.productos)) return;
        setProductos(data.productos);
        setTotalFiltrados(data.total || 0);
        if (data.resumen) setResumenProductos(data.resumen);
      } catch (error) {
        if (error.name !== "AbortError") console.error("Error cargando productos:", error);
      } finally {
        if (!controlador.signal.aborted) setCargandoProductos(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controlador.abort();
    };
  }, [busquedaProducto, filtroCategoria, filtroEstado, filtroOferta, porPaginaProducto, paginaProducto, mensaje]);

  useEffect(() => {
    const controlador = new AbortController();
    const cargar = async () => {
      try {
        const params = new URLSearchParams({
          page: String(paginaCategoria),
          limit: String(porPaginaCategoria),
        });
        const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/v1/categorias?${params}`, { signal: controlador.signal });
        const data = await res.json();
        if (!Array.isArray(data.categorias)) return;
        setCategoriasTabla(data.categorias);
        setTotalCategorias(data.total || 0);
      } catch (error) {
        if (error.name !== "AbortError") console.error("Error cargando la página de categorías:", error);
      }
    };
    cargar();
    return () => controlador.abort();
  }, [paginaCategoria, porPaginaCategoria, mensaje]);

  const filtrosActivos = Boolean(busquedaProducto) || Boolean(filtroCategoria) || filtroEstado !== "todos" || filtroOferta !== "todos";
  const limpiarFiltros = () => {
    setBusquedaProducto("");
    setFiltroCategoria("");
    setFiltroEstado("todos");
    setFiltroOferta("todos");
  };

  const selectClass = "h-10 w-full rounded-lg border border-neutral-200/80 bg-white px-3 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm";

  // Estadísticas
  const totalProductos = resumenProductos.total;
  const productosActivos = resumenProductos.activos;
  const productosOferta = resumenProductos.oferta;

  const navItems = [
    { id: "productos", label: "Productos", icon: Package },
    { id: "crearProducto", label: "Nuevo producto", icon: Plus },
    { id: "crearCategoria", label: "Categorías", icon: Tags },
  ];
  const viewTitle = {
    productos: "Productos",
    crearProducto: "Nuevo producto",
    editarProducto: "Editar producto",
    crearCategoria: "Categorías",
  }[view];
  const primaryBtn = "inline-flex h-10 items-center justify-center rounded-lg bg-[#111111] px-4 text-sm font-medium text-white transition hover:bg-[#C5A059] hover:text-[#111111]";

  if (checking) {
    return (
      <div className="admin-ui flex min-h-screen items-center justify-center bg-[#F9FAFB] text-sm text-neutral-500">
        Verificando acceso...
      </div>
    );
  }

  return (
    <div className="admin-ui min-h-screen bg-[#F9FAFB] text-[#111827] md:flex">
      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          aria-label="Cerrar menú"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-neutral-200 bg-white transition-transform duration-300 ease-out md:sticky md:top-0 md:h-screen md:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-16 items-center justify-between border-b border-neutral-200 px-5">
          <div>
            <p className="text-base font-semibold tracking-tight text-[#111827]">CalzaOro</p>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#C5A059]">Admin</p>
          </div>
          <button
            type="button"
            className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-50 md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Cerrar menú"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-3">
          {navItems.map(item => {
            const Icon = item.icon
            const active = view === item.id || (item.id === "productos" && view === "editarProducto")
            return (
              <button
                key={item.id}
                type="button"
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${active ? "bg-[#C5A059]/10 text-[#111827]" : "text-neutral-600 hover:bg-neutral-50"}`}
                onClick={() => { setView(item.id); setSidebarOpen(false); }}
              >
                <Icon className={`h-4 w-4 ${active ? "text-[#C5A059]" : "text-neutral-400"}`} strokeWidth={1.75} />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="border-t border-neutral-200 p-3">
          <a
            href="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50 hover:text-[#111827]"
          >
            Ver tienda
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
          </a>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-neutral-200 bg-white px-4 md:hidden">
          <button
            type="button"
            className="rounded-lg p-1.5 text-neutral-700"
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir menú"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </button>
          <span className="text-sm font-semibold">CalzaOro</span>
        </div>

      <main className="flex-1 p-4 md:p-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-neutral-400">Administración</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#111827]">{viewTitle}</h1>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3.5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
            >
              Ver tienda
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
            </a>
            {view === "productos" && (
              <button
                type="button"
                className={primaryBtn}
                onClick={() => setView("crearProducto")}
              >
                <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.75} />
                Nuevo producto
              </button>
            )}
          </div>
        </div>

        {mensaje && (
          <div className="mb-6 rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm text-neutral-700">
            {mensaje}
          </div>
        )}

        {/* Ver productos */}
        {view === "productos" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                { label: "Total productos", value: totalProductos, icon: Package, box: "bg-neutral-100 text-neutral-600" },
                { label: "Productos activos", value: productosActivos, icon: CircleCheck, box: "bg-emerald-50 text-emerald-600" },
                { label: "En oferta", value: productosOferta, icon: Percent, box: "bg-[#C5A059]/15 text-[#A68545]" },
              ].map(card => {
                const Icon = card.icon
                return (
                  <div key={card.label} className="rounded-xl border border-neutral-200/80 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between">
                      <p className="text-sm font-medium text-neutral-500">{card.label}</p>
                      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${card.box}`}>
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                    </div>
                    <p className="mt-2 text-3xl font-bold tabular-nums text-neutral-900">{card.value}</p>
                  </div>
                )
              })}
            </div>

            <div className="overflow-hidden rounded-xl border border-neutral-200/80 bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-neutral-200 p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" strokeWidth={1.75} />
                    <input
                      type="text"
                      placeholder="Buscar por nombre, referencia o descripción"
                      className="h-10 w-full rounded-lg border border-neutral-200/80 bg-[#F9FAFB] pl-9 pr-9 text-base text-neutral-900 outline-none transition focus:bg-white focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
                      value={busquedaProducto}
                      onChange={(e) => setBusquedaProducto(e.target.value)}
                      aria-label="Buscar productos"
                    />
                    {busquedaProducto && (
                      <button
                        type="button"
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
                        onClick={() => setBusquedaProducto("")}
                        aria-label="Limpiar búsqueda"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                  <label className="flex w-full flex-col gap-1 lg:w-56">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">Categoría</span>
                    <select className={selectClass} value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)} aria-label="Filtrar por categoría">
                      <option value="">Todas</option>
                      {categoriaLeaves.map((c) => (
                        <option key={c._id} value={c._id}>{c.path.join(" > ")}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex w-full flex-col gap-1 lg:w-40">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">Estado</span>
                    <select className={selectClass} value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} aria-label="Filtrar por estado">
                      <option value="todos">Todos</option>
                      <option value="activos">Activos</option>
                      <option value="inactivos">Inactivos</option>
                    </select>
                  </label>
                  <label className="flex w-full flex-col gap-1 lg:w-40">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">Oferta</span>
                    <select className={selectClass} value={filtroOferta} onChange={(e) => setFiltroOferta(e.target.value)} aria-label="Filtrar por oferta">
                      <option value="todos">Todos</option>
                      <option value="oferta">En oferta</option>
                      <option value="sin">Sin oferta</option>
                    </select>
                  </label>
                </div>
                {filtrosActivos && (
                  <button
                    type="button"
                    onClick={limpiarFiltros}
                    className="self-start text-sm font-medium text-neutral-500 transition hover:text-neutral-900"
                  >
                    Limpiar filtros
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                {cargandoProductos && productos.length === 0 ? (
                  <div className="px-6 py-16 text-center text-sm text-neutral-500">Cargando productos...</div>
                ) : productos.length === 0 ? (
                  <div className="px-6 py-16 text-center">
                    <p className="text-sm font-medium text-neutral-700">No se encontraron productos con estos filtros</p>
                    <p className="mt-1 text-sm text-neutral-500">Prueba con otro nombre, categoría o estado.</p>
                    {filtrosActivos && (
                      <button
                        type="button"
                        onClick={limpiarFiltros}
                        className="mt-4 inline-flex h-9 items-center rounded-lg border border-neutral-200 bg-white px-3 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
                      >
                        Limpiar filtros
                      </button>
                    )}
                  </div>
                ) : (
                  <table className="min-w-[760px] w-full">
                    <thead>
                      <tr className="border-y border-neutral-200 bg-neutral-50">
                        {["Producto", "Referencia", "Precio", "Categoría", "Estado", ""].map(label => (
                          <th key={label || "acciones"} className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-neutral-500 ${label === "Referencia" || label === "Categoría" || label === "Estado" ? "hidden md:table-cell" : ""} ${label === "" ? "text-right" : ""}`}>
                            {label === "" ? "Acciones" : label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {productos.map((p) => {
                        const onSale = Boolean(p.esOferta && p.precioOferta)
                        const current = onSale ? p.precioOferta : p.precioNormal
                        const discount = p.descuento || (onSale && p.precioNormal ? Math.round((1 - p.precioOferta / p.precioNormal) * 100) : 0)
                        return (
                          <tr key={p._id} className="transition-colors hover:bg-neutral-50/70">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                {p.imagen ? (
                                  <AdminThumb src={p.imagen} nombre={p.nombre} referencia={p.referencia} />
                                ) : (
                                  <span className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-neutral-200/80 bg-[#F5F5F5] text-neutral-400">
                                    <ImageOff className="h-4 w-4" strokeWidth={1.75} />
                                  </span>
                                )}
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-neutral-900">{p.nombre}</p>
                                  <p className="font-mono text-xs text-neutral-500 md:hidden">{p.referencia}</p>
                                </div>
                              </div>
                            </td>
                            <td className="hidden px-4 py-3 md:table-cell">
                              <span className="font-mono text-xs text-neutral-500">{p.referencia}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap items-baseline gap-2">
                                <span className="text-sm font-semibold tabular-nums text-neutral-900">${current?.toLocaleString('es-CO')}</span>
                                {onSale && (
                                  <span className="text-xs tabular-nums text-neutral-400 line-through">${p.precioNormal?.toLocaleString('es-CO')}</span>
                                )}
                                {onSale && discount > 0 && (
                                  <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">-{discount}%</span>
                                )}
                              </div>
                            </td>
                            <td className="hidden px-4 py-3 md:table-cell">
                              <span className="rounded-md bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-700">
                                {p.categoria?.nombre || "Sin categoría"}
                              </span>
                            </td>
                            <td className="hidden px-4 py-3 md:table-cell">
                              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${p.activa ? "border-emerald-200/60 bg-emerald-50 text-emerald-700" : "border-neutral-200 bg-neutral-100 text-neutral-600"}`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${p.activa ? "bg-emerald-500" : "bg-neutral-400"}`} />
                                {p.activa ? "Activa" : "Inactiva"}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex justify-end gap-1">
                                <button
                                  type="button"
                                  title="Editar"
                                  className="rounded-lg p-2 text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
                                  onClick={() => iniciarEdicion(p)}
                                  aria-label="Editar"
                                >
                                  <Pencil className="h-4 w-4" strokeWidth={1.75} />
                                </button>
                                <button
                                  type="button"
                                  title="Eliminar"
                                  className="rounded-lg p-2 text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                                  onClick={() => handleEliminarProducto(p)}
                                  aria-label="Eliminar"
                                >
                                  <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                )}
              </div>
              {totalFiltrados > 0 && (
                <PaginationBar
                  page={paginaProducto}
                  pageSize={porPaginaProducto}
                  total={totalFiltrados}
                  onPage={setPaginaProducto}
                  onPageSize={(cantidad) => {
                    setPorPaginaProducto(cantidad);
                    setPaginaProducto(1);
                  }}
                  noun="productos"
                />
              )}
            </div>
          </div>
        )}

        {/* Crear producto */}
        {view === "crearProducto" && (
          <div className="mx-auto max-w-2xl rounded-xl border border-neutral-200/80 bg-white p-5 shadow-sm md:p-6">
            <h2 className="mb-4 text-lg font-semibold tracking-tight text-neutral-900">Crear Producto</h2>
            <form onSubmit={handleCrearProducto} className="flex flex-col gap-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Nombre"
                  className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
                  value={prodData.nombre}
                  onChange={e => setProdData({ ...prodData, nombre: capitalizeFirst(e.target.value) })}
                  required
                />
                <input
                  type="text"
                  placeholder="Referencia (SKU)"
                  className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
                  value={prodData.referencia}
                  onChange={(e) => setProdData({ ...prodData, referencia: e.target.value })}
                  required
                />
              </div>
              
              <textarea
                placeholder="Descripción"
                className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
                value={prodData.descripcion}
                onChange={(e) => setProdData({ ...prodData, descripcion: e.target.value })}
                rows={3}
              />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Precio Normal"
                  className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
                  value={prodData.precioNormal}
                  onChange={e => setProdData({ ...prodData, precioNormal: e.target.value })}
                  required
                  min={0}
                />
                <input
                  type="number"
                  placeholder="Precio Oferta"
                  className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
                  value={prodData.precioOferta}
                  onChange={e => setProdData({ ...prodData, precioOferta: e.target.value })}
                  min={0}
                  disabled={!prodData.esOferta}
                />
              </div>
              
              <div className="flex flex-wrap gap-3 items-center">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="esOferta"
                    checked={prodData.esOferta}
                    onChange={e => {
                      const checked = e.target.checked;
                      let precioOferta = prodData.precioOferta;
                      let descuento = prodData.descuento;
                      if (checked && prodData.precioNormal && !prodData.precioOferta) {
                        if (prodData.descuento) {
                          precioOferta = (prodData.precioNormal * (1 - prodData.descuento / 100)).toFixed(0);
                        } else {
                          precioOferta = prodData.precioNormal;
                        }
                      }
                      setProdData({ ...prodData, esOferta: checked, precioOferta });
                    }}
                  />
                  <label htmlFor="esOferta" className="text-sm font-medium text-neutral-700">¿Es oferta?</label>
                </div>
                {prodData.esOferta && (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      placeholder="Descuento %"
                      className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm w-24"
                      value={prodData.descuento}
                      min={0}
                      max={90}
                      onChange={e => {
                        const descuento = e.target.value;
                        let precioOferta = prodData.precioNormal;
                        if (prodData.precioNormal && descuento) {
                          precioOferta = (prodData.precioNormal * (1 - descuento / 100)).toFixed(0);
                        }
                        setProdData({ ...prodData, descuento, precioOferta });
                      }}
                    />
                    <span className="text-black text-sm">%</span>
                  </div>
                )}
              </div>
              
              <CategoryCombobox
                value={prodData.categoria}
                onChange={(categoria) => setProdData({ ...prodData, categoria })}
                options={categoriaLeaves}
                required
              />
              
              <ProductImageEditor
                file={prodImagen}
                onFile={setProdImagen}
                required
                onBusyChange={onImageBusy}
              />
              
              <button
                type="submit"
                disabled={imageBusy}
                className="h-11 w-full rounded-lg bg-[#111111] text-sm font-medium text-white transition hover:bg-[#C5A059] hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Crear Producto
              </button>
            </form>
          </div>
        )}

        {/* Editar producto */}
        {view === "editarProducto" && editandoProducto && (
          <div className="mx-auto max-w-2xl rounded-xl border border-neutral-200/80 bg-white p-5 shadow-sm md:p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold tracking-tight text-neutral-900">Editar Producto</h2>
              <button
                onClick={cancelarEdicion}
                className="rounded-lg border border-neutral-200 px-3 py-2 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50"
              >
                Cancelar
              </button>
            </div>
            <form onSubmit={handleEditarProducto} className="flex flex-col gap-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Nombre"
                  className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
                  value={prodData.nombre}
                  onChange={e => setProdData({ ...prodData, nombre: capitalizeFirst(e.target.value) })}
                  required
                />
                <input
                  type="text"
                  placeholder="Referencia (SKU)"
                  className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
                  value={prodData.referencia}
                  onChange={(e) => setProdData({ ...prodData, referencia: e.target.value })}
                  required
                />
              </div>
              
              <textarea
                placeholder="Descripción"
                className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
                value={prodData.descripcion}
                onChange={(e) => setProdData({ ...prodData, descripcion: e.target.value })}
                rows={3}
              />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Precio Normal"
                  className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
                  value={prodData.precioNormal}
                  onChange={e => setProdData({ ...prodData, precioNormal: e.target.value })}
                  required
                  min={0}
                />
                <input
                  type="number"
                  placeholder="Precio Oferta"
                  className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
                  value={prodData.precioOferta}
                  onChange={e => setProdData({ ...prodData, precioOferta: e.target.value })}
                  min={0}
                  disabled={!prodData.esOferta}
                />
              </div>
              
              <div className="flex flex-wrap gap-3 items-center">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="editEsOferta"
                    checked={prodData.esOferta}
                    onChange={e => {
                      const checked = e.target.checked;
                      let precioOferta = prodData.precioOferta;
                      let descuento = prodData.descuento;
                      if (checked && prodData.precioNormal && !prodData.precioOferta) {
                        if (prodData.descuento) {
                          precioOferta = (prodData.precioNormal * (1 - prodData.descuento / 100)).toFixed(0);
                        } else {
                          precioOferta = prodData.precioNormal;
                        }
                      }
                      setProdData({ ...prodData, esOferta: checked, precioOferta });
                    }}
                  />
                  <label htmlFor="editEsOferta" className="text-sm font-medium text-neutral-700">¿Es oferta?</label>
                </div>
                {prodData.esOferta && (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      placeholder="Descuento %"
                      className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm w-24"
                      value={prodData.descuento}
                      min={0}
                      max={90}
                      onChange={e => {
                        const descuento = e.target.value;
                        let precioOferta = prodData.precioNormal;
                        if (prodData.precioNormal && descuento) {
                          precioOferta = (prodData.precioNormal * (1 - descuento / 100)).toFixed(0);
                        }
                        setProdData({ ...prodData, descuento, precioOferta });
                      }}
                    />
                    <span className="text-black text-sm">%</span>
                  </div>
                )}
              </div>
              
              <CategoryCombobox
                value={prodData.categoria}
                onChange={(categoria) => setProdData({ ...prodData, categoria })}
                options={categoriaLeaves}
                required
              />
              
              <ProductImageEditor
                file={editProdImagen}
                onFile={setEditProdImagen}
                onBusyChange={onImageBusy}
                currentSrc={editandoProducto.imagen}
                hint="Deja vacío para mantener la imagen actual"
              />
              
              <button
                type="submit"
                disabled={imageBusy}
                className="h-11 w-full rounded-lg bg-[#111111] text-sm font-medium text-white transition hover:bg-[#C5A059] hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Actualizar Producto
              </button>
            </form>
          </div>
        )}

        {/* Crear categoría */}
        {view === "crearCategoria" && (
          <div className="w-full">
            <div className="mx-auto mb-8 max-w-lg rounded-xl border border-neutral-200/80 bg-white p-5 shadow-sm md:p-6">
              <h2 className="mb-4 text-lg font-semibold tracking-tight text-neutral-900">Crear Categoría</h2>
              <form onSubmit={handleCrearCategoria} className="flex flex-col gap-3">
                <input
                  type="text"
                  placeholder="Nombre de la categoría"
                  className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
                  value={catNombre}
                  onChange={e => setCatNombre(capitalizeFirst(e.target.value))}
                  required
                />
                <select
                  className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm"
                  value={catPadre}
                  onChange={(e) => setCatPadre(e.target.value)}
                >
                  <option value="">Sin padre (raíz)</option>
                  {categoriaPaths.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.path.join(" > ")}
                    </option>
                  ))}
                </select>
                <button className="h-11 w-full rounded-lg bg-[#111111] text-sm font-medium text-white transition hover:bg-[#C5A059] hover:text-[#111111]">
                  Crear Categoría
                </button>
              </form>
            </div>

            <div className="w-full">
              <h3 className="mb-4 text-lg font-semibold tracking-tight text-neutral-900">Categorías existentes</h3>
              <div className="overflow-hidden rounded-xl border border-neutral-200/80 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead>
                      <tr className="border-y border-neutral-200 bg-neutral-50">
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-neutral-500">Nombre</th>
                        <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-neutral-500 md:table-cell">Ruta</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-neutral-500">Estado</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-neutral-500">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categoriasTabla.map((cat) => (
                        <tr key={cat._id} className="border-t border-neutral-100 transition-colors hover:bg-neutral-50/70">
                          <td className="py-3 px-4">
                            {editCatId === cat._id ? (
                              <input
                                className="rounded-lg border border-neutral-200/80 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900/10 md:text-sm w-full"
                                value={editCatNombre}
                                onChange={e => setEditCatNombre(capitalizeFirst(e.target.value))}
                                autoFocus
                              />
                            ) : (
                              <div>
                                <span className="font-semibold text-black">{cat.nombre}</span>
                                <div className="text-sm text-gray-600 md:hidden">
                                  {cat.path.slice(0, -1).join(" > ") || "Raíz"}
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-700 hidden md:table-cell">
                            {cat.path.slice(0, -1).join(" > ") || "Raíz"}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${cat.activa ? "border-emerald-200/60 bg-emerald-50 text-emerald-700" : "border-neutral-200 bg-neutral-100 text-neutral-600"}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${cat.activa ? "bg-emerald-500" : "bg-neutral-400"}`} />
                              {cat.activa ? "Activa" : "Inactiva"}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {editCatId === cat._id ? (
                              <div className="flex gap-2">
                                <button
                                  className="rounded-lg bg-[#111111] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#C5A059] hover:text-[#111111]"
                                  onClick={() => handleGuardarEdit(cat._id, editCatNombre)}
                                >
                                  Guardar
                                </button>
                                <button
                                  className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-50"
                                  onClick={() => setEditCatId(null)}
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <div className="flex flex-wrap gap-2">
                                <button
                                  className="rounded-lg p-2 text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
                                  onClick={() => {
                                    setEditCatId(cat._id);
                                    setEditCatNombre(cat.nombre);
                                  }}
                                >
                                  Editar
                                </button>
                                <button
                                  className="rounded-lg p-2 text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                                  onClick={() => handleBorrarCategoria(cat._id)}
                                >
                                  Eliminar
                                </button>
                                <button
                                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
                                  onClick={() => handleToggleActiva(cat._id, !cat.activa)}
                                >
                                  {cat.activa ? "Desactivar" : "Activar"}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {totalCategorias > 0 && (
                  <PaginationBar
                    page={paginaCategoria}
                    pageSize={porPaginaCategoria}
                    total={totalCategorias}
                    onPage={setPaginaCategoria}
                    onPageSize={(cantidad) => {
                      setPorPaginaCategoria(cantidad);
                      setPaginaCategoria(1);
                    }}
                    noun="categorías"
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </main>
      </div>
    </div>
  );
}

export default AdminDashboard;