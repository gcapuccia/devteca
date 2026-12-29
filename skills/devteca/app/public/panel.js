import { dibujo } from './dibujos.js';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`);
const limpio = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const DIA = 864e5;
const ESTADOS = { '': 'Sin definir', 'en-marcha': 'En marcha', pausado: 'Pausado', terminado: 'Terminado', idea: 'Idea' };
const colorG = g => T.grupos.find(x => x[0] === g)?.[1] || 'gris';
let T = null, familia = '', busca = '';

const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
function hace(t) {
  const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / DIA);
  return d < 30 ? rtf.format(-d, 'day') : d < 365 ? rtf.format(-Math.round(d / 30.4), 'month') : rtf.format(-Math.round(d / 365), 'year');
}
const fecha = t => new Date(t).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const datos = id => T.datos[id] || {};
const da = (...xs) => !busca || busca.split(/\s+/).every(w => limpio(xs.flat().join(' ')).includes(w));
function decir(t) { const m = $('#mensaje'); m.textContent = t; m.classList.add('ver'); clearTimeout(decir.t); decir.t = setTimeout(() => m.classList.remove('ver'), 2600); }
async function mandar(url, body) {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json();
    if (!r.ok) throw Error(j.error); return j;
  } catch (e) { decir(e instanceof TypeError ? 'El panel está cerrado. Abrilo de nuevo con el acceso directo «Devteca».' : e.message); return null; }
}

function figu(p) {
  const d = datos(p.id);
  return `<button class="figu ${p.vacia ? 'vacia' : ''}" data-id="${esc(p.id)}">
    <span class="lamina c-${colorG(p.grupo)}">${dibujo(p.dibujo)}</span>
    ${d.favorito ? '<svg class="fav" viewBox="0 0 24 24" role="img" aria-label="Favorito"><path d="M12 2l3 6.6 7 .8-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.8z" fill="#fff" stroke="#17233b" stroke-width="2" stroke-linejoin="round"/></svg>' : ''}
    <span class="pie"><span class="nombre">${esc(p.nombre)}</span><span class="que">${esc(p.que)}</span>
    <span class="cuando">${p.vacia ? 'Carpeta vacía' : esc([d.estado && ESTADOS[d.estado], 'actividad ' + hace(p.actividad)].filter(Boolean).join(', ').replace(/^./, x => x.toUpperCase()))}</span></span></button>`;
}

function verProyectos() {
  const f = $('#filtro').value, dias = p => (Date.now() - p.actividad) / DIA;
  const l = T.proyectos.filter(p => da(p.nombre, p.carpeta, p.que, p.grupo, p.tech, p.skills, datos(p.id).nota || '') && (
    !f || (f === 'fav' ? datos(p.id).favorito : f === 'mes' ? dias(p) <= 30 : f === 'quietos' ? dias(p) >= 120 : f === 'cambios' ? p.sinGuardar > 0 : datos(p.id).estado === f)))
    .sort((a, b) => b.actividad - a.actividad);
  let h;
  if (!l.length) h = `<p class="suave">${busca ? 'Ningún proyecto coincide con la búsqueda.' : f === 'fav' ? 'Todavía no marcaste favoritos. Abrí un proyecto y tocá «Marcar favorito».' : 'No hay proyectos con este filtro.'}</p>`;
  else if ($('#orden').value === 'fecha') h = `<div class="grilla">${l.map(figu).join('')}</div>`;
  else {
    const gs = [...new Set([...T.grupos.map(g => g[0]), ...l.map(p => p.grupo)])];
    h = gs.map(g => [g, l.filter(p => p.grupo === g)]).filter(x => x[1].length).map(([g, ps]) => `<div class="grupo"><h3>${esc(g)} <span>${ps.length}</span></h3><div class="grilla">${ps.map(figu).join('')}</div></div>`).join('');
  }
  $('#lista-proyectos').innerHTML = h;
}

const fila = (id, n, q) => `<button class="fila" data-id="${esc(id)}"><span class="nombre">${esc(n)}</span><span>${esc(q)}</span></button>`;
function verSkills() {
  const l = T.skills.filter(s => da(s.nombre, s.que, s.original, s.origen)), por = f => l.filter(s => s.familia === f.id);
  const ver = T.familias.filter(f => por(f).length && (busca || f.id === familia));
  $('#lista-skills').innerHTML = `<div class="sobres">${T.familias.map(f => por(f).length ? `<button class="sobre c-${f.color}" data-fam="${f.id}" aria-pressed="${f.id === familia}">${dibujo(f.dibujo)}<span class="nombre">${esc(f.nombre)}</span><span class="cant">${por(f).length}</span></button>` : '').join('')}</div>`
    + (l.length ? '' : '<p class="suave">Ninguna skill coincide con la búsqueda.</p>')
    + ver.map(f => `<div class="tabla" id="fam-${f.id}"><h3>${esc(f.nombre)}</h3><div class="filas">${por(f).sort((a, b) => a.nombre.localeCompare(b.nombre)).map(s => fila(s.id, s.nombre, s.que || s.original)).join('')}</div></div>`).join('');
  const conSk = T.proyectos.filter(p => p.skills.length && da(p.nombre, p.skills)).sort((a, b) => b.skills.length - a.skills.length);
  if (conSk.length) $('#lista-skills').innerHTML += `<div class="tabla"><h3>Skills que funcionan solo dentro de un proyecto</h3><div class="filas">${conSk.map(p => fila(p.id, `${p.nombre}: ${p.skills.length}`, p.skills.slice(0, 4).join(', ') + (p.skills.length > 4 ? '…' : ''))).join('')}</div></div>`;
}

const estadoPlugin = p => p.global ? (p.activo ? 'Activo en todos lados' : 'Apagado') : p.enProyectos.some(e => e.activo) ? 'Activo solo en ' + p.enProyectos.filter(e => e.activo).map(e => T.proyectos.find(x => x.carpeta === e.nombre)?.nombre || e.nombre).join(' y ') : 'Instalado, sin activar';
function verPlugins() {
  const l = T.plugins.filter(p => da(p.nombre, p.que, p.skills)), col = ['celeste', 'sol', 'tomate', 'pasto', 'rosa'];
  const cs = T.conectores.lista.filter(x => da(x)), ms = T.mcp.filter(x => da(x));
  $('#lista-plugins').innerHTML = `<div class="plugins">${l.map(p => `<button class="plugin" data-id="${esc(p.id)}"><span class="lamina c-${col[T.plugins.indexOf(p) % 5]}">${dibujo(p.dibujo)}</span><span><span class="nombre">${esc(p.nombre)}</span><span>${esc(p.que)}</span><span class="cuando">${esc(estadoPlugin(p))}, ${plural(p.skills.length, 'skill', 'skills')}</span></span></button>`).join('')}</div>
    <div class="conex">${ms.length ? `<div><h3>Servidores en esta compu</h3><p class="suave">Le dan a Claude herramientas para leer tu código.</p><ul>${ms.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    ${cs.length ? `<div><h3>Servicios conectados a tu cuenta</h3><p class="suave">Lista anotada el ${fecha(T.conectores.visto + 'T12:00')}. No se actualiza sola.</p><ul>${cs.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}</div>
    ${l.length + cs.length + ms.length ? '' : '<p class="suave">Ningún plugin ni conexión coincide con la búsqueda.</p>'}`;
}

const toma = (p, i) => `<button class="toma c-${colorG(p.grupo)} ${i ? '' : 'actua'}" data-id="${esc(p.id)}"><span class="texto"><span class="nombre">${esc(p.nombre)}</span><span class="que">${esc(p.que)}</span><span class="cuando">Actividad ${esc(hace(p.actividad))}</span></span>${dibujo(p.dibujo)}</button>`;
// ---- Vistas del inicio: cada persona elige una y queda guardada en su navegador ----
const VISTAS = { grupos: verGrupos, retomar: verRetomar, linea: verLinea };
let vista = 'grupos';
try { const v = localStorage.getItem('devteca.vista'); if (Object.hasOwn(VISTAS, v)) vista = v; } catch {}
const abiertas = new Set(); // columnas de la línea de tiempo desplegadas
const may = s => s.replace(/^./, x => x.toUpperCase());
const diasDe = p => Math.round((new Date().setHours(0, 0, 0, 0) - new Date(p.actividad).setHours(0, 0, 0, 0)) / DIA);
// Lo que pasó en el último chat, si es más nuevo que el resumen.
const chatNuevo = p => { const c = p.chats[0]; return c && (!p.resumen || c.ultima > p.resumen.hasta) && (c.nota || c.espera) ? c : null; };
// Con lo que haya de cada proyecto: chat, resumen, commit o descripción.
function comoVa(p) {
  const c = chatNuevo(p), r = p.resumen, h = [];
  if (c?.nota) h.push(['En qué quedaste', c.nota]); else if (!c && r) h.push(['En qué quedaste', r.quedamos]);
  if (c?.espera) h.push(['Espera tu respuesta', c.espera]); else if (!c && r) h.push(['Qué sigue', r.sigue]);
  if (!h.length && p.commit) h.push(['Último commit', p.commit.mensaje]);
  return h.filter(x => x[1]);
}
const paso = p => { const x = comoVa(p).at(-1); return !x ? esc(p.que) : x[0] === 'Qué sigue' ? esc(x[1]) : `<span class="suave">${x[0]}:</span> ${esc(x[1])}`; };
const comando = p => `cd "${p.ruta}"\nclaude${p.claude ? ' --continue' : ''}`;
const seguir = (p, texto, clase = '') => `<button class="boton ${clase}" aria-label="${texto}: ${esc(p.nombre)}" ${T.appClaude ? `data-de="${esc(p.id)}" data-chat="${esc(p.chats[0]?.id || '')}"` : `data-copiar="${esc(comando(p))}"`}>${texto}</button>`;
const sinCommit = p => p.sinGuardar > 0 ? `${plural(p.sinGuardar, 'archivo', 'archivos')} sin commit` : '';
const lam = p => `<span class="lamina c-${colorG(p.grupo)}">${dibujo(p.dibujo)}</span>`;

function verRetomar(rec) {
  const [p, ...resto] = rec.filter(x => datos(x.id).estado !== 'terminado'), otros = resto.filter(x => diasDe(x) < 120), quietos = rec.filter(x => diasDe(x) >= 120).length;
  if (!p) return '<h1>Seguí donde quedaste</h1><p class="resumen">No hay proyectos en marcha.</p>';
  const va = comoVa(p);
  return `<h1>Seguí donde quedaste</h1><article class="primero c-${colorG(p.grupo)} ${p.foto ? '' : 'actua'}">
    <button class="vista-foto" data-id="${esc(p.id)}" aria-label="Ver ficha de ${esc(p.nombre)}">${p.foto ? `<img src="/foto?id=${encodeURIComponent(p.id)}&v=${p.foto.v}" alt="">` : dibujo(p.dibujo)}</button>
    <div class="texto"><div><h2>${esc(p.nombre)}</h2><p class="cuando">${esc([`Actividad ${hace(p.actividad)}`, sinCommit(p)].filter(Boolean).join('. '))}.</p></div>
    ${va.length ? va.map(([t, x], i) => `<div><h3>${t}</h3><p class="${i === va.length - 1 ? 'sigue' : ''}">${esc(x)}</p></div>`).join('') : `<p class="sigue">${esc(p.que)}</p>`}
    <div class="acciones">${seguir(p, T.appClaude ? 'Seguir en Claude' : 'Copiar comando de Claude', 'claro')}<button class="boton borde" data-id="${esc(p.id)}">Ver ficha</button></div></div></article>
    ${otros.length ? `<h2 class="sub">También en marcha</h2><ul class="lista-r">${otros.slice(0, 6).map(x => `<li><button class="abre-p" data-id="${esc(x.id)}">${lam(x)}<span class="nombre">${esc(x.nombre)}</span></button><p class="que">${paso(x)}</p><span class="cuando">${may(hace(x.actividad))}</span>${seguir(x, 'Seguir')}</li>`).join('')}</ul>` : ''}
    ${quietos ? `<div class="resto"><p class="suave">${plural(quietos, 'proyecto lleva', 'proyectos llevan')} 4 meses o más sin moverse.</p><button class="boton" data-quietos>Ver los quietos</button></div>` : ''}`;
}

function verLinea(rec) {
  const l = rec.filter(p => datos(p.id).estado !== 'terminado'), mes = l.filter(p => diasDe(p) <= 30).length;
  const cols = [['Hoy y ayer', 0, 1, 3], ['Esta semana', 2, 7, 3], ['Este mes', 8, 30, 3], ['Más de un mes', 31, Infinity, 6]];
  return `<h1>Tus proyectos, del más nuevo al más quieto</h1><p class="resumen">${mes} con actividad en los últimos 30 días y ${plural(l.length - mes, 'quieto', 'quietos')}.</p><div class="linea">${cols.map(([t, de, a, tope], i) => {
    const ps = l.filter(p => diasDe(p) >= de && diasDe(p) <= a), ver = abiertas.has(i) ? ps : ps.slice(0, tope), quieto = i === 3;
    const mas = ps.length > tope ? `<button class="boton mas" data-col="${i}" aria-expanded="${abiertas.has(i)}">${abiertas.has(i) ? 'Ver menos' : `Ver ${ps.length - tope} más`}</button>` : '';
    return `<section class="tramo t${i}" aria-labelledby="tramo${i}"><h2 id="tramo${i}" tabindex="-1">${t} <span>${ps.length}</span></h2><div class="riel"></div>${!ps.length ? '<p class="suave">Ningún proyecto.</p>' : quieto
      ? `<div class="quietos"><ul>${ver.map(p => `<li><button class="abre-p" data-id="${esc(p.id)}">${lam(p)}<span><span class="nombre">${esc(p.nombre)}</span><span class="suave">Última vez ${esc(hace(p.actividad))}</span></span></button><div class="dos">${seguir(p, 'Retomar')}<button class="boton" data-terminar="${esc(p.id)}" aria-label="Terminar: ${esc(p.nombre)}">Terminar</button></div></li>`).join('')}</ul>${mas}<p class="suave">Los terminados salen de esta línea y quedan en Proyectos.</p></div>`
      : ver.map(p => `<article class="tarjeta"><button class="abre-p" data-id="${esc(p.id)}">${lam(p)}<span class="nombre">${esc(p.nombre)}</span></button><p class="que">${paso(p)}</p>${sinCommit(p) ? `<p class="aviso-c">${sinCommit(p)}</p>` : ''}<div class="dos"><span class="suave">${may(hace(p.actividad))}</span>${seguir(p, 'Seguir')}</div></article>`).join('') + mas}</section>`;
  }).join('')}</div>`;
}

function verPortada() {
  const rec = [...T.proyectos].filter(p => !p.vacia).sort((a, b) => b.actividad - a.actividad);
  $('#portada').dataset.vista = vista;
  $('#portada').innerHTML = VISTAS[vista](rec);
}
async function cambiarVista(v) {
  vista = v; try { localStorage.setItem('devteca.vista', v); } catch {}
  if (!T || busca) return;
  scrollTo({ top: 0, behavior: 'instant' });
  await transicion(() => { verPortada(); mirar(); });
}
function verGrupos(rec) {
  const mes = rec.filter(p => Date.now() - p.actividad <= 30 * DIA).length, cam = rec.filter(p => p.sinGuardar > 0).length;
  return `<h1>Lo último en lo que trabajaste</h1><p class="resumen">${plural(mes, 'proyecto tuvo', 'proyectos tuvieron')} actividad en los últimos 30 días. ${cam ? `${plural(cam, 'tiene', 'tienen')} cambios sin commit.` : 'No hay cambios sin commit.'}</p><div class="escena">${rec.slice(0, 3).map(toma).join('')}</div>`;
}
function verAuto() {
  const a = T.auto, k = Intl.NumberFormat('es-AR');
  $('#pregunta').hidden = typeof a.activo === 'boolean';
  $('#auto').setAttribute('aria-checked', a.activo === true);
  $('#auto-d').textContent = a.corriendo && Date.now() - a.corriendo < 9e5 ? 'Actualizando ahora. Tocá «Actualizar» en un minuto.'
    : a.activo && a.error ? a.error
    : (a.activo ? `Encendidos: cada ${a.horas} horas, solo si hay chats nuevos.` : 'Apagados. Al encenderlos usan tokens de tu plan.') + (a.ultimo && !a.error ? ` Última vez ${hace(a.ultimo)}: ${plural(a.proyectos, 'proyecto', 'proyectos')}, ${k.format(a.tokens)} tokens.` : '');
}
async function cambiarAuto(si) {
  const r = await mandar('/api/auto', { activo: si }); if (!r) return;
  T.auto = r; verAuto(); decir(si ? 'Resúmenes automáticos encendidos' : 'Resúmenes automáticos apagados');
}
function pintar() {
  $('#portada').hidden = !!busca;
  verPortada(); verProyectos(); verSkills(); verPlugins(); verAuto(); mirar();
}

// ---- Movimiento ----
const calma = matchMedia('(prefers-reduced-motion: reduce)');
const vistos = new Set();
const claveDib = el => { const b = el.closest('[data-id],[data-fam]'); return (el.closest('section')?.id || '') + (b?.dataset.id || b?.dataset.fam); };
// Cada dibujo se traza la primera vez que aparece en pantalla, no en cada repintado.
const ojo = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const d = e.target; ojo.unobserve(d); vistos.add(claveDib(d));
  d.classList.replace('espera', 'traza'); setTimeout(() => d.classList.remove('traza'), 1300);
}), { threshold: .25 });
// Lo que se mueve solo descansa cuando no se ve.
const pausa = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('quieta', !e.isIntersecting)));
function mirar() {
  ojo.disconnect(); pausa.disconnect();
  if (!calma.matches) document.querySelectorAll('main .dib').forEach(d => { if (!vistos.has(claveDib(d))) { d.classList.add('espera'); ojo.observe(d); } });
  document.querySelectorAll('main .actua').forEach(x => pausa.observe(x));
}
// Cambia la vista conservando qué elemento es cuál; sin soporte o con menos movimiento, cambia directo.
function transicion(cambio) {
  if (!document.startViewTransition || calma.matches) { cambio(); return Promise.resolve(); }
  const t = document.startViewTransition(cambio); t.ready.catch(() => {});
  return t.finished.catch(() => {});
}
const nombrar = (el, n) => { if (el) el.style.viewTransitionName = n; };
let origen = null;
async function mostrarFicha(id, boton) {
  origen = id;
  const l = boton?.matches('.toma') ? boton : boton?.querySelector('.lamina') || (boton?.matches('.sobre') ? boton : null), f = $('#ficha');
  nombrar(l, 'lamina');
  await transicion(() => { nombrar(l, ''); abrir(id); nombrar(f, 'ficha'); nombrar(f.querySelector('.lamina'), l ? 'lamina' : ''); });
  nombrar(f, ''); nombrar(f.querySelector('.lamina'), '');
}
async function cerrarFicha() {
  const f = $('#ficha'); if (!f.open) return;
  const b = [...document.querySelectorAll('main [data-id]')].filter(x => x.dataset.id === origen && x.matches('.figu,.plugin,.toma,.abre-p'))
    .find(x => { const r = x.getBoundingClientRect(); return r.bottom > 80 && r.top < innerHeight; });
  const l = b?.matches('.toma') ? b : b?.querySelector('.lamina');
  nombrar(f, 'ficha'); if (l) nombrar(f.querySelector('.lamina'), 'lamina');
  await transicion(() => { nombrar(f, ''); nombrar(f.querySelector('.lamina'), ''); f.close(); nombrar(l, 'lamina'); });
  nombrar(l, '');
}
async function reordenar() {
  const marcar = () => document.querySelectorAll('#lista-proyectos .figu').forEach(x => {
    const r = x.getBoundingClientRect();
    nombrar(x, r.bottom > 0 && r.top < innerHeight ? 'p' + T.proyectos.findIndex(p => p.id === x.dataset.id) : '');
  });
  marcar();
  await transicion(() => { verProyectos(); mirar(); marcar(); });
  document.querySelectorAll('#lista-proyectos .figu').forEach(x => nombrar(x, ''));
}

const lista = (t, xs) => xs.length ? `<details><summary>${esc(t)} (${xs.length})</summary><p>${xs.map(esc).join(', ')}</p></details>` : '';
function fotoDe(p) {
  const cambiar = `<div class="foto-op"><label class="boton">${p.foto ? 'Subir otra' : 'Subir una foto'}<input type="file" accept="image/*" data-subir hidden></label>
    <form data-web><input type="text" inputmode="url" aria-label="Dirección de la web" placeholder="mi-web.com o localhost:3000" value="${esc(p.web)}"><button class="boton">Sacar foto</button></form>${p.foto ? '<button class="boton" data-quitar>Quitar</button>' : ''}</div>`;
  if (p.foto) { const u = `/foto?id=${encodeURIComponent(p.id)}&v=${p.foto.v}`; return `<figure class="foto"><a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="Foto de ${esc(p.nombre)}"></a><figcaption class="suave">${esc(p.foto.de)}</figcaption></figure><details><summary>Cambiar foto</summary>${cambiar}</details>`; }
  return `<div class="foto-nada"><p>${T.buscandoFotos ? 'Buscando fotos de tus proyectos…' : esc(p.fotoError) || 'Todavía no hay foto. Si publicás la web, aparece sola. También podés pegar una imagen acá con Ctrl+V.'}</p>${cambiar}</div>`;
}
// Achica la imagen antes de guardarla.
async function subirFoto(id, archivo) {
  try {
    const i = await createImageBitmap(archivo), k = Math.min(1, 1400 / Math.max(i.width, i.height)), c = document.createElement('canvas');
    c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    if (await mandar('/api/foto', { id, imagen: c.toDataURL('image/jpeg', .85) })) await releer(id, 'Foto guardada');
  } catch { decir('No pude leer esa imagen. Probá con JPG o PNG.'); }
}
async function releer(id, msg) {
  try { const r = await fetch('/api/todo'); if (!r.ok) return; T = await r.json(); pintar(); } catch { return; }
  const f = $('#ficha'); if (f.open && f.dataset.id === id) { const p = T.proyectos.find(x => x.id === id); if (p) $('#foto').innerHTML = fotoDe(p); }
  if (msg) decir(msg);
}
// Espera a que termine la captura y muestra el resultado en la ficha abierta.
async function esperarFoto(id) {
  for (let i = 0; i < 40; i++) {
    await releer(id); if (!T.buscandoFotos) break;
    await new Promise(r => setTimeout(r, 3000));
  }
  const p = T.proyectos.find(x => x.id === id); decir(p?.fotoError || (p?.foto ? 'Foto lista' : 'No encontré nada para la foto'));
}
document.addEventListener('submit', async e => {
  if (!e.target.matches('[data-web]')) return;
  e.preventDefault(); const id = $('#ficha').dataset.id, web = e.target.querySelector('input').value.trim();
  if (!web) return decir('Escribí la dirección de la web.');
  if (await mandar('/api/foto', { id, web })) { decir('Sacando la foto. Tarda unos segundos.'); esperarFoto(id); }
});
document.addEventListener('paste', e => {
  const f = $('#ficha'), i = [...e.clipboardData?.files || []].find(x => x.type.startsWith('image/'));
  if (i && f.open && f.dataset.id.startsWith('proyecto:')) { e.preventDefault(); subirFoto(f.dataset.id, i); }
});
function resumen(p) {
  const r = p.resumen, c = p.chats[0], nuevo = chatNuevo(p);
  let h = '';
  if (r) h += `<h4>Lo que trabajamos</h4><ul>${r.hecho.map(x => `<li>${esc(x)}</li>`).join('')}</ul><h4>En qué quedamos</h4><p>${esc(r.quedamos)}</p><h4>Lo que sigue</h4><p>${esc(r.sigue)}</p>`;
  else if (p.commits.length) h += `<h4>Últimos cambios guardados en Git</h4><ul>${p.commits.map(x => `<li>${esc(x.mensaje)} <span class="suave">(${hace(x.fecha)})</span></li>`).join('')}</ul>`;
  if (nuevo) h += `<h4>${r ? 'Después de este resumen' : 'Lo último en el chat'}</h4>${c.nota ? `<p>${esc(c.nota)}</p>` : ''}${c.espera ? `<p>Espera tu respuesta: ${esc(c.espera)}</p>` : ''}`;
  return `<section class="resumen"><h3>Dónde quedó</h3>${h || (p.claude ? '' : '<p>Todavía no hay chats ni commits de este proyecto.</p>')}${!r && p.claude ? '<p class="pista">Para tener el resumen, pedile a Claude: «actualizá los resúmenes de Devteca».</p>' : ''}${r ? `<p class="suave">Resumen ${r.auto ? 'automático ' : ''}del ${fecha(r.hasta)}${c ? `. Último chat: ${hace(c.ultima)}` : ''}</p>` : ''}</section>`;
}
const otrosChats = p => p.chats.length > 1 ? `<div class="chats"><h3>Otros chats</h3>${p.chats.slice(1).map(c => `<button data-chat="${esc(c.id)}"><span>${esc(c.titulo)}</span><span class="suave">${hace(c.ultima)}</span></button>`).join('')}</div>` : '';
function abrir(id) {
  const p = T.proyectos.find(x => x.id === id), s = T.skills.find(x => x.id === id), g = T.plugins.find(x => x.id === id), x = p || s || g;
  if (!x) return;
  const d = datos(id), fam = s && T.familias.find(f => f.id === s.familia);
  const cab = (color, dib) => `<div class="arriba"><span class="suave">${p ? esc(p.grupo) : s ? esc(fam?.nombre) : 'Plugin'}</span><button class="boton" data-cerrar>Cerrar</button></div><div class="lamina c-${color} actua">${dibujo(dib)}</div><h2 id="ficha-nombre">${esc(x.nombre)}</h2>`;
  const nota = `<label class="campo">Tus notas<textarea data-nota placeholder="Qué falta, ideas, links…">${esc(d.nota)}</textarea></label>`;
  let h;
  if (p) {
    h = cab(colorG(p.grupo), p.dibujo) + `<p>${esc(p.que)}</p><div id="foto">${fotoDe(p)}</div>
    <div class="acciones">${T.appClaude ? `<button class="boton fuerte" data-chat="${esc(p.chats[0]?.id || '')}">${p.chats.length ? 'Seguir en Claude' : 'Empezar chat en Claude'}</button>` : `<button class="boton fuerte" data-copiar="${esc(comando(p))}">Copiar comando de Claude</button>`}<button class="boton" data-abrir="vscode">Abrir en VS Code</button><button class="boton" data-abrir="carpeta">Abrir carpeta</button><button class="boton" data-fav aria-pressed="${!!d.favorito}">${d.favorito ? 'Quitar favorito' : 'Marcar favorito'}</button></div>
    <label class="campo">Estado<select data-estado>${Object.entries(ESTADOS).map(([k, v]) => `<option value="${k}" ${k === (d.estado || '') ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <dl><dt>Carpeta</dt><dd>${esc(p.ruta)}</dd>${p.tech.length ? `<dt>Hecho con</dt><dd>${esc(p.tech.join(', '))}</dd>` : ''}
    <dt>Última actividad</dt><dd>${fecha(p.actividad)}</dd>
    ${p.claude?.ultima ? `<dt>Con Claude</dt><dd>${fecha(p.claude.ultima)}, ${plural(p.claude.cantidad, 'conversación guardada', 'conversaciones guardadas')}</dd>` : ''}
    <dt>Git</dt><dd>${!p.git ? 'Sin repositorio en esta carpeta' : p.commit ? `${esc(p.commit.mensaje)} (${fecha(p.commit.fecha)})` : 'Sin commits'}</dd>
    ${p.sinGuardar ? `<dt>Sin commit</dt><dd>${plural(p.sinGuardar, 'archivo', 'archivos')}</dd>` : ''}
    ${p.plugins.length ? `<dt>Plugins propios</dt><dd>${esc(p.plugins.join(', '))}</dd>` : ''}</dl>${resumen(p)}${otrosChats(p)}${nota}${lista('Skills y comandos de este proyecto', p.skills)}`;
  } else if (s) {
    h = cab(fam?.color || 'gris', fam?.dibujo) + `<p>${esc(s.que || s.original)}</p>
    <div class="campo"><span>Para usarla, escribí esto en Claude:</span><code>${esc(s.llamada)}</code></div>
    <div class="acciones"><button class="boton fuerte" data-copiar="${esc(s.llamada)}">Copiar comando</button><button class="boton" data-abrir="carpeta">Abrir carpeta</button></div>
    <dl><dt>Viene de</dt><dd>${esc(s.origen)}</dd><dt>Actualizada</dt><dd>${fecha(s.instalada)}</dd></dl>${nota}
    ${s.que && s.original ? `<details><summary>Descripción original</summary><p>${esc(s.original)}</p></details>` : ''}`;
  } else {
    h = cab('celeste', g.dibujo) + `<p>${esc(g.que)}</p><div class="acciones"><button class="boton" data-abrir="carpeta">Abrir carpeta</button></div>
    <dl><dt>Estado</dt><dd>${esc(estadoPlugin(g))}</dd><dt>Versión</dt><dd>${esc(g.version)}</dd><dt>Origen</dt><dd>${esc(g.origen)}</dd></dl>${nota}${lista('Skills que trae', g.skills)}`;
  }
  const f = $('#ficha'); f.dataset.id = id; f.innerHTML = h; if (!f.open) f.showModal(); f.scrollTop = 0;
}

async function guardar(id, cambio, msg) {
  const r = await mandar('/api/datos', { id, ...cambio });
  if (r) { T.datos[id] = r; pintar(); decir(msg); }
  return r;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (e.target === $('#ficha')) return cerrarFicha(); if (!b) return;
  const q = b.dataset, id = q.de || $('#ficha').dataset.id;
  if (q.col) { const i = +q.col; abiertas.has(i) ? abiertas.delete(i) : abiertas.add(i); verPortada(); mirar(); $(`[data-col="${i}"]`)?.focus({ preventScroll: true }); return; }
  if ('quietos' in q) { $('#filtro').value = 'quietos'; verProyectos(); mirar(); $('#proyectos').scrollIntoView(); $('#filtro').focus({ preventScroll: true }); return; }
  if (q.terminar) { const n = T.proyectos.find(x => x.id === q.terminar)?.nombre; if (await guardar(q.terminar, { estado: 'terminado' }, `«${n}» quedó como terminado. Se cambia desde su ficha.`)) ($('[data-terminar]') || $('#tramo3'))?.focus({ preventScroll: true }); return; }
  if ('quitar' in q) { if (await mandar('/api/foto', { id, quitar: true })) await releer(id, 'Foto quitada'); return; }
  if (b.id === 'auto') return cambiarAuto(b.getAttribute('aria-checked') !== 'true');
  if (q.auto) return cambiarAuto(q.auto === 'si');
  if (b.id === 'apagar') { if (await mandar('/api/apagar', {})) { document.querySelectorAll('main section, main footer, #pregunta').forEach(x => { x.hidden = true; }); $('#aviso').hidden = false; $('#aviso').textContent = 'Panel apagado. Ya podés cerrar esta pestaña. Para volver, usá el acceso directo «Devteca».'; } return; }
  if (q.id) mostrarFicha(q.id, b);
  else if (q.fam) {
    familia = familia === q.fam ? '' : q.fam; verSkills(); mirar();
    document.querySelector(`[data-fam="${q.fam}"]`)?.focus({ preventScroll: true });
    if (familia) { const t = $('#fam-' + familia); t.classList.add('abre'); t.querySelectorAll('.fila').forEach((x, i) => x.style.setProperty('--n0', i)); t.scrollIntoView({ block: 'nearest' }); }
  }
  else if ('cerrar' in q) cerrarFicha();
  else if ('chat' in q) { if (await mandar('/api/chat', { id, chat: q.chat })) decir(q.chat ? 'Abriendo el chat en Claude' : 'Claude te va a pedir que confirmes la carpeta'); }
  else if (q.abrir) { if (await mandar('/api/abrir', { id, con: q.abrir })) decir(q.abrir === 'vscode' ? 'Abriendo VS Code' : 'Abriendo la carpeta'); }
  else if ('fav' in q) { const v = !datos(id).favorito; if (await guardar(id, { favorito: v }, v ? 'Agregado a favoritos' : 'Quitado de favoritos')) { b.textContent = v ? 'Quitar favorito' : 'Marcar favorito'; b.setAttribute('aria-pressed', v); } }
  else if (q.copiar) { try { await navigator.clipboard.writeText(q.copiar); decir('Comando copiado'); } catch { decir('No se pudo copiar. Seleccionalo a mano.'); } }
});
document.addEventListener('change', e => {
  const id = $('#ficha').dataset.id;
  if (e.target.matches('[data-subir]')) { if (e.target.files[0]) subirFoto(id, e.target.files[0]); }
  else if (e.target.matches('[data-estado]')) guardar(id, { estado: e.target.value }, 'Estado guardado');
  else if (e.target.matches('#filtro,#orden')) reordenar();
  else if (e.target.name === 'vista') cambiarVista(e.target.value);
});
// Las notas se guardan solas al dejar de escribir y también al cerrar la ficha.
let reloj;
function guardarNota() {
  clearTimeout(reloj);
  const n = $('[data-nota]'), id = $('#ficha').dataset.id;
  if (n && n.value !== (datos(id).nota || '')) return guardar(id, { nota: n.value }, 'Nota guardada');
}
document.addEventListener('input', e => { if (e.target.matches('[data-nota]')) { clearTimeout(reloj); reloj = setTimeout(guardarNota, 700); } });
$('#ficha').addEventListener('close', guardarNota);
$('#ficha').addEventListener('cancel', e => { e.preventDefault(); cerrarFicha(); });
$('#buscar').addEventListener('input', e => { busca = limpio(e.target.value.trim()); if (T) pintar(); });

