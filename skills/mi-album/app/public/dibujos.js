// Dibujos propios en SVG (lienzo 120x90). Los colores salen de la lámina donde están:
// L línea, A acento, B acento medio, N relleno suave, O fondo de la lámina.
// g('clase', ...) marca la parte que se mueve; las animaciones están en movimiento.css.
const L = 'var(--l)', A = 'var(--a)', B = 'var(--b)', N = 'var(--n)', O = 'var(--d)';
const t = 'class="t" pathLength="1"';
const p = (d, f = 'none', x = '') => `<path ${x.includes('dasharray') ? '' : t} d="${d}" fill="${f}" ${x}/>`;
const c = (x, y, r, f = 'none', e = '') => `<circle ${t} cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const r = (x, y, w, h, f = N, q = 4, e = '') => `<rect ${t} x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${e}/>`;
const g = (cl, s, i = 0) => `<g class="${cl}" style="--i:${i}">${s}</g>`;
const star = (x, y, s, f = A) => p(`M${x} ${y - s}l${s * .3} ${s * .62} ${s * .68} ${s * .1}-${s * .5} ${s * .48} ${s * .12} ${s * .7}-${s * .6}-${s * .34}-${s * .6} ${s * .34} ${s * .12}-${s * .7}-${s * .5}-${s * .48} ${s * .68}-${s * .1}z`, f);
const rueda = x => g('gira', c(x, 68, 10, O) + c(x, 68, 3, A) + p(`M${x} 58v4M${x} 74v4`));

const D = {
  llavero: c(38, 24, 13) + g('cuelga', p('M47 34l8 8') + `<g transform="rotate(12 72 58)">${r(50, 38, 46, 40, N, 11)}${c(59, 47, 3, O)}${star(76, 60, 13)}</g>`),
  credencial: g('cuelga', p('M46 6l14 20 14-20') + r(30, 24, 60, 58, N, 7) + r(52, 20, 16, 9, A, 3) + c(60, 47, 9, B) + p('M44 70c2-13 30-13 32 0z', B) + p('M46 76h28')),
  celular: r(40, 6, 40, 78, N, 8) + r(46, 16, 28, 50, O, 2) + g('late', star(60, 41, 11)) + p('M55 75h10') + g('sec', p('M88 32c4 5 4 13 0 18')) + g('sec', p('M96 26c7 9 7 21 0 30'), 1),
  paleta: p('M60 12C32 12 16 30 18 50s22 30 34 26c8-3 1-12 8-17 8-5 20 4 30-4 16-13 2-43-30-43z', N) + g('sec', c(33, 54, 6, B)) + g('sec', c(38, 36, 6, A), 1) + g('sec', c(56, 26, 6, B), 2) + g('sec', c(76, 32, 6, A), 3) + g('pincel', p('M104 12L74 58l-6 14 12-9 30-46z', O)),
  camara: p('M44 24l6-10h20l6 10') + r(20, 24, 80, 52, N, 8) + c(60, 50, 18, O) + g('late', c(60, 50, 9, A)) + g('sec', r(82, 31, 10, 7, A, 2)) + p('M28 34h10'),
  claqueta: r(22, 38, 76, 42, N, 5) + g('aplaude', `<g transform="rotate(-11 24 36)">${r(22, 22, 76, 15, L, 3)}${p('M32 35l7-11M50 35l7-11M68 35l7-11M86 35l7-11', 'none', `style="stroke:${O}" stroke-width="6" stroke-linecap="butt"`)}</g>`) + p('M53 49v20l18-10z', A),
  casco: g('saluda', p('M26 62c0-30 14-44 34-44s34 14 34 44z', A) + p('M50 20v24M70 20v24M50 20c3-7 17-7 20 0', 'none', `style="stroke:${O}"`) + p('M16 62h88c0 9-8 12-16 12H32c-8 0-16-3-16-12z', N) + c(60, 52, 5, O)),
  factura: p('M32 8h42l16 16v58H32z', N) + p('M74 8v16h16', B) + g('escribe', p('M42 34h28')) + g('escribe', p('M42 45h36'), 1) + g('escribe', p('M42 56h20'), 2) + g('late', c(80, 68, 14, A)) + g('escribe', p('M73 68l5 5 9-10', 'none', `style="stroke:${O}"`), 3),
  camion: g('salta', p('M12 24h58v42H12z', N) + p('M70 36h20l16 16v14H70z', A) + p('M80 42h8l9 10H80z', O) + p('M22 36h24M22 46h16')) + rueda(32) + rueda(88) + g('ruta', p('M4 82h112', 'none', 'stroke-dasharray="14 10"')),
  auto: g('salta', p('M28 42l12-20h38l16 20z', N) + p('M12 44c0-3 3-4 6-4h84c6 0 8 5 8 12v12H12z', A) + p('M60 22v18') + p('M98 49h8', 'none', `style="stroke:${O}"`)) + rueda(34) + rueda(88) + g('ruta', p('M4 82h112', 'none', 'stroke-dasharray="14 10"')),
  chancho: g('cae', c(60, 11, 8, A)) + p('M36 66v14h12v-8h24v8h12V66') + p('M24 48c0-18 16-28 36-28 6 0 11 1 16 3l12-7-1 15c4 4 6 8 7 12h8v16H92c-6 9-18 13-32 13-22 0-36-9-36-24z', N) + c(82, 40, 2, L) + p('M50 29h20', 'none', `style="stroke:${A}" stroke-width="4"`) + p('M24 46c-8 2-12-4-8-9'),
  trofeo: p('M38 14H22c0 18 6 26 20 28M82 14h16c0 18-6 26-20 28') + p('M36 8h48c0 32-8 46-24 46S36 40 36 8z', A) + p('M60 54v14') + r(42, 68, 36, 13, N, 3) + g('late', star(60, 28, 11, O)),
  maletin: p('M46 28V16h28v12') + r(18, 28, 84, 50, N, 7) + p('M18 48h84') + r(54, 42, 12, 13, B, 2) + g('busca', c(84, 60, 13, A, 'fill-opacity=".85"') + p('M93 70l11 11', 'none', 'stroke-width="5"')),
  nodos: p('M36 45h12M72 38l12-10M72 52l12 10') + r(10, 32, 26, 26, A, 7) + r(48, 32, 24, 26, N, 7) + r(84, 10, 26, 26, B, 7) + r(84, 54, 26, 26, B, 7) + g('pulso', p('M23 45H60L97 23', 'none', `style="stroke:${A}" stroke-width="4"`)) + g('pulso', p('M23 45H60L97 67', 'none', `style="stroke:${A}" stroke-width="4"`), 1),
  calendario: r(22, 16, 76, 64, N, 6) + p('M22 22c0-4 2-6 6-6h64c4 0 6 2 6 6v14H22z', B) + p('M42 8v14M78 8v14') + [[33, 45], [54, 45], [75, 45], [33, 62], [54, 62], [75, 62]].map(([x, y], i) => g('sec', r(x, y, 13, 11, i % 4 ? O : A, 2), i)).join(''),
  tijera: g('cinta', r(8, 30, 104, 32, N, 3) + p('M18 37h6M34 37h6M80 37h6M96 37h6M18 55h6M34 55h6M80 55h6M96 55h6')) + g('corta1', p('M46 64L76 12', 'none', 'stroke-width="5"') + c(41, 73, 10, A)) + g('corta2', p('M74 64L44 12', 'none', 'stroke-width="5"') + c(79, 73, 10, A)),
  play: r(14, 12, 92, 58, N, 7) + g('late', p('M49 27v28l25-14z', A)) + p('M14 80h92') + g('avanza', c(20, 80, 5, A)),
  pelota: g('rueda', c(60, 45, 35, N) + p('M60 30l14 10-5 16H51l-5-16z', A) + p('M60 30V11M74 40l19-7M69 56l12 17M51 56L39 73M46 40l-19-7') + p('M50 12l10 6 10-6M94 36l-6 12 5 9M26 36l6 12-5 9')),
  joystick: p('M60 26V14') + p('M34 26h52c18 0 24 22 24 38 0 16-16 14-24-2H34C26 78 10 80 10 64c0-16 6-38 24-38z', N) + p('M36 37v16M28 45h16', 'none', 'stroke-width="5"') + g('sec', c(82, 37, 5, A)) + g('sec', c(92, 47, 5, B), 1) + g('sec', c(82, 57, 5, A), 2) + g('sec', c(72, 47, 5, B), 3),
  rosco: Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6 - Math.PI / 2; return g('sec', c((60 + 33 * Math.cos(a)).toFixed(1), (45 + 33 * Math.sin(a)).toFixed(1), 8, i < 7 ? A : B), i * .7); }).join('') + p('M54 53V37h7a4 4 0 010 8h-7M61 45l5 8'),
  torta: g('llama', p('M60 8c5 6 5 11 0 12-5-1-5-6 0-12z', A)) + p('M60 22v12') + r(26, 34, 68, 24, B, 6) + r(18, 56, 84, 24, N, 6) + p('M26 42c6 10 12 10 17 0 6 10 12 10 17 0 6 10 12 10 17 0 6 10 12 10 17 0') + p('M18 68h84', 'none', `style="stroke:${A}"`),
  antena: p('M60 28L40 82M60 28l20 54M53 48h14M48 62h24M53 48l19 14M67 48L48 62') + g('late', c(60, 24, 6, A)) + g('sec', p('M44 12c-6 7-6 17 0 24M76 12c6 7 6 17 0 24')) + g('sec', p('M32 5c-10 12-10 26 0 38M88 5c10 12 10 26 0 38'), 1) + p('M30 82h60'),
  fila: [28, 60, 92].map((x, i) => g('turno', c(x, 34, 11, [A, B, B][i]) + p(`M${x - 13} 74c0-34 26-34 26 0z`, N), i)).join('') + p('M10 80h100'),
  capas: g('capa3', p('M60 46l44 18-44 18-44-18z', O)) + p('M60 28l44 18-44 18-44-18z', B) + g('capa1', p('M60 10l44 18-44 18-44-18z', A)),
  avion: g('vuela', p('M10 48L108 10 82 80 54 58z', N) + p('M108 10L54 58v22l12-13', A)) + g('ruta', p('M8 76c10-8 20-8 32-2', 'none', 'stroke-dasharray="5 7"')),
  tienda: r(24, 40, 72, 42, N, 2) + p('M20 14h80l8 22H12z', A) + p('M42 14l-5 22M60 14v22M78 14l5 22', 'none', `style="stroke:${O}"`) + r(34, 52, 18, 30, O, 1) + g('sec', r(62, 52, 24, 16, B, 1)),
  libro: p('M60 22c-12-9-28-9-44-6v56c16-3 32-3 44 6 12-9 28-9 44-6V16c-16-3-32-3-44 6z', N) + p('M60 22v56') + ['M26 30c8-1 16 0 24 3', 'M26 43c8-1 16 0 24 3', 'M26 56c8-1 16 0 24 3', 'M70 46c8-3 16-4 24-3', 'M70 59c8-3 16-4 24-3'].map((d, i) => g('escribe', p(d), i)).join('') + p('M82 14v22l7-6 7 6V15', A),
  caja: p('M16 32l44-18 44 18v34L60 84 16 66z', N) + p('M16 32l44 18 44-18M60 50v34') + p('M38 23l44 18v13', 'none', `style="stroke:${A}"`),
  megafono: p('M24 36h22l44-22v60L46 54H24z', A) + p('M30 54l6 24h14l-6-24', N) + p('M24 36c-10 3-10 15 0 18') + g('sec', p('M99 32l10-6')) + g('sec', p('M101 45h12'), 1) + g('sec', p('M99 58l10 6'), 2),
  lapiz: r(14, 14, 64, 66, N, 4) + g('escribe', p('M26 30h36')) + g('escribe', p('M26 42h28'), 1) + g('escribe', p('M26 54h18'), 2) + g('pincel', p('M100 14l10 9-44 48-15 6 5-15z', A) + p('M92 22l11 10')),
  globo: p('M18 12h84c4 0 6 2 6 6v44c0 4-2 6-6 6H54L36 84V68H18c-4 0-6-2-6-6V18c0-4 2-6 6-6z', N) + c(38, 29, 3, L) + p('M38 40v16M54 56V40M54 48c0-10 16-10 16 0v8', 'none', 'stroke-width="5"') + g('late', star(90, 32, 9)),
  lupa: g('busca', c(50, 40, 28, N) + p('M71 61l26 22', 'none', 'stroke-width="7"')) + [[36, 50, 40], [50, 50, 28], [64, 50, 35]].map(([x, y, h], i) => g('crece', p(`M${x} ${y}V${h}`, 'none', `style="stroke:${A}" stroke-width="7"`), i)).join(''),
  embudo: g('cae', c(38, 11, 6, A)) + g('cae', c(60, 9, 6, B), 1) + g('cae', c(82, 11, 6, A), 2) + p('M20 24h80L70 54v26l-20-8V54z', N) + p('M34 38h52L70 54H50z', A),
  sobre: r(16, 22, 88, 56, N, 5) + p('M18 26l42 32 42-32') + p('M18 75l28-26M102 75L74 49') + g('late', c(98, 22, 11, A)),
  grafico: p('M16 10v70h92') + g('crece', r(28, 54, 14, 26, B, 2)) + g('crece', r(50, 42, 14, 38, B, 2), 1) + g('crece', r(72, 30, 14, 50, A, 2), 2) + g('escribe', p('M26 38l24-14 18 4 30-20M86 8h12v12')),
  cubo: g('flota', p('M60 8l36 19v38L60 84 24 65V27z', N) + p('M24 27l36 19v38L24 65z', B) + p('M60 46l36-19v38L60 84z', A) + p('M60 46v38')),
  curva: p('M16 78h90M16 78V10', 'none', 'stroke-opacity=".4"') + g('escribe', p('M16 78C54 78 46 14 104 14', 'none', 'stroke-width="4.5"')) + p('M16 78h40M104 14H66', 'none', 'stroke-dasharray="4 6"') + g('tira1', c(56, 78, 7, A)) + g('tira2', c(66, 14, 7, A)) + c(16, 78, 5, O) + c(104, 14, 5, O),
  engranaje: g('gira', Array.from({ length: 8 }, (_, i) => `<rect ${t} x="53" y="7" width="14" height="16" rx="3" fill="${A}" transform="rotate(${i * 45} 60 45)"/>`).join('') + c(60, 45, 26, A) + c(60, 45, 11, O)),
  rayo: g('late', p('M66 6L28 50h26l-8 34 44-48H62z', A)),
  enchufe: p('M44 10v20M76 10v20', 'none', 'stroke-width="6"') + p('M32 30h56v14c0 16-12 24-28 24S32 60 32 44z', N) + g('sec', p('M60 68v16')),
};
export const dibujo = n => `<svg class="dib" viewBox="0 0 120 90" aria-hidden="true" fill="none" stroke="${L}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${D[n] || D.caja}</svg>`;
