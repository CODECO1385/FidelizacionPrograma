let elegido = null;

function renderCaja() {
  const { config } = Store.get();
  const lista = Store.buscar($('#buscar').value).slice(0, 6);
  $('#resultados').innerHTML = lista.map(c =>
    `<button class="res ${c.id === elegido ? 'on' : ''}" data-id="${c.id}">${esc(c.nombre)}<small>${esc(c.telefono)} · ${num(Store.saldo(c.id))} pts</small></button>`).join('')
    || '<p class="preview">Sin resultados. Agrega al cliente abajo.</p>';
  const c = elegido && Store.cliente(elegido);
  $('#elegido').textContent = c ? `Cliente: ${c.nombre} (${num(Store.saldo(c.id))} puntos)` : 'Ningún cliente seleccionado';
  const monto = parseFloat($('#monto').value) || 0;
  $('#preview').textContent = `Sumará ${num(Math.floor(monto / config.pesosPorPunto))} puntos (1 punto por cada $${config.pesosPorPunto})`;
  $('#ultimos').innerHTML = Store.ordenados().slice(0, 8).map(m => {
    const cl = Store.cliente(m.clienteId);
    return `<tr><td>${fecha(m.fecha)}</td><td>${esc(cl ? cl.nombre : '—')}</td><td>${ACT[m.tipo]}</td><td>${m.puntos > 0 ? '+' : ''}${num(m.puntos)}</td></tr>`;
  }).join('');
}

$('#buscar').oninput = renderCaja;
$('#monto').oninput = renderCaja;
$('#resultados').onclick = e => {
  const b = e.target.closest('.res'); if (!b) return;
  elegido = b.dataset.id; renderCaja(); $('#monto').focus();
};
$('#registrar').onclick = () => {
  try {
    const m = Store.registrarCompra({ clienteId: elegido, monto: parseFloat($('#monto').value), ticket: $('#ticket').value });
    toast(`+${num(m.puntos)} puntos para ${Store.cliente(elegido).nombre}`);
    $('#monto').value = ''; $('#ticket').value = ''; renderCaja();
  } catch (e) { toast(e.message); }
};
$('#crear').onclick = () => {
  try {
    const c = Store.agregarCliente({ nombre: $('#n-nombre').value, telefono: $('#n-tel').value });
    elegido = c.id; $('#n-nombre').value = ''; $('#n-tel').value = '';
    toast(`Cliente ${c.nombre} agregado`); renderCaja();
  } catch (e) { toast(e.message); }
};
window.addEventListener('storage', renderCaja);
renderCaja();
