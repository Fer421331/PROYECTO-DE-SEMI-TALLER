
import { useEffect, useRef, useState } from "react";
import "./Home.css";
import { useAuth } from "../../hooks/useAuth";
import panHondureno from "../../assets/images/Pan-hondureno.jpg";

import {
    getCategoriasHome,
    getProductosHome,
    type CategoriaHome,
    type ProductoHome
} from "./home.service";

export default function Home() {
    const [categorias, setCategorias] = useState<CategoriaHome[]>([]);
    const [productos, setProductos] = useState<ProductoHome[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const { estaLogueado } = useAuth();
    const carruselRef = useRef<HTMLDivElement>(null);

    // Normalizar texto para facilitar la identificación de productos
    const normalizarTexto = (texto: string) =>
        texto
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");

    // Imágenes de las categorías
    const obtenerImagenCategoria = (nombre: string) => {
        const categoria = normalizarTexto(nombre);

        if (categoria.includes("lacteo")) {
            return "/img/lacteos.jpg";
        }

        if (
            categoria.includes("panaderia") ||
            categoria.includes("pan artesanal")
        ) {
            return "/img/panaderia.jpg";
        }

        if (
            categoria.includes("abarrote") ||
            categoria.includes("huevo") ||
            categoria.includes("platano")
        ) {
            return "/img/abarrotes.jpg";
        }

        return "";
    };

    // Imágenes de productos
    function obtenerImagenProducto(nombre: string) {
        const producto = normalizarTexto(nombre);

        if (producto.includes("pan hondureno")) {
            return panHondureno;
        }

        if (producto.includes("aguacate")) {
            return "/img/aguacates.webp";
        }

        if (producto.includes("queso seco")) {
            return "/img/queso-seco.jpeg";
        }

        if (
            producto.includes("queso semi seco") ||
            producto.includes("queso semiseco")
        ) {
            return "/img/quesosemiseco.webp";
        }

        if (producto.includes("queso blanco")) {
            return "/img/queso-blanco.jpg";
        }

        if (producto.includes("tortilla")) {
            return "/img/tortillaarina.jpg";
        }

        return "";
    }

    // Cargar categorías y productos desde el backend
    useEffect(() => {
        const cargarDatos = async () => {
            try {
                const [datosCategorias, datosProductos] = await Promise.all([
                    getCategoriasHome(),
                    getProductosHome()
                ]);

                const categoriasActivas = datosCategorias.filter(
                    (categoria) => categoria.categoria_estado === "ACT"
                );

                setCategorias(categoriasActivas);

                // Obtener productos activos con existencia disponible
                // No se excluyen los productos que todavía no tienen imagen.
                const productosActivos = datosProductos.filter(
                    (producto) =>
                        producto.producto_activo === "ACT" &&
                        producto.producto_estado === "ACT" &&
                        producto.producto_stock > 0
                );

                const destacados: ProductoHome[] = [];

                // Seleccionar un producto por categoría
                categoriasActivas.forEach((categoria) => {
                    const producto = productosActivos.find(
                        (item) =>
                            item.categoria_id === categoria.categoria_id
                    );

                    if (
                        producto &&
                        !destacados.some(
                            (item) => item.producto_id === producto.producto_id
                        )
                    ) {
                        destacados.push(producto);
                    }
                });

                // Completar hasta diez productos
                productosActivos.forEach((producto) => {
                    if (
                        destacados.length < 10 &&
                        !destacados.some(
                            (item) => item.producto_id === producto.producto_id
                        )
                    ) {
                        destacados.push(producto);
                    }
                });

                setProductos(destacados);

            } catch (err) {
                console.error("Error al cargar el inicio:", err);
                setError(
                    "No se pudo cargar la información. Intenta nuevamente."
                );
            } finally {
                setCargando(false);
            }
        };

        cargarDatos();
    }, []);

    // Ventajas de la tienda
    const ventajas = [
        {
            titulo: "Productos frescos",
            descripcion:
                "Seleccionamos nuestros productos para llevar frescura y calidad hasta tu mesa."
        },
        {
            titulo: "Calidad artesanal",
            descripcion:
                "Encuentra productos elaborados y seleccionados con especial cuidado."
        },
        {
            titulo: "Variedad para tu hogar",
            descripcion:
                "Lácteos, pan artesanal, huevos y plátanos en un solo lugar."
        },
        {
            titulo: "Compra fácilmente",
            descripcion:
                "Explora nuestro catálogo y encuentra lo que necesitas para tu familia."
        }
    ];

    // Desplazamiento del carrusel
    const desplazar = (direccion: number) => {
        carruselRef.current?.scrollBy({
            left: direccion * 320,
            behavior: "smooth"
        });
    };

    return (
        <main className="home-page">

            {/* PORTADA PRINCIPAL */}
            <section className="hero-home">

                <div className="hero-background-shape"></div>

                <div className="hero-overlay">
                    <h1>
                        Lo natural se disfruta
                        <span> en cada momento.</span>
                    </h1>

                    <p className="hero-subtitle">
                        Frescura, tradición y calidad para tu hogar.
                    </p>

                    <p className="hero-description">
                        Descubre nuestra variedad de productos lácteos,
                        panadería artesanal, abarrotes y más.
                        Todo lo que necesitas para disfrutar
                        de buenos alimentos cada día.
                    </p>

                    <div className="hero-buttons">
                        <a href="/catalog" className="home-btn primary">
                            Explorar catálogo
                        </a>

                        {!estaLogueado && (
                            <a href="/login" className="home-btn secondary">
                                Iniciar sesión
                            </a>
                        )}
                    </div>
                </div>

                <div className="hero-visual">
                    <div className="hero-logo">
                        <img
                            src="/img/logolacteos.png"
                            alt="Lácteos Axúme"
                        />
                    </div>
                </div>

            </section>

            {/* CATEGORÍAS */}
            <section className="home-section categories-home">

                <div className="home-section-header">
                    <h2>¿Qué encontrarás en nuestra tienda?</h2>
                    <p>
                        Productos seleccionados para acompañar
                        cada momento de tu día.
                    </p>
                </div>

                <div className="category-grid">

                    {cargando && (
                        <>
                            <div className="category-skeleton"></div>
                            <div className="category-skeleton"></div>
                            <div className="category-skeleton"></div>
                        </>
                    )}

                    {!cargando && categorias.map((categoria) => {
                        const imagen = obtenerImagenCategoria(
                            categoria.categoria_nombre
                        );

                        return (
                            <a
                                href="/catalog"
                                className="category-card"
                                key={categoria.categoria_id}
                            >
                                <div className="category-media">
                                    {imagen ? (
                                        <img
                                            src={imagen}
                                            alt={categoria.categoria_nombre}
                                        />
                                    ) : (
                                        <div className="category-placeholder">
                                            <span>
                                                {categoria.categoria_nombre}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <div className="category-overlay"></div>

                                <div className="category-content">
                                    <h3>{categoria.categoria_nombre}</h3>
                                    <span className="category-link">
                                        Explorar
                                    </span>
                                </div>
                            </a>
                        );
                    })}

                    {!cargando && categorias.length === 0 && !error && (
                        <p className="home-empty">
                            No hay categorías disponibles.
                        </p>
                    )}

                </div>

            </section>

            {/* MENSAJE DE MARCA */}
            <section className="brand-message">

                <div className="brand-message-content">
                    <span>EL SABOR DE LO NATURAL</span>

                    <h2>
                        Buenos productos,
                        mejores momentos.
                    </h2>

                    <p>
                        Creemos que los pequeños detalles hacen
                        la diferencia. Por eso reunimos productos
                        para disfrutar en familia, compartir y
                        llenar tu hogar de buenos sabores.
                    </p>

                    <a href="/catalog" className="brand-link">
                        Conoce nuestros productos
                    </a>
                </div>

                <div className="brand-message-image">
                    <img
                        src={panHondureno}
                        alt="Pan hondureño artesanal"
                    />
                </div>

            </section>

            {/* PRODUCTOS DESTACADOS */}
            <section className="home-section catalog-home">

                <div className="catalog-heading">

                    <div className="home-section-header">
                        <span>SELECCIÓN ESPECIAL</span>
                        <h2>Productos destacados</h2>
                    </div>

                    <div className="carousel-controls">
                        <button
                            type="button"
                            onClick={() => desplazar(-1)}
                            aria-label="Productos anteriores"
                        >
                            Anterior
                        </button>

                        <button
                            type="button"
                            onClick={() => desplazar(1)}
                            aria-label="Productos siguientes"
                        >
                            Siguiente
                        </button>
                    </div>

                </div>

                {error && (
                    <p className="home-error">{error}</p>
                )}

                <div className="product-carousel">

                    <div className="product-grid" ref={carruselRef}>

                        {cargando && (
                            <p className="home-loading">
                                Cargando productos...
                            </p>
                        )}

                        {!cargando && productos.map((producto) => {
                            const categoria = categorias.find(
                                (item) =>
                                    item.categoria_id === producto.categoria_id
                            );

                            const imagen = obtenerImagenProducto(
                                producto.producto_nombre
                            );

                            return (
                                <article
                                    className="product-card"
                                    key={producto.producto_id}
                                >
                                    <div className="product-image">

                                        {imagen ? (
                                            <img
                                                src={imagen}
                                                alt={producto.producto_nombre}
                                            />
                                        ) : (
                                            <span>
                                                Imagen no disponible
                                            </span>
                                        )}

                                        <span className="product-label">
                                            Disponible
                                        </span>

                                    </div>

                                    <div className="product-info">

                                        <span className="product-category">
                                            {categoria?.categoria_nombre || "Producto"}
                                        </span>

                                        <h3>
                                            {producto.producto_nombre}
                                        </h3>

                                        <div className="product-bottom">

                                            <span className="product-price">
                                                L. {Number(
                                                    producto.producto_precio
                                                ).toFixed(2)}
                                            </span>

                                            <a
                                                href="/catalog"
                                                className="product-button"
                                            >
                                                Ver producto
                                            </a>

                                        </div>

                                    </div>
                                </article>
                            );
                        })}

                        {!cargando && productos.length === 0 && !error && (
                            <p className="home-empty">
                                No hay productos destacados disponibles.
                            </p>
                        )}

                    </div>

                </div>

                <div className="catalog-more">
                    <a href="/catalog" className="home-btn primary">
                        Ver todo el catálogo
                    </a>
                </div>

            </section>

            {/* VENTAJAS */}
            <section className="home-section advantages-home">

                <div className="home-section-header">
                    <h2>¿Por qué elegir Lácteos Axúme?</h2>
                    <p>
                        Queremos ser parte de los buenos momentos
                        que compartes con tu familia.
                    </p>
                </div>

                <div className="advantages-grid">

                    {ventajas.map((ventaja, index) => (
                        <article
                            className="advantage-card"
                            key={index}
                        >
                            <span className="advantage-number">
                                0{index + 1}
                            </span>

                            <h3>{ventaja.titulo}</h3>
                            <p>{ventaja.descripcion}</p>
                        </article>
                    ))}

                </div>

            </section>

        </main>
    );
}
