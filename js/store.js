// Capa de datos (Fase 1). Hoy guarda en localStorage del navegador.
// Para pasar a Supabase/Firebase solo hay que reemplazar las funciones de este archivo.
const Store = (() => {
  const KEY = 'fourthcafe.v1', SES = 'fourthcafe.sesion';
  const dias = n => new Date(Date.now() - n * 864e5).toISOString();
  const mov = (id, c, tipo, puntos, monto, ticket, d) => ({ id, clienteId: c, tipo, puntos, monto, ticket, fecha: dias(d) });
  const seed = () => ({
    config: { pesosPorPunto: 1, meta: 1000 },
    clientes: [
      { id: 'c1', nombre: 'Alan', telefono: '5551110001', creado: dias(20) },
      { id: 'c2', nombre: 'María', telefono: '5551110002', creado: dias(20) },
      { id: 'c3', nombre: 'Carlos', telefono: '5551110003', creado: dias(20) },
      { id: 'c4', nombre: 'Sofía', telefono: '5551110004', creado: dias(20) }
    ],
    movimientos: [
      mov('m1', 'c2', 'compra', 1820, 1820, 'T-0001', 6),
      mov('m2', 'c4', 'compra', 560, 560, 'T-0002', 5),
      mov('m3', 'c3', 'compra', 130, 130, 'T-0003', 3),
      mov('m4', 'c1', 'compra', 450, 450, 'T-0004', 2),
      mov('m5', 'c2', 'canje', -1000, 0, '', 1)
    ]
  });
  function get() {
    try { const r = localStorage.getItem(KEY); if (r) return JSON.parse(r); } catch (e) {}
    const d = seed(); save(d); return d;
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const saldo = id => get().movimientos.filter(m => m.clienteId === id).reduce((s, m) => s + m.puntos, 0);
  const cliente = id => get().clientes.find(c => c.id === id);

  function sesion(id) {
    if (id) { try { localStorage.setItem(SES, id); } catch (e) {} return id; }
    let s = null; try { s = localStorage.getItem(SES); } catch (e) {}
    return cliente(s) ? s : get().clientes[0].id;
  }
  function buscar(q) {
    q = (q || '').trim().toLowerCase();
    return get().clientes.filter(c => !q || c.nombre.toLowerCase().includes(q) || c.telefono.includes(q));
  }
  function agregarCliente({ nombre, telefono }) {
    nombre = (nombre || '').trim(); telefono = (telefono || '').replace(/\D/g, '');
    if (!nombre) throw new Error('Escribe el nombre del cliente');
    if (telefono.length < 10) throw new Error('El teléfono debe tener 10 dígitos');
    const d = get();
    if (d.clientes.some(c => c.telefono === telefono)) throw new Error('Ese teléfono ya está registrado');
    const c = { id: uid('c'), nombre, telefono, creado: new Date().toISOString() };
    d.clientes.push(c); save(d); return c;
  }
  // Regla central: puntos = monto / pesosPorPunto (redondeado hacia abajo).
  function registrarCompra({ clienteId, monto, ticket }) {
    const d = get();
    if (!d.clientes.some(c => c.id === clienteId)) throw new Error('Selecciona un cliente');
    if (!(monto > 0)) throw new Error('Ingresa el monto de la compra');
    if (monto > 10000) throw new Error('Monto demasiado alto: requiere revisión');
    ticket = (ticket || '').trim();
    if (!ticket) throw new Error('Ingresa el número de ticket');
    if (d.movimientos.some(m => m.ticket && m.ticket.toLowerCase() === ticket.toLowerCase()))
      throw new Error('Ese ticket ya fue registrado');
    const puntos = Math.floor(monto / d.config.pesosPorPunto);
    if (puntos < 1) throw new Error('El monto no alcanza para sumar puntos');
    const m = { id: uid('m'), clienteId, tipo: 'compra', puntos, monto, ticket, fecha: new Date().toISOString() };
    d.movimientos.push(m); save(d); return m;
  }
  function canjear(clienteId) {
    const d = get();
    if (saldo(clienteId) < d.config.meta) throw new Error('Aún no tienes puntos suficientes');
    const m = { id: uid('m'), clienteId, tipo: 'canje', puntos: -d.config.meta, monto: 0, ticket: '', fecha: new Date().toISOString() };
    d.movimientos.push(m); save(d); return m;
  }
  function guardarConfig({ pesosPorPunto, meta }) {
    if (!(pesosPorPunto > 0) || !(meta > 0)) throw new Error('Los valores deben ser mayores a 0');
    const d = get(); d.config = { pesosPorPunto, meta }; save(d);
  }
  function reset() { try { localStorage.removeItem(KEY); localStorage.removeItem(SES); } catch (e) {} }
  const ordenados = () => get().movimientos.slice().sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  return { get, saldo, cliente, sesion, buscar, agregarCliente, registrarCompra, canjear, guardarConfig, reset, ordenados };
})();
