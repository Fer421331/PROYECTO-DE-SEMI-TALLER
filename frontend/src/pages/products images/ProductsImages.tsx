import { useEffect, useRef, useState, FormEvent, ChangeEvent } from "react";
import {
  ProductoImagen,
  ProductoImagenInput,
  getProductoImagenes,
  createProductoImagen,
  updateProductoImagen,
  deleteProductoImagen,
  getImagenUrl,
  getErrorMessage,
} from "../../services/./productsImages.service";
import "./ProductsImages.css";

interface FormState {
  producto_id: string;
  imagen_orden: string;
  imagen_principal: "true" | "false";
  imagen_estado: "ACT" | "INA";
}

const formInicial: FormState = {
  producto_id: "",
  imagen_orden: "1",
  imagen_principal: "false",
  imagen_estado: "ACT",
};

function Miniatura({ id }: { id: number }) {
  const [fallo, setFallo] = useState(false);

  if (fallo) return <span className="pimg-thumb-empty">Sin imagen</span>;

  return (
    <img
      src={getImagenUrl(id)}
      alt={`Imagen ${id}`}
      className="pimg-thumb"
      loading="lazy"
      onError={() => setFallo(true)}
    />
  );
}

export default function ProductsImages() {
  const [imagenes, setImagenes] = useState<ProductoImagen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Estados del formulario
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [formData, setFormData] = useState<FormState>(formInicial);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const cargarImagenes = async () => {
    try {
      setLoading(true);
      const data = await getProductoImagenes();
      setImagenes(Array.isArray(data) ? data : []);
      setError("");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Error al cargar las imágenes"));
      setImagenes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarImagenes();
  }, []);

  // Liberar la URL temporal de la vista previa local
  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => {
      const siguiente = { ...prev };
      siguiente[name as keyof FormState] = value as never;
      return siguiente;
    });

    setError("");
    setSuccess("");
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setArchivo(file);
    setPreview(URL.createObjectURL(file));
    setError("");
    setSuccess("");
  };

  const resetForm = () => {
    setIsEditing(false);
    setCurrentId(null);
    setFormData(formInicial);
    setArchivo(null);
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const productoId = Number(formData.producto_id);
    const orden = Number(formData.imagen_orden);

    if (!Number.isInteger(productoId) || productoId < 1) {
      setError("El ID del producto debe ser un entero positivo.");
      return;
    }

    if (!Number.isInteger(orden) || orden < 0 || orden > 32767) {
      setError("El orden debe estar entre 0 y 32767.");
      return;
    }

    if (!isEditing && !archivo) {
      setError("Debes seleccionar una imagen.");
      return;
    }

    const payload: ProductoImagenInput = {
      producto_id: productoId,
      imagen_orden: orden,
      imagen_principal: formData.imagen_principal === "true",
      imagen_estado: formData.imagen_estado,
    };

    setGuardando(true);

    try {
      if (isEditing && currentId !== null) {
        await updateProductoImagen(currentId, payload);
        setSuccess("Imagen actualizada correctamente.");
      } else if (archivo) {
        await createProductoImagen(payload, archivo);
        setSuccess("Imagen subida a Google Drive y registrada correctamente.");
      }
      resetForm();
      cargarImagenes();
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Error al guardar la imagen"));
    } finally {
      setGuardando(false);
    }
  };

  const handleEdit = (img: ProductoImagen) => {
    setIsEditing(true);
    setCurrentId(img.imagen_id);
    setFormData({
      producto_id: String(img.producto_id),
      imagen_orden: String(img.imagen_orden),
      imagen_principal: img.imagen_principal ? "true" : "false",
      imagen_estado: img.imagen_estado,
    });
    setArchivo(null);
    setPreview(getImagenUrl(img.imagen_id));
    if (fileInputRef.current) fileInputRef.current.value = "";
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("¿Estás seguro de eliminar esta imagen?")) return;

    setError("");
    setSuccess("");

    try {
      await deleteProductoImagen(id);
      setSuccess("Imagen eliminada correctamente.");
      if (currentId === id) resetForm();
      cargarImagenes();
    } catch (err: unknown) {
      setError(getErrorMessage(err, "No se pudo eliminar la imagen."));
    }
  };

  return (
    <div className="pimg-page">
      <main className="pimg-main">
        <div className="pimg-container">
          <div className="pimg-title">
            <h2>Imágenes de Productos</h2>
            <p>
              Sube, consulta y elimina las imágenes de la galería de cada
              producto.
            </p>
          </div>

          {error && (
            <div className="pimg-message pimg-error" role="alert">
              <span aria-hidden="true">!</span>
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="pimg-message pimg-success" role="status">
              <span aria-hidden="true">✓</span>
              <span>{success}</span>
            </div>
          )}

          <div className="pimg-layout">
            {/* FORMULARIO */}
            <section className="pimg-card">
              <div className="pimg-card-title">
                <h3>{isEditing ? "Editar imagen" : "Nueva imagen"}</h3>
                <p>
                  {isEditing
                    ? "Modifica los datos y guarda los cambios. El archivo no se puede reemplazar."
                    : "Selecciona la fotografía y completa los datos."}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="pimg-form">
                <div className="pimg-preview-box">
                  {preview ? (
                    <img
                      src={preview}
                      alt="Vista previa del producto"
                      className="pimg-preview"
                    />
                  ) : (
                    <div className="pimg-placeholder">
                      <span>+</span>
                      <strong>Sin imagen seleccionada</strong>
                    </div>
                  )}
                </div>

                {!isEditing && (
                  <label className="pimg-upload">
                    Seleccionar imagen
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      onChange={handleFileChange}
                      disabled={guardando}
                    />
                  </label>
                )}

                <div className="pimg-group">
                  <label htmlFor="producto_id">ID del producto *</label>
                  <input
                    id="producto_id"
                    type="number"
                    name="producto_id"
                    min={1}
                    value={formData.producto_id}
                    onChange={handleChange}
                    placeholder="Ej. 1"
                    disabled={guardando}
                  />
                </div>

                <div className="pimg-group">
                  <label htmlFor="imagen_orden">Orden de visualización *</label>
                  <input
                    id="imagen_orden"
                    type="number"
                    name="imagen_orden"
                    min={0}
                    max={32767}
                    value={formData.imagen_orden}
                    onChange={handleChange}
                    disabled={guardando}
                  />
                </div>

                <div className="pimg-group">
                  <label htmlFor="imagen_principal">Imagen principal</label>
                  <select
                    id="imagen_principal"
                    name="imagen_principal"
                    value={formData.imagen_principal}
                    onChange={handleChange}
                    disabled={guardando}
                  >
                    <option value="true">Sí</option>
                    <option value="false">No</option>
                  </select>
                </div>

                <div className="pimg-group">
                  <label htmlFor="imagen_estado">Estado</label>
                  <select
                    id="imagen_estado"
                    name="imagen_estado"
                    value={formData.imagen_estado}
                    onChange={handleChange}
                    disabled={guardando}
                  >
                    <option value="ACT">Activa</option>
                    <option value="INA">Inactiva</option>
                  </select>
                </div>

                <div className="pimg-buttons">
                  <button
                    type="submit"
                    className="pimg-button"
                    disabled={guardando}
                  >
                    {guardando
                      ? "GUARDANDO..."
                      : isEditing
                        ? "ACTUALIZAR IMAGEN"
                        : "SUBIR IMAGEN"}
                  </button>

                  {isEditing && (
                    <button
                      type="button"
                      className="pimg-button secondary"
                      onClick={resetForm}
                      disabled={guardando}
                    >
                      CANCELAR
                    </button>
                  )}
                </div>
              </form>
            </section>

            {/* TABLA */}
            <section className="pimg-card">
              <div className="pimg-card-title">
                <h3>Listado de imágenes</h3>
                <p>Consulta, edita o elimina las imágenes registradas.</p>
              </div>

              {loading ? (
                <p className="pimg-empty">Cargando imágenes...</p>
              ) : imagenes.length === 0 ? (
                <p className="pimg-empty">Aún no hay imágenes registradas.</p>
              ) : (
                <div className="pimg-table-responsive">
                  <table className="pimg-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Imagen</th>
                        <th>Producto</th>
                        <th>Orden</th>
                        <th>Principal</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {imagenes.map((img) => (
                        <tr key={img.imagen_id}>
                          <td>{img.imagen_id}</td>
                          <td>
                            <Miniatura id={img.imagen_id} />
                          </td>
                          <td className="pimg-cell-name">{img.producto_id}</td>
                          <td>{img.imagen_orden}</td>
                          <td>{img.imagen_principal ? "Sí" : "No"}</td>
                          <td>
                            <span
                              className={`pimg-badge ${
                                img.imagen_estado === "ACT" ? "act" : "ina"
                              }`}
                            >
                              {img.imagen_estado === "ACT"
                                ? "Activa"
                                : "Inactiva"}
                            </span>
                          </td>
                          <td>
                            <div className="pimg-actions">
                              <button
                                type="button"
                                onClick={() => handleEdit(img)}
                                className="pimg-btn-edit"
                              >
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(img.imagen_id)}
                                className="pimg-btn-delete"
                              >
                                Eliminar
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}