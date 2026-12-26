/* Modo Dualito · Encargos v7 · Encargo 01 «El palé en la acera» (OAA · UT2 Etiquetado y codificación)
   Solo datos: el motor (juego.js) no sabe nada de este encargo. Un encargo nuevo = otro archivo como este.
   Historia: Aitana tiene un problema → Alberto te lleva a Hilván y a Bobina, que ya lo resolvieron → vuelves y lo aplicas.
   Datos comprobados: GTIN-13 843761230045 → 7 · cajas 1843761230045 → 4 · 2843761230045 → 1 · 1843761230046 → 1.
   Coordenadas: todo en % de la imagen de cada formato (h = 16:9 escritorio, v = 9:16 móvil).
   Las franjas libres de arte son el 18 % (h) y el 20 % (v) de arriba: ahí no van caras, pistas ni monedas. */
(function (global) {
  'use strict';

  /* ---------- Imágenes ----------
     Nombres finales (Flow): ESC_<sitio>_H 2752×1536 · ESC_<sitio>_V 1536×2752 · ESC_det_<algo> 1536×1536
     Personajes: ALB_E01…07, AIT_E01…07, DUA_E01…07 (neutro, habla, señala, piensa, sorpresa, acierto, fallo),
     lienzo 900×1600 con los pies en y=1560 y escala común. Secundarios: SEC_REP/DEP/MOZ_01…03.
     Mientras no lleguen, el motor usa este mapa. Al llegar cada imagen a img/, se borra su línea y ya está. */
  const PA = { ancho: 720, alto: 820, pie: 820, escala: 1.75, cabeza: [0.5, 0.13] };   // retratos de v6 (cortados por el muslo)
  const PD = { ancho: 720, alto: 820, pie: 790, escala: 0.8, cabeza: [0.5, 0.3] };     // Dualito de v6 (cuerpo entero)
  const P = (src, base, extra) => Object.assign({ src: '' + src }, base, extra);
  const PROVISIONALES = {
    ESC_dc_acera_H: P('ESC_dc_acera_H.webp', { ancho: 1600, alto: 900 }),
    ESC_dc_acera_V: P('ESC_dc_acera_V.webp', { ancho: 502, alto: 893 }),
    ESC_hilvan_tienda_H: P('ESC_hilvan_tienda_H.webp', { ancho: 1600, alto: 900 }),
    ESC_hilvan_tienda_V: P('ESC_hilvan_tienda_V.webp', { ancho: 754, alto: 1340 }),
    ESC_bobina_muelle_H: P('ESC_bobina_muelle_H.webp', { ancho: 1600, alto: 900 }),
    ESC_bobina_muelle_V: P('ESC_bobina_muelle_V.webp', { ancho: 573, alto: 1018 }),
    ESC_det_etiqueta_pulgar: P('ESC_det_etiqueta_pulgar.webp'),
    ESC_det_etiqueta_pale: P('ESC_det_etiqueta_pale.webp'),
    ESC_det_tablon: P('ESC_det_tablon.webp'),
    ESC_det_escaner: P('ESC_det_escaner.webp'),
    ESC_det_albaran: P('ESC_det_albaran.webp'),
    ESC_det_muelle: P('ESC_det_muelle.webp', { ancho: 850, alto: 410 }),
    ALB_E01: P('alberto_explica.webp', PA), ALB_E02: P('alberto_explica.webp', PA), ALB_E03: P('alberto_senala.webp', PA),
    ALB_E04: P('alberto_piensa.webp', PA), ALB_E05: P('alberto_explica.webp', PA), ALB_E06: P('alberto_celebra.webp', PA),
    ALB_E07: P('alberto_piensa.webp', PA),
    AIT_E01: P('aitana_tienda.webp', PA), AIT_E02: P('aitana_tienda.webp', PA), AIT_E03: P('aitana_movil.webp', PA),
    AIT_E04: P('aitana_ayuda.webp', PA), AIT_E05: P('aitana_preocupada.webp', PA), AIT_E06: P('aitana_contenta.webp', PA),
    AIT_E07: P('aitana_preocupada.webp', PA),
    DUA_E01: P('dualito_neutro.webp', PD), DUA_E02: P('dualito_explica.webp', PD), DUA_E03: P('dualito_senala.webp', PD),
    DUA_E04: P('dualito_piensa.webp', PD), DUA_E05: P('dualito_sorpresa.webp', PD), DUA_E06: P('dualito_celebra.webp', PD),
    DUA_E07: P('dualito_preocupado.webp', PD),
  };
  ['REP', 'DEP', 'MOZ'].forEach(s => ['01', '02', '03'].forEach(n => {
    PROVISIONALES['SEC_' + s + '_' + n] = P('sec_' + s.toLowerCase() + '.svg', PA, { escala: 1.6 });
  }));

  /* ---------- Personajes ----------
     clase: color de la etiqueta del nombre · voz: timbre de dialogo.js · codigo: prefijo de sus imágenes */
  const PERSONAJES = {
    alberto: { nombre: 'Alberto', codigo: 'ALB', clase: 'alberto', voz: 'alberto' },
    aitana: { nombre: 'Aitana', codigo: 'AIT', clase: 'aitana', voz: 'aitana' },
    dualito: { nombre: 'Dualito', codigo: 'DUA', clase: 'dualito', voz: 'dualito' },
    repartidor: { nombre: 'Repartidor', codigo: 'SEC_REP', secundario: true, clase: 'sec', voz: 'chico' },
    dependienta: { nombre: 'Dependienta', codigo: 'SEC_DEP', secundario: true, clase: 'sec', voz: 'chica' },
    mozo: { nombre: 'Mozo de almacén', codigo: 'SEC_MOZ', secundario: true, clase: 'sec', voz: 'chico' },
  };

  /* ---------- Pistas del cuaderno (una frase de teoría de la UT2 cada una) ---------- */
  const PISTAS = {
    etiqueta_pale: { titulo: 'La etiqueta del palé', img: 'ESC_det_etiqueta_pale',
      frase: 'Etiqueta *GS1-128*: cada dato va detrás de un número entre paréntesis.' },
    etiqueta_sudadera: { titulo: 'La etiqueta de la sudadera', img: 'ESC_det_etiqueta_pulgar',
      frase: '*GTIN-13*: cada talla y cada color tienen su propio código de 13 cifras.' },
    escaner: { titulo: 'El escáner de la caja', img: 'ESC_det_escaner',
      frase: 'En la tienda se escanea la *unidad*. En el almacén, la *caja*.' },
    tablon: { titulo: 'El tablón de Bobina', img: 'ESC_det_tablon',
      frase: '*GTIN-14*: el primer número es el *indicador*. Aquí, 1 = caja de 12 y 2 = caja de 24.' },
    albaran: { titulo: 'El albarán de Aitana', img: 'ESC_det_albaran',
      frase: 'El *albarán* dice lo pedido: 12 cajas de 12 sudaderas.' },
    lote: { titulo: 'El lote del palé', img: 'ESC_det_etiqueta_pale',
      frase: '*(10)* es el *lote*: lo fabricado a la vez. Sirve para reclamar o retirar.' },
  };

  /* ---------- Apaños (puzles). Puntos: 30, −5 por fallo, mínimo 10. Pistas: 1 moneda por nivel ---------- */
  const APANOS = {
    a1: { n: 'Apaño 1', titulo: 'El dedo de Alberto', propone: 'alberto', vale: 30,
      enunciado: 'El dedo tapa el último número del GTIN-13. ¿Cuál es?',
      detalle: ['Es el *dígito de control*: sale de los otros doce.', '8 437612 30045 ?',
        'De izquierda a derecha, multiplica ×1, ×3, ×1, ×3… Suma todo. ¿Cuánto falta hasta la decena siguiente?'],
      fotos: ['ESC_det_etiqueta_pulgar'],
      tipo: 'numero', foto: 'ESC_det_etiqueta_pulgar', cifras: 1, respuesta: '7', etiqueta: 'Dígito de control',
      pistas: ['De izquierda a derecha: el 1.º ×1, el 2.º ×3, el 3.º ×1… y súmalo todo.',
        'Los de ×1 suman 23. Los de ×3 suman 60. Total: 83.',
        '¿Cuánto falta de 83 a 90?'],
      no: 'Revisa: ×1 y ×3 alternando, suma y mira cuánto falta.',
      si: '¡Eso es! 83 hasta 90: 7. El GTIN-13 es 8437612300457.' },
    a2: { n: 'Apaño 2', titulo: 'Cuatro cajas en el muelle', propone: 'dualito', vale: 30,
      enunciado: 'Toca cada caja y mándala al almacén o al rechazo.',
      detalle: ['Mira el *indicador* (el primer número) y el *dígito de control* (el último).',
        'Tablón: 1 = caja de 12 · 2 = caja de 24. La unidad (talla M) es 8437612300457.'],
      fotos: ['ESC_det_tablon'],
      tipo: 'clasificar', foto: 'ESC_det_muelle', destinos: ['Al almacén', 'Al rechazo'],
      // caja: rectángulo en px de ESC_det_muelle (las de v6 menos el recorte 790,550)
      items: [
        { id: 'A', gtin: '18437612300454', lat: 'Gris · M · 12 uds', caja: [50, 140, 230, 170], ok: 0, por: 'La A entra: indicador 1 y dígito bien.' },
        { id: 'B', gtin: '18437612300458', lat: 'Gris · M · 12 uds', caja: [600, 210, 200, 170], ok: 1, por: 'La B no: el dígito de control debería ser 4.' },
        { id: 'C', gtin: '28437612300451', lat: 'Gris · M · 24 uds', caja: [355, 65, 150, 120], ok: 0, por: 'La C entra: indicador 2, caja de 24.' },
        { id: 'D', gtin: '18437612300461', lat: 'Gris · M · 12 uds', caja: [65, 42, 132, 90], ok: 1, por: 'La D no: es el código de la talla L.' }],
      pistas: ['Los 12 números del medio son el GTIN-13 de la unidad, sin su último número.',
        'Una caja tiene mal el dígito de control. Calcúlalo como en el apaño 1, con el ×3 delante.',
        'Compara la caja D con la unidad: 843761230045. ¿Es el mismo producto?'],
      no: 'Las cajas en rojo están mal. Revisa el indicador y el dígito.',
      si: '¡Muelle limpio! A y C al almacén. B y D, al rechazo.' },
    a3: { n: 'Apaño 3', titulo: 'La etiqueta del palé', propone: 'aitana', vale: 30,
      enunciado: 'Aitana pidió 12 cajas de 12. ¿Cuántas sudaderas faltan?',
      detalle: ['*(37)*: cuántas cajas llegan. *(01)*: qué caja es. Empieza por 1: caja de 12.',
        'Pedido en el albarán: 12 cajas de 12 sudaderas.'],
      fotos: ['ESC_det_etiqueta_pale', 'ESC_det_albaran'],
      tipo: 'numero', foto: 'ESC_det_etiqueta_pale', cifras: 3, respuesta: '24', etiqueta: 'Sudaderas que faltan',
      pistas: ['Cada paréntesis abre un dato. Busca el (37).',
        'El (01) empieza por 1. Mira el tablón de Bobina: caja de 12.',
        'Pidió 12 cajas y llegan 10. Faltan 2 cajas de 12.'],
      no: 'Revisa: (37) son las cajas que llegan. ¿De cuántas sudaderas?',
      si: '¡Eso es! Llegan 10 cajas de 12. Faltan 2 cajas: 24 sudaderas.' },
    candado: { n: 'Candado final', titulo: 'El candado del encargo', propone: 'alberto', vale: 30,
      enunciado: 'Gira las ruedas: cajas que llegan y sudaderas que faltan.',
      detalle: ['Primero, las cajas que llegan a Distrito Cero.', 'Después, las sudaderas que faltan. Uno detrás de otro.'],
      fotos: ['ESC_det_etiqueta_pale'],
      tipo: 'ruedas', ruedas: 4, respuesta: '1024',
      pistas: ['Las cajas que llegan las dice el (37).', 'Las sudaderas que faltan salieron en el apaño 3.', '10 y 24, uno detrás de otro.'],
      no: 'No abre. Cajas que llegan y, detrás, las que faltan.',
      si: '¡Clonc! Llegan 10 cajas y faltan 24 sudaderas: 1024.' },
  };

  /* ---------- Momento móvil (opcional): QR → el móvil trae el palé → se escribe el lote aquí ---------- */
  const MOVIL = {
    url: 'https://albertoideando.com/cubic-lab/prueba-conexion/',
    alfabeto: 'ACDEFHJKMNPRTUVWXY',   // letras que no se confunden (la página puente acepta estas)
    lote2D: 'L2610B', puntosMovil: 20, puntos2D: 10, pista: 'lote',
  };

  /* ---------- Guion ----------
     Atajos: di(quien, pose, texto) · investiga(consigna, pistas) · apano(id) · ir(destino) */
  const di = (q, p, t, x) => Object.assign({ q, p, t }, x);
  const lugar = (nombre, t) => ({ q: 'lugar', nombre, t });
  const investiga = (consigna, pistas) => ({ investigar: { consigna, pistas } });
  const apano = id => ({ apano: id });
  const ir = destino => ({ ir: destino });

  const ESCENAS = [
    { id: 'acera', fondo: 'dc_acera', sitio: 'Distrito Cero',
      escala: { h: 1, v: 0.85 },
      personajes: [
        { id: 'repartidor', h: [15, 100], v: [13, 80], h_esc: 0.92, v_esc: 0.62 },
        { id: 'aitana', h: [77, 100], v: [36, 100] },
        { id: 'alberto', h: [91, 100], v: [86, 100] },
        { id: 'dualito', h: [32, 100], v: [62, 100] }],
      zonas: { etiqueta_pale: { h: [55, 72, 13, 11], v: [57, 72, 34, 10] } },
      monedas: [{ id: 'm1', h: [33.5, 70], v: [18, 40] }],
      guion: [
        lugar('Distrito Cero', 'La tienda de Aitana, junto al metro. Son las 9:41.'),
        di('aitana', 'piensa', '¡Menos mal que llegáis! Ha llegado un palé.'),
        di('aitana', 'habla', 'Son las sudaderas lisas que personalizo.'),
        di('repartidor', 'habla', 'Firme aquí, por favor. Voy con prisa.'),
        di('aitana', 'sorpresa', 'La etiqueta está llena de números y paréntesis.'),
        di('aitana', 'piensa', '¿Firmo o no firmo?'),
        di('alberto', 'habla', 'Tranquila. Antes de firmar, se mira.'),
        di('dualito', 'senala', '¡Yo miro! Hay algo pegado en el film.'),
        investiga('Toca lo que te parezca raro', ['etiqueta_pale']),
        di('alberto', 'piensa', 'Mucho número. Esto ya lo vimos en Hilván.'),
        di('alberto', 'senala', 'Vamos un momento. Allí lo resolvieron.'),
        di('aitana', 'habla', 'Corred. Yo entretengo al repartidor.'),
        di('repartidor', 'neutro', 'Cinco minutos. Ni uno más.'),
        ir('Hilván')] },

    { id: 'hilvan', fondo: 'hilvan_tienda', sitio: 'Hilván',
      escala: { h: 1, v: 0.85 },
      personajes: [
        { id: 'dependienta', h: [62, 92], v: [62, 86], h_esc: 0.8, v_esc: 0.7 },
        { id: 'alberto', h: [15, 100], v: [86, 100] },
        { id: 'dualito', h: [80, 100], v: [20, 100] }],
      zonas: { etiqueta_sudadera: { h: [94, 33, 7, 10], v: [37, 45, 22, 10] },
        escaner: { h: [48, 81, 7, 12], v: [40, 81, 14, 9] } },
      monedas: [{ id: 'm2', h: [21, 40], v: [85, 35] }, { id: 'm3', h: [55, 60], v: [55, 60] }],
      guion: [
        lugar('Hilván', 'Tienda de ropa de barrio, en Usera.'),
        di('dependienta', 'habla', '¡Alberto! ¿Otra vez por aquí?'),
        di('alberto', 'habla', 'Venimos por lo de las sudaderas.'),
        di('dependienta', 'neutro', 'Ay, aquello. No pitaban en caja.'),
        di('dependienta', 'habla', 'Tapábamos el código con nuestra etiqueta.'),
        di('dualito', 'sorpresa', '¡Son las mismas que las de Aitana! Tejidos Brisa.'),
        di('alberto', 'senala', 'Mira bien la tienda. Busca dos cosas.'),
        investiga('Busca dos cosas en la tienda', ['etiqueta_sudadera', 'escaner']),
        di('alberto', 'habla', 'Aquella vez hice una foto. Mi dedo tapó un número.'),
        di('alberto', 'senala', 'Es el dígito de control. ¿Lo sacas tú?'),
        apano('a1'),
        di('dependienta', 'habla', '¡Eso! Desde entonces pitan todas.'),
        di('alberto', 'habla', 'Apúntalo: 8437612300457. Hoy vuelve a salir.'),
        di('alberto', 'piensa', 'En tienda se escanea la unidad. ¿Y en un almacén?'),
        di('dualito', 'senala', '¡En Bobina! Allí escanean cajas.'),
        ir('Bobina')] },

    { id: 'bobina', fondo: 'bobina_muelle', sitio: 'Bobina',
      escala: { h: 1, v: 0.85 },
      personajes: [
        { id: 'mozo', h: [86, 100], v: [22, 84], v_esc: 0.7 },
        { id: 'alberto', h: [12, 100], v: [86, 100] },
        { id: 'dualito', h: [26, 100], v: [52, 100] }],
      zonas: { tablon: { h: [56, 31, 7, 14], v: [49, 31, 18, 13] } },
      monedas: [{ id: 'm4', h: [25, 43], v: [80, 40] }, { id: 'm5', h: [77, 56], v: [30, 56] }],
      guion: [
        lugar('Bobina', 'Gran superficie textil, en Coslada. El muelle de carga.'),
        di('mozo', 'habla', 'Buenas. Cuidado, que entran camiones.'),
        di('alberto', 'habla', 'Aquí nadie escanea prenda a prenda.'),
        di('mozo', 'senala', 'Escaneamos la caja. Un código por caja.'),
        di('dualito', 'piensa', '¿Y cómo sabe cuántas sudaderas hay dentro?'),
        di('mozo', 'senala', 'Lo pone en el tablón. Échale un ojo.'),
        investiga('Busca el tablón', ['tablon']),
        di('mozo', 'neutro', 'Hoy han llegado cuatro cajas. Dos están mal.'),
        di('dualito', 'sorpresa', '¡Nuevo apaño! Cuatro cajas en el muelle.'),
        di('dualito', 'senala', 'Dos van al almacén y dos al rechazo.'),
        apano('a2'),
        di('mozo', 'habla', '¡Muelle limpio! Gracias.'),
        di('dualito', 'habla', 'Caja de 12: 18437612300454. ¡Como la de Aitana!'),
        di('alberto', 'senala', 'Volvemos. El repartidor no espera.'),
        ir('Distrito Cero')] },

    { id: 'acera2', fondo: 'dc_acera', sitio: 'Distrito Cero',
      escala: { h: 1, v: 0.85 },
      personajes: [
        { id: 'repartidor', h: [15, 100], v: [13, 80], h_esc: 0.92, v_esc: 0.62 },
        { id: 'aitana', h: [77, 100], v: [36, 100] },
        { id: 'alberto', h: [91, 100], v: [86, 100] },
        { id: 'dualito', h: [32, 100], v: [62, 100] }],
      zonas: { albaran: { h: [78, 69, 7, 10], v: [41, 80, 18, 10] } },
      monedas: [{ id: 'm6', h: [65, 48], v: [80, 44] }],
      guion: [
        lugar('Distrito Cero', 'Otra vez en la acera. El repartidor mira el reloj.'),
        di('repartidor', 'habla', '¿Firma ya o qué?'),
        di('aitana', 'senala', 'Un segundo. Tengo el albarán en el móvil.'),
        investiga('Toca lo que te ayude', ['albaran']),
        di('aitana', 'piensa', 'Pedí 12 cajas de sudadera gris, talla M.'),
        di('aitana', 'habla', '¿Me ayudas? ¿Cuadra la etiqueta con mi pedido?'),
        apano('a3'),
        di('aitana', 'sorpresa', '¡Faltan 24 sudaderas! Dos cajas.'),
        di('alberto', 'habla', 'Si no cuadra con el albarán, no entra.'),
        di('dualito', 'senala', 'Antes, apuntamos el lote. Por si hay que reclamar.'),
        { movil: true },
        di('repartidor', 'neutro', 'Vale, vale. Me lo llevo.'),
        di('aitana', 'acierto', '¡Pido el palé completo! Gracias, equipo.'),
        di('alberto', 'habla', 'Último candado. Se abre con lo que sabes.'),
        apano('candado'),
        di('dualito', 'acierto', '¡Clonc! Encargo cerrado.'),
        di('alberto', 'acierto', 'Primer encargo resuelto. Ya eres de la casa.'),
        { fin: true }] },
  ];

  global.ESCENARIO = {
    id: 'e01', titulo: 'Encargo 01', subtitulo: 'El palé en la acera', marca: 'Modo Dualito',
    guardado: 'dualito.encargos.v7.e01',
    PROVISIONALES, PERSONAJES, PISTAS, APANOS, MOVIL, ESCENAS,
    cierre: { titulo: 'Primer encargo resuelto', texto: 'Aitana rechaza el palé y pide el pedido completo.' },
  };
})(window);
