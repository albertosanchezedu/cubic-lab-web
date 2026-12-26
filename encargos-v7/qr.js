/* Modo Dualito · QR mínimo (modo byte, corrección M, versiones 1-10). Sin dependencias.
   Basado en el algoritmo de la norma ISO/IEC 18004 (como el generador de Nayuki, MIT).
   Uso: QR.svg("https://…") -> cadena SVG; QR.matriz(texto) -> filas de booleanos. */
(function (global) {
  'use strict';
  const ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];   // codewords de corrección por bloque (M)
  const BLOQUES = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];          // nº de bloques (M)

  function modulosDatos(v) {
    let r = (16 * v + 128) * v + 64;
    if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
    return r;
  }
  const capacidad = v => Math.floor(modulosDatos(v) / 8) - ECC[v] * BLOQUES[v];

  // Galois 256 (polinomio 0x11d)
  function mulGF(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 255; }
  function divisorRS(g) {
    const r = new Array(g).fill(0); r[g - 1] = 1; let raiz = 1;
    for (let i = 0; i < g; i++) {
      for (let j = 0; j < g; j++) { r[j] = mulGF(r[j], raiz); if (j + 1 < g) r[j] ^= r[j + 1]; }
      raiz = mulGF(raiz, 2);
    }
    return r;
  }
  function restoRS(datos, div) {
    const r = new Array(div.length).fill(0);
    for (const b of datos) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mulGF(c, f); }); }
    return r;
  }

  function alineacion(v) {
    if (v === 1) return [];
    const n = Math.floor(v / 7) + 2, paso = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2, r = [6];
    for (let p = v * 4 + 10; r.length < n; p -= paso) r.splice(1, 0, p);
    return r;
  }

  function matriz(texto) {
    const bytes = Array.from(new TextEncoder().encode(texto));
    let v = 1;
    while (v <= 10 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > capacidad(v) * 8) v++;
    if (v > 10) throw new Error('QR: texto demasiado largo');
    // Bits: modo byte, longitud, datos, terminador y relleno
    const bits = [];
    const pon = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    pon(4, 4); pon(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => pon(b, 8));
    const cap = capacidad(v) * 8;
    pon(0, Math.min(4, cap - bits.length)); pon(0, (8 - bits.length % 8) % 8);
    for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) pon(p, 8);
    const datos = []; for (let i = 0; i < bits.length; i += 8) datos.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    // Bloques con su corrección e intercalado
    const nb = BLOQUES[v], ecc = ECC[v], raw = Math.floor(modulosDatos(v) / 8);
    const cortos = nb - raw % nb, largoCorto = Math.floor(raw / nb), div = divisorRS(ecc), bl = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const d = datos.slice(k, k + largoCorto - ecc + (i < cortos ? 0 : 1)); k += d.length;
      const b = d.concat(restoRS(d, div)); if (i < cortos) b.splice(largoCorto - ecc, 0, -1); bl.push(b);
    }
    const final = [];
    for (let i = 0; i < bl[0].length; i++) bl.forEach(b => { if (b[i] !== -1) final.push(b[i]); });

    const n = v * 4 + 17;
    const M = Array.from({ length: n }, () => new Array(n).fill(false));
    const F = Array.from({ length: n }, () => new Array(n).fill(false));
    const fija = (x, y, o) => { M[y][x] = o; F[y][x] = true; };
    // Patrones de temporización, buscadores y alineación
    for (let i = 0; i < n; i++) { fija(6, i, i % 2 === 0); fija(i, 6, i % 2 === 0); }
    const buscador = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
        if (x >= 0 && x < n && y >= 0 && y < n) fija(x, y, d !== 2 && d !== 4);
      }
    };
    buscador(3, 3); buscador(n - 4, 3); buscador(3, n - 4);
    const al = alineacion(v);
    al.forEach((a, i) => al.forEach((b, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) fija(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
    const formato = mask => {
      const d = (0 << 3) | mask; let r = d; // M = 00
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412, bit = i => ((b >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) fija(8, i, bit(i));
      fija(8, 7, bit(6)); fija(8, 8, bit(7)); fija(7, 8, bit(8));
      for (let i = 9; i < 15; i++) fija(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) fija(n - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) fija(8, n - 15 + i, bit(i));
      fija(8, n - 8, true);
    };
    formato(0);
    if (v >= 7) {
      let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
      const b = (v << 12) | r;
      for (let i = 0; i < 18; i++) { const o = ((b >>> i) & 1) === 1, a = n - 11 + i % 3, c = Math.floor(i / 3); fija(a, c, o); fija(c, a, o); }
    }
    // Datos en zigzag
    let i = 0;
    for (let der = n - 1; der >= 1; der -= 2) {
      if (der === 6) der = 5;
      for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) {
        const x = der - j, sube = ((der + 1) & 2) === 0, y = sube ? n - 1 - vert : vert;
        if (!F[y][x] && i < final.length * 8) { M[y][x] = ((final[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
      }
    }
    const MASCARAS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
      (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const aplica = m => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && MASCARAS[m](x, y)) M[y][x] = !M[y][x]; };
    const penal = () => {
      let p = 0, oscuros = 0;
      for (let k = 0; k < 2; k++) for (let a = 0; a < n; a++) {
        let run = 1;
        for (let b = 1; b < n; b++) {
          const c = k ? M[b][a] : M[a][b], prev = k ? M[b - 1][a] : M[a][b - 1];
          if (c === prev) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
        }
      }
      for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
      const pat = [true, false, true, true, true, false, true];
      for (let y = 0; y < n; y++) for (let x = 0; x + 6 < n; x++) {
        let h = true, w = true;
        for (let k = 0; k < 7; k++) { if (M[y][x + k] !== pat[k]) h = false; if (M[x + k][y] !== pat[k]) w = false; }
        if (h) p += 40; if (w) p += 40;
      }
      M.forEach(f => f.forEach(c => { if (c) oscuros++; }));
      return p + Math.floor(Math.abs(oscuros * 20 - n * n * 10) / (n * n)) * 10;
    };
    let mejor = 0, min = Infinity;
    for (let m = 0; m < 8; m++) { aplica(m); formato(m); const p = penal(); if (p < min) { min = p; mejor = m; } aplica(m); }
    aplica(mejor); formato(mejor);
    return M;
  }

  function svg(texto, borde) {
    const M = matriz(texto), b = borde == null ? 4 : borde, n = M.length + b * 2;
    let d = '';
    M.forEach((f, y) => f.forEach((c, x) => { if (c) d += 'M' + (x + b) + ',' + (y + b) + 'h1v1h-1z'; }));
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="Código QR"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#15131c"/></svg>';
  }

  global.QR = { matriz, svg };
})(typeof window !== 'undefined' ? window : globalThis);
