const POPULAR = [['$10 de descuento', 45], ['Bebida gratis', 35], ['Postre gratis', 20]]; // ejemplo hasta tener catálogo (Fase 3)
const GROWTH = { labels: ['Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre'], data: [580, 670, 850, 950, 1050, 1248] }; // ejemplo

$('#popular').innerHTML = POPULAR.map(p => `<div class="pop"><div><span>${p[0]}</span><b>${p[1]}%</b></div><div class="track"><i style="width:${p[1]}%"></i></div></div>`).join('');
if (window.Chart) new Chart($('#chart'), {
  type: 'line',
  data: { labels: GROWTH.labels, datasets: [{ data: GROWTH.data, borderColor: '#E9AE32', backgroundColor: 'rgba(245,204,117,.3)', fill: true, tension: .35, pointBackgroundColor: '#171717' }] },
  options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, max: 1500 } } }
});

function renderDash() {
  const { clientes, movimientos, config } = Store.get();
  const sem = Date.now() - 7 * 864e5, mes = Date.now() - 30 * 864e5;
  const suma = a => a.reduce((s, m) => s + m.puntos, 0);
  const emit = movimientos.filter(m => m.puntos > 0), usados = movimientos.filter(m => m.puntos < 0);
  const canjes = movimientos.filter(m => m.tipo === 'canje');
  const activos = new Set(movimientos.filter(m => new Date(m.fecha) > mes).map(m => m.clienteId)).size;
  const S = [
    ['C', num(clientes.length), 'Clientes registrados', `${clientes.filter(c => new Date(c.creado) > sem).length} nuevos esta semana`],
    ['P', num(suma(emit)), 'Puntos emitidos', `${num(suma(emit.filter(m => new Date(m.fecha) > sem)))} esta semana`],
    ['R', num(canjes.length), 'Recompensas canjeadas', `${canjes.filter(m => new Date(m.fecha) > sem).length} esta semana`],
    ['A', num(activos), 'Clientes activos', `${clientes.length ? Math.round(activos / clientes.length * 100) : 0}% del total (30 días)`]
  ];
  $('#stats').innerHTML = S.map(s => `<div class="panel stat"><div class="ic">${s[0]}</div><b>${s[1]}</b><span>${s[2]}</span><em class="up" style="font-style:normal">↑ ${s[3]}</em></div>`).join('');
  const nombre = id => { const c = Store.cliente(id); return c ? esc(c.nombre) : '—'; };
  $('#activity').innerHTML = Store.ordenados().slice(0, 6).map(m =>
    `<tr><td>${nombre(m.clienteId)}</td><td>${ACT[m.tipo]}</td><td>${m.puntos > 0 ? '+' : ''}${num(m.puntos)}</td><td><span class="tag ${m.tipo === 'canje' ? 'red' : ''}">${m.tipo === 'canje' ? 'Canjeado' : 'Completado'}</span></td></tr>`).join('');
  $('#s-emit').textContent = num(suma(emit)); $('#s-canj').textContent = num(-suma(usados));
  $('#s-ent').textContent = num(canjes.length); $('#s-tx').textContent = num(movimientos.length);
  $('#cfg-pesos').value = config.pesosPorPunto; $('#cfg-meta').value = config.meta;
}

const titles = { dashboard: 'Dashboard de Fidelización', clientes: 'Clientes', puntos: 'Puntos y recompensas', promos: 'Promociones', reportes: 'Reportes', config: 'Configuración' };
function renderClientes() {
  const ord = Store.ordenados();
  $('#tabla-clientes').innerHTML = Store.get().clientes.map(c => {
    const ult = ord.find(m => m.clienteId === c.id);
    return `<tr><td>${esc(c.nombre)}</td><td>${esc(c.telefono)}</td><td>${num(Store.saldo(c.id))}</td><td>${ult ? fecha(ult.fecha) : '—'}</td></tr>`;
  }).join('');
}
$$('.nav').forEach(b => b.onclick = () => {
  $$('.nav').forEach(x => x.classList.toggle('on', x === b));
  $$('.sec').forEach(s => s.classList.toggle('hidden', s.id !== 'sec-' + b.dataset.sec));
  $('#title').textContent = titles[b.dataset.sec];
  if (b.dataset.sec === 'clientes') renderClientes();
});
$$('[data-toast]').forEach(b => b.onclick = () => toast(b.dataset.toast));
$('#history').onclick = () => modal('Historial de transacciones',
  Store.ordenados().slice(0, 10).map(m => { const c = Store.cliente(m.clienteId); return `${fecha(m.fecha)} · ${c ? esc(c.nombre) : '—'}: ${ACT[m.tipo]} (${m.puntos > 0 ? '+' : ''}${num(m.puntos)})`; }).join('<br>'),
  [{ label: 'Cerrar' }]);
$('#cfg-guardar').onclick = () => {
  try { Store.guardarConfig({ pesosPorPunto: parseFloat($('#cfg-pesos').value), meta: parseInt($('#cfg-meta').value, 10) }); toast('Cambios guardados'); renderDash(); }
  catch (e) { toast(e.message); }
};
$('#cfg-reset').onclick = () => modal('Restablecer datos de demo', 'Se borrarán las compras y clientes agregados y volverán los datos de ejemplo.',
  [{ label: 'Restablecer', run: () => { Store.reset(); renderDash(); renderClientes(); toast('Datos restablecidos'); } }, { label: 'Cancelar', ghost: true }]);
window.addEventListener('storage', () => { renderDash(); renderClientes(); });
renderDash(); renderClientes();