// Dice qué apareció desde la lectura anterior.
let leido = 0;
function novedades(antes) {
  const partes = [['proyectos', 'Proyecto nuevo', 'proyectos nuevos'], ['skills', 'Skill nueva', 'skills nuevas'], ['plugins', 'Plugin nuevo', 'plugins nuevos']].map(([k, uno, varios]) => {
    const ya = new Set(antes[k].map(x => x.id)), n = T[k].filter(x => !ya.has(x.id));
    return n.length === 1 ? `${uno}: ${n[0].nombre}` : n.length ? `${n.length} ${varios}` : '';
  }).filter(Boolean);
  return partes.join('. ');
}
// Con el panel abierto se fija solo: al volver a la pestaña y cada 5 minutos. Leer las carpetas no gasta tokens.
let otra;
const siBusca = () => { clearTimeout(otra); if (T?.buscandoFotos) otra = setTimeout(() => { if ($('#ficha').open) return siBusca(); leido = 0; mirarSolo(); }, 12e3); };
async function mirarSolo() {
  if (!T || document.hidden || $('#ficha').open || Date.now() - leido < 3e4) return;
  leido = Date.now();
  try {
    const r = await fetch('/api/todo'); if (!r.ok) return;
    const j = await r.json(); if ($('#ficha').open) { leido = 0; return; }
    const antes = T, igual = x => JSON.stringify({ ...x, hecho: 0 }); T = j; siBusca();
    if (igual(antes) === igual(j)) return;
    ['proyectos', 'skills', 'plugins'].forEach(k => { $('#n-' + k).textContent = T[k].length; });
    pintar(); const n = novedades(antes); if (n) decir(n);
  } catch {}
}
document.addEventListener('visibilitychange', mirarSolo); addEventListener('focus', mirarSolo); setInterval(mirarSolo, 5 * 6e4);

