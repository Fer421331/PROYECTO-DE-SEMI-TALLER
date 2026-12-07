
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import "./Catalog.css";

import {
  getProductosCatalogo,
  getCategoriasCatalogo,
  getImagenesCatalogo,
  crearCarritoDetalle,
  type CatalogProducto,
  type CatalogCategoria,
  type CatalogProductoImagen,
} from "../../services/catalog.service";

import BotonBack from "../../components/BotonBack/BotonBack";
import { useFavorites } from "../../hooks/useFavorites";

// URL de la API
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3000/api";

const obtenerRutaImagen = (ruta?: string | null): string => {
  if (!ruta?.trim()) return "";

  const rutaLimpia = ruta.trim();

  // Si Drive u otro servicio devuelve una URL absoluta, se conserva.
  if (/^https?:\/\//i.test(rutaLimpia)) {
    return rutaLimpia;
  }

  try {
    return new URL(rutaLimpia, API_BASE_URL).toString();
  } catch (error) {
    console.error("No se pudo construir la URL de la imagen:", error);
    return "";
  }
};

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
}

export default function Catalog() {
  const navigate = useNavigate();
  const { estaLogueado, isLoading, user } = useAuth();

  const usercod = Number(user?.id ?? 0);

  const [productos, setProductos] = useState<ProductoCatalogo[]>([]);
  const [categorias, setCategorias] = useState<CatalogCategoria[]>([]);

  const [busqueda, setBusqueda] = useState("");
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState("0");
  const [orden, setOrden] = useState("recientes");

  const { esFavorito, alternarFavorito } = useFavorites();

  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // Guarda qué productos tienen una imagen que no pudo cargarse.
  const [imagenesFallidas, setImagenesFallidas] = useState<
    Record<number, boolean>
  >({});

  const verificarAutenticacion = () => {
    if (isLoading) return false;

    if (!estaLogueado) {
      navigate("/login");
      return false;
    }

    return true;
  };

  // Cargar productos, categorías e imágenes.
  const cargarCatalogo = useCallback(async () => {
    try {
      setCargando(true);
      setError("");

      const productosData: CatalogProducto[] =
        await getProductosCatalogo();

      if (!Array.isArray(productosData)) {
        throw new Error("La respuesta de productos no es un arreglo.");
      }

      let categoriasData: CatalogCategoria[] = [];

      try {
        categoriasData = await getCategoriasCatalogo();

        if (!Array.isArray(categoriasData)) {
          categoriasData = [];
        }
      } catch (err) {
        console.error("Error al consultar categorías:", err);
      }

      let imagenesData: CatalogProductoImagen[] = [];

      try {
        imagenesData = await getImagenesCatalogo();

        if (!Array.isArray(imagenesData)) {
          imagenesData = [];
        }
      } catch (err) {
        console.error("Error al consultar imágenes:", err);
      }

      const productosCompletos: ProductoCatalogo[] =
        productosData.map((producto) => {
          const categoria = categoriasData.find(
            (item) =>
              Number(item.categoria_id) === Number(producto.categoria_id)
          );

          const imagenesProducto = imagenesData
            .filter(
              (imagen) =>
                Number(imagen.producto_id) ===
<<<<<<< HEAD
                  Number(producto.producto_id) &&
=======
                Number(producto.producto_id) &&
>>>>>>> ObedLambur
                imagen.imagen_estado?.trim() === "ACT"
            )
            .sort((a, b) => {
              if (a.imagen_principal !== b.imagen_principal) {
                return a.imagen_principal ? -1 : 1;
              }

              return Number(a.imagen_orden) - Number(b.imagen_orden);
            });

          const imagenPrincipal = imagenesProducto[0];

          return {
            id: Number(producto.producto_id),
            sku: producto.producto_sku ?? "",
            nombre: producto.producto_nombre ?? "",
            categoriaId: Number(producto.categoria_id),
            categoria: categoria?.categoria_nombre ?? "Sin categoría",
            descripcion: producto.producto_descripcion ?? "",
            precio: Number(producto.producto_precio),
            stock: Number(producto.producto_stock),
            imagen: obtenerRutaImagen(imagenPrincipal?.imagen_ruta),
          };
        });

      // Evitar categorías duplicadas.
      const categoriasUnicas = categoriasData.filter(
        (categoria, index, arreglo) =>
          index ===
          arreglo.findIndex(
            (item) =>
              item.categoria_id === categoria.categoria_id ||
              item.categoria_nombre?.trim().toLowerCase() ===
<<<<<<< HEAD
                categoria.categoria_nombre?.trim().toLowerCase()
=======
              categoria.categoria_nombre?.trim().toLowerCase()
>>>>>>> ObedLambur
          )
      );

      setCategorias(categoriasUnicas);
      setProductos(productosCompletos);

      // Reiniciar errores de imágenes al recargar el catálogo.
      setImagenesFallidas({});
    } catch (error: any) {
      console.error("ERROR AL CARGAR CATÁLOGO:", error);

      setError(
        error.response?.data?.message?.value ||
<<<<<<< HEAD
          error.response?.data?.message ||
          error.message ||
          "No se pudieron cargar los productos."
=======
        error.response?.data?.message ||
        error.message ||
        "No se pudieron cargar los productos."
>>>>>>> ObedLambur
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarCatalogo();
  }, [cargarCatalogo]);

  // Filtrar y ordenar productos.
  // La búsqueda comienza cuando se escriben al menos 3 caracteres.
  const productosFiltrados = productos
    .filter((producto) => {
      const texto = busqueda.trim().toLowerCase();

      const coincideBusqueda =
        texto.length < 3 ||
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

  // Preparar producto para guardar en favoritos.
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

  // Agregar producto al carrito.
  const manejarAgregarCarrito = async (p: ProductoCatalogo) => {
    if (!verificarAutenticacion()) return;

    if (!usercod) {
      setMensaje(
        "No se pudo identificar al usuario. Vuelve a iniciar sesión."
      );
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

  // Marcar imagen como fallida.
  const marcarImagenFallida = (productoId: number) => {
    setImagenesFallidas((actuales) => ({
      ...actuales,
      [productoId]: true,
    }));
  };

  const caracteresRestantes = 3 - busqueda.trim().length;

  return (
    <div className="catalog-page">

      {/* Encabezado */}
      <div className="catalog-header">
        <h1>Catálogo de Productos</h1>

        <p>
          Descubre nuestra variedad de productos lácteos frescos y de calidad.
        </p>
      </div>

      {/* Mensaje de notificación */}
      {mensaje && (
        <div className="catalog-toast">
          {mensaje}
        </div>
      )}

      {/* Filtros */}
      <div className="catalog-filters">

        <div className="catalog-filter-group">
          <label htmlFor="buscarProducto">
            Buscar producto
          </label>

          <input
            id="buscarProducto"
            type="text"
            placeholder="Escribe al menos 3 letras..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            autoComplete="off"
          />

          {busqueda.trim().length > 0 && caracteresRestantes > 0 && (
            <small className="catalog-search-hint">
              Escribe {caracteresRestantes} carácter(es) más para buscar.
            </small>
          )}
        </div>

        <div className="catalog-filter-group">
          <label htmlFor="categoriaProducto">
            Categoría
          </label>

          <select
            id="categoriaProducto"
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
          <label htmlFor="ordenProducto">
            Ordenar por
          </label>

          <select
            id="ordenProducto"
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
          >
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
          <button
            type="button"
            onClick={() => setBusqueda(busqueda.trim())}
          >
            Buscar
          </button>
        </div>

      </div>

      {/* Contenido del catálogo */}
      {cargando ? (
        <div className="catalog-empty">
          <p>Cargando productos...</p>
        </div>
      ) : error ? (
        <div className="catalog-empty">
          <p>Error al cargar el catálogo: {error}</p>

          <button
            type="button"
            onClick={() => void cargarCatalogo()}
          >
            Volver a intentar
          </button>
        </div>
      ) : productosFiltrados.length > 0 ? (

        <div className="catalog-product-grid">

          {productosFiltrados.map((producto) => (
            <div className="catalog-product-card" key={producto.id}>

              <div className="catalog-product-image">
                {producto.imagen && !imagenesFallidas[producto.id] ? (
                  <img
                    src={producto.imagen}
                    alt={producto.nombre}
                    loading="lazy"
                    onError={() => marcarImagenFallida(producto.id)}
                  />
                ) : (
                  <div className="catalog-no-image">
                    <span>Imagen no disponible</span>
                  </div>
                )}
              </div>

              <div className="catalog-product-info">

                <span className="catalog-category">
                  {producto.categoria}
                </span>

                <h3>{producto.nombre}</h3>

                <p>
                  {producto.descripcion ||
                    "Producto lácteo de calidad."}
                </p>

                <div className="catalog-product-price">
                  L. {producto.precio.toFixed(2)}
                </div>

                <div className="catalog-product-stock">
                  {producto.stock > 0
                    ? `Disponible: ${producto.stock}`
                    : "Agotado"}
                </div>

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

      {/* Botón regresar */}
      <div className="catalog-back-container">
        <BotonBack />
      </div>

    </div>
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> ObedLambur
