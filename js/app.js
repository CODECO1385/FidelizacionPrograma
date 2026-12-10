// Utilidades compartidas (index, caja y dashboard)
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n).toLocaleString('es-MX');
const fecha = iso => new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
const ACT = { compra: 'Compra registrada', canje: 'Canje de recompensa', ajuste: 'Ajuste de puntos' };

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.append(t); setTimeout(() => t.remove(), 2600);
}

function modal(title, html, actions) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="overlay"><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <h3>${esc(title)}</h3><p>${html}</p><div class="row"></div></div></div>`;
  const row = $('.row', root);
  actions.forEach(a => {
    const b = document.createElement('button');
    b.className = 'btn' + (a.ghost ? ' ghost' : ''); b.textContent = a.label;
    b.onclick = () => { root.innerHTML = ''; a.run && a.run(); };
    row.append(b);
  });
  $('.overlay', root).onclick = e => { if (e.target.classList.contains('overlay')) root.innerHTML = ''; };
  $('button', row).focus();
}

// ---------- App del cliente (solo index.html) ----------
if ($('#fill')) {
  const sel = $('#cliente');
  const renderApp = () => {
    const { config, clientes } = Store.get();
    const id = Store.sesion(), c = Store.cliente(id), pts = Store.saldo(id);
    sel.innerHTML = clientes.map(x => `<option value="${x.id}" ${x.id === id ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('');
    $('#hola').textContent = `Hola, ${c.nombre} 👋`;
    $('#pts').textContent = num(pts);
    $('#fill').style.width = Math.min(100, pts / config.meta * 100) + '%';
    const bar = $('.bar'); bar.setAttribute('aria-valuenow', pts); bar.setAttribute('aria-valuemax', config.meta);
    $('#falta').textContent = pts >= config.meta ? '¡Ya puedes canjear tu recompensa de $10!'
      : `Faltan ${num(config.meta - pts)} puntos para tu recompensa de $10`;
    $('#costo').textContent = `Canjea con ${num(config.meta)} puntos`;
    const mine = Store.ordenados().filter(m => m.clienteId === id).slice(0, 5);
    $('#hist').innerHTML = mine.length
      ? mine.map(m => `<li><span>${ACT[m.tipo]}<small>${fecha(m.fecha)}</small></span><b class="${m.puntos < 0 ? 'neg' : 'pos'}">${m.puntos > 0 ? '+' : ''}${num(m.puntos)}</b></li>`).join('')
      : '<li>Aún no tienes movimientos. Tu primera compra suma puntos.</li>';
  };
  let ultimo = Store.saldo(Store.sesion());
  const refrescar = () => { renderApp(); const n = Store.saldo(Store.sesion()); if (n > ultimo) toast(`+${num(n - ultimo)} puntos`); ultimo = n; };

  setTimeout(renderApp, 150);
  sel.onchange = () => { Store.sesion(sel.value); ultimo = Store.saldo(sel.value); renderApp(); };
  window.addEventListener('storage', refrescar); // se actualiza si la caja registra una compra en otra pestaña

  $('[data-modal="reward"]').onclick = () => {
    const { config } = Store.get(), pts = Store.saldo(Store.sesion());
    modal('$10 de descuento',
      `Tienes ${num(pts)} puntos. Necesitas ${num(config.meta)}; ${pts >= config.meta ? 'ya puedes canjearla.' : `te faltan ${num(config.meta - pts)}.`}`,
      [{ label: 'Canjear', run: () => { try { Store.canjear(Store.sesion()); ultimo = Store.saldo(Store.sesion()); renderApp(); toast('¡Canje registrado!'); } catch (e) { toast(e.message); } } },
       { label: 'Cerrar', ghost: true }]);
  };
  $('#bell').onclick = () => modal('Notificaciones', 'Los puntos de cada compra aparecen aquí y en tu actividad.', [{ label: 'Entendido' }]);
  $$('[data-toast]').forEach(b => b.onclick = () => toast(b.dataset.toast));

  const tabText = {
    'Mis recompensas': 'Aquí verás tus recompensas disponibles y canjeadas.',
    'Promociones': 'Aquí verás todas las promociones activas.',
    'Perfil': () => { const c = Store.cliente(Store.sesion()); return `${esc(c.nombre)}<br>Tel. ${esc(c.telefono)}`; }
  };
  $$('.tabbar button').forEach(b => b.onclick = () => {
    $$('.tabbar button').forEach(x => x.classList.toggle('on', x === b));
    const t = tabText[b.dataset.tab];
    if (t) modal(b.dataset.tab, typeof t === 'function' ? t() : t + ' (próximamente)', [{ label: 'Cerrar' }]);
  });
}
