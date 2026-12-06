import { useEffect, useState } from "react";
import type { ProductoGuardado } from "./useFavorites";

export interface ItemCarrito extends ProductoGuardado {
    cantidad: number;
}

const CLAVE = "carrito";

function leer(): ItemCarrito[] {
    try {
        const raw = localStorage.getItem(CLAVE);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

export function useCart() {

    const [carrito, setCarrito] = useState<ItemCarrito[]>(leer);

    // Guardar y notificar cambios
    useEffect(() => {
        localStorage.setItem(CLAVE, JSON.stringify(carrito));

        window.dispatchEvent(new Event("carritoActualizado"));
    }, [carrito]);

    // Sincronizar los componentes
    useEffect(() => {
        const actualizarCarrito = () => {
            const nuevoCarrito = leer();

            setCarrito((actual) =>
                JSON.stringify(actual) === JSON.stringify(nuevoCarrito)
                    ? actual
                    : nuevoCarrito
            );
        };

        window.addEventListener("carritoActualizado", actualizarCarrito);

        return () => {
            window.removeEventListener(
                "carritoActualizado",
                actualizarCarrito
            );
        };
    }, []);

    // Agregar producto
    const agregarAlCarrito = (producto: ProductoGuardado): boolean => {

        const existente = carrito.find((i) => i.id === producto.id);

        const cantidadActual = existente?.cantidad ?? 0;

        if (cantidadActual >= producto.stock) return false;

        setCarrito((actuales) => {
            const productoExistente = actuales.find(
                (i) => i.id === producto.id
            );

            if (productoExistente) {
                return actuales.map((i) =>
                    i.id === producto.id
                        ? { ...i, cantidad: i.cantidad + 1 }
                        : i
                );
            }

            return [...actuales, { ...producto, cantidad: 1 }];
        });

        return true;
    };

    // Restar una unidad
    const disminuirCantidad = (id: number | string) => {
        setCarrito((actuales) =>
            actuales
                .map((i) =>
                    i.id === id
                        ? { ...i, cantidad: i.cantidad - 1 }
                        : i
                )
                .filter((i) => i.cantidad > 0)
        );
    };

    // Eliminar completamente un producto
    const eliminarDelCarrito = (id: number | string) => {
        setCarrito((actuales) =>
            actuales.filter((i) => i.id !== id)
        );
    };

    // Vaciar carrito
    const vaciarCarrito = () => {
        setCarrito([]);
    };

    // Total de unidades
    const totalItems = carrito.reduce(
        (suma, i) => suma + i.cantidad,
        0
    );

    return {
        carrito,
        agregarAlCarrito,
        disminuirCantidad,
        eliminarDelCarrito,
        vaciarCarrito,
        totalItems
    };
}