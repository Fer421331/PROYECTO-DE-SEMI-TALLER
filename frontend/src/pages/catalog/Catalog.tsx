import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import "./Catalog.css";
import { publicApi } from "../../services/api";

import {
  getProductosCatalogo,
  getCategoriasCatalogo,
  getImagenesCatalogo,
  crearCarritoDetalle,
  type CatalogProducto,
  type CatalogCategoria,
  type CatalogProductoImagen,
} from "../../services/catalog.service";

import { useFavorites } from "../../hooks/useFavorites";

interface ProductoCatalogo {
  id: number;
  sku: string;
  nombre: string;
  categoriaId: number;
  categoria: string;
  descripcion: string;
  precio: number;
  stock: number;
  imagen: string;
  imagenes: string[];
}

const getImagenProxyUrl = (imagenId: number): string =>
  `${publicApi.defaults.baseURL}/producto-imagenes/file?id=${imagenId}`;

function ProductoCarrusel({ imagenes, nombre }: { imagenes: string[]; nombre: string }) {
  const [indice, setIndice] = useState(0);
  const [fallidas, setFallidas] = useState<string[]>([]);

  const validas = imagenes.filter((src) => !fallidas.includes(src));

  if (validas.length === 0) {
    return <span className="catalog-no-image">Sin imagen</span>;
  }

  const actual = Math.min(indice, validas.length - 1);
  const mover = (delta: number) =>
    setIndice((actual + delta + validas.length) % validas.length);

  return (
    <div className="catalog-carousel">
      <img
        key={validas[actual]}
        src={validas[actual]}
        alt={`${nombre} (${actual + 1} de ${validas.length})`}
        loading="lazy"
        onError={() => setFallidas((prev) => [...prev, validas[actual]])}
      />

      {validas.length > 1 && (
        <>
          <button type="button" className="catalog-carousel-btn prev" aria-label="Imagen anterior" onClick={() => mover(-1)}>‹</button>
          <button type="button" className="catalog-carousel-btn next" aria-label="Imagen siguiente" onClick={() => mover(1)}>›</button>
          <div className="catalog-carousel-dots">
            {validas.map((src, i) => (
              <button
                key={src}
                type="button"
                aria-label={`Ir a la imagen ${i + 1}`}
                className={i === actual ? "active" : ""}
                onClick={() => setIndice(i)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function Catalog() {
  const navigate = useNavigate();
  const { estaLogueado, isLoading, user } = useAuth();

  const usercod = Number(user?.id ?? 0);

  // Verificar si el usuario inició sesión
  const verificarAutenticacion = () => {
    if (isLoading) return false;
    if (!estaLogueado) {
      navigate("/login");
      return false;
    }
    return true;
  };

  const [productos, setProductos] = useState<ProductoCatalogo[]>([]);
  const [categorias, setCategorias] = useState<CatalogCategoria[]>([]);

  const [busqueda, setBusqueda] = useState("");
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState("0");
  const [orden, setOrden] = useState("recientes");

  const { esFavorito, alternarFavorito } = useFavorites();
  const [mensaje, setMensaje] = useState("");

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    cargarCatalogo();
  }, []);

  // Cargar productos, categorías e imágenes
  const cargarCatalogo = async () => {
    try {
      setCargando(true);
      setError("");

      const productosData: CatalogProducto[] = await getProductosCatalogo();

      if (!Array.isArray(productosData)) {
        throw new Error("La respuesta de productos no es un arreglo.");
      }

      let categoriasData: CatalogCategoria[] = [];
      try {
        categoriasData = await getCategoriasCatalogo();
        if (!Array.isArray(categoriasData)) categoriasData = [];
      } catch (err) {
        console.error("Error al consultar categorías:", err);
      }

      let imagenesData: CatalogProductoImagen[] = [];
      try {
        imagenesData = await getImagenesCatalogo();
        if (!Array.isArray(imagenesData)) imagenesData = [];
      } catch (err) {
        console.error("Error al consultar imágenes:", err);
      }

      const productosCompletos: ProductoCatalogo[] = productosData.map(
        (producto) => {
          const categoria = categoriasData.find(
            (item) =>
              Number(item.categoria_id) === Number(producto.categoria_id),
          );

          const imagenesProducto = imagenesData
            .filter(
              (imagen) =>
                Number(imagen.producto_id) === Number(producto.producto_id) &&
                imagen.imagen_estado?.trim() === "ACT",
            )
            .sort((a, b) => {
              if (a.imagen_principal === b.imagen_principal) {
                if (a.imagen_orden !== b.imagen_orden) return a.imagen_orden - b.imagen_orden;
                return a.imagen_id - b.imagen_id;
              }
              return a.imagen_principal ? -1 : 1;
            })

          const urlsImagenes = imagenesProducto.map((img) =>
            getImagenProxyUrl(img.imagen_id),
          );

          return {
            id: producto.producto_id,
            sku: producto.producto_sku,
            nombre: producto.producto_nombre,
            categoriaId: producto.categoria_id,
            categoria: categoria?.categoria_nombre ?? "Sin categoría",
            descripcion: producto.producto_descripcion ?? "",
            precio: Number(producto.producto_precio),
            stock: Number(producto.producto_stock),
            imagen: urlsImagenes[0] ?? "",
            imagenes: urlsImagenes,
          };
        },
      );

      const categoriasUnicas = categoriasData.filter(
        (categoria, index, arreglo) =>
          index ===
          arreglo.findIndex(
            (item) =>
              item.categoria_id === categoria.categoria_id ||
              item.categoria_nombre.trim().toLowerCase() ===
              categoria.categoria_nombre.trim().toLowerCase(),
          ),
      );

      setCategorias(categoriasUnicas);
      setProductos(productosCompletos);
    } catch (error: any) {
      console.error("ERROR AL CARGAR CATÁLOGO:", error);
      setError(
        error.response?.data?.message?.value ||
        error.response?.data?.message ||
        error.message ||
        "No se pudieron cargar los productos.",
      );
    } finally {
      setCargando(false);
    }
  };

  // Buscar y filtrar productos
  const productosFiltrados = productos
    .filter((producto) => {
      const texto = busqueda.toLowerCase().trim();
      const coincideBusqueda =
        producto.nombre.toLowerCase().includes(texto) ||
        producto.sku.toLowerCase().includes(texto) ||
        producto.categoria.toLowerCase().includes(texto);

      const coincideCategoria =
        categoriaSeleccionada === "0" ||
        producto.categoriaId.toString() === categoriaSeleccionada;

      return coincideBusqueda && coincideCategoria;
    })
    .sort((a, b) => {
      switch (orden) {
        case "nombre_asc":
          return a.nombre.localeCompare(b.nombre);
        case "nombre_desc":
          return b.nombre.localeCompare(a.nombre);
        case "precio_asc":
          return a.precio - b.precio;
        case "precio_desc":
          return b.precio - a.precio;
        case "favoritos":
          return Number(esFavorito(b.id)) - Number(esFavorito(a.id));
        case "mas_populares":
          return b.stock - a.stock;
        case "recientes":
        default:
          return b.id - a.id;
      }
    });

  // Convertir producto del catálogo al formato guardado
  const aProductoGuardado = (p: ProductoCatalogo) => ({
    id: p.id,
    sku: p.sku,
    nombre: p.nombre,
    categoria: p.categoria,
    descripcion: p.descripcion,
    precio: p.precio,
    stock: p.stock,
    imagen: p.imagen,
  });

  // Agregar al carrito (usa BD, sin localStorage)
  const manejarAgregarCarrito = async (p: ProductoCatalogo) => {
    if (!verificarAutenticacion()) return;

    if (!usercod) {
      setMensaje("No se pudo identificar al usuario. Vuelve a iniciar sesión.");
      setTimeout(() => setMensaje(""), 2500);
      return;
    }

    try {
      await crearCarritoDetalle({
        usercod,
        producto_id: p.id,
        cantidad: 1,
      });

      setMensaje(`${p.nombre} se agregó al carrito.`);
    } catch (error: any) {
      const msg =
        error?.response?.data?.message?.value ||
        error?.response?.data?.message ||
        error?.message ||
        "No se pudo agregar el producto.";
      setMensaje(msg);
    }

    setTimeout(() => setMensaje(""), 2500);
  };

  // Obtener ruta de imagen
  const obtenerRutaImagen = (ruta: string) => {
    if (!ruta) return "";
    if (
      ruta.startsWith("http://") ||
      ruta.startsWith("https://") ||
      ruta.startsWith("/")
    ) {
      return ruta;
    }
    return `/${ruta}`;
  };

  return (
    <div className="catalog-page">
      {/* ENCABEZADO */}
      <div className="catalog-header">
        <h1>Catálogo de Productos</h1>
        <p>
          Descubre nuestra variedad de productos lácteos frescos y de calidad.
        </p>
      </div>

      {mensaje && <div className="catalog-toast">{mensaje}</div>}

      {/* FILTROS */}
      <div className="catalog-filters">
        <div className="catalog-filter-group">
          <label>Buscar producto</label>
          <input
            type="text"
            placeholder="Ej. Leche, queso, yogur..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        <div className="catalog-filter-group">
          <label>Categoría</label>
          <select
            value={categoriaSeleccionada}
            onChange={(e) => setCategoriaSeleccionada(e.target.value)}
          >
            <option value="0">Todas las categorías</option>
            {categorias.map((categoria) => (
              <option
                key={categoria.categoria_id}
                value={categoria.categoria_id}
              >
                {categoria.categoria_nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="catalog-filter-group">
          <label>Ordenar por</label>
          <select value={orden} onChange={(e) => setOrden(e.target.value)}>
            <option value="recientes">Más recientes</option>
            <option value="nombre_asc">Nombre A-Z</option>
            <option value="nombre_desc">Nombre Z-A</option>
            <option value="precio_asc">Precio menor a mayor</option>
            <option value="precio_desc">Precio mayor a menor</option>
            <option value="favoritos">Favoritos</option>
            <option value="mas_populares">Más populares</option>
          </select>
        </div>

        <div className="catalog-filter-group catalog-filter-button">
          <button type="button" onClick={() => setBusqueda(busqueda.trim())}>
            Buscar
          </button>
        </div>
      </div>

      {/* CONTENIDO */}
      {cargando ? (
        <div className="catalog-empty">
          <p>Cargando productos...</p>
        </div>
      ) : error ? (
        <div className="catalog-empty">
          <p>Error al cargar el catálogo: {error}</p>
          <button type="button" onClick={cargarCatalogo}>
            Volver a intentar
          </button>
        </div>
      ) : productosFiltrados.length > 0 ? (
        <div className="catalog-product-grid">
          {productosFiltrados.map((producto) => (
            <div className="catalog-product-card" key={producto.id}>
              {/* IMAGEN */}
              <div className="catalog-product-image">
                <ProductoCarrusel
                  imagenes={producto.imagenes.map(obtenerRutaImagen)}
                  nombre={producto.nombre}
                />
              </div>

              {/* INFORMACIÓN */}
              <div className="catalog-product-info">
                <span className="catalog-category">{producto.categoria}</span>

                <h3>{producto.nombre}</h3>

                <p>{producto.descripcion || "Producto lácteo de calidad."}</p>

                <div className="catalog-product-price">
                  L. {producto.precio.toFixed(2)}
                </div>

                <div className="catalog-product-stock">
                  {producto.stock > 0
                    ? `Disponible: ${producto.stock}`
                    : "Agotado"}
                </div>

                {/* ACCIONES */}
                <div className="catalog-product-actions">
                  <button
                    type="button"
                    className="catalog-add-cart"
                    disabled={producto.stock <= 0}
                    onClick={() => manejarAgregarCarrito(producto)}
                  >
                    Agregar al carrito
                  </button>

                  <button
                    type="button"
                    className="catalog-add-favorite"
                    onClick={() => {
                      if (!verificarAutenticacion()) return;
                      alternarFavorito(aProductoGuardado(producto));
                    }}
                  >
                    {esFavorito(producto.id)
                      ? "En favoritos"
                      : "Agregar a favorito"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <h3>No se encontraron productos</h3>
          <p>Intenta cambiar los filtros de búsqueda.</p>
        </div>
      )}
    </div>
  );
}
