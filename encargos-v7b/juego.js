/* Modo Dualito · Encargos v7b · motor genérico
   Lee window.ESCENARIO (escenario.js): escenas, personajes, guion, pistas, apaños y momento móvil.
   Pantalla (la de la Ruta): barra de cristal arriba · escena enmarcada (H 16:9 en horizontal, V en vertical)
   · panel de diálogo abajo con retrato de quien habla, bocadillo y [Cuaderno] [Principal]. Ver J7b_revision.md.
   En escena: como mucho 2 personas + Dualito, en grupo, con los pies en el borde inferior del marco.
   Parámetros: ?reset=1 borra la partida · ?debug=1 marca zonas · ?rapido=1 texto instantáneo
   · ?safe=arriba,abajo,izq,dcha simula las zonas seguras (px) de los recortes de cámara en pruebas. */
(function () {
  'use strict';
  const E = window.ESCENARIO;
  const $ = s => document.querySelector(s);
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const marcado = s => esc(s).replace(/\*([^*]+)\*/g, '<b class="clave">$1</b>');
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const params = new URLSearchParams(location.search);
  const DEBUG = params.has('debug');
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (params.has('reset')) { try { localStorage.removeItem(E.guardado); } catch (e) {} }
  if (DEBUG) document.body.classList.add('debug');
  if (params.has('safe')) {   // Playwright no puede fijar env(safe-area-inset-*): se simula con variables
    const [t, b, l, r] = params.get('safe').split(',').map(n => (parseFloat(n) || 0) + 'px');
    const st = document.documentElement.style;
    st.setProperty('--sa-t', t); st.setProperty('--sa-b', b || '0px'); st.setProperty('--sa-l', l || '0px'); st.setProperty('--sa-r', r || '0px');
  }

  /* ---------- Partida guardada ---------- */
  const nuevo = () => ({ escena: 0, paso: 0, pistas: [], monedas: [], gastadas: 0, puntos: {}, fallos: {}, ayudas: {}, sem: null, movil: null, lote: null, fin: false });
  let S = (() => { try { const s = JSON.parse(localStorage.getItem(E.guardado)); if (s && typeof s.escena === 'number') return Object.assign(nuevo(), s); } catch (e) {} return nuevo(); })();
  const guardar = () => { try { localStorage.setItem(E.guardado, JSON.stringify(S)); } catch (e) {} };
  const monedasLibres = () => S.monedas.length - S.gastadas;
  const totalMonedas = E.ESCENAS.reduce((n, s) => n + (s.monedas || []).length, 0);
  const totalPistas = Object.keys(E.PISTAS).length;
  const maxPuntos = Object.values(E.APANOS).reduce((n, a) => n + a.vale, 0) + (E.MOVIL ? E.MOVIL.puntosMovil : 0);
  const puntos = () => Object.values(S.puntos).reduce((a, b) => a + b, 0);

  /* ---------- Imágenes: nombres finales de Flow con mapa de provisionales ---------- */
  const POSES = ['neutro', 'habla', 'senala', 'piensa', 'sorpresa', 'acierto', 'fallo'];
  const EXT = Object.assign({ escenas: 'webp', personajes: 'webp' }, E.extensiones);
  let provisionales = false;
  function recurso(nombre) {
    const p = E.PROVISIONALES && E.PROVISIONALES[nombre];
    if (p) { if (!provisionales) { provisionales = true; if (DEBUG) $('#provisional').hidden = false; } return p; }
    if (/_H$/.test(nombre)) return { src: '' + nombre + '.' + EXT.escenas, ancho: 2752, alto: 1536 };
    if (/_V$/.test(nombre)) return { src: '' + nombre + '.' + EXT.escenas, ancho: 1536, alto: 2752 };
    if (/^ESC_/.test(nombre)) return { src: '' + nombre + '.' + EXT.escenas, ancho: 1536, alto: 1536 };
    return { src: '' + nombre + '.' + EXT.personajes, ancho: 900, alto: 1600, pie: 1560, escala: 1, cabeza: [0.5, 0.1] };
  }
  function imgPersonaje(id, pose) {
    const P = E.PERSONAJES[id], i = Math.max(0, POSES.indexOf(pose));
    return recurso(P.secundario ? P.codigo + '_0' + Math.min(3, i + 1) : P.codigo + '_E0' + (i + 1));
  }
  const precargadas = new Set();
  function precarga(src) { if (precargadas.has(src)) return; precargadas.add(src); const i = new Image(); i.src = src; }
  function precargaEscena(ES) {
    if (!ES) return;
    ['H', 'V'].forEach(f => precarga(recurso('ESC_' + ES.fondo + '_' + f).src));
    ES.personajes.forEach(p => POSES.forEach(q => precarga(imgPersonaje(p.id, q).src)));
  }

  /* ---------- Referencias ---------- */
  const escena = $('#escena'), lienzo = $('#lienzo'), fondo = $('#fondo'), capaPers = $('#personajes'), capaZonas = $('#zonas');
  const boc = $('#bocadillo'), etq = $('#etq'), texto = $('#texto'), hoja = $('#hoja'), verEnunciado = $('#verEnunciado');
  const bP = $('#bPrincipal'), bC = $('#bCuaderno'), bPista = $('#bPista'), bSonido = $('#bSonido'), bPantalla = $('#bPantalla');
  const fig = $('#retrato'), figImg = $('#retratoImg'), azulejo = $('#azulejo');
  const velo = $('#velo'), juego = $('#juego'), resultado = $('#resultado'), ficha = $('#ficha'), panel = $('#panel');
  const portadilla = $('#portadilla'), final = $('#final'), fundido = $('#fundido'), cuaderno = $('#cuaderno');

  /* ---------- Sonido, texto instantáneo y voces ---------- */
  Object.entries(E.PERSONAJES).forEach(([id, P]) => { if (!Dialogo.VOCES[id]) Dialogo.VOCES[id] = Dialogo.VOCES[P.voz] || Dialogo.VOCES.chico; });
  let instantaneo = params.has('rapido') || (() => { try { return localStorage.getItem('dualito.instantaneo') === 'on'; } catch (e) { return false; } })();
  const D = Dialogo.crear({ texto, velocidad: () => 0.8 });

  /* ---------- Maquetación: formato H o V y lienzo que cubre la escena ---------- */
  let fmt = null, ES = null, fondoInfo = null, pers = {}, hablando = null, interactivo = false;
  function maquetar() {
    const f = innerWidth >= innerHeight ? 'h' : 'v';
    if (f !== fmt) { fmt = f; document.body.dataset.fmt = f; if (ES) pintarEscena(ES); }
    if (!fondoInfo) return;
    const cw = escena.clientWidth, ch = escena.clientHeight, a = fondoInfo.ancho / fondoInfo.alto;
    let w, h; if (cw / ch > a) { w = cw; h = cw / a; } else { h = ch; w = ch * a; }
    const ancla = (ES.encuadre && ES.encuadre[fmt] != null) ? ES.encuadre[fmt] : 0.5;   // 0 = se ve la parte de arriba, 1 = la de abajo
    Object.assign(lienzo.style, { width: w + 'px', height: h + 'px', left: (cw - w) / 2 + 'px', top: (ch - h) * ancla + 'px' });
  }
  addEventListener('resize', maquetar);

  /* ---------- Escena, personajes y zonas ---------- */
  // Un lienzo de personaje (1600 px) respecto al alto del marco: adulto entero ≈ 40 % en móvil y ≈ 46 % en escritorio (J7b)
  const BASE = { v: 0.42, h: 0.48 };
  const MAX_FIGURAS = 3;   // 2 personas + Dualito
  function pintarEscena(nueva) {
    const cambia = ES !== nueva; ES = nueva;
    fondoInfo = recurso('ESC_' + ES.fondo + '_' + fmt.toUpperCase());
    fondo.src = fondoInfo.src;
    const poses = {}; if (!cambia) Object.entries(pers).forEach(([id, p]) => poses[id] = p.pose);
    capaPers.innerHTML = ''; pers = {};
    const reparto = ES.personajes.filter(pp => pp[fmt]);
    if (reparto.length > MAX_FIGURAS && DEBUG) console.info('[v7b] ' + ES.id + ': más de ' + MAX_FIGURAS + ' figuras; solo se pintan las primeras.');
    reparto.slice(0, MAX_FIGURAS).forEach(pp => {
      const pos = pp[fmt];
      const caja = el('div', 'per'), im = el('img');
      im.alt = E.PERSONAJES[pp.id].nombre; im.draggable = false; caja.dataset.id = pp.id;
      caja.appendChild(im); capaPers.appendChild(caja);
      if (E.PERSONAJES[pp.id].luz) caja.style.setProperty('--luz', E.PERSONAJES[pp.id].luz);
      pers[pp.id] = { caja, im, pos, esc: pp[fmt + '_esc'] || 1, espejo: pp[fmt + '_espejo'] || pp.espejo };
      ponerPose(pp.id, poses[pp.id] || 'neutro');
    });
    pintarZonas(); resaltar(hablando); maquetar();
  }
  function ponerPose(id, pose) {
    const p = pers[id]; if (!p) return;
    const r = imgPersonaje(id, pose); p.pose = pose; p.r = r;
    if (p.im.getAttribute('src') !== r.src) p.im.src = r.src;
    // Medidas en % del MARCO (no de la imagen de fondo): así la línea de suelo es siempre el borde inferior
    const alto = r.alto / 1600 * (r.escala || 1) * BASE[fmt] * ((ES.escala && ES.escala[fmt]) || 1) * p.esc * 100;
    const hueco = 1 - (r.pie || r.alto) / r.alto;   // aire transparente bajo los pies
    const suelo = p.pos[1] == null ? 100 : p.pos[1];
    Object.assign(p.caja.style, { height: alto + '%', aspectRatio: r.ancho + ' / ' + r.alto, left: p.pos[0] + '%', top: '', bottom: (100 - suelo - hueco * alto) + '%' });
    p.caja.style.setProperty('--pie', hueco);
    p.caja.classList.toggle('espejo', !!p.espejo);
  }
  function resaltar(q) {
    Object.entries(pers).forEach(([id, p]) => { p.caja.classList.toggle('apagado', !!q && id !== q); });
  }
  function pintarZonas() {
    capaZonas.innerHTML = '';
    Object.entries(ES.zonas || {}).forEach(([id, z]) => {
      const r = z[fmt]; if (!r) return;
      const dentro = z.sobre ? pers[z.sobre] && pers[z.sobre].caja : capaZonas; if (!dentro) return;
      const b = el('button', 'zona'); b.dataset.pista = id; b.setAttribute('aria-label', E.PISTAS[id].titulo);
      Object.assign(b.style, { left: r[0] + '%', top: r[1] + '%', width: r[2] + '%', height: r[3] + '%' });
      b.hidden = true; dentro.appendChild(b);
    });
    (ES.monedas || []).forEach(m => {
      const r = m[fmt]; if (!r || S.monedas.includes(m.id)) return;
      const b = el('button', 'moneda', '<i></i>'); b.dataset.moneda = m.id; b.setAttribute('aria-label', 'Moneda escondida');
      Object.assign(b.style, { left: r[0] + '%', top: r[1] + '%', animationDelay: (-Math.random() * 6).toFixed(2) + 's' });
      b.querySelector('i').style.animationDelay = b.style.animationDelay;
      capaZonas.appendChild(b);
    });
    actualizarZonas();
  }
  let pendientes = [], alEncontrar = null;
  function actualizarZonas() {
    capaZonas.classList.toggle('activa', interactivo); capaPers.classList.toggle('activa', interactivo);
    escena.querySelectorAll('.zona').forEach(b => { b.hidden = !(interactivo && pendientes.includes(b.dataset.pista)); });
    capaZonas.querySelectorAll('.moneda').forEach(b => { b.hidden = !interactivo; });
  }
  capaPers.addEventListener('click', e => {   // zonas pegadas a un personaje
    const z = e.target.closest('.zona'); if (!z || !interactivo || abierto()) return;
    e.stopPropagation(); if (alEncontrar) alEncontrar(z.dataset.pista, z);
  });
  capaZonas.addEventListener('click', e => {
    if (!interactivo || abierto()) return;
    const z = e.target.closest('.zona'), m = e.target.closest('.moneda');
    if (m) return cogerMoneda(m);
    if (z && alEncontrar) return alEncontrar(z.dataset.pista, z);
    onda(e);
  });
  function onda(e) {
    const r = lienzo.getBoundingClientRect(), o = el('span', 'onda');
    o.style.left = (e.clientX - r.left) + 'px'; o.style.top = (e.clientY - r.top) + 'px';
    capaZonas.appendChild(o); setTimeout(() => o.remove(), 650);
  }
  function cogerMoneda(m) {
    S.monedas.push(m.dataset.moneda); guardar(); Sonido.efecto('moneda');
    vuela(m, bC, 'moneda-vuela'); m.remove(); pintarMonedas(true);
  }
  function pintarMonedas(pulso) {
    $('#nMonedas').textContent = monedasLibres();
    if (pulso && !reducir) { const i = $('#insignia'); i.classList.remove('pulso'); void i.offsetWidth; i.classList.add('pulso'); }
  }
  function vuela(desde, hacia, cls) {
    if (reducir) return;
    const a = desde.getBoundingClientRect(), b = hacia.getBoundingClientRect();
    const c = desde.cloneNode(true); c.classList.add('volando'); if (cls) c.classList.add(cls);
    Object.assign(c.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, transform: 'none' });
    document.body.appendChild(c);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const an = c.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(.12)`, opacity: .3 }], { duration: 560, easing: 'cubic-bezier(.5,0,.75,.2)' });
    an.onfinish = () => c.remove();
  }

  /* ---------- Bocadillo ---------- */
  function etiqueta(nombre, clase) { etq.textContent = nombre; etq.className = 'quien ' + clase; etq.hidden = !nombre; }
  /* Retrato del panel: la cara de quien habla (misma imagen y pose que en escena) o un azulejo con icono */
  const ICONOS = {
    lugar: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    lupa: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg>',
    movil: '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>',
    apano: '<svg viewBox="0 0 24 24"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3.5 17.5 6.5 20.5l5.8-5.8a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.4-.6-.6-2.4z"/></svg>',
  };
  function retrato(q, pose) {
    if (ICONOS[q]) { fig.classList.add('vacio'); azulejo.innerHTML = ICONOS[q]; azulejo.className = 'azulejo ' + q; azulejo.hidden = false; return; }
    const P = E.PERSONAJES[q]; if (!P) return;
    const src = imgPersonaje(q, pose || (pers[q] && pers[q].pose) || 'habla').src;
    if (figImg.getAttribute('src') !== src) figImg.src = src;
    figImg.alt = ''; fig.dataset.tipo = q === 'dualito' ? 'dualito' : P.secundario ? 'sec' : 'per';
    fig.classList.remove('vacio'); azulejo.hidden = true;
  }
  async function decir(q, t, sitio) {
    boc.classList.remove('apano', 'consigna', 'abierto'); verEnunciado.hidden = true; cerrarHoja();
    boc.classList.remove('listo');
    if (q === 'lugar') { etiqueta(sitio, 'lugar'); hablando = null; resaltar(null); retrato('lugar'); }
    else { const P = E.PERSONAJES[q]; etiqueta(P.nombre, P.clase); hablando = q; resaltar(q); retrato(q); }
    const vol = Sonido.volumen.voces; if (q === 'lugar') Sonido.volumen.voces = 0.0001;
    const p = pers[q]; if (p) p.caja.classList.add('hablando');
    const pr = D.decir(q, t);
    if (instantaneo && D.escribiendo) D.avanzar();
    await pr;
    Sonido.volumen.voces = vol; if (p) p.caja.classList.remove('hablando');
    boc.classList.add('listo');
  }
  function fijo(nombre, clase, t, extra, cara) {
    D.parar(); hablando = null; resaltar(null);
    boc.classList.remove('listo', 'apano', 'consigna'); if (extra) boc.classList.add(extra);
    etiqueta(nombre, clase); texto.innerHTML = marcado(t);
    retrato(cara || 'lupa');
  }
  let alTocarBocadillo = null;
  boc.addEventListener('click', () => { if (alTocarBocadillo) alTocarBocadillo(); });

  /* ---------- Botón principal ---------- */
  let accion = null;
  function boton(txt, fn, apagado) { bP.textContent = txt; accion = fn; bP.disabled = !!apagado; }
  bP.addEventListener('click', () => { if (!bP.disabled && accion) accion(); });

  /* ---------- Barra: sonido y pantalla completa (como en la Ruta) ---------- */
  function pintarSonido() { bSonido.setAttribute('aria-pressed', Sonido.activo); bSonido.setAttribute('aria-label', Sonido.activo ? 'Quitar sonido' : 'Poner sonido'); }
  bSonido.addEventListener('click', () => { Sonido.alternar(); pintarSonido(); });
  pintarSonido();
  bPantalla.addEventListener('click', () => {
    try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {}
  });
  document.addEventListener('fullscreenchange', () => { bPantalla.setAttribute('aria-label', document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'); setTimeout(maquetar, 50); });
  const mInstant = $('#mInstant');
  mInstant.checked = instantaneo;
  mInstant.addEventListener('change', () => { instantaneo = mInstant.checked; try { localStorage.setItem('dualito.instantaneo', instantaneo ? 'on' : 'off'); } catch (e) {} });

  /* Barra: lugar, progreso del encargo y pistas */
  function pintarBarra() {
    const ESC = E.ESCENAS[Math.min(S.escena, E.ESCENAS.length - 1)];
    $('#lugar').textContent = ESC ? ESC.sitio : E.titulo;
    $('#nEncargo').textContent = (ESC && ESC.objetivo) || E.titulo;
    $('#nPistas').textContent = S.pistas.length + '/' + totalPistas;
    const k = S.fin ? 1 : (S.escena + (ESC ? Math.min(1, S.paso / ESC.guion.length) : 0)) / E.ESCENAS.length;
    $('#progreso').style.width = (k * 100).toFixed(1) + '%';
  }

  /* ---------- Cuaderno ---------- */
  function abrirCuaderno(v) {
    const abre = typeof v === 'boolean' ? v : cuaderno.hidden;
    if (!abre) { cuaderno.hidden = true; bC.focus(); return; }
    const lista = S.pistas.filter(id => E.PISTAS[id]).map(id => {
      const p = E.PISTAS[id], frase = id === 'lote' && S.lote ? p.frase + ' Lote: ' + S.lote + '.' : p.frase;
      return `<li><img src="${recurso(p.img).src}" alt=""><div><b>${esc(p.titulo)}</b><p>${marcado(frase)}</p></div></li>`;
    }).join('');
    cuaderno.innerHTML = `<div class="hojaC"><header><h2 id="cTit">Cuaderno</h2><span class="chip">Pistas ${S.pistas.length}/${totalPistas}</span>
      <span class="chip"><i class="moneda-ico"></i>${monedasLibres()}</span></header>
      ${lista ? '<ul>' + lista + '</ul>' : '<p class="vacio">Aún no hay pistas. Cuando te lo pidan, toca la escena.</p>'}
      <button class="cerrar" id="cCerrar">Cerrar</button></div>`;
    cuaderno.hidden = false; $('#cCerrar').onclick = () => abrirCuaderno(false); $('#cCerrar').focus();
  }
  bC.addEventListener('click', () => abrirCuaderno());
  cuaderno.addEventListener('click', e => { if (e.target === cuaderno) abrirCuaderno(false); });

  const abierto = () => !cuaderno.hidden || !ficha.hidden || !panel.hidden;

  /* ---------- Teclado ---------- */
  document.addEventListener('keydown', e => {
    const t = e.target, escribe = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');
    if (e.key === 'Escape') {
      e.preventDefault();
      if (!cuaderno.hidden) return abrirCuaderno(false);
      if (!panel.hidden && panel.dataset.cerrable) return cerrarPanel();
      if (!hoja.hidden) return cerrarHoja();
      return;
    }
    if (!$('#portada').hidden) return;
    if ((e.key === 'c' || e.key === 'C') && !escribe && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); return abrirCuaderno(); }
    if ((e.key === ' ' || e.key === 'Enter') && !escribe && !(t && (t.tagName === 'BUTTON' || t.tagName === 'A'))) {
      if (abierto()) return; e.preventDefault(); bP.click();
    }
  });

  /* ---------- Pasos del guion ---------- */
  async function correr() {
    while (S.escena < E.ESCENAS.length) {
      const ESC = E.ESCENAS[S.escena];
      if (ES !== ESC) { pintarEscena(ESC); precargaEscena(E.ESCENAS[S.escena + 1]); }
      const st = ESC.guion[S.paso];
      if (!st) { S.escena++; S.paso = 0; guardar(); continue; }
      pintarBarra();
      const r = await ejecutar(st);
      if (r === 'fin') return;
      S.paso++; guardar();
    }
  }
  function ejecutar(st) {
    if (st.q) return linea(st);
    if (st.investigar) return investigar(st.investigar);
    if (st.apano) return apano(st.apano);
    if (st.movil) return momentoMovil();
    if (st.ir) return irA(st.ir);
    if (st.fin) return fin();
    return Promise.resolve();
  }

  function linea(st) {
    return new Promise(res => {
      if (st.q !== 'lugar') {
        if (st.p) ponerPose(st.q, st.p); else if (pers[st.q] && pers[st.q].pose === 'neutro') ponerPose(st.q, 'habla');
        Object.entries(st.poses || {}).forEach(([id, p]) => ponerPose(id, p));
      }
      decir(st.q, st.t, st.nombre);
      const sigue = () => { if (D.escribiendo) { D.avanzar(); return; } Sonido.efecto('tick'); alTocarBocadillo = null; res(); };
      boton('Siguiente →', sigue); alTocarBocadillo = sigue;
    });
  }

  function investigar(cfg) {
    return new Promise(res => {
      const total = cfg.pistas.length, faltan = () => cfg.pistas.filter(id => !S.pistas.includes(id));
      if (!faltan().length) return res();
      let reloj = 0;
      const ayuda = () => { clearTimeout(reloj); escena.querySelectorAll('.zona.ayuda').forEach(z => z.classList.remove('ayuda')); reloj = setTimeout(() => { const z = escena.querySelector('.zona[data-pista="' + faltan()[0] + '"]'); if (z) z.classList.add('ayuda'); }, 20000); };
      const pinta = () => {
        fijo('Investiga', 'lugar', cfg.consigna + ' (' + (total - faltan().length) + '/' + total + ')', 'consigna', 'lupa');
        pendientes = faltan(); actualizarZonas();
        boton(faltan().length ? 'Ya está' : 'Ya está →', terminar, faltan().length > 0);
      };
      const terminar = () => { clearTimeout(reloj); interactivo = false; pendientes = []; alEncontrar = null; actualizarZonas(); res(); };
      alTocarBocadillo = null; interactivo = true; pinta(); ayuda();
      alEncontrar = (id, z) => {
        clearTimeout(reloj);
        mostrarFicha(id, z).then(() => { pinta(); if (faltan().length) ayuda(); else { boton('Ya está', terminar); Sonido.efecto('tick'); } });
      };
    });
  }

  function mostrarFicha(id, desde) {
    return new Promise(res => {
      const p = E.PISTAS[id], frase = id === 'lote' && S.lote ? p.frase + ' Lote: ' + S.lote + '.' : p.frase;
      Sonido.efecto('pista');
      ficha.innerHTML = `<div class="tarjeta"><span class="nueva">Pista nueva</span><img src="${recurso(p.img).src}" alt=""><h3>${esc(p.titulo)}</h3><p>${marcado(frase)}</p></div>`;
      ficha.hidden = false;
      if (desde) { desde.hidden = true; }
      const prev = accion, prevTxt = bP.textContent, prevOff = bP.disabled;
      let hecho = false;
      const guardarla = () => {
        if (hecho) return; hecho = true;
        if (!S.pistas.includes(id)) S.pistas.push(id); guardar(); pintarBarra();
        vuela(ficha.querySelector('.tarjeta'), bC); ficha.hidden = true; pintarMonedas(true);
        boton(prevTxt, prev, prevOff); res();
      };
      boton('Guardar', guardarla);
      ficha.onclick = guardarla;
      bP.focus();
    });
  }

  function irA(destino) {
    return new Promise(res => {
      interactivo = true; pendientes = []; actualizarZonas(); alTocarBocadillo = null;
      boton('Ir a: ' + destino + ' →', async () => {
        interactivo = false; actualizarZonas();
        await transicion(); res();
      });
    });
  }
  async function transicion() {
    if (reducir) return;
    fundido.classList.add('on'); await espera(400);
    setTimeout(() => fundido.classList.remove('on'), 60);
  }

  /* ---------- Apaños ---------- */
  function portadaApano(A) {
    return new Promise(res => {
      portadilla.innerHTML = `<div class="pt"><span class="n">${esc(A.n)}</span><h2>${esc(A.titulo)}</h2><span class="vale">Vale ${A.vale} puntos</span></div>`;
      portadilla.hidden = false; Sonido.efecto('pista');
      boton('Empezar', () => { portadilla.hidden = true; res(); });
      alTocarBocadillo = null; bP.focus();
    });
  }
  function abrirHoja() {
    if (!boc.classList.contains('apano')) return;
    hoja.hidden = false; boc.classList.add('abierto'); hoja.scrollTop = 0;
  }
  function cerrarHoja() { hoja.hidden = true; boc.classList.remove('abierto'); }


  function apano(id) {
    const A = E.APANOS[id];
    return new Promise(async res => {
      if (S.puntos[id] != null) return res();
      await portadaApano(A);
      S.fallos[id] = S.fallos[id] || 0; S.ayudas[id] = S.ayudas[id] || 0;
      document.body.classList.add('en-apano'); velo.hidden = false;
      const enunciado = () => {
        fijo(A.n, 'apano', A.enunciado, 'apano', A.propone); verEnunciado.hidden = false;
        hoja.innerHTML = '<h3>' + esc(A.n) + ' · ' + esc(A.titulo) + '</h3><p><b>' + marcado(A.enunciado) + '</b></p>' + A.detalle.map(d => `<p>${marcado(d)}</p>`).join('') +
          `<div class="fotos">${(A.fotos || []).map(f => `<img src="${recurso(f).src}" alt="">`).join('')}</div>` +
          '<button class="plegar">Plegar <span aria-hidden="true">⌃</span></button>';
        hoja.querySelector('.plegar').onclick = e => { e.stopPropagation(); cerrarHoja(); };
      };
      enunciado();
      alTocarBocadillo = () => (hoja.hidden ? abrirHoja() : cerrarHoja());
      velo.onclick = cerrarHoja;
      bC.hidden = true; bPista.hidden = false; pintarPista(A, id);
      bPista.onclick = () => panelPistas(A, id);

      const J = PUZLES[A.tipo](A, juego, listo => { bP.disabled = !listo; });
      juego.hidden = false;
      const comprobar = async () => {
        if (bP.disabled) return;
        cerrarHoja(); bP.disabled = true; await espera(300);
        const ok = J.comprobar();
        const P = A.propone;
        if (ok) {
          const pts = Math.max(10, A.vale - 5 * S.fallos[id]); S.puntos[id] = pts; guardar();
          await mostrarResultado(P, true, pts, A.clave);
          decir(P, A.si);
          const sigue = () => {
            if (D.escribiendo) { D.avanzar(); return; }
            resultado.hidden = true; juego.hidden = true; juego.innerHTML = ''; velo.hidden = true;
            document.body.classList.remove('en-apano'); bC.hidden = false; bPista.hidden = true; cerrarPanel();
            if (pers[P]) ponerPose(P, 'acierto');
            alTocarBocadillo = null; res();
          };
          boton('Seguir →', sigue); alTocarBocadillo = sigue;
        } else {
          const antes = Math.max(10, A.vale - 5 * S.fallos[id]);
          S.fallos[id]++; guardar();
          const resta = antes - Math.max(10, A.vale - 5 * S.fallos[id]);
          await mostrarResultado(P, false, resta);
          decir(P, A.no);
          const vuelve = () => {
            if (D.escribiendo) { D.avanzar(); return; }
            resultado.hidden = true; J.reintentar && J.reintentar(); enunciado();
            alTocarBocadillo = () => (hoja.hidden ? abrirHoja() : cerrarHoja());
            boton('Comprobar', comprobar, !J.listo()); bPista.hidden = false;
          };
          boton('Probar otra vez', vuelve); alTocarBocadillo = vuelve;
        }
        bPista.hidden = true;
      };
      boton('Comprobar', comprobar, !J.listo());
      J.foco && J.foco();
    });
  }

  function mostrarResultado(quien, ok, pts, clave) {
    return new Promise(res => {
      const r = imgPersonaje(quien, ok ? 'acierto' : 'fallo');
      resultado.className = ok ? 'ok' : 'mal';
      const tam = Math.max(0.6, Math.min(1, r.alto / 1600 * (r.escala || 1) / 0.9));   // Dualito sale más pequeño que los adultos
      resultado.innerHTML = `<div class="cinta">${ok ? '¡Apaño resuelto!' : '¡Casi! Revisa'}</div>${ok && clave ? `<div class="porque">${esc(clave)}</div>` : ''}<img class="pose" style="height:${(68 * tam).toFixed(1)}%" src="${r.src}" alt="${esc(E.PERSONAJES[quien].nombre)}">
        <div class="marcador">${ok ? `<b class="cuenta">+0</b><span>Total: <span class="total">${puntos() - pts}</span> / ${maxPuntos}</span>` : (pts ? `<b>−${pts} puntos</b><span>Casi. Prueba otra vez.</span>` : '<b>Casi</b><span>Prueba otra vez.</span>')}</div>`;
      if (ok && !reducir) { const c = el('div', 'confeti'); for (let i = 0; i < 22; i++) { const s = el('i'); s.style.left = Math.random() * 100 + '%'; s.style.animationDelay = Math.random() * .25 + 's'; s.style.background = i % 2 ? 'var(--azul)' : 'var(--naranja)'; c.appendChild(s); } resultado.appendChild(c); }
      resultado.hidden = false;
      Sonido.efecto(ok ? 'acierto' : 'fallo');
      if (ok) {
        const cuenta = resultado.querySelector('.cuenta'), total = resultado.querySelector('.total'), base = puntos() - pts, t0 = performance.now();
        const paso = t => { const k = reducir ? 1 : Math.min(1, (t - t0) / 700); cuenta.textContent = '+' + Math.round(pts * k); total.textContent = Math.round(base + pts * k); if (k < 1) requestAnimationFrame(paso); };
        requestAnimationFrame(paso);
      }
      setTimeout(res, reducir ? 0 : 700);
    });
  }

  /* Pistas de pago: 1 moneda por nivel, 3 niveles, no restan puntos */
  function pintarPista(A, id) {
    const usadas = S.ayudas[id], quedan = A.pistas.length - usadas;
    bPista.querySelector('.insignia').hidden = quedan <= 0;
    bPista.setAttribute('aria-label', quedan > 0 ? 'Pista: cuesta 1 moneda' : 'Ver pistas');
  }
  function panelPistas(A, id) {
    const usadas = S.ayudas[id], quedan = A.pistas.length - usadas;
    const lista = A.pistas.slice(0, usadas).map((p, i) => `<li><b>Pista ${i + 1}</b> ${marcado(p)}</li>`).join('');
    let pie;
    if (quedan <= 0) pie = '<p class="nota">Ya tienes todas las pistas.</p>';
    else if (monedasLibres() <= 0) pie = '<p class="nota">No te quedan monedas. Busca monedas en las escenas.</p>';
    else pie = `<button class="otra" id="pOtra">Ver pista ${usadas + 1} · <i class="moneda-ico"></i> 1</button><p class="nota">Tienes ${monedasLibres()} ${monedasLibres() === 1 ? 'moneda' : 'monedas'}.</p>`;
    abrirPanel(`<h3>Pistas · ${esc(A.n)}</h3>${lista ? '<ol>' + lista + '</ol>' : '<p>Cada pista cuesta 1 moneda. No te quita puntos.</p>'}${pie}<button class="cerrar" id="pCerrar">Cerrar</button>`, true);
    $('#pCerrar').onclick = cerrarPanel;
    const o = $('#pOtra'); if (o) o.onclick = () => { S.ayudas[id]++; S.gastadas++; guardar(); pintarMonedas(); pintarPista(A, id); Sonido.efecto('moneda'); panelPistas(A, id); };
  }
  function abrirPanel(html, cerrable) { panel.innerHTML = '<div class="tarjeta">' + html + '</div>'; panel.hidden = false; panel.dataset.cerrable = cerrable ? '1' : ''; const b = panel.querySelector('button'); if (b) b.focus(); }
  function cerrarPanel() { panel.hidden = true; panel.innerHTML = ''; }
  panel.addEventListener('click', e => { if (e.target === panel && panel.dataset.cerrable) cerrarPanel(); });

  /* Tipos de puzle: cada uno pinta su zona de juego y sabe comprobarse */
  const PUZLES = {
    numero(A, zona, cambia) {
      const celda = c => c === '?' ? '<i class="hueco">?</i>' : `<i>${esc(c)}</i>`;
      const filas = A.codigo && (A.codigo.length > 14 ? [A.codigo.slice(0, 9), A.codigo.slice(9)] : [A.codigo]);   // el SSCC (18) en dos filas de 9
      const vista = A.codigo ? `<div class="codigo" aria-label="Código" style="--n:${filas[0].length}">${filas.map(f => `<div>${f.map(celda).join('')}</div>`).join('')}</div>`
        : `<img src="${recurso(A.foto).src}" alt="">`;
      zona.innerHTML = `<div class="pz pz-numero${A.codigo ? ' con-codigo' : ''}">${vista}
        <label class="campo"><span>${esc(A.etiqueta)}</span><input id="pzIn" inputmode="numeric" autocomplete="off" maxlength="${A.cifras}" aria-label="${esc(A.etiqueta)}"></label></div>`;
      const inp = zona.querySelector('input');
      inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, ''); inp.classList.remove('mal'); cambia(inp.value.length > 0); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); bP.click(); } });
      return {
        listo: () => inp.value.length > 0,
        comprobar: () => { const ok = inp.value === A.respuesta; if (!ok) { inp.classList.add('mal'); } return ok; },
        reintentar: () => { inp.select(); },
        foco: () => { if (fmt === 'h') inp.focus({ preventScroll: true }); },
      };
    },
    clasificar(A, zona, cambia) {
      const eleccion = {}; let sel = null;
      zona.innerHTML = `<div class="pz pz-clasificar"><div class="foto" style="aspect-ratio:${recurso(A.foto).ancho}/${recurso(A.foto).alto}"><img src="${recurso(A.foto).src}" alt="Cuatro cajas en el muelle">
        ${A.items.map(it => `<button class="caja" data-id="${it.id}" style="left:${it.caja[0] / recurso(A.foto).ancho * 100}%;top:${it.caja[1] / recurso(A.foto).alto * 100}%;width:${it.caja[2] / recurso(A.foto).ancho * 100}%;height:${it.caja[3] / recurso(A.foto).alto * 100}%" aria-label="Caja ${it.id}"><b>${it.id}</b><em></em></button>`).join('')}</div>
        <div class="elige" id="elige"><p class="ayudita">Toca una caja.</p></div></div>`;
      const pinta = () => {
        zona.querySelectorAll('.caja').forEach(b => {
          const v = eleccion[b.dataset.id];
          b.classList.toggle('sel', b.dataset.id === sel); b.dataset.dest = v == null ? '' : v;
          b.querySelector('em').textContent = v == null ? '' : v === 0 ? 'Almacén' : 'Rechazo';
        });
        const it = A.items.find(i => i.id === sel), cont = zona.querySelector('#elige');
        if (!it) { cont.innerHTML = `<p class="ayudita">Toca una caja. Llevas ${Object.keys(eleccion).length} de ${A.items.length}.</p>`; return; }
        cont.innerHTML = `<div class="etiq-caja"><span>Caja ${it.id} · ${esc(it.lat)}</span><b>(01) ${it.gtin}</b></div>
          <div class="destinos">${A.destinos.map((d, k) => `<button data-k="${k}" class="${eleccion[it.id] === k ? 'on' : ''}">${esc(d)}</button>`).join('')}</div>`;
        cont.querySelectorAll('.destinos button').forEach(b => b.onclick = () => {
          eleccion[it.id] = +b.dataset.k; zona.querySelector('.caja[data-id="' + it.id + '"]').classList.remove('mal'); Sonido.efecto('tick');
          const sig = A.items.find(i => eleccion[i.id] == null); sel = sig ? sig.id : null; pinta();
          cambia(Object.keys(eleccion).length === A.items.length);
        });
      };
      zona.querySelectorAll('.caja').forEach(b => b.onclick = () => { sel = b.dataset.id; Sonido.efecto('tick'); pinta(); });
      pinta();
      return {
        listo: () => Object.keys(eleccion).length === A.items.length,
        comprobar: () => {
          let ok = true;
          A.items.forEach(it => { const mal = eleccion[it.id] !== it.ok; zona.querySelector('.caja[data-id="' + it.id + '"]').classList.toggle('mal', mal); if (mal) ok = false; });
          return ok;
        },
        reintentar: () => { sel = null; pinta(); },
      };
    },
    /* Parejas: se toca una de la izquierda y luego su pareja de la derecha; tocando una ya unida, se suelta */
    parejas(A, zona, cambia) {
      const par = {}; let sel = null;
      const cols = ['#8fd0ff', '#ffa457', '#b7e3a0', '#f5b8d0'];
      zona.innerHTML = `<div class="pz pz-parejas"><div class="col">${A.izq.map(x => `<button class="pj izq" data-id="${x.id}">${esc(x.t)}</button>`).join('')}</div>
        <div class="col">${A.dcha.map(x => `<button class="pj dcha" data-id="${x.id}">${esc(x.t)}</button>`).join('')}</div></div>`;
      const pinta = () => {
        const izqs = A.izq.map(x => x.id);
        zona.querySelectorAll('.pj').forEach(b => {
          const id = b.dataset.id, esI = b.classList.contains('izq');
          const k = esI ? (par[id] ? izqs.indexOf(id) : -1) : izqs.findIndex(i => par[i] === id);
          b.style.setProperty('--c', k >= 0 ? cols[izqs.indexOf(esI ? id : izqs.find(i => par[i] === id))] : 'transparent');
          b.classList.toggle('unida', k >= 0); b.classList.toggle('sel', esI && sel === id);
        });
        cambia(Object.keys(par).length === A.izq.length);
      };
      zona.querySelectorAll('.pj.izq').forEach(b => b.onclick = () => {
        const id = b.dataset.id; zona.querySelectorAll('.pj').forEach(x => x.classList.remove('mal'));
        if (par[id]) delete par[id]; sel = id;
        Sonido.efecto('tick'); pinta();
      });
      zona.querySelectorAll('.pj.dcha').forEach(b => b.onclick = () => {
        const id = b.dataset.id; zona.querySelectorAll('.pj').forEach(x => x.classList.remove('mal'));
        const ya = Object.keys(par).find(i => par[i] === id);
        if (!sel) { if (ya) { delete par[ya]; Sonido.efecto('tick'); pinta(); } return; }
        if (ya) delete par[ya];
        par[sel] = id; sel = A.izq.map(x => x.id).find(i => !par[i]) || null; Sonido.efecto('tick'); pinta();
      });
      sel = A.izq[0].id; pinta();
      return {
        listo: () => Object.keys(par).length === A.izq.length,
        comprobar: () => {
          let ok = true;
          A.izq.forEach(x => { const mal = par[x.id] !== A.respuesta[x.id]; if (mal) { ok = false; zona.querySelector(`.pj.izq[data-id="${x.id}"]`).classList.add('mal'); zona.querySelector(`.pj.dcha[data-id="${par[x.id]}"]`).classList.add('mal'); } });
          return ok;
        },
      };
    },
    /* Sellos: se toca cada sello y cae en el primer hueco libre; tocando un hueco lleno, el sello vuelve. Un sello sobra. */
    sellos(A, zona, cambia) {
      const puesto = new Array(A.huecos.length).fill(null);
      zona.innerHTML = `<div class="pz pz-sellos"><div class="tira">${A.huecos.map((h, i) => `<button class="hueco-sello" data-i="${i}" aria-label="${esc(h)}"><b></b><span>${esc(h)}</span></button>`).join('')}</div>
        <p class="ayudita">Toca los sellos en orden. Uno sobra.</p>
        <div class="sellos">${A.sellos.map(x => `<button class="sello" data-id="${x.id}">${esc(x.t)}</button>`).join('')}</div></div>`;
      const pinta = () => {
        zona.querySelectorAll('.hueco-sello').forEach((h, i) => { const x = A.sellos.find(z => z.id === puesto[i]); h.querySelector('b').textContent = x ? x.t : ''; h.classList.toggle('lleno', !!x); });
        zona.querySelectorAll('.sello').forEach(b => b.classList.toggle('usado', puesto.includes(b.dataset.id)));
        cambia(puesto.every(v => v != null));
      };
      zona.querySelectorAll('.sello').forEach(b => b.onclick = () => {
        if (puesto.includes(b.dataset.id)) return;
        const i = puesto.indexOf(null); if (i < 0) return;
        puesto[i] = b.dataset.id; Sonido.efecto('tick'); zona.querySelectorAll('.hueco-sello')[i].classList.remove('mal'); pinta();
      });
      zona.querySelectorAll('.hueco-sello').forEach((h, i) => h.onclick = () => { if (puesto[i] == null) return; puesto[i] = null; h.classList.remove('mal'); Sonido.efecto('tick'); pinta(); });
      pinta();
      return {
        listo: () => puesto.every(v => v != null),
        comprobar: () => { let ok = true; zona.querySelectorAll('.hueco-sello').forEach((h, i) => { const mal = puesto[i] !== A.respuesta[i]; h.classList.toggle('mal', mal); if (mal) ok = false; }); return ok; },
      };
    },
    /* Hueco: se lee la etiqueta de ubicación (Code 39) y se toca el hueco en la estantería */
    hueco(A, zona, cambia) {
      let sel = null;
      const barras = '<i class="b39">' + Array.from({ length: 34 }, (_, k) => `<s style="width:${[1, 3, 1, 2][(k * 7 + 3) % 4]}px"></s>`).join('') + '</i>';
      zona.innerHTML = `<div class="pz pz-hueco"><div class="etq39">${barras}<b>*${esc(A.codigo)}*</b><span>Pasillo · Estantería · Hueco</span></div>
        <div class="plano">${A.pasillos.map(p => `<div class="pasillo"><h4>Pasillo ${esc(p)}</h4>${A.estanterias.map(e => `<div class="estante"><em>${esc(e)}</em>${A.huecosE.map(h => `<button class="hq" data-id="${esc(p + '-' + e + '-' + h)}" aria-label="Pasillo ${esc(p)}, estantería ${esc(e)}, hueco ${esc(h)}">${esc(h)}</button>`).join('')}</div>`).join('')}</div>`).join('')}</div></div>`;
      zona.querySelectorAll('.hq').forEach(b => b.onclick = () => {
        sel = b.dataset.id; Sonido.efecto('tick');
        zona.querySelectorAll('.hq').forEach(x => { x.classList.toggle('sel', x === b); x.classList.remove('mal'); });
        cambia(true);
      });
      return {
        listo: () => sel != null,
        comprobar: () => { const ok = sel === A.respuesta; const b = zona.querySelector('.hq.sel'); if (b) b.classList.toggle('mal', !ok); return ok; },
      };
    },
    ruedas(A, zona, cambia) {
      const v = new Array(A.ruedas).fill(0); let tocado = false;
      zona.innerHTML = `<div class="pz pz-ruedas"><div class="candado">${v.map((_, i) => `<div class="rueda" data-i="${i}">
        <button class="mas" aria-label="Subir rueda ${i + 1}">▲</button><b aria-live="polite">0</b><button class="menos" aria-label="Bajar rueda ${i + 1}">▼</button></div>`).join('')}</div></div>`;
      zona.querySelectorAll('.rueda').forEach(r => {
        const i = +r.dataset.i, pinta = () => { r.querySelector('b').textContent = v[i]; };
        r.querySelector('.mas').onclick = () => { v[i] = (v[i] + 1) % 10; pinta(); tocado = true; cambia(true); Sonido.efecto('tick'); zona.querySelector('.candado').classList.remove('mal'); };
        r.querySelector('.menos').onclick = () => { v[i] = (v[i] + 9) % 10; pinta(); tocado = true; cambia(true); Sonido.efecto('tick'); zona.querySelector('.candado').classList.remove('mal'); };
      });
      return {
        listo: () => tocado,
        comprobar: () => { const ok = v.join('') === A.respuesta; zona.querySelector('.candado').classList.toggle('mal', !ok); if (ok) zona.querySelector('.candado').classList.add('abierto'); return ok; },
        poner: s => { String(s).split('').forEach((d, i) => { v[i] = +d; zona.querySelectorAll('.rueda b')[i].textContent = d; }); tocado = true; cambia(true); },
      };
    },
  };

  /* ---------- Momento móvil (opcional) ---------- */
  const fnv = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const semilla = () => {
    const M = E.MOVIL, ok = s => new RegExp('^[' + M.alfabeto + ']{4}$').test(s || '');
    if (!ok(S.sem)) { S.sem = Array.from(crypto.getRandomValues(new Uint8Array(4)), b => M.alfabeto[b % M.alfabeto.length]).join(''); guardar(); }
    return S.sem;
  };
  const loteMovil = () => String(1000 + fnv(semilla() + '|caja') % 9000);   // igual que la página puente (pruebas/conexion)
  function momentoMovil() {
    const M = E.MOVIL;
    return new Promise(res => {
      if (S.puntos.movil != null) return res();
      velo.hidden = false; alTocarBocadillo = null;
      const url = M.url + '?m=' + semilla();
      const elegir = () => {
        fijo('Momento móvil', 'lugar', 'Opcional. Con el móvil, Dualito te trae el palé y ves el lote.', 'consigna', 'movil');
        abrirPanel(`<h3>Momento móvil</h3><p>Es opcional. Con el móvil vale ${M.puntosMovil} puntos. Sin móvil, ${M.puntos2D}.</p>
          <div class="dos"><button class="grande" id="mvSi">Hacerlo con el móvil</button><button class="grande claro" id="mvNo">No tengo móvil</button></div>`);
        $('#mvSi').onclick = conMovil; $('#mvNo').onclick = sinMovil;
        boton('Elige una opción', null, true);
      };
      const campo = '<label class="campo lote"><span>Escribe el lote</span><input id="mvIn" autocomplete="off" autocapitalize="characters" maxlength="8" aria-label="Lote"></label><p class="aviso" id="mvAviso" aria-live="polite"></p>';
      const pide = () => {
        const inp = $('#mvIn');
        inp.addEventListener('input', () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); bP.disabled = inp.value.length < 4; });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); bP.click(); } });
        boton('Comprobar', comprueba, true); if (fmt === 'h') inp.focus({ preventScroll: true });
      };
      const conMovil = () => {
        abrirPanel(`<h3>Con el móvil</h3><div class="qrfila"><div class="qr">${QR.svg(url, 2)}</div>
          <ol><li>Escanea el QR con el móvil.</li><li>Mantén pulsado el palé.</li><li>Escribe aquí el lote.</li></ol></div>
          <p class="partida">Partida <b>${S.sem}</b></p>${campo}<button class="enlace" id="mvNo2">No tengo móvil</button>`);
        $('#mvNo2').onclick = sinMovil; pide();
      };
      const sinMovil = () => {
        abrirPanel(`<h3>Sin móvil</h3><p>Aquí tienes la etiqueta del palé. Busca el (10).</p>
          <div class="etq2d"><span>(01)18437612300454</span><span><b>(10)${M.lote2D}</b> (37)10</span></div>${campo}`);
        pide();
      };
      const comprueba = () => {
        const v = $('#mvIn').value, conM = v === loteMovil(), sin = v === M.lote2D;
        if (!conM && !sin) { const i = $('#mvIn'); i.classList.remove('mal'); void i.offsetWidth; i.classList.add('mal'); $('#mvAviso').textContent = 'Ese no es el lote. Míralo bien.'; Sonido.efecto('fallo'); return; }
        S.movil = conM ? 'movil' : 'sin'; S.lote = v; S.puntos.movil = conM ? M.puntosMovil : M.puntos2D; guardar();
        Sonido.efecto('acierto'); cerrarPanel(); velo.hidden = true;
        mostrarFicha(M.pista).then(res);
      };
      elegir();
    });
  }

  /* ---------- Final ---------- */
  function fin() {
    return new Promise(() => {
      S.fin = true; guardar();
      const nota = (puntos() / maxPuntos * 10).toFixed(1).replace('.', ',');
      final.innerHTML = `<div class="tarjeta"><div class="cara" aria-hidden="true"><span class="ojos"><i></i><i></i></span></div><span class="n">${esc(E.titulo)} · ${esc(E.subtitulo)}</span>
        <h2>${esc(E.cierre.titulo)}</h2><p>${esc(E.cierre.texto)}</p>
        <div class="datos"><div><b>${puntos()}</b><span>de ${maxPuntos} puntos</span></div><div><b>${S.monedas.length}/${totalMonedas}</b><span>monedas</span></div><div><b>${S.pistas.length}/${totalPistas}</b><span>pistas</span></div></div>
        <p class="nota">Nota: ${nota} / 10</p></div>`;
      final.hidden = false; velo.hidden = false; interactivo = false; actualizarZonas();
      fijo(E.titulo, 'dualito', '¡Encargo resuelto! Estos son tus puntos.', 'consigna', 'dualito'); pintarBarra();
      Sonido.efecto('acierto'); alTocarBocadillo = null;
      boton('Empezar de cero', () => { try { localStorage.removeItem(E.guardado); } catch (e) {} location.href = location.pathname + (DEBUG ? '?debug=1' : ''); });
    });
  }

  /* ---------- Portada ---------- */
  const portada = $('#portada');
  $('#pTit').textContent = E.titulo; $('#pSub').textContent = E.subtitulo;
  const hayPartida = S.escena > 0 || S.paso > 0 || S.fin;
  if (hayPartida) { $('#bEmpezar').textContent = 'Seguir'; $('#bDeCero').hidden = false; }
  const empezar = () => { Sonido.ctx(); portada.hidden = true; pintarMonedas(); pintarBarra(); maquetar(); correr(); };
  $('#bEmpezar').addEventListener('click', empezar);
  $('#bDeCero').addEventListener('click', () => { S = nuevo(); guardar(); empezar(); });
  maquetar();
  precargaEscena(E.ESCENAS[S.escena]);
  $('#bEmpezar').focus();

  /* ---------- Gancho para pruebas automáticas ---------- */
  window.__dualito = {
    estado: () => ({ escena: S.escena, paso: S.paso, id: E.ESCENAS[S.escena] && E.ESCENAS[S.escena].id, puntos: puntos(), max: maxPuntos, monedas: S.monedas.length, libres: monedasLibres(), pistas: S.pistas.length, fmt, boton: bP.textContent, botonOff: bP.disabled }),
    lote: loteMovil,
    url: () => E.MOVIL ? E.MOVIL.url + '?m=' + semilla() : null,
  };
})();
