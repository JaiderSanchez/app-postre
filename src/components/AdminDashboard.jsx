import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { productos as productosIniciales } from '../data/productos';

const PEDIDOS_DEMO = [
  {
    id: 'PED-101',
    cliente: 'Valentina Rojas',
    telefono: '573100000000',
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
    cliente: 'Andrés Castellanos',
    telefono: '573100000000',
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
    cliente: 'Camila Mendoza',
    telefono: '573100000000',
    direccion: 'Cra 29 #14-08, San Martín',
    notas: 'Llamar al llegar al portería',
    metodoPago: 'transferencia',
    pagado: true,
    estado: 'entregado',
    hora: 'Hoy, 2:15 PM',
    items: [
      { nombre: 'Flan de Coco', cantidad: 1, precio: 10000 },
      { nombre: 'Postre de Limón', cantidad: 2, precio: 10000 },
    ],
  },
];

const ESTADOS_BADGE = {
  pendiente: {
    label: 'Pendiente',
    classes: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  preparando: {
    label: 'Preparando',
    classes: 'bg-[#B97845]/15 text-[#75452E] border-[#B97845]/40',
  },
  entregado: {
    label: 'Entregado',
    classes: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
};

export const AdminDashboard = ({ onBackToStore }) => {
  const [activeTab, setActiveTab] = useState('pedidos'); // 'pedidos' | 'catalogo' | 'pagos'
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [pedidos, setPedidos] = useState(PEDIDOS_DEMO);

  // Stock y disponibilidad de ejemplo por producto
  const [catalogo, setCatalogo] = useState(() =>
    productosIniciales.map((prod, idx) => ({
      ...prod,
      stock: 12 - idx * 2,
      activo: true,
    }))
  );

  // Datos de cobro editables
  const [datosPago, setDatosPago] = useState({
    nequi: '320 000 0000',
    llaveBreB: '@llavebre-be',
    titular: 'Emprendimiento Yummy',
  });

  const calcularTotalPedido = (items) =>
    items.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  const metrics = useMemo(() => {
    const ventasTotales = pedidos.reduce(
      (sum, p) => sum + calcularTotalPedido(p.items),
      0
    );
    const totalTransferencia = pedidos
      .filter((p) => p.metodoPago === 'transferencia')
      .reduce((sum, p) => sum + calcularTotalPedido(p.items), 0);
    const totalEfectivo = pedidos
      .filter((p) => p.metodoPago === 'efectivo')
      .reduce((sum, p) => sum + calcularTotalPedido(p.items), 0);
    const pedidosActivos = pedidos.filter((p) => p.estado !== 'entregado').length;

    return { ventasTotales, totalTransferencia, totalEfectivo, pedidosActivos };
  }, [pedidos]);

  const pedidosFiltrados = useMemo(() => {
    return pedidos.filter((p) => {
      const coincideEstado =
        filtroEstado === 'todos' ? true : p.estado === filtroEstado;
      const q = busqueda.trim().toLowerCase();
      const coincideBusqueda =
        !q ||
        p.cliente.toLowerCase().includes(q) ||
        p.direccion.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q);
      return coincideEstado && coincideBusqueda;
    });
  }, [pedidos, filtroEstado, busqueda]);

  const cambiarEstadoPedido = (id, nuevoEstado) => {
    setPedidos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, estado: nuevoEstado } : p))
    );
  };

  const toggleVerificadoPago = (id) => {
    setPedidos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, pagado: !p.pagado } : p))
    );
  };

  const ajustarStock = (id, delta) => {
    setCatalogo((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, stock: Math.max(0, item.stock + delta) }
          : item
      )
    );
  };

  const toggleProductoActivo = (id) => {
    setCatalogo((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, activo: !item.activo } : item
      )
    );
  };

  return (
    <div className="min-h-screen bg-[#FFF8EF] text-[#39251E] pb-16">
      {/* Barra superior */}
      <header className="sticky top-0 z-30 bg-[#FFF8EF]/95 backdrop-blur-md border-b border-[#39251E]/10">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#B97845]/15 text-[#75452E]">
                <i className="bx bxs-dashboard"></i> Panel de Encargos
              </span>
              <span className="text-xs text-[#39251E]/60">Prototipo UI/UX</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#39251E] mt-1">
              Yummy Postres · Administración
            </h1>
          </div>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBackToStore}
            className="bg-[#FFFFFF] hover:bg-[#FFF8EF] text-[#39251E] border border-[#39251E]/20 px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <i className="bx bx-storefront text-lg text-[#75452E]"></i>
            Ver Tienda
          </motion.button>
        </div>

        {/* Pestañas de navegación */}
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex gap-2 overflow-x-auto pb-3">
          {[
            { id: 'pedidos', label: 'Pedidos', icon: 'bx-receipt' },
            { id: 'catalogo', label: 'Sabores y Stock', icon: 'bx-cookie' },
            { id: 'pagos', label: 'Nequi y Bre-B', icon: 'bx-wallet' },
          ].map((tab) => {
            const activa = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                  activa
                    ? 'bg-[#75452E] text-white shadow-sm'
                    : 'bg-[#FFFFFF] text-[#39251E]/75 hover:text-[#39251E] border border-[#39251E]/10'
                }`}
              >
                <i className={`bx ${tab.icon} text-lg`}></i>
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-8 pt-6 space-y-8">
        {/* Tarjetas de métricas (KPIs) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#FFFFFF] p-5 rounded-2xl border border-[#39251E]/10 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[#39251E]/60">
              Ventas de la tanda
            </p>
            <p className="text-2xl font-extrabold text-[#B97845] mt-1">
              ${metrics.ventasTotales.toLocaleString('es-CO')}
            </p>
            <p className="text-xs text-[#39251E]/65 mt-2">
              {pedidos.length} pedidos registrados
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 }}
            className="bg-[#FFFFFF] p-5 rounded-2xl border border-[#39251E]/10 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[#39251E]/60">
              Transferencias (Nequi / Bre-B)
            </p>
            <p className="text-2xl font-extrabold text-[#39251E] mt-1">
              ${metrics.totalTransferencia.toLocaleString('es-CO')}
            </p>
            <p className="text-xs text-[#75452E] mt-2 font-medium">
              Pagos digitales
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="bg-[#FFFFFF] p-5 rounded-2xl border border-[#39251E]/10 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[#39251E]/60">
              Efectivo en entrega
            </p>
            <p className="text-2xl font-extrabold text-[#39251E] mt-1">
              ${metrics.totalEfectivo.toLocaleString('es-CO')}
            </p>
            <p className="text-xs text-[#39251E]/65 mt-2">
              Cobro al recibir
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="bg-[#FFFFFF] p-5 rounded-2xl border border-[#39251E]/10 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[#39251E]/60">
              Por preparar / entregar
            </p>
            <p className="text-2xl font-extrabold text-[#75452E] mt-1">
              {metrics.pedidosActivos}
            </p>
            <p className="text-xs text-[#39251E]/65 mt-2">
              Pendientes o en cocina
            </p>
          </motion.div>
        </section>

        {/* VISTA 1: PEDIDOS */}
        {activeTab === 'pedidos' && (
          <section className="space-y-5">
            {/* Barra de búsqueda y filtros */}
            <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#39251E]/10 shadow-sm flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
              <div className="relative flex-1">
                <i className="bx bx-search absolute left-3.5 top-1/2 -translate-y-1/2 text-[#39251E]/50 text-xl"></i>
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por cliente, barrio o código (ej. PED-101)..."
                  className="w-full bg-[#FFF8EF] border border-[#39251E]/15 text-[#39251E] rounded-xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-[#75452E]"
                />
              </div>

              <div className="flex gap-2 overflow-x-auto">
                {[
                  { key: 'todos', label: 'Todos' },
                  { key: 'pendiente', label: 'Pendientes' },
                  { key: 'preparando', label: 'Preparando' },
                  { key: 'entregado', label: 'Entregados' },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setFiltroEstado(f.key)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      filtroEstado === f.key
                        ? 'bg-[#75452E] text-white'
                        : 'bg-[#FFF8EF] text-[#39251E]/75 hover:text-[#39251E]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Listado de pedidos */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <AnimatePresence>
                {pedidosFiltrados.map((pedido) => {
                  const totalPedido = calcularTotalPedido(pedido.items);
                  const badge = ESTADOS_BADGE[pedido.estado];

                  return (
                    <motion.article
                      key={pedido.id}
                      layout
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="bg-[#FFFFFF] rounded-2xl border border-[#39251E]/10 p-5 shadow-sm flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-xs font-bold text-[#B97845]">
                              {pedido.id} · {pedido.hora}
                            </span>
                            <h3 className="text-lg font-bold text-[#39251E]">
                              {pedido.cliente}
                            </h3>
                          </div>
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-full border ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                        </div>

                        <p className="text-sm text-[#39251E]/80 flex items-start gap-1.5">
                          <i className="bx bx-map text-[#75452E] text-lg shrink-0 mt-0.5"></i>
                          <span>{pedido.direccion}</span>
                        </p>

                        {pedido.notas && pedido.notas !== 'Ninguna' && (
                          <p className="text-xs bg-[#FFF8EF] text-[#75452E] p-2.5 rounded-xl border border-[#B97845]/25">
                            <strong>Nota:</strong> {pedido.notas}
                          </p>
                        )}

                        <div className="border-t border-[#39251E]/10 pt-3 space-y-1.5">
                          {pedido.items.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex justify-between text-sm text-[#39251E]"
                            >
                              <span>
                                <strong>{item.cantidad}x</strong> {item.nombre}
                              </span>
                              <span className="font-semibold text-[#39251E]/80">
                                ${(item.precio * item.cantidad).toLocaleString('es-CO')}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="border-t border-[#39251E]/10 pt-3 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-lg bg-[#FFF8EF] text-[#75452E] border border-[#39251E]/10">
                              {pedido.metodoPago}
                            </span>
                            <button
                              onClick={() => toggleVerificadoPago(pedido.id)}
                              className={`text-xs font-semibold px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                                pedido.pagado
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-rose-50 text-rose-800 border-rose-200'
                              }`}
                            >
                              {pedido.pagado ? 'Pago verificado' : 'Por cobrar'}
                            </button>
                          </div>
                          <span className="text-lg font-extrabold text-[#B97845]">
                            ${totalPedido.toLocaleString('es-CO')}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={pedido.estado}
                            onChange={(e) =>
                              cambiarEstadoPedido(pedido.id, e.target.value)
                            }
                            className="flex-1 bg-[#FFF8EF] border border-[#39251E]/20 text-[#39251E] text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-[#75452E]"
                          >
                            <option value="pendiente">Marcar: Pendiente</option>
                            <option value="preparando">Marcar: Preparando</option>
                            <option value="entregado">Marcar: Entregado</option>
                          </select>

                          <a
                            href={`https://wa.me/${pedido.telefono}`}
                            target="_blank"
                            rel="noreferrer"
                            title="Escribir por WhatsApp"
                            className="bg-[#75452E] hover:bg-[#59331F] text-white p-2 rounded-xl transition-colors flex items-center justify-center"
                          >
                            <i className="bx bxl-whatsapp text-xl"></i>
                          </a>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </div>
          </section>
        )}

        {/* VISTA 2: SABORES Y STOCK */}
        {activeTab === 'catalogo' && (
          <section className="bg-[#FFFFFF] rounded-2xl border border-[#39251E]/10 p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#39251E]/10 pb-3">
              <div>
                <h2 className="text-xl font-bold text-[#39251E]">
                  Disponibilidad de la Tanda
                </h2>
                <p className="text-sm text-[#39251E]/70">
                  Controla las unidades disponibles para evitar pedidos sin stock.
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#39251E]/10">
              {catalogo.map((prod) => (
                <div
                  key={prod.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={prod.imagen}
                      alt={prod.nombre}
                      className="w-14 h-14 rounded-xl object-cover border border-[#39251E]/10"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-[#39251E]">{prod.nombre}</h3>
                        <span className="text-[11px] uppercase font-semibold px-2 py-0.5 rounded-full bg-[#FFF8EF] text-[#75452E]">
                          {prod.categoria}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#B97845]">
                        ${prod.precio.toLocaleString('es-CO')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="flex items-center gap-2 bg-[#FFF8EF] border border-[#39251E]/15 rounded-xl px-2.5 py-1.5">
                      <button
                        onClick={() => ajustarStock(prod.id, -1)}
                        className="text-[#75452E] hover:text-[#59331F] cursor-pointer"
                      >
                        <i className="bx bx-minus"></i>
                      </button>
                      <span className="text-sm font-bold min-w-[4.5rem] text-center">
                        {prod.stock} disp.
                      </span>
                      <button
                        onClick={() => ajustarStock(prod.id, 1)}
                        className="text-[#75452E] hover:text-[#59331F] cursor-pointer"
                      >
                        <i className="bx bx-plus"></i>
                      </button>
                    </div>

                    <button
                      onClick={() => toggleProductoActivo(prod.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                        prod.activo
                          ? 'bg-[#75452E] text-white'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {prod.activo ? 'Visible en menú' : 'Pausado'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* VISTA 3: NEQUI Y BRE-B */}
        {activeTab === 'pagos' && (
          <section className="bg-[#FFFFFF] rounded-2xl border border-[#39251E]/10 p-6 shadow-sm max-w-xl space-y-4">
            <h2 className="text-xl font-bold text-[#39251E]">
              Datos de Transferencia para Clientes
            </h2>
            <p className="text-sm text-[#39251E]/70">
              Estos datos se muestran en el carrito cuando el cliente elige pagar por transferencia.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-[#39251E]/70 mb-1">
                  Titular
                </label>
                <input
                  type="text"
                  value={datosPago.titular}
                  onChange={(e) =>
                    setDatosPago({ ...datosPago, titular: e.target.value })
                  }
                  className="w-full bg-[#FFF8EF] border border-[#39251E]/20 rounded-xl px-4 py-2 text-sm text-[#39251E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#39251E]/70 mb-1">
                  Número Nequi
                </label>
                <input
                  type="text"
                  value={datosPago.nequi}
                  onChange={(e) =>
                    setDatosPago({ ...datosPago, nequi: e.target.value })
                  }
                  className="w-full bg-[#FFF8EF] border border-[#39251E]/20 rounded-xl px-4 py-2 text-sm text-[#39251E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#39251E]/70 mb-1">
                  Llave Bre-B
                </label>
                <input
                  type="text"
                  value={datosPago.llaveBreB}
                  onChange={(e) =>
                    setDatosPago({ ...datosPago, llaveBreB: e.target.value })
                  }
                  className="w-full bg-[#FFF8EF] border border-[#39251E]/20 rounded-xl px-4 py-2 text-sm text-[#39251E]"
                />
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
