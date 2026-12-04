import { useEffect, useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api"; // misma ruta que usa carrito.service.ts; ajústala si cambia
import "./ProductsImages.css";

// Origen del backend SIN el prefijo /api. Ej.: http://localhost:3000
// Defínelo en el .env del frontend: VITE_API_ORIGIN=http://localhost:3000
const API_ORIGIN = import.meta.env.VITE_API_ORIGIN ?? "http://localhost:3000";

interface ImagenCreada {
    imagen_id: number;
    imagen_drive_id: string;
    imagen_ruta: string;
}

interface RespuestaUpload {
    success: { data: ImagenCreada };
}

const extraerMensaje = (err: unknown): string => {
    const e = err as {
        response?: {
            data?: {
                errors?: Array<{ msg?: string }>;
                error?: { message?: { value?: string } | string };
                message?: string;
            };
        };
        message?: string;
    };
    const data = e.response?.data;
    if (data?.errors?.length) return data.errors.map((x) => x.msg).join(". ");
    const msg = data?.error?.message;
    if (typeof msg === "string") return msg;
    if (msg && typeof msg === "object" && msg.value) return msg.value;
    return data?.message ?? e.message ?? "No se pudo subir la imagen";
};

export default function ProductsImages() {
    const navigate = useNavigate();

    const [archivo, setArchivo] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);

    const [productoId, setProductoId] = useState("");
    const [orden, setOrden] = useState("1");
    const [principal, setPrincipal] = useState("false");
    const [estado, setEstado] = useState("ACT");

    const [driveId, setDriveId] = useState("");
    const [imagenId, setImagenId] = useState("");

    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");
    const [exito, setExito] = useState("");

    // Libera la URL temporal de la vista previa
    useEffect(() => {
        return () => {
            if (preview) URL.revokeObjectURL(preview);
        };
    }, [preview]);

    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            setError("La imagen no puede superar 5 MB.");
            return;
        }

        setError("");
        setArchivo(file);
        setPreview(URL.createObjectURL(file));
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");
        setExito("");

        if (!archivo) {
            setError("Selecciona una imagen.");
            return;
        }
        if (!productoId || Number(productoId) < 1) {
            setError("Indica el ID del producto.");
            return;
        }
        if (orden === "" || Number(orden) < 0) {
            setError("Indica un orden de visualización válido.");
            return;
        }

        const datos = new FormData();
        datos.append("imagen", archivo); // el nombre debe ser 'imagen' (multer.single('imagen'))
        datos.append("producto_id", productoId);
        datos.append("imagen_principal", principal);
        datos.append("imagen_orden", orden);
        datos.append("imagen_estado", estado);

        setGuardando(true);
        try {
            // No se fija Content-Type: el navegador agrega el boundary correcto.
            const respuesta = await api.post<RespuestaUpload>(
                "/producto-imagenes/upload",
                datos,
            );
            const creada = respuesta.data.success.data;

            setImagenId(String(creada.imagen_id));
            setDriveId(creada.imagen_drive_id);
            // Muestra la imagen tal como la verá la tienda (servida por la API)
            setPreview(`${API_ORIGIN}${creada.imagen_ruta}`);
            setExito("Imagen guardada correctamente.");
        } catch (err: unknown) {
            setError(extraerMensaje(err));
        } finally {
            setGuardando(false);
        }
    };

    return (
        <section className="product-image-detail-page">

            {/* Encabezado */}

            <div className="product-image-detail-header">

                <div>
                    <span className="product-image-detail-subtitle">
                        ADMINISTRACIÓN DE INVENTARIO
                    </span>

                    <h1>Detalle de Imagen</h1>

                    <p>
                        Administra la imagen y su configuración dentro
                        de la galería del producto.
                    </p>
                </div>

            </div>

            <form className="product-image-detail-card" onSubmit={handleSubmit}>

                {/* Información de la imagen */}

                <div className="product-image-detail-section">

                    <div className="product-image-detail-section-header">
                        <h2>Información de la imagen</h2>

                        <p>
                            Datos de identificación y asociación.
                        </p>
                    </div>

                    <div className="product-image-detail-grid">

                        <div className="product-image-detail-group">
                            <label>ID de imagen</label>

                            <input
                                type="text"
                                placeholder="Automático"
                                value={imagenId}
                                readOnly
                            />
                        </div>

                        <div className="product-image-detail-group">
                            <label>ID del producto</label>

                            <input
                                type="number"
                                min="1"
                                placeholder="ID del producto"
                                value={productoId}
                                onChange={(e) => setProductoId(e.target.value)}
                                required
                            />
                        </div>

                        <div className="product-image-detail-group">
                            <label>Orden de visualización</label>

                            <input
                                type="number"
                                min="0"
                                step="1"
                                placeholder="Orden de la imagen"
                                value={orden}
                                onChange={(e) => setOrden(e.target.value)}
                                required
                            />
                        </div>

                        <div className="product-image-detail-group">
                            <label>ID de Google Drive</label>

                            <input
                                type="text"
                                placeholder="Se genera al guardar"
                                value={driveId}
                                readOnly
                            />
                        </div>

                    </div>

                </div>

                {/* Imagen */}

                <div className="product-image-detail-section">

                    <div className="product-image-detail-section-header">
                        <h2>Imagen del producto</h2>

                        <p>
                            Selecciona la fotografía que deseas asociar
                            al producto.
                        </p>
                    </div>

                    <div className="product-image-detail-preview-container">

                        {preview ? (

                            <img
                                src={preview}
                                alt="Vista previa del producto"
                                className="product-image-detail-preview"
                            />

                        ) : (

                            <div className="product-image-detail-placeholder">

                                <span>+</span>

                                <strong>
                                    Sin imagen seleccionada
                                </strong>

                                <p>
                                    Selecciona una imagen para visualizarla.
                                </p>

                            </div>

                        )}

                    </div>

                    <label className="product-image-detail-upload">

                        Seleccionar imagen

                        <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp"
                            onChange={handleImageChange}
                        />

                    </label>

                </div>

                {/* Configuración */}

                <div className="product-image-detail-section">

                    <div className="product-image-detail-section-header">
                        <h2>Configuración</h2>

                        <p>
                            Define cómo se mostrará la imagen en el catálogo.
                        </p>
                    </div>

                    <div className="product-image-detail-grid">

                        <div className="product-image-detail-group">
                            <label>Imagen principal</label>

                            <select
                                value={principal}
                                onChange={(e) => setPrincipal(e.target.value)}
                            >
                                <option value="true">Sí</option>
                                <option value="false">No</option>
                            </select>
                        </div>

                        <div className="product-image-detail-group">
                            <label>Estado</label>

                            <select
                                value={estado}
                                onChange={(e) => setEstado(e.target.value)}
                            >
                                <option value="ACT">Activo</option>
                                <option value="INA">Inactivo</option>
                            </select>
                        </div>

                    </div>

                </div>

                {error && <p role="alert">{error}</p>}
                {exito && <p role="status">{exito}</p>}

                {/* Botones */}

                <div className="product-image-detail-buttons">

                    <button
                        type="submit"
                        className="product-image-detail-submit"
                        disabled={guardando}
                    >
                        {guardando ? "Guardando..." : "Guardar imagen"}
                    </button>

                    <button
                        type="button"
                        className="product-image-detail-back"
                        onClick={() => navigate(-1)}
                    >
                        Regresar
                    </button>

                </div>

            </form>

        </section>
    );
}