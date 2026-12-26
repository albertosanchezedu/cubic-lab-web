/* Modo Dualito · Encargos v7b · Encargo 01 «El palé en la acera» (OAA · UT2 Etiquetado y codificación)
   Solo datos: el motor (juego.js) no sabe nada de este encargo. Un encargo nuevo = otro archivo como este.
   Historia: Aitana tiene un problema → Alberto te lleva a Hilván y a Bobina, que ya lo resolvieron → vuelves y lo aplicas.
   Datos comprobados: GTIN-13 843?612300457 → 7 · SSCC 08437612000000412 → 6 · cajas 1843761230045 → 4 · 2843761230045 → 1 · 1843761230046 → 1.
   Coordenadas: zonas y monedas en % de la imagen de fondo de cada formato (h = 16:9 escritorio, v = 9:16 móvil).
   Personajes en % del MARCO: [x del centro, línea de suelo] (100 = borde inferior). Como mucho 2 personas + Dualito,
   solo los que participan, en un grupo apretado a un lado (J7b). Los secundarios sin arte hablan desde el panel.
   encuadre: qué parte del fondo se ve cuando el marco recorta en vertical (0 arriba · 0,5 centro · 1 abajo).
   Una zona con «sobre» va pegada a un personaje (en % de su figura): p. ej. el móvil de Aitana. */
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
    // luz: ajuste provisional para acercarlos al acabado de Dualito (desaparece con las poses nuevas de Flow)
    alberto: { nombre: 'Alberto', codigo: 'ALB', clase: 'alberto', voz: 'alberto', luz: 'brightness(1.05) saturate(.86) contrast(.96)' },
    aitana: { nombre: 'Aitana', codigo: 'AIT', clase: 'aitana', voz: 'aitana', luz: 'brightness(1.1) saturate(1.08) contrast(.96)' },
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
      frase: 'El *albarán* dice lo pedido. Lo que llega tiene que cuadrar con él.' },
    matricula: { titulo: 'La matrícula del palé', img: 'ESC_det_etiqueta_pale',
      frase: '*(00)* es el *SSCC*: la matrícula del palé, 18 cifras. La última también es de control.' },
  };

  /* ---------- Apaños (puzles). Puntos: 30, −5 por fallo, mínimo 10. Pistas: 1 moneda por nivel ---------- */
  const APANOS = {
    a0: { n: 'Apaño 1', titulo: 'Cada cosa, su código', propone: 'dualito', vale: 30, clave: 'Sudadera → GTIN-13 · Caja → GTIN-14 · Palé → SSCC',
      enunciado: 'Une cada cosa con su código: toca una y luego su pareja.',
      detalle: ['Cada nivel de envase lleva su código: la *unidad*, la *caja* y el *palé*.'],
      tipo: 'parejas',
      izq: [{ id: 'u', t: 'Una sudadera' }, { id: 'c', t: 'Una caja de 12' }, { id: 'p', t: 'El palé entero' }],
      dcha: [{ id: 'sscc', t: 'SSCC (00) · 18 cifras' }, { id: 'g13', t: 'GTIN-13 · 13 cifras' }, { id: 'g14', t: 'GTIN-14 · 14 cifras' }],
      respuesta: { u: 'g13', c: 'g14', p: 'sscc' },
      pistas: ['La sudadera suelta es la unidad: la que se escanea en la caja de la tienda.',
        'La caja tiene un número más que la unidad: el indicador, delante.',
        'El palé lleva matrícula: el SSCC.'],
      no: 'Alguna pareja no va. La que está en rojo, cámbiala.',
      si: '¡Eso es! Sudadera, GTIN-13. Caja, GTIN-14. Palé, SSCC.' },
    a1: { n: 'Apaño 2', titulo: 'La etiqueta rota', propone: 'alberto', vale: 30, clave: '8 437612 300457',
      enunciado: 'Falta un número en mitad del GTIN-13. El de control sí se ve. ¿Cuál falta?',
      detalle: ['El último número (el 7) es el *dígito de control*. Si el código está bien, todo cuadra.',
        'De izquierda a derecha: ×1, ×3, ×1, ×3… Con el de control, la suma acaba en 0.'],
      codigo: ['8', '4', '3', '?', '6', '1', '2', '3', '0', '0', '4', '5', '7'],
      tipo: 'numero', cifras: 1, respuesta: '7', etiqueta: 'Número que falta',
      pistas: ['El hueco es la 4.ª cifra: va multiplicada por 3.',
        'Las otras once cifras suman 62. Con el 7 de control: 69. Falta 3 × ? para llegar a una decena.',
        '¿Qué número por 3 acaba en 1? 69 + 21 = 90.'],
      no: 'No cuadra. Suma las demás (con su ×1 o ×3) y busca qué falta para acabar en 0.',
      si: '¡Eso es! 3 × 7 = 21 y 69 + 21 = 90. El GTIN-13 es 8437612300457.' },
    a2: { n: 'Apaño 3', titulo: 'Cuatro cajas en el muelle', propone: 'dualito', vale: 30, clave: 'A y C → almacén · B y D → rechazo',
      enunciado: 'Toca cada caja y mándala al almacén o al rechazo.',
      detalle: ['Mira el *indicador* (el primer número) y el *dígito de control* (el último).',
        'Tablón: 1 = caja de 12 · 2 = caja de 24. La unidad es la del apaño 1.'],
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
    sellos: { n: 'Apaño 4', titulo: 'Los sellos del mozo', propone: 'dualito', vale: 30, clave: '1 · 843761230045 · 4',
      enunciado: 'Monta el GTIN-14 de la caja de 12 con los sellos. Uno sobra.',
      detalle: ['*GTIN-14* = *indicador* + las 12 primeras cifras del GTIN-13 + un dígito de control nuevo.',
        'Tablón: 1 = caja de 12. El dígito de control de la caja de 12 es 4.'],
      fotos: ['ESC_det_tablon'],
      tipo: 'sellos', huecos: ['Indicador', '12 cifras', 'Control'],
      sellos: [{ id: 'c7', t: '7' }, { id: 'n12', t: '843761230045' }, { id: 'i2', t: '2' }, { id: 'c4', t: '4' }, { id: 'i1', t: '1' }],
      respuesta: ['i1', 'n12', 'c4'],
      pistas: ['Delante va el indicador. En el tablón: caja de 12 = 1.',
        'En medio, las 12 cifras de la sudadera, sin su 7 del final.',
        'El 7 es el control de la unidad. La caja lleva el suyo: 4.'],
      no: 'Revisa: indicador de la caja de 12, las 12 cifras y el control de la caja.',
      si: '¡Sellado! 1 · 843761230045 · 4 = 18437612300454.' },
    a3: { n: 'Apaño 5', titulo: 'La etiqueta del palé', propone: 'aitana', vale: 30, clave: '10 cajas × 12 = 120 → faltan 24',
      enunciado: 'Aitana pidió 144 sudaderas. ¿Cuántas faltan en el palé?',
      detalle: ['La etiqueta no dice sudaderas: dice *cajas* y *qué caja* es.',
        'Busca cuántas cajas llegan y de cuántas sudaderas es cada una (el tablón de Bobina).'],
      fotos: ['ESC_det_etiqueta_pale', 'ESC_det_albaran'],
      tipo: 'numero', foto: 'ESC_det_etiqueta_pale', cifras: 3, respuesta: '24', etiqueta: 'Sudaderas que faltan',
      pistas: ['Cada paréntesis abre un dato. (37) son las cajas que llegan.',
        'El (01) empieza por 1. En el tablón: 1 = caja de 12.',
        'Llegan 10 cajas × 12 = 120 sudaderas. ¿Cuántas faltan hasta 144?'],
      no: 'Revisa: cajas que llegan × sudaderas por caja, y compáralo con 144.',
      si: '¡Eso es! Llegan 10 cajas de 12. Faltan 2 cajas: 24 sudaderas.' },
    a4: { n: 'Apaño 6', titulo: 'La matrícula del palé', propone: 'dualito', vale: 30, clave: '(00) 08437612000000412 → 6',
      enunciado: 'El último número del SSCC se ha borrado. ¿Cuál es?',
      detalle: ['El *SSCC* (00) es la matrícula del palé: 18 cifras. La última es de control.',
        'Mismo truco, pero empezando por la *derecha*: la cifra de al lado del hueco va ×3, la siguiente ×1…'],
      codigo: ['0', '8', '4', '3', '7', '6', '1', '2', '0', '0', '0', '0', '0', '0', '4', '1', '2', '?'],
      tipo: 'numero', cifras: 1, respuesta: '6', etiqueta: 'Dígito de control',
      pistas: ['De derecha a izquierda: 2 ×3, 1 ×1, 4 ×3, 0 ×1… Los ceros no suman.',
        'Las de ×3 suman 18 × 3 = 54. Las de ×1 suman 20. Total: 74.',
        '¿Cuánto falta de 74 a 80?'],
      no: 'Revisa: empieza por la derecha con ×3 y alterna.',
      si: '¡Eso es! 74 hasta 80: 6. El palé es el nuestro: 084376120000004126.' },
    hueco: { n: 'Apaño 7', titulo: 'El hueco de la trastienda', propone: 'aitana', vale: 30, clave: '*B-02-03* → pasillo B · est. 02 · hueco 03',
      enunciado: 'Las 10 cajas van a la ubicación de la etiqueta. Toca el hueco.',
      detalle: ['Las ubicaciones van en *Code 39*: pasillo, estantería y hueco, entre dos *asteriscos*.',
        'Los asteriscos solo dicen al lector dónde empieza y dónde acaba.'],
      tipo: 'hueco', codigo: 'B-02-03', respuesta: 'B-02-03',
      pasillos: ['A', 'B'], estanterias: ['01', '02'], huecosE: ['01', '02', '03'],
      pistas: ['La primera letra es el pasillo.', 'Después, la estantería: 02.', 'Pasillo B, estantería 02, hueco 03.'],
      no: 'Ese no. Lee por orden: pasillo, estantería y hueco.',
      si: '¡Ubicado! Pasillo B, estantería 02, hueco 03.' },
    candado: { n: 'Candado final', titulo: 'El candado del encargo', propone: 'alberto', vale: 30, clave: '10 · 24 → 1024',
      enunciado: 'Gira las ruedas: cajas que llegan y sudaderas que faltan.',
      detalle: ['Primero, las cajas que llegan a Distrito Cero.', 'Después, las sudaderas que faltan. Uno detrás de otro.'],
      fotos: ['ESC_det_etiqueta_pale'],
      tipo: 'ruedas', ruedas: 4, respuesta: '1024',
      pistas: ['Las cajas que llegan las dice el (37).', 'Las sudaderas que faltan salieron en el apaño 3.', '10 y 24, uno detrás de otro.'],
      no: 'No abre. Cajas que llegan y, detrás, las que faltan.',
      si: '¡Clonc! Llegan 10 cajas y faltan 24 sudaderas: 1024.' },
  };

  /* ---------- Guion ----------
     Atajos: di(quien, pose, texto) · investiga(consigna, pistas) · apano(id) · ir(destino) */
  const di = (q, p, t, x) => Object.assign({ q, p, t }, x);
  const lugar = (nombre, t) => ({ q: 'lugar', nombre, t });
  const investiga = (consigna, pistas) => ({ investigar: { consigna, pistas } });
  const apano = id => ({ apano: id });
  const ir = destino => ({ ir: destino });

  const ESCENAS = [
    { id: 'acera', objetivo: '¿Firma Aitana el palé?', fondo: 'dc_acera', sitio: 'Distrito Cero',
      encuadre: { v: 1 }, escala: { v: 0.92 },
      personajes: [   // el repartidor habla desde el panel
        { id: 'alberto', h: [88, 100], v: [91, 100] },
        { id: 'aitana', h: [77, 100], v: [75, 100] },
        { id: 'dualito', h: [68, 100], v: [55, 100] }],
      zonas: { etiqueta_pale: { h: [55, 72, 13, 11], v: [57, 72, 34, 10] } },
      monedas: [{ id: 'm1', h: [33.5, 70], v: [18, 40] }],
      guion: [
        lugar('Distrito Cero', 'La tienda de Aitana, junto al metro. Son las 9:41.'),
        di('alberto', 'habla', 'Hoy no sois alumnos. Sois el equipo de *Dual&Co.*'),
        di('alberto', 'senala', 'Yo os guío. Tú tocas y decides.'),
        di('aitana', 'piensa', '¡Menos mal que llegáis! Ha llegado un palé.'),
        di('repartidor', 'habla', 'Firme aquí, por favor. Voy con prisa.'),
        di('aitana', 'sorpresa', 'La etiqueta está llena de números. ¿Firmo?'),
        di('alberto', 'senala', 'Antes de firmar, se mira. Toca la *etiqueta* del palé.'),
        investiga('Toca la etiqueta del palé', ['etiqueta_pale']),
        di('alberto', 'habla', 'Lo que encuentras va al *cuaderno*. Es el botón de abajo.'),
        di('dualito', 'senala', '¡Un apaño! ¿Lo hago yo? Mejor tú, que aprendes.'),
        apano('a0'),
        di('alberto', 'habla', 'Así funciona: miras, decides y le das a *Comprobar*.'),
        di('alberto', 'piensa', 'Pero esta etiqueta tiene más números. Esto ya lo vimos en Hilván.'),
        di('alberto', 'senala', 'Vamos un momento. Allí lo resolvieron.'),
        di('aitana', 'habla', 'Corred. Yo entretengo al repartidor.'),
        di('repartidor', 'neutro', 'Cinco minutos. Ni uno más.'),
        ir('Hilván')] },

    { id: 'hilvan', objetivo: 'Saca el número que falta', fondo: 'hilvan_tienda', sitio: 'Hilván',
      encuadre: { v: 0.6 },
      personajes: [   // la dependienta habla desde el panel
        { id: 'alberto', h: [13, 100], v: [84, 100] },
        { id: 'dualito', h: [25, 100], v: [64, 100] }],
      zonas: { etiqueta_sudadera: { h: [91, 33, 7, 10], v: [37, 45, 22, 10] },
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
        di('dependienta', 'senala', 'Aún guardo una etiqueta rota. Le falta un número.'),
        di('alberto', 'senala', 'El de control sí se ve. Con él sacas el que falta.'),
        di('alberto', 'habla', 'Si te atascas, la *bombilla* da pistas. Cuestan monedas, no puntos.'),
        apano('a1'),
        di('dependienta', 'habla', '¡Eso! Desde entonces pitan todas.'),
        di('alberto', 'habla', 'Apúntalo: 8437612300457. Hoy vuelve a salir.'),
        di('alberto', 'piensa', 'En tienda se escanea la unidad. ¿Y en un almacén?'),
        di('dualito', 'senala', '¡En Bobina! Allí escanean cajas.'),
        ir('Bobina')] },

    { id: 'bobina', objetivo: 'Revisa las cajas del muelle', fondo: 'bobina_muelle', sitio: 'Bobina',
      encuadre: { v: 0.4 },
      personajes: [   // el mozo habla desde el panel
        { id: 'alberto', h: [12, 100], v: [17, 100] },
        { id: 'dualito', h: [24, 100], v: [37, 100] }],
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
        di('mozo', 'senala', 'Se ha despegado una etiqueta. ¿Me la montas con los sellos?'),
        apano('sellos'),
        di('dualito', 'habla', 'Caja de 12: 18437612300454. ¡Como la de Aitana!'),
        di('alberto', 'senala', 'Volvemos. El repartidor no espera.'),
        ir('Distrito Cero')] },

    { id: 'acera2', objetivo: '¿Cuadra el palé con el pedido?', fondo: 'dc_acera', sitio: 'Distrito Cero',
      encuadre: { v: 1 }, escala: { v: 0.92 },
      personajes: [
        { id: 'alberto', h: [88, 100], v: [91, 100] },
        { id: 'aitana', h: [77, 100], v: [75, 100] },
        { id: 'dualito', h: [68, 100], v: [55, 100] }],
      zonas: { albaran: { sobre: 'aitana', h: [30, 62, 34, 22], v: [30, 62, 34, 22] },
        matricula: { h: [55, 72, 13, 11], v: [57, 72, 34, 10] } },
      monedas: [{ id: 'm6', h: [65, 48], v: [80, 44] }],
      guion: [
        lugar('Distrito Cero', 'Otra vez en la acera. El repartidor mira el reloj.'),
        di('repartidor', 'habla', '¿Firma ya o qué?'),
        di('aitana', 'senala', 'Un segundo. Tengo el albarán en el móvil.'),
        investiga('Toca lo que te ayude', ['albaran']),
        di('aitana', 'piensa', 'Pedí 144 sudaderas grises, talla M.'),
        di('aitana', 'habla', '¿Me ayudas? ¿Cuadra la etiqueta con mi pedido?'),
        apano('a3'),
        di('aitana', 'sorpresa', '¡Faltan 24 sudaderas! Dos cajas.'),
        di('alberto', 'habla', 'Si no cuadra con el albarán, se anota antes de firmar.'),
        di('repartidor', 'habla', 'Igual este palé no es el suyo. Yo qué sé.'),
        di('dualito', 'senala', 'Lo sabremos por la matrícula del palé.'),
        investiga('Toca la matrícula del palé', ['matricula']),
        di('dualito', 'piensa', 'El último número está borrado. ¡Lo calculo yo!'),
        apano('a4'),
        di('repartidor', 'neutro', 'Vale. Lo anoto en el albarán: faltan 2 cajas.'),
        di('aitana', 'habla', 'Me quedo las 10 cajas y reclamo las 2 que faltan.'),
        di('aitana', 'senala', 'Van a la trastienda. Mira la etiqueta de la estantería.'),
        apano('hueco'),
        di('aitana', 'acierto', '¡Todo en su sitio! Gracias, equipo.'),
        di('alberto', 'habla', 'Último candado. Se abre con lo que sabes.'),
        apano('candado'),
        di('dualito', 'acierto', '¡Clonc! Encargo cerrado.'),
        di('alberto', 'acierto', 'Primer encargo resuelto. Ya eres de la casa.'),
        { fin: true }] },
  ];

  global.ESCENARIO = {
    id: 'e01', titulo: 'Encargo 01', subtitulo: 'El palé en la acera', marca: 'Dualito en Juego',
    guardado: 'dualito.encargos.v7b.e01',
    PROVISIONALES, PERSONAJES, PISTAS, APANOS, ESCENAS,
    cierre: { titulo: 'Primer encargo resuelto', texto: 'Aitana firma con la falta anotada, reclama 2 cajas y ubica las 10 en la trastienda.' },
  };
})(window);
