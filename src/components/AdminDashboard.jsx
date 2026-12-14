import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useCartStore } from '../store/cartStore';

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

const TANDAS_DISPONIBLES = [
  { id: '2026-W48', label: 'Tanda Actual (Jue 26 – Sáb 28 Nov)' },
  { id: '2026-W47', label: 'Tanda Anterior (Jue 19 – Sáb 21 Nov)' },
  { id: 'todas', label: 'Todas las tandas (Historial)' },
];

export const AdminDashboard = ({ onBackToStore }) => {
  const {
    perfilActivo,
    cambiarPerfil,
    productos,
    agregarProducto,
    actualizarProducto,
    eliminarProducto,
    ajustarStock,
    toggleProductoActivo,
    pedidos,
    cambiarEstadoPedido,
    toggleVerificadoPago,
    datosPago,
    actualizarDatosPago,
  } = useCartStore();

  const [activeTab, setActiveTab] = useState('pedidos');
  const [tandaSeleccionada, setTandaSeleccionada] = useState('2026-W48');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [busqueda, setBusqueda] = useState('');

  // Estados para catálogo y CRUD
  const [filtroCategoria, setFiltroCategoria] = useState('todos');
  const [modalProductoOpen, setModalProductoOpen] = useState(false);
  const [productoEditando, setProductoEditando] = useState(null);
  const [formProducto, setFormProducto] = useState({
    nombre: '',
    categoria: 'flanes',
    precio: 10000,
    stock: 10,
    descripcion: '',
    imagen: '',
  });
  const [errorImagen, setErrorImagen] = useState('');

  const calcularTotalPedido = (items) =>
    items.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  // Filtrar primero por Tanda / Semana
  const pedidosPorTanda = useMemo(() => {
    if (tandaSeleccionada === 'todas') return pedidos;
    return pedidos.filter((p) => p.tanda === tandaSeleccionada);
  }, [pedidos, tandaSeleccionada]);

  // Métricas calculadas según la tanda elegida
  const metrics = useMemo(() => {
    const ventasTotales = pedidosPorTanda.reduce(
      (sum, p) => sum + calcularTotalPedido(p.items),
      0
    );
    const totalTransferencia = pedidosPorTanda
      .filter((p) => p.metodoPago === 'transferencia')
      .reduce((sum, p) => sum + calcularTotalPedido(p.items), 0);
    const totalEfectivo = pedidosPorTanda
      .filter((p) => p.metodoPago === 'efectivo')
      .reduce((sum, p) => sum + calcularTotalPedido(p.items), 0);
    const pedidosActivos = pedidosPorTanda.filter(
      (p) => p.estado !== 'entregado'
    ).length;

    return { ventasTotales, totalTransferencia, totalEfectivo, pedidosActivos };
  }, [pedidosPorTanda]);

  const pedidosFiltrados = useMemo(() => {
    return pedidosPorTanda.filter((p) => {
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
  }, [pedidosPorTanda, filtroEstado, busqueda]);

  const productosFiltrados = useMemo(() => {
    if (filtroCategoria === 'todos') return productos;
    return productos.filter((p) => p.categoria === filtroCategoria);
  }, [productos, filtroCategoria]);

  // --- EXPORTAR RESUMEN EN PDF ---
  const exportarResumenPDF = () => {
    const doc = new jsPDF();
    const tandaInfo =
      TANDAS_DISPONIBLES.find((t) => t.id === tandaSeleccionada)?.label ||
      tandaSeleccionada;

    doc.setFontSize(18);
    doc.setTextColor(57, 37, 30);
    doc.text('Yummy Postres - Resumen de Ventas', 14, 20);

    doc.setFontSize(11);
    doc.setTextColor(117, 69, 46);
    doc.text(`Periodo: ${tandaInfo}`, 14, 28);
    doc.text(
      `Generado por: ${perfilActivo} · Fecha: ${new Date().toLocaleDateString(
        'es-CO'
      )}`,
      14,
      34
    );

    // Bloque de totales
    doc.setFontSize(11);
    doc.setTextColor(30, 30, 30);
    doc.text(
      `Total Vendido: $${metrics.ventasTotales.toLocaleString('es-CO')}`,
      14,
      44
    );
    doc.text(
      `Transferencias (Nequi / Bre-B): $${metrics.totalTransferencia.toLocaleString(
        'es-CO'
      )}`,
      14,
      50
    );
    doc.text(
      `Efectivo: $${metrics.totalEfectivo.toLocaleString('es-CO')}`,
      14,
      56
    );

    const rows = pedidosPorTanda.map((p) => [
      p.id,
      p.cliente,
      p.items.map((i) => `${i.cantidad}x ${i.nombre}`).join(', '),
      p.metodoPago.toUpperCase(),
      p.pagado ? 'Sí' : 'Pendiente',
      p.estado.toUpperCase(),
      `$${calcularTotalPedido(p.items).toLocaleString('es-CO')}`,
    ]);

    autoTable(doc, {
      startY: 64,
      head: [['ID', 'Cliente', 'Productos', 'Pago', 'Verif.', 'Estado', 'Total']],
      body: rows,
      headStyles: { fillColor: [117, 69, 46] },
      styles: { fontSize: 8.5 },
    });

    doc.save(`resumen-ventas-${tandaSeleccionada}.pdf`);
  };

  // --- MANEJO DE FORMULARIO CRUD PRODUCTOS ---
  const abrirCrearProducto = () => {
    setProductoEditando(null);
    setErrorImagen('');
    setFormProducto({
      nombre: '',
      categoria: 'flanes',
      precio: 10000,
      stock: 10,
      descripcion: '',
      imagen: '/flanes/flan-napolitano.jpg',
    });
    setModalProductoOpen(true);
  };

  const abrirEditarProducto = (prod) => {
    setProductoEditando(prod);
    setErrorImagen('');
    setFormProducto({
      nombre: prod.nombre,
      categoria: prod.categoria,
      precio: prod.precio,
      stock: prod.stock,
      descripcion: prod.descripcion,
      imagen: prod.imagen,
    });
    setModalProductoOpen(true);
  };

  const handleSeleccionarImagen = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar que sea imagen y no supere 2 MB
    if (!file.type.startsWith('image/')) {
      setErrorImagen('Solo se permiten archivos de imagen (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorImagen(
        'La imagen supera los 2 MB. Comprímela antes de subirla para cuidar el almacenamiento.'
      );
      return;
    }

    setErrorImagen('');
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormProducto((prev) => ({ ...prev, imagen: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const guardarProducto = (e) => {
    e.preventDefault();
    if (!formProducto.nombre.trim()) return;

    const payload = {
      ...formProducto,
      precio: Number(formProducto.precio),
      stock: Number(formProducto.stock),
    };

    if (productoEditando) {
      actualizarProducto(productoEditando.id, payload);
    } else {
      agregarProducto(payload);
    }
    setModalProductoOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FFF8EF] text-[#39251E] pb-16">
      {/* Barra superior */}
      <header className="sticky top-0 z-30 bg-[#FFF8EF]/95 backdrop-blur-md border-b border-[#39251E]/10">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#B97845]/15 text-[#75452E]">
                <i className="bx bxs-dashboard"></i> Panel de Encargos
              </span>

              {/* Selector de Perfil (Él / Ella) */}
              <div className="inline-flex items-center gap-1.5 bg-[#FFFFFF] border border-[#39251E]/15 rounded-full px-3 py-1 text-xs font-semibold text-[#39251E]">
                <i className="bx bx-user-circle text-[#75452E] text-base"></i>
                <select
                  value={perfilActivo}
                  onChange={(e) => cambiarPerfil(e.target.value)}
                  className="bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="Admin 1 (Ella)">Perfil: Ella</option>
                  <option value="Admin 2 (Él)">Perfil: Él</option>
                </select>
              </div>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#39251E] mt-1">
              Yummy Postres · Administración
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              onClick={exportarResumenPDF}
              className="bg-[#75452E] hover:bg-[#59331F] text-white px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <i className="bx bxs-file-pdf text-lg"></i>
              Exportar PDF
            </motion.button>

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
        </div>

        {/* Pestañas de navegación + Selector de Tanda / Semana */}
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex flex-wrap items-center justify-between gap-3 pb-3">
          <div className="flex gap-2 overflow-x-auto">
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

          {/* Filtro por Tanda / Semana */}
          <div className="flex items-center gap-2 bg-[#FFFFFF] border border-[#39251E]/15 rounded-xl px-3 py-1.5 shadow-sm">
            <i className="bx bx-calendar text-[#B97845] text-lg"></i>
            <select
              value={tandaSeleccionada}
              onChange={(e) => setTandaSeleccionada(e.target.value)}
              className="bg-transparent text-xs sm:text-sm font-bold text-[#39251E] focus:outline-none cursor-pointer"
            >
              {TANDAS_DISPONIBLES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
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
              {pedidosPorTanda.length} pedidos en este periodo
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
            <p className="text-xs text-[#39251E]/65 mt-2">Cobro al recibir</p>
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

            {pedidosFiltrados.length === 0 ? (
              <div className="bg-[#FFFFFF] rounded-2xl border border-[#39251E]/10 p-10 text-center text-[#39251E]/65">
                No hay pedidos registrados con los filtros actuales.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                <AnimatePresence>
                  {pedidosFiltrados.map((pedido) => {
                    const totalPedido = calcularTotalPedido(pedido.items);
                    const badge = ESTADOS_BADGE[pedido.estado];
                    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${pedido.direccion}, Yopal, Casanare`
                    )}`;
                    const waCliente = `https://wa.me/57${pedido.telefono.replace(
                      /\D/g,
                      ''
                    )}`;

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

                          {/* Dirección clicable a Google Maps */}
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="Abrir ubicación en Google Maps"
                            className="text-sm text-[#75452E] hover:text-[#59331F] underline decoration-[#B97845]/50 underline-offset-2 flex items-start gap-1.5 group"
                          >
                            <i className="bx bx-map text-lg shrink-0 mt-0.5 text-[#B97845]"></i>
                            <span>{pedido.direccion}</span>
                            <i className="bx bx-link-external text-xs mt-1 opacity-70 group-hover:opacity-100"></i>
                          </a>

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
                                  $
                                  {(item.precio * item.cantidad).toLocaleString(
                                    'es-CO'
                                  )}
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
                                {pedido.pagado
                                  ? 'Pago verificado'
                                  : 'Por cobrar'}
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
                              <option value="pendiente">
                                Marcar: Pendiente
                              </option>
                              <option value="preparando">
                                Marcar: Preparando
                              </option>
                              <option value="entregado">
                                Marcar: Entregado
                              </option>
                            </select>

                            <a
                              href={waCliente}
                              target="_blank"
                              rel="noreferrer"
                              title={`Escribir a ${pedido.cliente} (${pedido.telefono})`}
                              className="bg-[#75452E] hover:bg-[#59331F] text-white px-3 py-2 rounded-xl transition-colors flex items-center gap-1.5 text-xs font-bold"
                            >
                              <i className="bx bxl-whatsapp text-lg"></i>
                              Chat
                            </a>
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </section>
        )}

        {/* VISTA 2: SABORES Y STOCK (CRUD COMPLETO) */}
        {activeTab === 'catalogo' && (
          <section className="bg-[#FFFFFF] rounded-2xl border border-[#39251E]/10 p-5 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#39251E]/10 pb-4">
              <div>
                <h2 className="text-xl font-bold text-[#39251E]">
                  Disponibilidad de la Tanda
                </h2>
                <p className="text-sm text-[#39251E]/70">
                  Agrega sabores nuevos, edita precios o controla unidades
                  disponibles.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Filtro por categoría */}
                <div className="flex bg-[#FFF8EF] p-1 rounded-xl border border-[#39251E]/10">
                  {[
                    { id: 'todos', label: 'Todos' },
                    { id: 'flanes', label: 'Flanes' },
                    { id: 'postres', label: 'Postres' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setFiltroCategoria(cat.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        filtroCategoria === cat.id
                          ? 'bg-[#75452E] text-white'
                          : 'text-[#39251E]/70 hover:text-[#39251E]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={abrirCrearProducto}
                  className="bg-[#75452E] hover:bg-[#59331F] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <i className="bx bx-plus text-base"></i>
                  Nuevo Sabor
                </motion.button>
              </div>
            </div>

            {/* Nota informativa de límites de medios */}
            <div className="bg-[#FFF8EF] border border-[#B97845]/30 rounded-xl p-3 text-xs text-[#39251E]/80 flex items-center gap-2">
              <i className="bx bx-info-circle text-[#B97845] text-lg shrink-0"></i>
              <span>
                <strong>Optimización de espacio:</strong> Sube únicamente fotos
                ligeras (máx. <strong>2 MB</strong> por imagen). Para videos
                promocionales usa los estados de WhatsApp y así mantienes el
                almacenamiento 100% gratuito.
              </span>
            </div>

            <div className="divide-y divide-[#39251E]/10">
              {productosFiltrados.map((prod) => (
                <div
                  key={prod.id}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={prod.imagen}
                      alt={prod.nombre}
                      className="w-16 h-16 rounded-xl object-cover border border-[#39251E]/10 shrink-0"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-[#39251E]">
                          {prod.nombre}
                        </h3>
                        <span className="text-[11px] uppercase font-semibold px-2 py-0.5 rounded-full bg-[#FFF8EF] text-[#75452E] border border-[#39251E]/10">
                          {prod.categoria}
                        </span>
                      </div>
                      <p className="text-xs text-[#39251E]/70 line-clamp-1 mt-0.5">
                        {prod.descripcion}
                      </p>
                      <p className="text-sm font-bold text-[#B97845] mt-1">
                        ${prod.precio.toLocaleString('es-CO')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5">
                    {/* Control de Stock */}
                    <div className="flex items-center gap-2 bg-[#FFF8EF] border border-[#39251E]/15 rounded-xl px-2.5 py-1.5">
                      <button
                        onClick={() => ajustarStock(prod.id, -1)}
                        className="text-[#75452E] hover:text-[#59331F] cursor-pointer"
                      >
                        <i className="bx bx-minus"></i>
                      </button>
                      <span className="text-xs font-bold min-w-[4.5rem] text-center">
                        {prod.stock} disp.
                      </span>
                      <button
                        onClick={() => ajustarStock(prod.id, 1)}
                        className="text-[#75452E] hover:text-[#59331F] cursor-pointer"
                      >
                        <i className="bx bx-plus"></i>
                      </button>
                    </div>

                    {/* Botón Visible / Ocultado */}
                    <button
                      onClick={() => toggleProductoActivo(prod.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                        prod.activo
                          ? 'bg-[#75452E] text-white'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {prod.activo ? 'Visible en menú' : 'Ocultado'}
                    </button>

                    {/* Editar y Eliminar */}
                    <button
                      onClick={() => abrirEditarProducto(prod)}
                      title="Editar producto"
                      className="p-2 rounded-xl bg-[#FFF8EF] hover:bg-[#B97845]/20 text-[#39251E] border border-[#39251E]/15 cursor-pointer"
                    >
                      <i className="bx bx-edit-alt text-lg"></i>
                    </button>

                    <button
                      onClick={() => {
                        if (
                          window.confirm(`¿Eliminar "${prod.nombre}" del menú?`)
                        ) {
                          eliminarProducto(prod.id);
                        }
                      }}
                      title="Eliminar producto"
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer"
                    >
                      <i className="bx bx-trash text-lg"></i>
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
              Cualquier cambio aquí se refleja de inmediato en el carrito de
              compras.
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
                    actualizarDatosPago({
                      ...datosPago,
                      titular: e.target.value,
                    })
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
                    actualizarDatosPago({ ...datosPago, nequi: e.target.value })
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
                    actualizarDatosPago({
                      ...datosPago,
                      llaveBreB: e.target.value,
                    })
                  }
                  className="w-full bg-[#FFF8EF] border border-[#39251E]/20 rounded-xl px-4 py-2 text-sm text-[#39251E]"
                />
              </div>
            </div>
          </section>
        )}
      </main>

      {/* MODAL AGREGAR / EDITAR PRODUCTO */}
      <AnimatePresence>
        {modalProductoOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              className="bg-[#FFFFFF] rounded-2xl border border-[#39251E]/15 w-full max-w-md p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center border-b border-[#39251E]/10 pb-3">
                <h3 className="text-lg font-bold text-[#39251E]">
                  {productoEditando ? 'Editar Producto' : 'Agregar Nuevo Sabor'}
                </h3>
                <button
                  onClick={() => setModalProductoOpen(false)}
                  className="text-2xl text-[#39251E]/60 hover:text-[#39251E]"
                >
                  <i className="bx bx-x"></i>
                </button>
              </div>

              <form onSubmit={guardarProducto} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#39251E] mb-1">
                    Nombre del producto *
                  </label>
                  <input
                    type="text"
                    required
                    value={formProducto.nombre}
                    onChange={(e) =>
                      setFormProducto({
                        ...formProducto,
                        nombre: e.target.value,
                      })
                    }
                    placeholder="Ej: Flan de Café"
                    className="w-full bg-[#FFF8EF] border border-[#39251E]/20 rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#39251E] mb-1">
                      Categoría *
                    </label>
                    <select
                      value={formProducto.categoria}
                      onChange={(e) =>
                        setFormProducto({
                          ...formProducto,
                          categoria: e.target.value,
                        })
                      }
                      className="w-full bg-[#FFF8EF] border border-[#39251E]/20 rounded-xl px-3.5 py-2 text-sm"
                    >
                      <option value="flanes">Flanes</option>
                      <option value="postres">Postres</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#39251E] mb-1">
                      Precio (COP) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1000"
                      step="500"
                      value={formProducto.precio}
                      onChange={(e) =>
                        setFormProducto({
                          ...formProducto,
                          precio: e.target.value,
                        })
                      }
                      className="w-full bg-[#FFF8EF] border border-[#39251E]/20 rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#39251E] mb-1">
                    Unidades disponibles (Stock) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formProducto.stock}
                    onChange={(e) =>
                      setFormProducto({
                        ...formProducto,
                        stock: e.target.value,
                      })
                    }
                    className="w-full bg-[#FFF8EF] border border-[#39251E]/20 rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#39251E] mb-1">
                    Descripción breve *
                  </label>
                  <textarea
                    required
                    value={formProducto.descripcion}
                    onChange={(e) =>
                      setFormProducto({
                        ...formProducto,
                        descripcion: e.target.value,
                      })
                    }
                    placeholder="Describe textura, sabor y toppings..."
                    className="w-full bg-[#FFF8EF] border border-[#39251E]/20 rounded-xl px-3.5 py-2 text-sm h-20 resize-none"
                  ></textarea>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#39251E] mb-1">
                    Foto del producto (Máx. 2 MB)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleSeleccionarImagen}
                    className="w-full text-xs text-[#39251E] file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#75452E] file:text-white hover:file:bg-[#59331F]"
                  />
                  {errorImagen && (
                    <p className="text-xs text-rose-600 mt-1 font-medium">
                      {errorImagen}
                    </p>
                  )}
                  {formProducto.imagen && (
                    <img
                      src={formProducto.imagen}
                      alt="Vista previa"
                      className="mt-2 h-28 w-full object-cover rounded-xl border border-[#39251E]/15"
                    />
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalProductoOpen(false)}
                    className="flex-1 bg-[#FFF8EF] text-[#39251E] font-bold py-2.5 rounded-xl text-sm border border-[#39251E]/15"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-[#75452E] hover:bg-[#59331F] text-white font-bold py-2.5 rounded-xl text-sm"
                  >
                    Guardar
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
