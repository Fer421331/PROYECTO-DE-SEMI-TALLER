import { useCallback, useEffect, useRef, useState, ChangeEvent, FormEvent } from "react";
import {
    type ProductoImagen,
    getImagenesPorProducto,
    subirImagenProducto,
    actualizarImagenProducto,
    eliminarImagenProducto,
    reordenarImagenesProducto,
    getImagenUrl,
    getErrorMessage,
} from "../../services/products.service";
import "./ProductImagesManager.css";

interface Props {
    productoId: number;
    editable: boolean;
}

function Miniatura({ id }: { id: number }) {
    const [fallo, setFallo] = useState(false);
    if (fallo) return <span className="pim-thumb-empty">Sin imagen</span>;
    return (
        <img
            src={getImagenUrl(id)}
            alt={`Imagen ${id}`}
            className="pim-thumb"
            loading="lazy"
            onError={() => setFallo(true)}
        />
    );
}

export default function ProductImagesManager({ productoId, editable }: Props) {
    const [imagenes, setImagenes] = useState<ProductoImagen[]>([]);
    const [ordenes, setOrdenes] = useState<Record<number, string>>({});
    const [loading, setLoading] = useState(true);
    const [ocupado, setOcupado] = useState(false);
    const [error, setError] = useState("");
    const [exito, setExito] = useState("");

    // Formulario de nueva imagen
    const [archivo, setArchivo] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [nuevoOrden, setNuevoOrden] = useState("1");
    const [nuevaPrincipal, setNuevaPrincipal] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const cargar = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getImagenesPorProducto(productoId);
            const lista = [...(Array.isArray(data) ? data : [])].sort(
                (a, b) => a.imagen_orden - b.imagen_orden || a.imagen_id - b.imagen_id
            );
            setImagenes(lista);
            setOrdenes(Object.fromEntries(lista.map((i) => [i.imagen_id, String(i.imagen_orden)])));
            const max = lista.reduce((m, i) => Math.max(m, i.imagen_orden), 0);
            setNuevoOrden(String(lista.length ? max + 1 : 1));
        } catch (err) {
            setError(getErrorMessage(err, "No se pudieron cargar las imágenes."));
        } finally {
            setLoading(false);
        }
    }, [productoId]);

    useEffect(() => {
        cargar();
    }, [cargar]);

    // Liberar la URL temporal de la vista previa local
    useEffect(() => {
        return () => {
            if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
        };
    }, [preview]);

    const ejecutar = async (accion: () => Promise<void>, mensaje: string) => {
        setError("");
        setExito("");
        setOcupado(true);
        try {
            await accion();
            setExito(mensaje);
            await cargar();
        } catch (err) {
            setError(getErrorMessage(err, "No se pudo completar la acción."));
        } finally {
            setOcupado(false);
        }
    };

    const secuenciaValida = (valor: number) =>
        Number.isInteger(valor) && valor >= 0 && valor <= 32767;

    const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setArchivo(file);
        setPreview(URL.createObjectURL(file));
        setError("");
        setExito("");
    };

    const subir = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!archivo) {
            setError("Selecciona una imagen.");
            return;
        }
        const orden = Number(nuevoOrden);
        if (!secuenciaValida(orden)) {
            setError("La secuencia debe ser un entero entre 0 y 32767.");
            return;
        }
        if (imagenes.some((i) => i.imagen_orden === orden)) {
            setError(`Ya existe una imagen con la secuencia ${orden}.`);
            return;
        }
        ejecutar(async () => {
            await subirImagenProducto(
                {
                    producto_id: productoId,
                    imagen_orden: orden,
                    imagen_principal: nuevaPrincipal,
                    imagen_estado: "ACT",
                },
                archivo
            );
            setArchivo(null);
            setPreview(null);
            setNuevaPrincipal(false);
            if (inputRef.current) inputRef.current.value = "";
        }, "Imagen subida correctamente.");
    };

    const guardarOrden = (img: ProductoImagen) => {
        const valor = Number(ordenes[img.imagen_id]);
        if (!secuenciaValida(valor)) {
            setError("La secuencia debe ser un entero entre 0 y 32767.");
            return;
        }
        if (valor === img.imagen_orden) return;
        if (imagenes.some((o) => o.imagen_id !== img.imagen_id && o.imagen_orden === valor)) {
            setError(`Ya existe una imagen con la secuencia ${valor}. Usa las flechas para intercambiar posiciones.`);
            return;
        }
        ejecutar(
            () => actualizarImagenProducto(img.imagen_id, { imagen_orden: valor }),
            "Secuencia actualizada."
        );
    };

    // Intercambia con la vecina y renumera todo de 1 a n (también corrige secuencias repetidas)
    const mover = (indice: number, delta: -1 | 1) => {
        const destino = indice + delta;
        if (destino < 0 || destino >= imagenes.length) return;
        const copia = [...imagenes];
        [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
        ejecutar(
            () =>
                reordenarImagenesProducto(
                    productoId,
                    copia.map((img, idx) => ({ imagen_id: img.imagen_id, imagen_orden: idx + 1 }))
                ),
            "Secuencia actualizada."
        );
    };

    const hacerPrincipal = (img: ProductoImagen) =>
        ejecutar(
            () => actualizarImagenProducto(img.imagen_id, { imagen_principal: true }),
            "Imagen principal actualizada."
        );

    const eliminar = (img: ProductoImagen) => {
        if (!window.confirm("¿Eliminar esta imagen? También se borrará de Google Drive.")) return;
        ejecutar(() => eliminarImagenProducto(img.imagen_id), "Imagen eliminada.");
    };

    return (
        <section className="pim-section">
            <h2 className="product-detail-section-title">Imágenes del producto</h2>

            {error && <p className="pim-message pim-error" role="alert">{error}</p>}
            {exito && <p className="pim-message pim-success" role="status">{exito}</p>}

            {loading ? (
                <p className="pim-empty">Cargando imágenes...</p>
            ) : imagenes.length === 0 ? (
                <p className="pim-empty">Este producto aún no tiene imágenes.</p>
            ) : (
                <div className="pim-grid">
                    {imagenes.map((img, indice) => (
                        <article className="pim-card" key={img.imagen_id}>
                            <div className="pim-thumb-box">
                                <Miniatura id={img.imagen_id} />
                                {Boolean(img.imagen_principal) && <span className="pim-badge-main">Principal</span>}
                                {img.imagen_estado.trim() === "INA" && <span className="pim-badge-off">Inactiva</span>}
                            </div>

                            {editable ? (
                                <>
                                    <div className="pim-order-row">
                                        <label htmlFor={`orden-${img.imagen_id}`}>Secuencia</label>
                                        <input
                                            id={`orden-${img.imagen_id}`}
                                            type="number"
                                            min={0}
                                            max={32767}
                                            value={ordenes[img.imagen_id] ?? ""}
                                            disabled={ocupado}
                                            onChange={(e) =>
                                                setOrdenes((prev) => ({ ...prev, [img.imagen_id]: e.target.value }))
                                            }
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") {
                                                    e.preventDefault();
                                                    guardarOrden(img);
                                                }
                                            }}
                                        />
                                        <button
                                            type="button"
                                            className="pim-btn"
                                            disabled={ocupado}
                                            onClick={() => guardarOrden(img)}
                                        >
                                            Guardar
                                        </button>
                                    </div>

                                    <div className="pim-actions">
                                        <button
                                            type="button"
                                            className="pim-btn"
                                            aria-label="Subir posición"
                                            disabled={ocupado || indice === 0}
                                            onClick={() => mover(indice, -1)}
                                        >
                                            ↑
                                        </button>
                                        <button
                                            type="button"
                                            className="pim-btn"
                                            aria-label="Bajar posición"
                                            disabled={ocupado || indice === imagenes.length - 1}
                                            onClick={() => mover(indice, 1)}
                                        >
                                            ↓
                                        </button>
                                        {!img.imagen_principal && (
                                            <button
                                                type="button"
                                                className="pim-btn"
                                                disabled={ocupado}
                                                onClick={() => hacerPrincipal(img)}
                                            >
                                                Hacer principal
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            className="pim-btn pim-btn-danger"
                                            disabled={ocupado}
                                            onClick={() => eliminar(img)}
                                        >
                                            Eliminar
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <p className="pim-seq">Secuencia: {img.imagen_orden}</p>
                            )}
                        </article>
                    ))}
                </div>
            )}

            {editable && (
                <form className="pim-upload" onSubmit={subir}>
                    <h3>Agregar imagen</h3>

                    <div className="pim-upload-row">
                        <div className="pim-preview-box">
                            {preview ? (
                                <img src={preview} alt="Vista previa" className="pim-preview" />
                            ) : (
                                <span>Sin imagen seleccionada</span>
                            )}
                        </div>

                        <div className="pim-upload-fields">
                            <label className="pim-file">
                                Seleccionar imagen
                                <input
                                    ref={inputRef}
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.webp"
                                    onChange={handleFile}
                                    disabled={ocupado}
                                />
                            </label>

                            <label>
                                Secuencia
                                <input
                                    type="number"
                                    min={0}
                                    max={32767}
                                    value={nuevoOrden}
                                    onChange={(e) => setNuevoOrden(e.target.value)}
                                    disabled={ocupado}
                                />
                            </label>

                            <label className="pim-check">
                                <input
                                    type="checkbox"
                                    checked={nuevaPrincipal}
                                    onChange={(e) => setNuevaPrincipal(e.target.checked)}
                                    disabled={ocupado}
                                />
                                Imagen principal
                            </label>

                            <button type="submit" className="pim-btn pim-btn-primary" disabled={ocupado || !archivo}>
                                {ocupado ? "Procesando..." : "Subir imagen"}
                            </button>
                        </div>
                    </div>
                </form>
            )}
        </section>
    );
}