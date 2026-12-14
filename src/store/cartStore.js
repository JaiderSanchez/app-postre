import { create } from 'zustand';
import { productos as productosBase } from '../data/productos';

const PEDIDOS_INICIALES = [
  {
    id: 'PED-101',
    tanda: '2026-W48',
    fecha: 'Vie 27 Nov',
    cliente: 'Valentina Rojas',
    telefono: '3101234567',
    direccion: 'Cra 20 #15-40, Centro',
    notas: 'Tocar el timbre dos veces',
    metodoPago: 'transferencia',
    pagado: true,
    estado: 'pendiente',
    hora: 'Hace 12 min',
    items: [
      { nombre: 'Flan Napolitano Clásico', cantidad: 2, precio: 10000 },
      { nombre: 'Postre de Maracuyá', cantidad: 1, precio: 10000 },
    ],
  },
  {
    id: 'PED-102',
    tanda: '2026-W48',
    fecha: 'Vie 27 Nov',
    cliente: 'Andrés Castellanos',
    telefono: '3209876543',
    direccion: 'Calle 24 #19-10, La Amistad',
    notas: 'Ninguna',
    metodoPago: 'efectivo',
    pagado: false,
    estado: 'preparando',
    hora: 'Hace 38 min',
    items: [
      { nombre: 'Postre de Tres Leches', cantidad: 2, precio: 10000 },
    ],
  },
  {
    id: 'PED-103',
    tanda: '2026-W47',
    fecha: 'Sáb 21 Nov',
    cliente: 'Camila Mendoza',
    telefono: '3154567890',
    direccion: 'Cra 29 #14-08, San Martín',
    notas: 'Llamar al llegar a portería',
    metodoPago: 'transferencia',
    pagado: true,
    estado: 'entregado',
    hora: 'Sáb 21 Nov, 2:15 PM',
    items: [
      { nombre: 'Flan de Coco', cantidad: 1, precio: 10000 },
      { nombre: 'Postre de Limón', cantidad: 2, precio: 10000 },
    ],
  },
];

export const useCartStore = create((set) => ({
  // --- PERFIL ADMIN ACTIVO ---
  perfilActivo: 'Admin 1 (Ella)',
  cambiarPerfil: (perfil) => set({ perfilActivo: perfil }),

  // --- CATÁLOGO DE PRODUCTOS (CRUD) ---
  productos: productosBase.map((p, idx) => ({
    ...p,
    stock: 12 - idx,
    activo: true,
  })),

  agregarProducto: (nuevoProducto) =>
    set((state) => ({
      productos: [
        ...state.productos,
        {
          ...nuevoProducto,
          id: Date.now(),
          activo: true,
        },
      ],
    })),

  actualizarProducto: (id, datosActualizados) =>
    set((state) => ({
      productos: state.productos.map((p) =>
        p.id === id ? { ...p, ...datosActualizados } : p
      ),
    })),

  eliminarProducto: (id) =>
    set((state) => ({
      productos: state.productos.filter((p) => p.id !== id),
    })),

  ajustarStock: (id, delta) =>
    set((state) => ({
      productos: state.productos.map((p) =>
        p.id === id ? { ...p, stock: Math.max(0, p.stock + delta) } : p
      ),
    })),

  toggleProductoActivo: (id) =>
    set((state) => ({
      productos: state.productos.map((p) =>
        p.id === id ? { ...p, activo: !p.activo } : p
      ),
    })),

  // --- CARRITO DE COMPRAS ---
  carrito: [],

  agregarAlCarrito: (producto) =>
    set((state) => {
      const existe = state.carrito.find((item) => item.id === producto.id);
      if (existe) {
        return {
          carrito: state.carrito.map((item) =>
            item.id === producto.id
              ? { ...item, cantidad: item.cantidad + 1 }
              : item
          ),
        };
      }
      return { carrito: [...state.carrito, { ...producto, cantidad: 1 }] };
    }),

  disminuirCantidad: (id) =>
    set((state) => ({
      carrito: state.carrito.map((item) =>
        item.id === id && item.cantidad > 1
          ? { ...item, cantidad: item.cantidad - 1 }
          : item
      ),
    })),

  eliminarDelCarrito: (id) =>
    set((state) => ({
      carrito: state.carrito.filter((item) => item.id !== id),
    })),

  vaciarCarrito: () => set({ carrito: [] }),

  // --- PEDIDOS ---
  pedidos: PEDIDOS_INICIALES,

  crearPedido: (nuevoPedido) =>
    set((state) => {
      const consecutivo = 101 + state.pedidos.length;
      const ordenCreada = {
        id: `PED-${consecutivo}`,
        tanda: '2026-W48', // Tanda actual por defecto en el prototipo
        fecha: 'Hoy',
        hora: 'Recién creado',
        estado: 'pendiente',
        pagado: false,
        ...nuevoPedido,
      };

      // Descontar stock automáticamente
      const productosActualizados = state.productos.map((prod) => {
        const comprado = nuevoPedido.items.find((i) => i.id === prod.id);
        return comprado
          ? { ...prod, stock: Math.max(0, prod.stock - comprado.cantidad) }
          : prod;
      });

      return {
        pedidos: [ordenCreada, ...state.pedidos],
        productos: productosActualizados,
      };
    }),

  cambiarEstadoPedido: (id, nuevoEstado) =>
    set((state) => ({
      pedidos: state.pedidos.map((p) =>
        p.id === id ? { ...p, estado: nuevoEstado } : p
      ),
    })),

  toggleVerificadoPago: (id) =>
    set((state) => ({
      pedidos: state.pedidos.map((p) =>
        p.id === id ? { ...p, pagado: !p.pagado } : p
      ),
    })),

  // --- CONFIGURACIÓN DE PAGOS ---
  datosPago: {
    titular: 'Emprendimiento Yummy Postres',
    nequi: '320 000 0000',
    llaveBreB: '@llavebre-be',
  },
  actualizarDatosPago: (nuevosDatos) => set({ datosPago: nuevosDatos }),
}));
