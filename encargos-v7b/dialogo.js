/* ==========================================================================
   Modo Dualito · Diálogo (máquina de escribir + voces por personaje)
   Pieza suelta, sin dependencias. Todo el sonido se sintetiza con Web Audio:
   no hay archivos de audio que cargar (funciona en Moodle y GitHub Pages).

   Uso mínimo:
     const d = Dialogo.crear({ texto: el, nombre: el });
     d.guion([['aitana','¿Lo ves?'], ['dualito','¡Guau!']], () => fin());
     boton.onclick = () => d.avanzar();
     Sonido.alternar();                 // botón único de sonido
     Sonido.efecto('moneda');           // tick, moneda, pista, acierto, fallo
   Marcado del texto: *palabra* = concepto clave resaltado.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ---------- Voces: un "timbre" por personaje ---------- */
  // base: tono en Hz · forma: onda · formante: escala de la "boca"
  // vel: ms por letra · cada: suena 1 de cada N letras · brillo: corte del filtro
  const VOCES = {
    alberto: { nombre: 'Alberto', base: 118, forma: 'sawtooth', formante: 1.0,  vel: 34, cada: 2, brillo: 2600, jitter: 1.0, color: '#7a9a7e' },
    aitana:  { nombre: 'Aitana',  base: 212, forma: 'sawtooth', formante: 1.16, vel: 31, cada: 2, brillo: 3400, jitter: 1.4, color: '#f08a3c' },
    dualito: { nombre: 'Dualito', base: 430, forma: 'triangle', formante: 1.35, vel: 27, cada: 2, brillo: 4200, jitter: 2.2, color: '#a99ad6', salto: 4 },
    chico:   { nombre: null,      base: 138, forma: 'sawtooth', formante: 1.02, vel: 35, cada: 2, brillo: 2300, jitter: 0.8, color: '#77756c' },
    chica:   { nombre: null,      base: 236, forma: 'sawtooth', formante: 1.2,  vel: 32, cada: 2, brillo: 3200, jitter: 1.1, color: '#77756c' },
  };

  // Formantes aproximados de las vocales del castellano (F1, F2)
  const VOCAL = { a: [800, 1250], e: [450, 1900], i: [300, 2300], o: [500, 900], u: [330, 780] };
  const NORM = { 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ü': 'u' };
  const PAUSA = { ',': 130, ';': 160, ':': 160, '.': 280, '!': 280, '?': 280, '…': 420 };

  /* ---------- Sonido: un único interruptor, guardado entre visitas ---------- */
  const CLAVE = 'dualito.sonido';
  let ctx = null, master = null;
  const Sonido = {
    activo: (function () { try { return localStorage.getItem(CLAVE) !== 'off'; } catch (e) { return true; } })(),
    volumen: { voces: 0.55, efectos: 0.7 },
    _oyentes: [],
    ctx() {
      if (!ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0.9;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18; comp.ratio.value = 4;
        master.connect(comp); comp.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    },
    alternar(v) {
      this.activo = typeof v === 'boolean' ? v : !this.activo;
      try { localStorage.setItem(CLAVE, this.activo ? 'on' : 'off'); } catch (e) {}
      if (this.activo) this.ctx();
      this._oyentes.forEach(f => f(this.activo));
      return this.activo;
    },
    alCambiar(f) { this._oyentes.push(f); f(this.activo); },

    /* Sílaba de voz: onda filtrada por dos formantes (suena a "habla", no a pitido) */
    silaba(voz, vocal, semitonos, fuerza) {
      if (!this.activo) return;
      const c = this.ctx(); if (!c) return;
      const t = c.currentTime;
      const f0 = voz.base * Math.pow(2, semitonos / 12);
      const dur = 0.075;
      const osc = c.createOscillator();
      osc.type = voz.forma;
      osc.frequency.setValueAtTime(f0, t);
      // pequeña inflexión natural; Dualito "salta" hacia arriba
      osc.frequency.linearRampToValueAtTime(f0 * Math.pow(2, (voz.salto || -0.6) / 12), t + dur);
      const [F1, F2] = (VOCAL[vocal] || VOCAL.a).map(f => f * voz.formante);
      const env = c.createGain();
      const pico = this.volumen.voces * (fuerza || 1) * 0.5;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(pico, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = voz.brillo;
      [[F1, 6, 1], [F2, 9, 0.6]].forEach(([f, q, g]) => {
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
        const gg = c.createGain(); gg.gain.value = g * 2.2;
        osc.connect(bp); bp.connect(gg); gg.connect(env);
      });
      // algo de fundamental limpia para cuerpo
      const cuerpo = c.createGain(); cuerpo.gain.value = voz.forma === 'triangle' ? 0.9 : 0.25;
      osc.connect(cuerpo); cuerpo.connect(env);
      env.connect(lp); lp.connect(master);
      osc.start(t); osc.stop(t + dur + 0.02);
    },

    /* Efectos de interfaz, todos sintetizados y breves */
    efecto(nombre) {
      if (!this.activo) return;
      const c = this.ctx(); if (!c) return;
      const v = this.volumen.efectos;
      const nota = (f, ini, dur, tipo, vol) => {
        const t = c.currentTime + ini;
        const o = c.createOscillator(); o.type = tipo || 'sine'; o.frequency.value = f;
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime((vol || 0.3) * v, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
      };
      switch (nombre) {
        case 'tick':    nota(1760, 0, 0.05, 'sine', 0.12); break;
        case 'moneda':  nota(1319, 0, 0.09, 'triangle', 0.25); nota(1976, 0.07, 0.25, 'triangle', 0.22); break;
        case 'pista':   nota(784, 0, 0.12, 'sine', 0.2); nota(1175, 0.09, 0.3, 'sine', 0.18); break;
        case 'acierto': [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.08, 0.35, 'triangle', 0.22)); break;
        case 'fallo':   nota(392, 0, 0.18, 'triangle', 0.22); nota(330, 0.16, 0.35, 'triangle', 0.2); break;
      }
    },
  };

  /* ---------- Utilidades de texto ---------- */
  function vocalDe(texto, i) {
    for (let k = i; k < Math.min(texto.length, i + 4); k++) {
      const ch = (NORM[texto[k].toLowerCase()] || texto[k].toLowerCase());
      if (VOCAL[ch]) return ch;
    }
    return 'a';
  }
  // Entonación: ? sube al final, ! más alto y fuerte, . cae al final
  function curva(final, p) {
    if (final === '?') return p > 0.6 ? (p - 0.6) * 10 : 0;     // hasta +4 st
    if (final === '!') return 1.5 + (p > 0.8 ? -1 : 0);
    return p > 0.75 ? -(p - 0.75) * 8 : 0;                      // hasta -2 st
  }
  function trocear(frase) {
    // *clave* -> resaltado. Devuelve lista de {ch, clave}
    const out = []; let clave = false;
    for (const ch of frase) { if (ch === '*') { clave = !clave; continue; } out.push({ ch, clave }); }
    return out;
  }

  /* ---------- Diálogo ---------- */
  function crear(op) {
    const elTexto = op.texto, elNombre = op.nombre || null;
    const reducir = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let timer = null, letras = [], idx = 0, escribiendo = false, resolver = null;
    let cola = [], alFin = null;

    function pintarNombre(quien) {
      const v = VOCES[quien] || VOCES.chico;
      const etiqueta = (op.etiquetas && op.etiquetas[quien]) || v.nombre || '';
      if (elNombre) { elNombre.textContent = etiqueta; elNombre.style.setProperty('--quien', v.color); elNombre.hidden = !etiqueta; }
      elTexto.dataset.quien = quien;
      if (op.alHablar) op.alHablar(quien);
    }

    function decir(quien, frase) {
      parar();
      const voz = VOCES[quien] || VOCES.chico;
      pintarNombre(quien);
      // Se pinta la frase entera invisible y se revela: el texto no "salta" de línea
      const trozos = trocear(frase);
      elTexto.innerHTML = '';
      elTexto.classList.remove('dlg-listo');
      letras = trozos.map(t => {
        const s = document.createElement('span');
        s.className = 'dlg-l' + (t.clave ? ' dlg-clave' : '');
        s.textContent = t.ch;
        elTexto.appendChild(s);
        return s;
      });
      const plano = trozos.map(t => t.ch).join('');
      const final = (plano.trim().match(/[?!.…]$/) || ['.'])[0];
      idx = 0; escribiendo = true;
      let sonoras = 0;
      return new Promise(res => {
        resolver = res;
        const paso = () => {
          if (idx >= letras.length) return terminar();
          const ch = plano[idx];
          letras[idx].classList.add('on');
          if (/[a-záéíóúüñ0-9]/i.test(ch)) {
            if (sonoras % voz.cada === 0) {
              const st = curva(final, idx / plano.length) + (Math.random() * 2 - 1) * voz.jitter;
              const fuerte = final === '!' || letras[idx].classList.contains('dlg-clave') ? 1.25 : 1;
              Sonido.silaba(voz, vocalDe(plano, idx), st, fuerte);
            }
            sonoras++;
          } else if (ch === ' ') { sonoras = 0; }
          idx++;
          const extra = PAUSA[ch] && plano[idx] === ' ' ? PAUSA[ch] : 0;
          timer = setTimeout(paso, voz.vel * (typeof op.velocidad === 'function' ? op.velocidad() : (op.velocidad || 1)) + extra);
        };
        if (reducir) { idx = letras.length; letras.forEach(l => l.classList.add('on')); return terminar(); }
        paso();
      });
    }

    function terminar() {
      escribiendo = false; clearTimeout(timer);
      letras.forEach(l => l.classList.add('on'));
      elTexto.classList.add('dlg-listo');
      const r = resolver; resolver = null; if (r) r();
    }
    function parar() { clearTimeout(timer); escribiendo = false; resolver = null; }

    function siguiente() {
      if (!cola.length) { const f = alFin; alFin = null; if (f) f(); return; }
      const [quien, frase] = cola.shift();
      decir(quien, frase);
    }

    return {
      decir,
      get escribiendo() { return escribiendo; },
      /* Toque/botón: si escribe, completa; si no, pasa a la siguiente frase */
      avanzar() {
        if (escribiendo) { terminar(); return; }
        Sonido.efecto('tick');
        siguiente();
      },
      guion(lineas, fin) { cola = lineas.slice(); alFin = fin || null; siguiente(); },
      parar,
    };
  }

  global.Dialogo = { crear, VOCES };
  global.Sonido = Sonido;
})(window);