async function cargar() {
  const b = $('#actualizar'), a = $('#aviso'); b.disabled = true; b.textContent = 'Actualizando…';
  try {
    const r = await fetch('/api/todo'), j = await r.json(); if (!r.ok) throw Error(j.error);
    const antes = T; T = j; a.hidden = true; ['proyectos', 'skills', 'plugins'].forEach(k => { $('#' + k).hidden = false; $('#n-' + k).textContent = T[k].length; });
    if (!familia && !antes) familia = 'video';
    leido = Date.now(); pintar(); siBusca(); if (antes) decir(novedades(antes) || 'Panel actualizado');
  } catch (e) { a.hidden = false; a.textContent = 'No pude leer tus carpetas: ' + (e instanceof TypeError ? 'el panel está cerrado. Abrilo con el acceso directo «Devteca».' : e.message); }
  b.disabled = false; b.textContent = 'Actualizar';
}
// El menú de vistas se abre debajo de su botón.
$('#vistas').addEventListener('beforetoggle', e => {
  if (e.newState !== 'open') return;
  const r = $('#vista').getBoundingClientRect(), W = document.documentElement.clientWidth, ancho = Math.min(360, W - 32);
  e.target.style.top = r.bottom + 8 + 'px'; e.target.style.left = Math.max(16, Math.min(r.right, W - 16) - ancho) + 'px';
  $(`[name=vista][value=${vista}]`).checked = true;
});
$('#vistas').addEventListener('toggle', e => { if (e.newState === 'open') $('[name=vista]:checked').focus(); });
cargar();
