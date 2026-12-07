import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import api from "../../services/api";
import "./ProductDetail.css";
import {
    getCategorias,
    type Categoria,
} from "../../services/products.service";

interface Producto {
    producto_id: number;
    categoria_id: number;
    producto_sku: string;
    producto_nombre: string;
    producto_slug: string;
    producto_descripcion: string | null;
    producto_costo: number | string;
    producto_precio: number | string;
    producto_stock: number;
    producto_activo: string;
    producto_estado: string;
}

interface ImagenDrive {
    imagen_drive_id: string;
    imagen_nombre?: string;
    imagen_ruta: string;
}

type Accion = "nuevo" | "ver" | "editar" | "desactivar";

// Origen del backend SIN el prefijo /api (ej.: http://localhost:3000)
const API_ORIGIN = import.meta.env.VITE_API_ORIGIN ?? "http://localhost:3000";

const extraerMensaje = (err: unknown, porDefecto: string): string => {
    if (axios.isAxiosError(err)) {
        const msg = err.response?.data?.error?.message;
        if (typeof msg === "string") return msg;
        if (msg?.value) return msg.value;
    }
    return porDefecto;
};

export default function ProductDetail() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [categorias, setCategorias] = useState<Categoria[]>([]);

    const id = searchParams.get("id");
    const accion = (searchParams.get("accion") || "ver") as Accion;

    // Identificar la acción seleccionada
    const esNuevo = accion === "nuevo";
    const esLectura = accion === "ver";
    const esEditar = accion === "editar";
    const esDesactivar = accion === "desactivar";

    // Producto inicial vacío
    const productoInicial: Producto = {
        producto_id: 0,
        categoria_id: 0,
        producto_sku: "",
        producto_nombre: "",
        producto_slug: "",
        producto_descripcion: "",
        producto_costo: 0,
        producto_precio: 0,
        producto_stock: 0,
        producto_activo: "ACT",
        producto_estado: "ACT",
    };

    const [producto, setProducto] = useState<Producto | null>(
        esNuevo ? productoInicial : null
    );

    const [loading, setLoading] = useState(!esNuevo);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");

    // Imagen: archivo local, vista previa y selección desde Drive
    const [archivo, setArchivo] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [imagenPrincipal, setImagenPrincipal] = useState(true);
    const [subiendoImagen, setSubiendoImagen] = useState(false);

    const [imagenesDrive, setImagenesDrive] = useState<ImagenDrive[]>([]);
    const [cargandoDrive, setCargandoDrive] = useState(false);
    const [imagenDriveSel, setImagenDriveSel] = useState<ImagenDrive | null>(null);
    const carruselRef = useRef<HTMLDivElement>(null);

    // Obtener producto desde el backend
    useEffect(() => {
        const obtenerProducto = async () => {
            // Si es nuevo, no consultamos el backend
            if (esNuevo) {
                setProducto(productoInicial);
                setLoading(false);
                return;
            }

            if (!id || !/^[1-9]\d*$/.test(id)) {
                setError("El ID del producto no es válido.");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");

                const response = await api.get("/productos/one", {
                    params: { id },
                });

                setProducto(response.data.success.data);
            } catch (err: unknown) {
                console.error("Error al obtener producto:", err);
                setError(extraerMensaje(err, "No se pudo obtener el producto."));
            } finally {
                setLoading(false);
            }
        };

        obtenerProducto();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, esNuevo]);

    // Obtener categorías desde el backend
    useEffect(() => {
        const cargarCategorias = async () => {
            try {
                const data = await getCategorias();
                setCategorias(data);
            } catch (err) {
                console.error("Error al cargar categorías:", err);
            }
        };

        cargarCategorias();
    }, []);

    // Obtener imágenes disponibles en Drive (solo cuando se puede editar)
    useEffect(() => {
        if (esLectura || esDesactivar) return;

        const cargarImagenesDrive = async () => {
            try {
                setCargandoDrive(true);
                const response = await api.get("/producto-imagenes/drive");
                setImagenesDrive(response.data.success.data);
            } catch (err) {
                console.error("Error al cargar imágenes de Drive:", err);
            } finally {
                setCargandoDrive(false);
            }
        };

        cargarImagenesDrive();
    }, [esLectura, esDesactivar]);

    // Libera URLs temporales (blob:) de la vista previa
    useEffect(() => {
        return () => {
            if (preview && preview.startsWith("blob:")) {
                URL.revokeObjectURL(preview);
            }
        };
    }, [preview]);

    // Actualizar campos
    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        if (!producto) return;

        const { name, value } = e.target;

        setProducto((prev) =>
            prev ? { ...prev, [name]: value } : prev
        );
    };

    // Seleccionar archivo local
    const handleImageChange = (
        e: React.ChangeEvent<HTMLInputElement>
    ) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const formatosPermitidos = ["image/jpeg", "image/png", "image/webp"];

        if (!formatosPermitidos.includes(file.type)) {
            setError("Selecciona una imagen JPG, PNG o WEBP.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("La imagen no puede superar los 5 MB.");
            return;
        }

        setError("");
        setArchivo(file);
        setImagenDriveSel(null); // un archivo local reemplaza la selección de Drive
        setPreview(URL.createObjectURL(file));
    };

    // Seleccionar imagen del carrusel (ya está en Drive)
    const handleSeleccionarDrive = (img: ImagenDrive) => {
        setError("");
        setArchivo(null); // la selección de Drive reemplaza el archivo local
        setImagenDriveSel(img);
        setPreview(`${API_ORIGIN}${img.imagen_ruta}`);
    };

    const handleQuitarSeleccion = () => {
        setImagenDriveSel(null);
        setArchivo(null);
        setPreview(null);
    };

    const scrollCarrusel = (direccion: 1 | -1) => {
        carruselRef.current?.scrollBy({
            left: direccion * 300,
            behavior: "smooth",
        });
    };

    // Asociar una imagen de Drive a un producto
    const asociarImagenDrive = async (productoId: number, img: ImagenDrive) => {
        await api.post("/producto-imagenes/asociar", {
            producto_id: productoId,
            imagen_drive_id: img.imagen_drive_id,
            imagen_principal: imagenPrincipal,
            imagen_orden: 1,
            imagen_estado: "ACT",
        });
    };

    // Subir un archivo local a un producto
    const subirArchivoLocal = async (productoId: number, file: File) => {
        const datos = new FormData();

        datos.append("imagen", file);
        datos.append("producto_id", String(productoId));
        datos.append("imagen_principal", String(imagenPrincipal));
        datos.append("imagen_orden", "1");
        datos.append("imagen_estado", "ACT");

        const response = await api.post("/producto-imagenes/upload", datos);
        return response.data.success.data;
    };

    // Subir imagen (solo productos ya existentes)
    const handleSubirImagen = async () => {
        if (!producto) return;

        if (!archivo) {
            setError("Selecciona una imagen antes de continuar.");
            return;
        }

        if (!producto.producto_id || producto.producto_id < 1) {
            setError("Primero debes registrar el producto.");
            return;
        }

        try {
            setSubiendoImagen(true);
            setError("");

            const imagen = await subirArchivoLocal(producto.producto_id, archivo);

            setPreview(`${API_ORIGIN}${imagen.imagen_ruta}`);
            setArchivo(null);

            alert("Imagen subida correctamente.");
        } catch (err: unknown) {
            console.error("Error al subir imagen:", err);
            setError(extraerMensaje(err, "No se pudo subir la imagen."));
        } finally {
            setSubiendoImagen(false);
        }
    };

    // Registrar producto nuevo (con imagen opcional)
    const handleRegistrar = async () => {
        if (!producto) return;

        if (Number(producto.categoria_id) < 1) {
            setError("Indica una categoría válida.");
            return;
        }

        let nuevoId: number;

        try {
            setGuardando(true);
            setError("");

            const response = await api.post("/productos/create", {
                categoria_id: Number(producto.categoria_id),
                producto_sku: producto.producto_sku,
                producto_nombre: producto.producto_nombre,
                producto_slug: producto.producto_slug,
                producto_descripcion: producto.producto_descripcion,
                producto_costo: Number(producto.producto_costo),
                producto_precio: Number(producto.producto_precio),
                producto_stock: Number(producto.producto_stock),
                producto_activo: producto.producto_activo,
                producto_estado: producto.producto_estado,
            });

            nuevoId = response.data.success.data.producto_id;
        } catch (err: unknown) {
            console.error("Error al registrar producto:", err);
            setError(extraerMensaje(err, "No se pudo registrar el producto."));
            setGuardando(false);
            return;
        }

        // El producto ya existe; ahora asociamos la imagen elegida
        try {
            if (imagenDriveSel) {
                await asociarImagenDrive(nuevoId, imagenDriveSel);
            } else if (archivo) {
                await subirArchivoLocal(nuevoId, archivo);
            }

            alert("Producto registrado correctamente.");
        } catch (err: unknown) {
            console.error("Error al asociar imagen:", err);
            alert(
                "El producto se registró, pero no se pudo asociar la imagen. " +
                "Edítalo para intentarlo de nuevo."
            );
        } finally {
            setGuardando(false);
        }

        navigate("/admin/productos");
    };

    // Guardar cambios
    const handleGuardar = async () => {
        if (!producto || !id) return;

        try {
            setGuardando(true);
            setError("");

            await api.put(
                "/productos/update",
                {
                    categoria_id: Number(producto.categoria_id),
                    producto_sku: producto.producto_sku,
                    producto_nombre: producto.producto_nombre,
                    producto_slug: producto.producto_slug,
                    producto_descripcion: producto.producto_descripcion,
                    producto_costo: Number(producto.producto_costo),
                    producto_precio: Number(producto.producto_precio),
                    producto_stock: Number(producto.producto_stock),
                    producto_activo: producto.producto_activo,
                    producto_estado: producto.producto_estado,
                },
                {
                    params: { id },
                }
            );

            // Si eligió una imagen del carrusel, se asocia al guardar
            if (imagenDriveSel) {
                await asociarImagenDrive(Number(id), imagenDriveSel);
            }

            alert("Producto actualizado correctamente.");

            navigate("/admin/productos");
        } catch (err: unknown) {
            console.error("Error al actualizar producto:", err);
            setError(extraerMensaje(err, "No se pudo actualizar el producto."));
        } finally {
            setGuardando(false);
        }
    };

    // Desactivar producto
    const handleDesactivar = async () => {
        if (!producto || !id) return;

        const confirmado = window.confirm(
            `¿Deseas desactivar el producto "${producto.producto_nombre}"?`
        );

        if (!confirmado) return;

        try {
            setGuardando(true);
            setError("");

            await api.put(
                "/productos/update",
                {
                    producto_estado: "INA",
                    producto_activo: "INA",
                },
                {
                    params: { id },
                }
            );

            alert("Producto desactivado correctamente.");

            navigate("/admin/productos");
        } catch (err: unknown) {
            console.error("Error al desactivar producto:", err);
            setError(extraerMensaje(err, "No se pudo desactivar el producto."));
        } finally {
            setGuardando(false);
        }
    };

    if (loading) {
        return (
            <div className="product-detail-page">
                <h1>Cargando producto...</h1>
            </div>
        );
    }

    if (error && !producto) {
        return (
            <div className="product-detail-page">
                <h1>Error</h1>
                <p>{error}</p>

                <button
                    type="button"
                    className="product-detail-back"
                    onClick={() => navigate("/admin/productos")}
                >
                    Regresar
                </button>
            </div>
        );
    }

    if (!producto) return null;

    const deshabilitado = esLectura || esDesactivar;

    return (
        <div className="product-detail-page">

            {/* Encabezado dinámico */}
            <h1>
                {esNuevo
                    ? "Nuevo Producto"
                    : esLectura
                        ? "Detalle del producto"
                        : esDesactivar
                            ? "Desactivar producto"
                            : "Editar producto"}
            </h1>

            <div className="product-detail-card">

                <form
                    className="product-detail-form"
                    onSubmit={(e) => {
                        e.preventDefault();

                        if (esDesactivar) {
                            handleDesactivar();
                        } else if (esEditar) {
                            handleGuardar();
                        } else if (esNuevo) {
                            handleRegistrar();
                        }
                    }}
                >

                    {/* Mensajes de error */}
                    {error && (
                        <p className="product-detail-error">
                            {error}
                        </p>
                    )}

                    {/* INFORMACIÓN GENERAL */}
                    <h2 className="product-detail-section-title">
                        Información general
                    </h2>

                    <div className="product-detail-grid">

                        <div className="product-detail-group">
                            <label>ID del producto</label>

                            <input
                                type="text"
                                value={esNuevo ? "Se asignará automáticamente" : producto.producto_id}
                                readOnly
                            />
                        </div>

                        <div className="product-detail-group">
                            <label>SKU</label>

                            <input
                                type="text"
                                name="producto_sku"
                                value={producto.producto_sku}
                                maxLength={40}
                                onChange={handleChange}
                                readOnly={deshabilitado}
                                required
                            />
                        </div>

                        <div className="product-detail-group product-detail-full">
                            <label>Nombre</label>

                            <input
                                type="text"
                                name="producto_nombre"
                                value={producto.producto_nombre}
                                maxLength={150}
                                onChange={handleChange}
                                readOnly={deshabilitado}
                                required
                            />
                        </div>

                        {/* Categoría ID */}
                        <div className="product-detail-group">
                            <label>Categoría (ID)</label>

                            <input
                                type="number"
                                name="categoria_id"
                                min="1"
                                value={producto.categoria_id}
                                onChange={handleChange}
                                readOnly={deshabilitado}
                                required
                            />
                        </div>

                        {/* Nombre de categoría */}
                        <div className="product-detail-group">
                            <label>Nombre de categoría</label>

                            <input
                                type="text"
                                value={
                                    categorias.find(
                                        (categoria) =>
                                            categoria.categoria_id === Number(producto.categoria_id)
                                    )?.categoria_nombre || "Categoría no encontrada"
                                }
                                readOnly
                            />
                        </div>

                        <div className="product-detail-group product-detail-full">
                            <label>Slug</label>

                            <input
                                type="text"
                                name="producto_slug"
                                value={producto.producto_slug}
                                maxLength={180}
                                onChange={handleChange}
                                readOnly={deshabilitado}
                                required
                            />
                        </div>

                    </div>

                    {/* DESCRIPCIÓN */}
                    <h2 className="product-detail-section-title">
                        Descripción
                    </h2>

                    <div className="product-detail-grid">

                        <div className="product-detail-group product-detail-full">
                            <label>Descripción del producto</label>

                            <textarea
                                name="producto_descripcion"
                                rows={5}
                                value={producto.producto_descripcion || ""}
                                onChange={handleChange}
                                readOnly={deshabilitado}
                            />
                        </div>

                    </div>

                    {/* IMÁGENES DEL PRODUCTO */}
                    <h2 className="product-detail-section-title">
                        Imágenes del producto
                    </h2>

                    <div className="product-detail-grid">

                        <div className="product-detail-group product-detail-full">

                            <label>Fotografía del producto</label>

                            <div className="product-detail-image-area">

                                <div className="product-detail-image-preview">

                                    {preview ? (
                                        <img
                                            src={preview}
                                            alt="Vista previa del producto"
                                        />
                                    ) : (
                                        <span>+</span>
                                    )}

                                </div>

                                <div className="product-detail-image-info">

                                    <p>
                                        Elige una imagen del carrusel (ya cargada en Drive) o
                                        selecciona un archivo desde tu equipo.
                                        Formatos permitidos: JPG, PNG y WEBP.
                                        Tamaño máximo: 5 MB.
                                    </p>

                                    {!deshabilitado && (
                                        <>
                                            <label className="product-detail-image-upload">

                                                Seleccionar archivo

                                                <input
                                                    type="file"
                                                    accept=".jpg,.jpeg,.png,.webp"
                                                    onChange={handleImageChange}
                                                />

                                            </label>

                                            <label className="product-detail-image-checkbox">

                                                <input
                                                    type="checkbox"
                                                    checked={imagenPrincipal}
                                                    onChange={(e) =>
                                                        setImagenPrincipal(e.target.checked)
                                                    }
                                                />

                                                Imagen principal

                                            </label>

                                            {archivo && (
                                                <p className="product-detail-selected-file">
                                                    Archivo seleccionado: {archivo.name}
                                                </p>
                                            )}

                                            {imagenDriveSel && (
                                                <p className="product-detail-selected-file">
                                                    Imagen de Drive seleccionada:{" "}
                                                    {imagenDriveSel.imagen_nombre ||
                                                        imagenDriveSel.imagen_drive_id}
                                                </p>
                                            )}

                                            {(archivo || imagenDriveSel) && (
                                                <button
                                                    type="button"
                                                    className="product-detail-clear-button"
                                                    onClick={handleQuitarSeleccion}
                                                >
                                                    Quitar selección
                                                </button>
                                            )}

                                            {/* Subida inmediata: solo para productos ya registrados */}
                                            {!esNuevo && (
                                                <button
                                                    type="button"
                                                    className="product-detail-upload-button"
                                                    onClick={handleSubirImagen}
                                                    disabled={!archivo || subiendoImagen}
                                                >
                                                    {subiendoImagen
                                                        ? "Subiendo imagen..."
                                                        : "Subir imagen"}
                                                </button>
                                            )}
                                        </>
                                    )}

                                </div>

                            </div>

                            {/* CARRUSEL DE IMÁGENES DE DRIVE */}
                            {!deshabilitado && (
                                <div className="product-detail-carousel-wrapper">

                                    <p className="product-detail-carousel-title">
                                        Imágenes disponibles en Drive
                                    </p>

                                    {cargandoDrive ? (
                                        <p className="product-detail-carousel-empty">
                                            Cargando imágenes...
                                        </p>
                                    ) : imagenesDrive.length === 0 ? (
                                        <p className="product-detail-carousel-empty">
                                            No se encontraron imágenes en Drive.
                                        </p>
                                    ) : (
                                        <div className="product-detail-carousel-row">

                                            <button
                                                type="button"
                                                className="product-detail-carousel-arrow"
                                                onClick={() => scrollCarrusel(-1)}
                                                aria-label="Anterior"
                                            >
                                                ‹
                                            </button>

                                            <div
                                                className="product-detail-carousel"
                                                ref={carruselRef}
                                            >
                                                {imagenesDrive.map((img) => {
                                                    const seleccionada =
                                                        imagenDriveSel?.imagen_drive_id ===
                                                        img.imagen_drive_id;

                                                    return (
                                                        <button
                                                            type="button"
                                                            key={img.imagen_drive_id}
                                                            className={`product-detail-carousel-item${
                                                                seleccionada ? " selected" : ""
                                                            }`}
                                                            onClick={() => handleSeleccionarDrive(img)}
                                                            title={img.imagen_nombre}
                                                            aria-pressed={seleccionada}
                                                        >
                                                            <img
                                                                src={`${API_ORIGIN}${img.imagen_ruta}`}
                                                                alt={img.imagen_nombre || "Imagen de Drive"}
                                                                loading="lazy"
                                                            />

                                                            {img.imagen_nombre && (
                                                                <span>{img.imagen_nombre}</span>
                                                            )}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <button
                                                type="button"
                                                className="product-detail-carousel-arrow"
                                                onClick={() => scrollCarrusel(1)}
                                                aria-label="Siguiente"
                                            >
                                                ›
                                            </button>

                                        </div>
                                    )}

                                </div>
                            )}

                            {esNuevo && (
                                <p className="product-detail-notice">
                                    La imagen que elijas (del carrusel o desde tu equipo)
                                    se asociará al producto cuando lo registres.
                                </p>
                            )}

                        </div>

                    </div>

                    {/* INFORMACIÓN COMERCIAL */}
                    <h2 className="product-detail-section-title">
                        Información comercial
                    </h2>

                    <div className="product-detail-grid">

                        <div className="product-detail-group">
                            <label>Costo (L)</label>

                            <input
                                type="number"
                                name="producto_costo"
                                min="0"
                                step="0.01"
                                value={producto.producto_costo}
                                onChange={handleChange}
                                readOnly={deshabilitado}
                                required
                            />
                        </div>

                        <div className="product-detail-group">
                            <label>Precio de venta (L)</label>

                            <input
                                type="number"
                                name="producto_precio"
                                min="0"
                                step="0.01"
                                value={producto.producto_precio}
                                onChange={handleChange}
                                readOnly={deshabilitado}
                                required
                            />
                        </div>

                        <div className="product-detail-group">
                            <label>Stock</label>

                            <input
                                type="number"
                                name="producto_stock"
                                min="0"
                                step="1"
                                value={producto.producto_stock}
                                onChange={handleChange}
                                readOnly={deshabilitado}
                                required
                            />
                        </div>

                    </div>

                    {/* PUBLICACIÓN Y ESTADO */}
                    <h2 className="product-detail-section-title">
                        Publicación y estado
                    </h2>

                    <div className="product-detail-grid">

                        <div className="product-detail-group">
                            <label>Visible en el catálogo web</label>

                            <select
                                name="producto_activo"
                                value={producto.producto_activo.trim()}
                                onChange={handleChange}
                                disabled={deshabilitado}
                            >
                                <option value="ACT">Publicado</option>
                                <option value="INA">Oculto</option>
                            </select>
                        </div>

                        <div className="product-detail-group">
                            <label>Estado</label>

                            <select
                                name="producto_estado"
                                value={producto.producto_estado.trim()}
                                onChange={handleChange}
                                disabled={deshabilitado}
                            >
                                <option value="ACT">Activo</option>
                                <option value="INA">Inactivo</option>
                            </select>
                        </div>

                    </div>

                    {/* BOTONES */}
                    <div className="product-detail-buttons">

                        {!esLectura && (
                            <button
                                type="submit"
                                className="product-detail-submit"
                                disabled={guardando}
                            >
                                {guardando
                                    ? "Procesando..."
                                    : esNuevo
                                        ? "Registrar producto"
                                        : esDesactivar
                                            ? "Confirmar desactivación"
                                            : "Guardar cambios"}
                            </button>
                        )}

                        {!esNuevo && !esDesactivar && (
                            <button
                                type="button"
                                className="product-detail-image-button"
                                onClick={() =>
                                    navigate(`/admin/product-images?id=${producto.producto_id}`)
                                }
                            >
                                <span>+</span>
                                Administrar imágenes
                            </button>
                        )}

                        <button
                            type="button"
                            className="product-detail-back"
                            onClick={() => navigate("/admin/productos")}
                            disabled={guardando}
                        >
                            Regresar
                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
}