/* =====================================================================
   Algarrobal · Aplicación
   Vistas, análisis estadístico, registro de campo y formularios.
   Los datos se leen y escriben siempre a través de window.Almacen.
   ===================================================================== */
'use strict';

/* ================= Catálogos ================= */
const SUELOS = [['pedregoso', 'Pedregoso', 0], ['arenoso', 'Arenoso', 1], ['franco-arenoso', 'Franco arenoso', 2], ['franco', 'Franco', 3], ['arcilloso', 'Arcilloso', 4]];
const TIPOS = ['Llanura', 'Colina', 'Ribereño', 'Quebrada', 'Otro'];
const ESPECIES = ['Neltuma pallida', 'Neltuma limensis', 'Híbrido o indeterminado', 'Otra'];
const FORMAS = ['Fuste único', 'Multifustal', 'Arbustivo o rastrero'];
const ESPINAS = ['Ausentes', 'Escasas', 'Abundantes'];
const NIVEL4 = ['Nulo', 'Bajo', 'Medio', 'Alto'];
const SANIDAD = ['Sano', 'Daño leve', 'Daño moderado', 'Daño severo'];
const SALIN = ['Baja', 'Media', 'Alta'];
const COLORES = ['#4E7A3A', '#B8860B', '#2F6F8F', '#A0412D', '#6E5A9E', '#2A8A78', '#B0662A', '#7A7A6A'];
const COL_CAT = ['#2F6F8F', '#C9A227', '#6E8F4A', '#A0412D', '#6E5A9E', '#2A8A78', '#B0662A', '#8C8C7A'];
const CLASES = [[0, 10, '<10'], [10, 20, '10–20'], [20, 30, '20–30'], [30, 45, '30–45'], [45, 60, '45–60'], [60, 1e9, '>60']];
const RASGOS = [
  { k: 'sla', label: 'Área foliar específica', unit: 'cm²/g', d: 1, info: 'Área de hoja por gramo de hoja seca. Valores bajos indican hojas más gruesas, típicas de sitios secos o salinos.' },
  { k: 'foliolo', label: 'Largo de foliolo', unit: 'mm', d: 1, info: 'Rasgo morfológico de la hoja; ayuda a separar poblaciones, especies e híbridos.' },
  { k: 'pinnas', label: 'Pares de pinnas por hoja', unit: 'pares', d: 1, info: 'Rasgo morfológico de la hoja compuesta; varía entre poblaciones.' },
  { k: 'spad', label: 'Clorofila (SPAD)', unit: 'SPAD', d: 1, info: 'Contenido relativo de clorofila; refleja nutrición y vigor del follaje.' },
  { k: 'psi', label: 'Potencial hídrico al mediodía', unit: 'MPa', d: 2, info: 'Mide el estrés hídrico. Más negativo significa más estrés. Un algarrobo que alcanza la napa freática suele mantener valores menos negativos.' },
  { k: 'vainas', label: 'Producción de vainas', unit: 'kg/año', d: 1, info: 'Producción reproductiva por árbol; base del forraje y de la algarrobina.' },
];
const VARS = {
  ica: { label: 'Incremento en diámetro (DAP)', unit: 'cm/año', d: 2 },
  bai: { label: 'Incremento en área basal', unit: 'cm²/año', d: 1 },
  altInc: { label: 'Incremento en altura', unit: 'm/año', d: 2 },
  copaA: { label: 'Incremento en área de copa', unit: 'm²/año', d: 2 },
};
const FACTORES = [
  { k: 'precip', label: 'Precipitación anual', unit: 'mm', d: 0, nivel: 'zona' },
  { k: 'napa', label: 'Profundidad de la napa freática', unit: 'm', d: 1, nivel: 'zona' },
  { k: 'altitud', label: 'Altitud', unit: 'm s. n. m.', d: 0, nivel: 'zona' },
  { k: 'sueloN', label: 'Retención de agua del suelo', unit: '', escala: '0 pedregoso a 4 arcilloso', d: 1, nivel: 'zona' },
  { k: 'salinidad', label: 'Salinidad del suelo', unit: '', escala: '0 baja a 2 alta', d: 1, nivel: 'zona' },
  { k: 'pastoreo', label: 'Presión de pastoreo', unit: '', escala: '0 nulo a 3 alto', d: 1, nivel: 'zona' },
  { k: 'plaga', label: 'Incidencia de plagas', unit: '', escala: '0 nula a 3 alta', d: 1, nivel: 'zona' },
  { k: 'densidad', label: 'Densidad de árboles', unit: 'árb/ha', d: 0, nivel: 'zona' },
  { k: 'dap', label: 'Tamaño del árbol (DAP)', unit: 'cm', d: 1, nivel: 'árbol' },
  { k: 'copa', label: 'Diámetro de copa', unit: 'm', d: 1, nivel: 'árbol' },
  { k: 'sanidad', label: 'Daño sanitario del árbol', unit: '', escala: '0 sano a 3 severo', d: 1, nivel: 'árbol' },
  { k: 'sla', label: 'Área foliar específica', unit: 'cm²/g', d: 1, nivel: 'árbol' },
  { k: 'spad', label: 'Clorofila (SPAD)', unit: 'SPAD', d: 1, nivel: 'árbol' },
  { k: 'psi', label: 'Potencial hídrico al mediodía', unit: 'MPa', d: 2, nivel: 'árbol' },
  { k: 'vainas', label: 'Producción de vainas', unit: 'kg/año', d: 1, nivel: 'árbol' },
];
const TABS = [['campo', 'Registro de campo'], ['panorama', 'Panorama'], ['zonas', 'Zonas'], ['arboles', 'Árboles'], ['crecimiento', 'Crecimiento y causas'], ['fisiologia', 'Fisiología y morfología'], ['genetica', 'Genética'], ['datos', 'Datos y sincronización']];

/* ================= Utilidades ================= */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ok = v => typeof v === 'number' && Number.isFinite(v);
const RE_NUM = /^[-+]?(\d+([.,]\d*)?|[.,]\d+)$/;
const num = v => { if (v === '' || v == null) return null; if (typeof v === 'number') return Number.isFinite(v) ? v : null; const t = String(v).trim(); if (!RE_NUM.test(t)) return null; const n = parseFloat(t.replace(',', '.')); return Number.isFinite(n) ? n : null; };
const noEsNumero = v => v != null && String(v).trim() !== '' && num(v) == null;
const sum = a => a.reduce((s, v) => s + v, 0);
const mean = a => a.length ? sum(a) / a.length : null;
const sd = a => { if (a.length < 2) return null; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
const fmt = (v, d = 1) => ok(v) ? v.toLocaleString('es-PE', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
const r2 = v => ok(v) ? Math.round(v * 100) / 100 : null;
const yrs = (a, b) => (Date.parse(b) - Date.parse(a)) / (365.25 * 864e5);
const lcFirst = s => s.charAt(0).toLowerCase() + s.slice(1);
const normTxt = s => String(s ?? '').trim().toLowerCase();
function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function gauss(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
function sw(c) { return `<span class="swatch" style="background:${c}"></span>`; }
function hoyISO() { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const ROLES = { admin: 'Administrador', editor: 'Editor', lector: 'Lector', pendiente: 'Sin acceso' };
const rolTexto = r => ({ admin: 'administrador', editor: 'editor', lector: 'lector', pendiente: 'esperando aprobación' })[r] || r;
// Preferencias de este dispositivo (zona habitual, tema). Si el navegador las bloquea, no pasa nada.
function recordar(k, v) { try { localStorage.setItem('algarrobal-' + k, v); } catch (e) { /* modo privado */ } }
function recordado(k) { try { return localStorage.getItem('algarrobal-' + k); } catch (e) { return null; } }

/* Estadística */
function lgamma(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (let j = 0; j < 6; j++) s += c[j] / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
function betacf(a, b, x) {
  const MAXIT = 300, EPS = 3e-12, FP = 1e-300; const qab = a + b, qap = a + 1, qam = a - 1; let c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break;
  } return h;
}
function ibeta(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; }
function pF(F, d1, d2) { if (!(F > 0)) return 1; return ibeta(d2 / (d2 + d1 * F), d2 / 2, d1 / 2); }
function pR(r, n) { if (n < 3) return NaN; const df = n - 2; const t2 = r * r * df / Math.max(1e-12, 1 - r * r); return ibeta(df / (df + t2), df / 2, 0.5); }
function pearson(xs, ys) { const n = xs.length; if (n < 3) return null; const mx = mean(xs), my = mean(ys); let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { const dx = xs[i] - mx, dy = ys[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; } if (!sxx || !syy) return null; const r = sxy / Math.sqrt(sxx * syy); return { r, n, p: pR(r, n), slope: sxy / sxx, icpt: my - (sxy / sxx) * mx }; }
function anova(groups) { const gs = groups.filter(g => g.length >= 2); const k = gs.length; const all = gs.flat(); const N = all.length; if (k < 2 || N - k < 1) return null; const gm = mean(all); let ssb = 0, ssw = 0; for (const g of gs) { const m = mean(g); ssb += g.length * (m - gm) ** 2; for (const v of g) ssw += (v - m) ** 2; } const df1 = k - 1, df2 = N - k; const F = (ssb / df1) / Math.max(1e-12, ssw / df2); return { F, df1, df2, p: pF(F, df1, df2), k }; }
const pTxt = p => p < 0.001 ? 'p < 0.001' : 'p = ' + fmt(p, 3);
function ticks(min, max, n = 5) { if (!ok(min) || !ok(max)) { min = 0; max = 1; } if (min === max) { const a = Math.abs(min) || 1; min -= a * 0.5; max += a * 0.5; } const step0 = (max - min) / n; const mag = 10 ** Math.floor(Math.log10(step0)); const e = step0 / mag; const step = mag * (e >= 7.5 ? 10 : e >= 3.5 ? 5 : e >= 1.5 ? 2 : 1); const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step; const out = []; for (let v = lo; v <= hi + step * 1e-9; v += step) out.push(+v.toFixed(10)); return { lo, hi, ticks: out, step }; }
function fmtTick(v, step) { const d = step >= 1 ? 0 : step >= 0.1 ? 1 : 2; return fmt(v, d); }

/* ================= Estado ================= */
const S = {
  tab: window.innerWidth < 700 ? 'campo' : 'panorama',
  zonas: new Map(), arboles: new Map(), C: null,
  filtroZona: '', busca: '', orden: { k: 'codigo', d: 1 }, gv: 'ica', factor: 'napa', rasgo: 'psi',
  editId: null, editMed: [], editMedOrig: new Map(),
  campo: { zona: null, v: { fecha: hoyISO(), san: '0' }, gps: null, abiertos: {} },
  usuarios: null, cargandoUsuarios: false, instalar: null, loginModo: 'entrar',
};
const puedeEditar = () => Almacen.puedeEditar();

/* ================= Modelo de análisis =================
   Convierte las filas de la base de datos al formato que usan los análisis. */
function ultimoValor(ms, k) { for (let i = ms.length - 1; i >= 0; i--) { const v = num(ms[i][k]); if (ok(v)) return v; } return null; }
function construir() {
  const medPor = new Map();
  for (const m of Almacen.todos('mediciones')) { if (!medPor.has(m.arbol_id)) medPor.set(m.arbol_id, []); medPor.get(m.arbol_id).push(m); }
  S.zonas = new Map(Almacen.todos('zonas').map(z => [z.id, {
    id: z.id, nombre: z.nombre || '(sin nombre)', region: z.region, tipo: z.tipo, lat: z.lat, lon: z.lon, altitud: z.altitud_m,
    areaHa: z.area_ha, precip: z.precipitacion_mm, napa: z.napa_m, suelo: z.suelo, salinidad: z.salinidad, pastoreo: z.pastoreo,
    plaga: z.plagas, gen: { he: z.gen_he, ho: z.gen_ho, alelos: z.gen_alelos, marcador: z.gen_marcador }, notas: z.notas, ejemplo: z.ejemplo,
  }]));
  S.arboles = new Map(Almacen.todos('arboles').map(a => {
    const ms = (medPor.get(a.id) || []).slice().sort((x, y) => String(x.fecha).localeCompare(String(y.fecha)));
    return [a.id, {
      id: a.id, zonaId: a.zona_id, codigo: a.codigo, especie: a.especie, forma: a.forma, espinas: a.espinas,
      sanidad: ultimoValor(ms, 'sanidad'), edad: a.edad_estimada, lat: a.lat, lon: a.lon,
      fisio: { sla: ultimoValor(ms, 'afe_cm2_g'), foliolo: num(a.foliolo_mm), pinnas: num(a.pinnas), spad: ultimoValor(ms, 'spad'), psi: ultimoValor(ms, 'psi_mpa'), vainas: ultimoValor(ms, 'vainas_kg') },
      gen: { muestra: a.muestra_adn, grupo: a.grupo_genetico, haplotipo: a.haplotipo },
      med: ms.map(m => ({ f: m.fecha, dap: m.dap_cm, alt: m.altura_m, copa: m.copa_m })), notas: a.notas, ejemplo: a.ejemplo,
    }];
  }));
}

/* ================= Cálculos ================= */
function treeCalc(t) {
  const meds = (Array.isArray(t.med) ? t.med : []).filter(m => m && m.f).slice().sort((a, b) => a.f < b.f ? -1 : a.f > b.f ? 1 : 0);
  const lastW = k => { for (let i = meds.length - 1; i >= 0; i--) if (ok(num(meds[i][k]))) return meds[i]; return null; };
  const firstW = k => meds.find(m => ok(num(m[k]))) || null;
  const L = lastW('dap'), A = lastW('alt'), Cp = lastW('copa');
  const dap = L ? num(L.dap) : null, alt = A ? num(A.alt) : null, copa = Cp ? num(Cp.copa) : null;
  let ica = null, bai = null, altInc = null, copaA = null, metodo = null;
  const F = firstW('dap');
  if (F && L && F !== L) { const y = yrs(F.f, L.f); if (y >= 0.5) { const d0 = num(F.dap), d1 = num(L.dap); ica = (d1 - d0) / y; bai = Math.PI / 4 * (d1 * d1 - d0 * d0) / y; metodo = 'medido'; } }
  const FA = firstW('alt'); if (FA && A && FA !== A) { const y = yrs(FA.f, A.f); if (y >= 0.5) altInc = (num(A.alt) - num(FA.alt)) / y; }
  const FC = firstW('copa'); if (FC && Cp && FC !== Cp) { const y = yrs(FC.f, Cp.f); if (y >= 0.5) { const c0 = num(FC.copa), c1 = num(Cp.copa); copaA = Math.PI / 4 * (c1 * c1 - c0 * c0) / y; } }
  const edad = num(t.edad);
  if (ica == null && edad > 0 && ok(dap)) { ica = dap / edad; bai = Math.PI / 4 * dap * dap / edad; metodo = 'edad'; if (altInc == null && ok(alt)) altInc = alt / edad; if (copaA == null && ok(copa)) copaA = Math.PI / 4 * copa * copa / edad; }
  return { t, dap, alt, copa, ica, bai, altInc, copaA, metodo, nMed: meds.length, ultima: meds.length ? meds[meds.length - 1].f : null };
}
function zoneVal(k, z, zs) {
  if (k === 'sueloN') { const s = SUELOS.find(x => x[0] === z.suelo); return s ? s[2] : null; }
  if (k === 'densidad') return zs ? zs.dens : null;
  return num(z[k]);
}
function treeVal(k, r, z, zs) {
  const F = FACTORES.find(f => f.k === k);
  if (F && F.nivel === 'zona') return zoneVal(k, z, zs);
  if (k === 'sanidad') return num(r.t.sanidad);
  if (k === 'copa') return r.copa;
  if (k === 'dap') return r.dap;
  return num(r.t.fisio && r.t.fisio[k]);
}
function zoneLevel(k, C, z) {
  const F = FACTORES.find(f => f.k === k); const s = C.zst.get(z.id);
  if (F && F.nivel === 'zona') return zoneVal(k, z, s);
  return mean(C.byZone.get(z.id).map(r => treeVal(k, r, z, s)).filter(ok));
}
function computeAll() {
  const zonas = [...S.zonas.values()].sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es'));
  const colorOf = new Map(zonas.map((z, i) => [z.id, COLORES[i % COLORES.length]]));
  const trees = [...S.arboles.values()].map(treeCalc);
  const byZone = new Map(zonas.map(z => [z.id, []]));
  for (const r of trees) if (byZone.has(r.t.zonaId)) byZone.get(r.t.zonaId).push(r);
  const zst = new Map();
  for (const z of zonas) {
    const rs = byZone.get(z.id); const s = { n: rs.length };
    const daps = rs.map(r => r.dap).filter(ok); const area = num(z.areaHa);
    s.dens = area > 0 ? rs.length / area : null;
    s.abHa = area > 0 && daps.length ? sum(daps.map(d => Math.PI / 4 * (d / 100) ** 2)) / area : null;
    s.dapM = mean(daps); s.dapSd = sd(daps);
    s.altM = mean(rs.map(r => r.alt).filter(ok)); s.copaM = mean(rs.map(r => r.copa).filter(ok));
    s.g = {}; for (const k of Object.keys(VARS)) { const a = rs.map(r => r[k]).filter(ok); s.g[k] = { arr: a, m: mean(a), sd: sd(a), n: a.length }; }
    s.icaM = s.g.ica.m;
    const sans = rs.map(r => num(r.t.sanidad)).filter(ok); s.sanos = sans.length ? sans.filter(v => v === 0).length / sans.length * 100 : null;
    s.clases = CLASES.map(([a, b]) => daps.filter(d => d >= a && d < b).length);
    s.fisio = {}; for (const R of RASGOS) { const a = rs.map(r => num(r.t.fisio && r.t.fisio[R.k])).filter(ok); s.fisio[R.k] = { arr: a, m: mean(a), sd: sd(a), n: a.length }; }
    zst.set(z.id, s);
  }
  return { zonas, colorOf, trees, byZone, zst };
}
function correlaciones(C, gv) {
  return FACTORES.map(F => {
    const zx = [], zy = [];
    for (const z of C.zonas) { const y = C.zst.get(z.id).g[gv].m; const x = zoneLevel(F.k, C, z); if (ok(x) && ok(y)) { zx.push(x); zy.push(y); } }
    const tx = [], ty = [];
    for (const z of C.zonas) { const s = C.zst.get(z.id); for (const r of C.byZone.get(z.id)) { const y = r[gv], x = treeVal(F.k, r, z, s); if (ok(x) && ok(y)) { tx.push(x); ty.push(y); } } }
    const rz = pearson(zx, zy), rt = pearson(tx, ty);
    return { F, rz, rt, use: (rt && rt.n >= 10) ? rt : rz };
  }).sort((a, b) => (b.use ? Math.abs(b.use.r) : -1) - (a.use ? Math.abs(a.use.r) : -1));
}
function lecturaR(c) {
  const u = c.use; if (!u) return 'Faltan datos';
  const a = Math.abs(u.r); if (a < 0.2) return 'Sin relación clara';
  const fuerza = a < 0.4 ? 'débil' : a < 0.6 ? 'moderada' : 'fuerte';
  return `A mayor ${lcFirst(c.F.label)}, ${u.r > 0 ? 'más' : 'menos'} crecimiento (relación ${fuerza}${u.p < 0.05 ? '' : ', no significativa'})`;
}
const fv = (F, v) => F.unit ? `${fmt(v, F.d)} ${F.unit}` : fmt(v, F.d);

/* ================= Gráficos ================= */
function corteSVG(z, s, maxDap, color) {
  const c = 100;
  if (!ok(s.dapM)) return `<svg viewBox="0 0 200 200" role="img" aria-label="Sin árboles medidos"><circle cx="100" cy="100" r="46" fill="none" stroke="var(--ink-2)" stroke-dasharray="4 5" opacity=".6"/></svg>`;
  const R = 20 + 60 * (s.dapM / maxDap);
  const r = rng(hash(z.id));
  const ph1 = r() * 6.283, ph2 = r() * 6.283, a1 = 0.02 + r() * 0.03, a2 = 0.01 + r() * 0.02;
  const px = (r() - 0.5) * R * 0.3, py = (r() - 0.5) * R * 0.3;
  const N = (ok(s.icaM) && s.icaM > 0) ? Math.max(1, Math.round(s.dapM / s.icaM)) : 0;
  const shown = N ? Math.max(1, Math.min(40, Math.round(N / 5))) : 0;
  const ring = k => { const rr = R * k, cx = c + px * (1 - Math.min(k, 1)), cy = c + py * (1 - Math.min(k, 1)); let d = ''; for (let i = 0; i <= 56; i++) { const th = i / 56 * 2 * Math.PI; const rad = rr * (1 + a1 * Math.sin(3 * th + ph1) + a2 * Math.sin(5 * th + ph2)); d += (i ? 'L' : 'M') + (cx + rad * Math.cos(th)).toFixed(1) + ' ' + (cy + rad * Math.sin(th)).toFixed(1); } return d + 'Z'; };
  const label = `Corte de ${z.nombre}: DAP medio ${fmt(s.dapM)} cm${ok(s.icaM) ? `, crecimiento ${fmt(s.icaM, 2)} cm por año` : ''}`;
  let o = `<svg viewBox="0 0 200 200" role="img" aria-label="${esc(label)}">`;
  o += `<path d="${ring(1.075)}" fill="var(--bark)"/><path d="${ring(1)}" fill="var(--wood)"/><path d="${ring(0.5)}" fill="${color}" fill-opacity=".16"/>`;
  for (let i = 1; i < shown; i++) o += `<path d="${ring(i / shown)}" fill="none" stroke="var(--ring)" stroke-width="1.1" stroke-opacity=".85"/>`;
  o += `<circle cx="${(c + px).toFixed(1)}" cy="${(c + py).toFixed(1)}" r="2.2" fill="var(--bark)"/><path d="${ring(1.075)}" fill="none" stroke="${color}" stroke-width="3"/>`;
  return o + '</svg>';
}
function barsHTML(items, unit, d) {
  const vals = items.map(i => i.value).filter(ok);
  if (!vals.length) return '<p class="muted">Todavía no hay datos suficientes para este gráfico.</p>';
  const max = Math.max(...vals, 1e-9);
  return `<div class="bars">${items.map(i => `<div class="bar-row"><div class="bar-l">${sw(i.color)}<span class="t" title="${esc(i.label)}">${esc(i.label)}</span></div><div class="bar-track">${ok(i.value) && i.value > 0 ? `<div class="bar-fill" style="width:${(i.value / max * 100).toFixed(1)}%;background:${i.color}"></div>` : ''}</div><div class="bar-v">${ok(i.value) ? `${fmt(i.value, d)} ${esc(unit)}` : '—'}${i.n != null ? ` <small>n = ${i.n}</small>` : ''}</div></div>`).join('')}</div>`;
}
function stackHTML(rows, cats) {
  const colors = new Map(cats.map((c, i) => [c, COL_CAT[i % COL_CAT.length]]));
  const leg = `<div class="legend">${cats.map(c => `<span>${sw(colors.get(c))}${esc(c)}</span>`).join('')}</div>`;
  return leg + `<div class="stack-rows">${rows.map(r => { const tot = sum(cats.map(c => r.counts.get(c) || 0)); return `<div class="stack-row"><div class="bar-l">${sw(r.color)}<span class="t">${esc(r.label)}</span> <small class="muted">&nbsp;n = ${tot}</small></div><div class="stack">${tot ? cats.map(c => { const n = r.counts.get(c) || 0; return n ? `<div style="width:${(n / tot * 100).toFixed(2)}%;background:${colors.get(c)}" title="${esc(c)}: ${n} (${fmt(n / tot * 100, 0)} %)"></div>` : ''; }).join('') : ''}</div></div>`; }).join('')}</div>`;
}
function anchoGrafico() {
  const m = $('#main'); if (!m) return 680;
  const cs = getComputedStyle(m);
  const util = m.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const caja = window.innerWidth <= 600 ? 18 : 26; // relleno y borde de .chart-box
  return Math.round(Math.max(260, Math.min(1080, util - caja)));
}
function scatterSVG(pts, means, xLabel, yLabel, fit) {
  const W = anchoGrafico(), angosto = W < 480;
  const H = angosto ? 320 : W > 820 ? 420 : 370, m = { l: angosto ? 48 : 60, r: angosto ? 10 : 18, t: 14, b: 54 };
  const xs = pts.map(p => p.x).concat(means.map(p => p.x)), ys = pts.map(p => p.y).concat(means.map(p => p.y));
  const TX = ticks(Math.min(...xs), Math.max(...xs), angosto ? 4 : 5), TY = ticks(Math.min(...ys), Math.max(...ys), angosto ? 4 : 5);
  const X = v => m.l + (v - TX.lo) / (TX.hi - TX.lo) * (W - m.l - m.r), Y = v => H - m.b - (v - TY.lo) / (TY.hi - TY.lo) * (H - m.t - m.b);
  let o = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(yLabel)} frente a ${esc(xLabel)}">`;
  for (const t of TY.ticks) o += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="var(--line)"/><text x="${m.l - 8}" y="${(Y(t) + 4).toFixed(1)}" text-anchor="end">${fmtTick(t, TY.step)}</text>`;
  for (const t of TX.ticks) o += `<line x1="${X(t).toFixed(1)}" x2="${X(t).toFixed(1)}" y1="${H - m.b}" y2="${H - m.b + 5}" stroke="var(--ink-2)"/><text x="${X(t).toFixed(1)}" y="${H - m.b + 19}" text-anchor="middle">${fmtTick(t, TX.step)}</text>`;
  o += `<line x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}" stroke="var(--ink-2)"/>`;
  o += `<text class="lbl" x="${(m.l + W - m.r) / 2}" y="${H - 10}" text-anchor="middle">${esc(xLabel)}</text>`;
  o += `<text class="lbl" transform="translate(15 ${(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle">${esc(yLabel)}</text>`;
  if (fit) { const x0 = Math.min(...pts.map(p => p.x)), x1 = Math.max(...pts.map(p => p.x)); o += `<line x1="${X(x0).toFixed(1)}" x2="${X(x1).toFixed(1)}" y1="${Y(fit.icpt + fit.slope * x0).toFixed(1)}" y2="${Y(fit.icpt + fit.slope * x1).toFixed(1)}" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="6 4"/>`; }
  for (const p of pts) o += `<circle class="pt${p.id ? ' act' : ''}" ${p.id ? `data-act="editar-arbol" data-id="${esc(p.id)}" tabindex="0" role="button"` : ''} cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${angosto ? 5 : 4}" fill="${p.color}" fill-opacity=".55"${p.t ? `><title>${esc(p.t)}</title></circle` : '/'}>`;
  for (const p of means) o += `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="9" fill="none" stroke="${p.color}" stroke-width="2.6"/><circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="3" fill="${p.color}"/>`;
  return o + '</svg>';
}
function stripSVG(rows, R) {
  const all = rows.flatMap(r => r.vals); if (!all.length) return '';
  const W = anchoGrafico(), band = 56, m = { l: 10, r: W < 480 ? 12 : 18, t: 6, b: 36 }; const H = m.t + rows.length * band + m.b;
  const T = ticks(Math.min(...all), Math.max(...all), W < 480 ? 4 : 5);
  const X = v => m.l + (v - T.lo) / (T.hi - T.lo) * (W - m.l - m.r);
  let o = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(R.label)} por zona">`;
  for (const t of T.ticks) o += `<line x1="${X(t).toFixed(1)}" x2="${X(t).toFixed(1)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--line)"/><text x="${X(t).toFixed(1)}" y="${H - m.b + 18}" text-anchor="middle">${fmtTick(t, T.step)}</text>`;
  o += `<text x="${W - m.r}" y="${H - 4}" text-anchor="end">${esc(R.unit)}</text>`;
  rows.forEach((r, i) => {
    const y0 = m.t + i * band; const rr = rng(hash(r.label + R.k));
    const maxCh = Math.max(8, Math.floor((W - m.l - m.r - 100) / 7.4));
    const nom = r.label.length > maxCh ? r.label.slice(0, maxCh - 1).trimEnd() + '…' : r.label;
    o += `<text class="lbl" x="${m.l}" y="${y0 + 15}"><title>${esc(r.label)}</title>${esc(nom)}</text>`;
    if (ok(r.m)) o += `<text x="${W - m.r}" y="${y0 + 15}" text-anchor="end">media ${fmt(r.m, R.d)}</text>`;
    for (const v of r.vals) o += `<circle cx="${X(v).toFixed(1)}" cy="${(y0 + 36 + (rr() - 0.5) * 14).toFixed(1)}" r="4" fill="${r.color}" fill-opacity=".55"/>`;
    if (ok(r.m)) o += `<line x1="${X(r.m).toFixed(1)}" x2="${X(r.m).toFixed(1)}" y1="${y0 + 23}" y2="${y0 + 49}" stroke="var(--ink)" stroke-width="3"/>`;
  });
  return o + '</svg>';
}
function rBar(u) { if (!u) return '<span class="rbar"></span>'; const w = Math.min(1, Math.abs(u.r)) * 50; const col = u.r >= 0 ? 'var(--leaf)' : 'var(--alert)'; return `<span class="rbar" aria-hidden="true"><i style="${u.r >= 0 ? 'left:50%' : `left:${50 - w}%`};width:${w}%;background:${col}"></i></span>`; }
function rTxt(u) { if (!u) return '<span class="muted">—</span>'; const s = (u.r >= 0 ? '+' : '−') + fmt(Math.abs(u.r), 2); return `${rBar(u)}<span class="${u.p < 0.05 ? 'sig' : ''}">${s}</span> <small class="muted">n = ${u.n}${u.p < 0.05 ? ', ' + pTxt(u.p) : ''}</small>`; }
function anovaTxt(an, si, no) { if (!an) return null; return an.p < 0.05 ? `${si} (ANOVA: F = ${fmt(an.F, 2)}, ${pTxt(an.p)}).` : `${no} (ANOVA: F = ${fmt(an.F, 2)}, ${pTxt(an.p)}).`; }

/* ================= Vistas ================= */
function vacio() {
  return `<section class="empty"><h2>Empieza por registrar una zona</h2>
  <p>Una zona es un área de bosque seco que quieres comparar con otras: una quebrada con agua cerca, una llanura arenosa, una colina, un borde agrícola. Dentro de cada zona registras árboles y, cada año, su DAP, altura y copa. Con eso la app compara tamaño, crecimiento, fisiología y genética entre zonas.</p>
  <div class="row">${puedeEditar() ? `<button class="btn" data-act="nueva-zona">Crear zona</button><button class="btn sec" data-act="ejemplo-cargar">Probar con datos de ejemplo</button>` : '<span class="muted">Aún no hay zonas registradas. Un editor puede crearlas.</span>'}</div></section>`;
}

/* ---------- Registro de campo ---------- */
function buscarArbol(zid, cod) { const c = normTxt(cod); if (!c) return null; return Almacen.todos('arboles').find(a => a.zona_id === zid && normTxt(a.codigo) === c) || null; }
function medicionesDe(arbolId) { return Almacen.todos('mediciones').filter(m => m.arbol_id === arbolId).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha))); }
function ultimoDap(arbolId) { const ms = medicionesDe(arbolId).filter(m => ok(num(m.dap_cm))); return ms.length ? { dap: num(ms[ms.length - 1].dap_cm), fecha: ms[ms.length - 1].fecha } : null; }
function gpsTxt() { const g = S.campo.gps; return g ? `${g.lat}, ${g.lon} (precisión ±${g.acc} m)` : 'Sin ubicación tomada'; }
function campoInfo() {
  const v = S.campo.v; const a = buscarArbol(S.campo.zona, v.codigo);
  if (!normTxt(v.codigo)) return 'Escribe o elige el código del árbol.';
  if (!a) return 'Código nuevo: al guardar se crea este árbol en la zona. Completa su especie en “Datos del árbol”.';
  const ms = medicionesDe(a.id); const u = ms[ms.length - 1];
  let t = `Árbol existente${a.especie ? ', ' + esc(a.especie) : ''}. `;
  t += u ? `Última medición ${esc(u.fecha)}: DAP ${fmt(num(u.dap_cm))} cm, altura ${fmt(num(u.altura_m))} m.` : 'Sin mediciones previas.';
  const ud = ultimoDap(a.id), nd = num(v.dap);
  if (ud && ok(nd) && nd < ud.dap - 1) t += `<span class="warn">El DAP escrito es menor que el anterior (${fmt(ud.dap)} cm). Revisa el valor.</span>`;
  if (ok(nd) && ud && nd > ud.dap + 15) t += `<span class="warn">El DAP escrito es mucho mayor que el anterior (${fmt(ud.dap)} cm). Revisa el valor.</span>`;
  return t;
}
function campoHoy() {
  const hoy = hoyISO();
  const nz = new Map(Almacen.todos('zonas').map(z => [z.id, z.nombre]));
  const ms = Almacen.todos('mediciones').filter(m => m.fecha === hoy).sort((a, b) => (b._local || 0) - (a._local || 0) || String(b.actualizado || '').localeCompare(String(a.actualizado || '')));
  if (!ms.length) return '<p class="muted">Aún no hay mediciones con fecha de hoy.</p>';
  const nube = Almacen.modo === 'nube';
  return `<p class="muted" style="margin:0 0 8px">${plural(ms.length, 'medición', 'mediciones')}</p><div class="tbl-wrap"><table><thead><tr><th>Árbol</th><th>Zona</th><th class="n">DAP (cm)</th><th class="n">Altura (m)</th><th class="n">Copa (m)</th>${nube ? '<th>Estado</th>' : ''}</tr></thead><tbody>${ms.map(m => { const a = Almacen.obtener('arboles', m.arbol_id); const pend = Almacen.estaPendiente('mediciones', m.id); return `<tr class="click" data-act="editar-arbol" data-id="${esc(m.arbol_id)}"><td>${esc(a ? a.codigo : '—')}</td><td>${esc(a ? nz.get(a.zona_id) || '' : '')}</td><td class="n">${fmt(num(m.dap_cm))}</td><td class="n">${fmt(num(m.altura_m))}</td><td class="n">${fmt(num(m.copa_m))}</td>${nube ? `<td><span class="estado-p${pend ? ' pend' : ''}">${pend ? 'Por subir' : 'En la nube'}</span></td>` : ''}</tr>`; }).join('')}</tbody></table></div>`;
}
function anioDe(f) { return String(f || '').slice(0, 4); }
// Árboles de la zona sin medición en el año de la fecha que se está registrando
function porMedir(zid, anio) {
  const medidos = new Set();
  for (const m of Almacen.todos('mediciones')) if (anioDe(m.fecha) === anio) medidos.add(m.arbol_id);
  return Almacen.todos('arboles').filter(a => a.zona_id === zid && !medidos.has(a.id))
    .sort((x, y) => String(x.codigo).localeCompare(String(y.codigo), 'es', { numeric: true }));
}
function campoProgreso() {
  const anio = anioDe(S.campo.v.fecha) || String(new Date().getFullYear());
  const total = Almacen.todos('arboles').filter(a => a.zona_id === S.campo.zona).length;
  if (!total) return '<p class="muted" style="margin:0">Esta zona aún no tiene árboles. El primero se crea al guardar una medición con un código nuevo.</p>';
  const faltan = porMedir(S.campo.zona, anio);
  const hechos = total - faltan.length;
  const barra = `<div class="prog" role="img" aria-label="${hechos} de ${total} árboles medidos en ${anio}"><div style="width:${(hechos / total * 100).toFixed(1)}%"></div></div>`;
  if (!faltan.length) return `<div class="avance"><p><strong>${hechos} de ${total}</strong> árboles medidos en ${esc(anio)}. Zona completa.</p>${barra}</div>`;
  const ver = faltan.slice(0, 30);
  return `<div class="avance">
    <p><strong>${hechos} de ${total}</strong> árboles medidos en ${esc(anio)}. Toca un código para registrarlo.</p>
    ${barra}
    <div class="chips">${ver.map(a => `<button type="button" class="chip" data-act="usar-codigo" data-cod="${esc(a.codigo)}">${esc(a.codigo)}</button>`).join('')}${faltan.length > ver.length ? `<span class="muted chip-mas">y ${faltan.length - ver.length} más</span>` : ''}</div>
  </div>`;
}
function campoCodigos() { return Almacen.todos('arboles').filter(a => a.zona_id === S.campo.zona).map(a => a.codigo).sort((a, b) => String(a).localeCompare(String(b), 'es', { numeric: true })).map(c => `<option value="${esc(c)}">`).join(''); }
function viewCampo(C) {
  if (!C.zonas.length) return vacio();
  if (!puedeEditar()) return `<section class="blk"><h2>Registro de campo</h2><p class="lead">Tu usuario es de solo lectura. Pide a un administrador que te asigne el rol de editor para registrar mediciones.</p></section><section class="blk"><h2>Mediciones de hoy</h2><div id="cHoy">${campoHoy()}</div></section>`;
  if (!S.campo.zona || !S.zonas.has(S.campo.zona)) {
    const guardada = recordado('zona');
    S.campo.zona = S.zonas.has(guardada) ? guardada : C.zonas[0].id;
  }
  const v = S.campo.v; const val = k => esc(v[k] ?? '');
  const inp = (k, label, extra = '') => `<label class="f">${label}<input data-c="${k}" inputmode="decimal" value="${val(k)}" ${extra}></label>`;
  const sel = (k, label, opts) => `<label class="f">${label}<select data-c="${k}"><option value="">—</option>${opts.map(o => `<option${v[k] === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
  return `<section class="blk">
    <h2>Registro de campo</h2>
    <p class="lead">Una medición por árbol. Funciona sin conexión: todo se guarda en el dispositivo y se sube cuando vuelve la señal.</p>
    <div class="cform">
      <label class="f">Zona<select id="cZona">${C.zonas.map(z => `<option value="${esc(z.id)}"${z.id === S.campo.zona ? ' selected' : ''}>${esc(z.nombre)}</option>`).join('')}</select></label>
      <label class="f">Código del árbol<input id="cCodigo" data-c="codigo" list="cCodigos" autocomplete="off" autocapitalize="characters" value="${val('codigo')}" placeholder="Por ejemplo Q-001"></label>
      <datalist id="cCodigos">${campoCodigos()}</datalist>
      <div id="cInfo" class="cinfo" role="status">${campoInfo()}</div>
      <div id="cAvance">${campoProgreso()}</div>
      <label class="f">Fecha<input type="date" data-c="fecha" value="${val('fecha')}"></label>
      <div class="trio">
        <label class="f big">DAP (cm)<input id="cDap" data-c="dap" inputmode="decimal" value="${val('dap')}"></label>
        <label class="f big">Altura (m)<input data-c="alt" inputmode="decimal" value="${val('alt')}"></label>
        <label class="f big">Copa (m)<input data-c="copa" inputmode="decimal" value="${val('copa')}"></label>
      </div>
      <fieldset class="seg-f"><legend>Estado sanitario</legend><div class="seg">${SANIDAD.map((l, i) => `<label><input type="radio" name="cSan" data-c="san" value="${i}"${String(v.san) === String(i) ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
      <div class="row"><button class="btn sec" type="button" data-act="gps">Tomar ubicación GPS</button><span id="cGps" class="muted">${gpsTxt()}</span></div>
      <details class="op" data-d="fisio"${S.campo.abiertos.fisio ? ' open' : ''}><summary>Fisiología (opcional)</summary><div class="grid">
        ${inp('spad', 'Clorofila (SPAD)')}${inp('psi', 'Potencial hídrico (MPa)')}${inp('afe', 'Área foliar específica (cm²/g)')}${inp('vainas', 'Vainas (kg/año)')}
      </div></details>
      <details class="op" data-d="arbol"${S.campo.abiertos.arbol ? ' open' : ''}><summary>Datos del árbol: especie, hoja y genética</summary><div class="grid">
        ${sel('especie', 'Especie', ESPECIES)}${sel('forma', 'Forma de crecimiento', FORMAS)}${sel('espinas', 'Espinas', ESPINAS)}
        ${inp('foliolo', 'Largo de foliolo (mm)')}${inp('pinnas', 'Pares de pinnas')}
        <label class="f">Muestra de ADN<input data-c="muestra" value="${val('muestra')}"></label>
        <label class="f">Grupo genético<input data-c="grupo" value="${val('grupo')}"></label>
      </div><p class="muted" style="font-size:.85rem;margin:8px 0 0">Si el árbol ya existe, solo se actualizan los campos que llenes aquí.</p></details>
      <label class="f">Notas<textarea data-c="notas" rows="2">${val('notas')}</textarea></label>
      <button class="btn grande" type="button" data-act="guardar-campo">Guardar medición</button>
    </div>
  </section>
  <section class="blk"><h2>Mediciones de hoy</h2><div id="cHoy">${campoHoy()}</div></section>`;
}
function actualizarCampoParcial() {
  const h = $('#cHoy'); if (h) h.innerHTML = campoHoy();
  const dl = $('#cCodigos'); if (dl) dl.innerHTML = campoCodigos();
  const inf = $('#cInfo'); if (inf) inf.innerHTML = campoInfo();
  const av = $('#cAvance'); if (av) av.innerHTML = campoProgreso();
}

/* ---------- Panorama ---------- */
function lecturaEstructura(cl) {
  const tot = sum(cl); if (tot < 6) return 'Pocos árboles para leer la estructura.';
  const peq = (cl[0] + cl[1]) / tot;
  if (peq >= 0.5) return 'Muchos árboles jóvenes: buena regeneración.';
  if (cl[0] / tot < 0.1 && peq < 0.25) return 'Casi sin árboles jóvenes: población envejecida con poca regeneración.';
  return 'Regeneración presente pero irregular.';
}
function hace(iso) {
  if (!iso) return null;
  const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (min < 1) return 'hace un momento';
  if (min < 60) return `hace ${plural(min, 'minuto', 'minutos')}`;
  const h = Math.round(min / 60); if (h < 24) return `hace ${plural(h, 'hora', 'horas')}`;
  const d = Math.round(h / 24); return d === 1 ? 'ayer' : `hace ${d} días`;
}
function resumenHTML(C) {
  const meds = Almacen.todos('mediciones');
  const fechas = meds.map(m => m.fecha).filter(Boolean).sort();
  const ultima = fechas.length ? fechas[fechas.length - 1] : null;
  const anio = String(new Date().getFullYear());
  const esteAnio = meds.filter(m => anioDe(m.fecha) === anio).length;
  const datos = [
    ['Zonas', C.zonas.length, 'zonas'],
    ['Árboles', C.trees.length, 'arboles'],
    ['Mediciones', meds.length, null],
    [`Medidos en ${anio}`, esteAnio, null],
  ];
  return `<div class="resumen">${datos.map(([l, v, tab]) => tab
    ? `<button class="dato" data-act="tab" data-k="${tab}"><span class="v">${v.toLocaleString('es-PE')}</span><span class="l">${esc(l)}</span></button>`
    : `<div class="dato"><span class="v">${v.toLocaleString('es-PE')}</span><span class="l">${esc(l)}</span></div>`).join('')}
    ${ultima ? `<div class="dato ancho"><span class="v fecha">${esc(ultima)}</span><span class="l">Última medición registrada</span></div>` : ''}</div>`;
}
function viewPanorama(C) {
  if (!C.zonas.length) return vacio();
  const maxDap = Math.max(1, ...C.zonas.map(z => C.zst.get(z.id).dapM || 0));
  const cortes = C.zonas.map(z => {
    const s = C.zst.get(z.id); const N = (ok(s.icaM) && s.icaM > 0 && ok(s.dapM)) ? Math.round(s.dapM / s.icaM) : null;
    const txt = !s.n ? 'Sin árboles registrados' : `DAP medio ${fmt(s.dapM)} cm<br>${ok(s.icaM) ? `Crece ${fmt(s.icaM, 2)} cm/año<br>A ese ritmo, unos ${N} años de edad` : 'Sin crecimiento medido todavía'}`;
    return `<figure class="corte">${corteSVG(z, s, maxDap, C.colorOf.get(z.id))}<figcaption><h3>${sw(C.colorOf.get(z.id))}${esc(z.nombre)}</h3><p>${txt}</p></figcaption></figure>`;
  }).join('');
  const filas = C.zonas.map(z => { const s = C.zst.get(z.id); return `<tr class="click" data-act="editar-zona" data-id="${esc(z.id)}"><td>${sw(C.colorOf.get(z.id))}${esc(z.nombre)}</td><td class="n">${s.n}</td><td class="n">${fmt(s.dens, 0)}</td><td class="n">${fmt(s.abHa, 2)}</td><td class="n">${fmt(s.dapM)}${ok(s.dapSd) ? ` <small class="muted">± ${fmt(s.dapSd)}</small>` : ''}</td><td class="n">${fmt(s.altM)}</td><td class="n">${fmt(s.copaM)}</td><td class="n">${fmt(s.icaM, 2)}</td><td class="n">${ok(s.sanos) ? fmt(s.sanos, 0) + ' %' : '—'}</td></tr>`; }).join('');
  const est = C.zonas.map(z => {
    const s = C.zst.get(z.id); const max = Math.max(1, ...s.clases); const col = C.colorOf.get(z.id);
    return `<div class="mh"><h3>${sw(col)}${esc(z.nombre)}</h3><div class="hist" role="img" aria-label="Árboles por clase diamétrica en ${esc(z.nombre)}: ${CLASES.map((c, i) => c[2] + ' cm, ' + s.clases[i]).join('; ')}">${s.clases.map(n => `<div class="hb"><span>${n || ''}</span><div style="height:${(n / max * 82).toFixed(1)}%;background:${col}"></div></div>`).join('')}</div><div class="hist-x">${CLASES.map(c => `<span>${c[2]}</span>`).join('')}</div><p>${lecturaEstructura(s.clases)}</p></div>`;
  }).join('');
  const ej = [...S.zonas.values()].some(z => z.ejemplo);
  return `
  ${resumenHTML(C)}
  <section class="blk">
    <h2>Cómo crece el algarrobo en cada zona</h2>
    <p class="lead">Cada disco es el corte del tronco promedio de la zona. Su tamaño es el DAP medio y cada anillo dibujado equivale a cinco años de crecimiento al ritmo medio de la zona: anillos apretados significan crecimiento lento.${ej ? ' Hay datos de ejemplo ficticios; puedes borrarlos en Datos y sincronización.' : ''}</p>
    <div class="cortes">${cortes}</div>
  </section>
  <section class="blk">
    <div class="hrow"><h2>Comparación de zonas</h2>${puedeEditar() ? '<button class="btn sec" data-act="nueva-zona">Nueva zona</button>' : ''}</div>
    <p class="lead">Tamaño, densidad y crecimiento de la población de cada zona. Toca una fila para ver o editar las condiciones de la zona.</p>
    <div class="tbl-wrap"><table><thead><tr><th>Zona</th><th class="n">Árboles</th><th class="n">Densidad (árb/ha)</th><th class="n">Área basal (m²/ha)</th><th class="n">DAP medio (cm)</th><th class="n">Altura media (m)</th><th class="n">Copa media (m)</th><th class="n">Crecimiento DAP (cm/año)</th><th class="n">Árboles sanos</th></tr></thead><tbody>${filas}</tbody></table></div>
    <p class="note">La densidad y el área basal por hectárea aparecen cuando registras el área muestreada de la zona.</p>
  </section>
  <section class="blk">
    <h2>Estructura de la población</h2>
    <p class="lead">Árboles por clase de diámetro (cm). Una población que se regenera tiene muchos árboles pequeños y pocos grandes; si faltan los pequeños, la población envejece y no se renueva.</p>
    <div class="multi">${est}</div>
  </section>`;
}

/* ---------- Zonas y árboles ---------- */
function viewZonas(C) {
  if (!C.zonas.length) return vacio();
  const filas = C.zonas.map(z => {
    const s = C.zst.get(z.id); const su = SUELOS.find(x => x[0] === z.suelo);
    return `<tr class="click" data-act="editar-zona" data-id="${esc(z.id)}"><td>${sw(C.colorOf.get(z.id))}${esc(z.nombre)}</td><td>${esc(z.tipo || '—')}</td><td>${esc(z.region || '—')}</td><td class="n">${fmt(num(z.precip), 0)}</td><td class="n">${fmt(num(z.napa), 1)}</td><td>${su ? su[1] : '—'}</td><td>${SALIN[z.salinidad] ?? '—'}</td><td>${NIVEL4[z.pastoreo] ?? '—'}</td><td>${NIVEL4[z.plaga] ?? '—'}</td><td class="n">${fmt(num(z.areaHa), 2)}</td><td class="n">${s.n}</td></tr>`;
  }).join('');
  return `<section class="blk">
    <div class="hrow"><h2>Zonas de estudio</h2>${puedeEditar() ? '<button class="btn" data-act="nueva-zona">Nueva zona</button>' : ''}</div>
    <p class="lead">Las condiciones de cada zona son los posibles motivos de que los árboles crezcan más en un área que en otra. Mientras más completas estén, mejor funciona el análisis de causas.</p>
    <div class="tbl-wrap"><table><thead><tr><th>Zona</th><th>Tipo</th><th>Ubicación</th><th class="n">Lluvia (mm/año)</th><th class="n">Napa (m)</th><th>Suelo</th><th>Salinidad</th><th>Pastoreo</th><th>Plagas</th><th class="n">Área (ha)</th><th class="n">Árboles</th></tr></thead><tbody>${filas}</tbody></table></div>
  </section>`;
}
function viewArboles(C) {
  if (!C.zonas.length) return vacio();
  return `<section class="blk">
    <div class="hrow"><h2>Árboles</h2>${puedeEditar() ? '<button class="btn" data-act="nuevo-arbol">Nuevo árbol</button>' : ''}</div>
    <p class="lead">Cada árbol guarda su historial de mediciones. El crecimiento se calcula entre la primera y la última medición; toca un árbol para ver su ficha completa.</p>
    <div class="row" style="margin-bottom:12px">
      <label class="ctl">Zona<select id="fZona" class="inline"><option value="">Todas las zonas</option>${C.zonas.map(z => `<option value="${esc(z.id)}"${S.filtroZona === z.id ? ' selected' : ''}>${esc(z.nombre)}</option>`).join('')}</select></label>
      <label class="ctl" style="flex:1;min-width:200px">Buscar<input id="fBusca" type="search" placeholder="Código, especie o grupo genético" value="${esc(S.busca)}"></label>
    </div>
    <div id="tblA">${arbolesTabla(C)}</div>
  </section>`;
}
function arbolesTabla(C) {
  const nz = new Map(C.zonas.map(z => [z.id, z]));
  const q = S.busca.trim().toLowerCase();
  let rs = C.trees.filter(r => (!S.filtroZona || r.t.zonaId === S.filtroZona));
  if (q) rs = rs.filter(r => [r.t.codigo, r.t.especie, r.t.gen && r.t.gen.grupo, r.t.gen && r.t.gen.muestra].some(v => String(v || '').toLowerCase().includes(q)));
  const k = S.orden.k, d = S.orden.d;
  const key = r => k === 'zona' ? (nz.get(r.t.zonaId)?.nombre || '') : k === 'codigo' ? String(r.t.codigo || '') : k === 'especie' ? String(r.t.especie || '') : k === 'sanidad' ? num(r.t.sanidad) : r[k];
  rs.sort((a, b) => { const A = key(a), B = key(b); if (A == null && B == null) return 0; if (A == null) return 1; if (B == null) return -1; return (typeof A === 'number' && typeof B === 'number' ? A - B : String(A).localeCompare(String(B), 'es', { numeric: true })) * d; });
  if (!rs.length) return `<p class="muted">${C.trees.length ? 'Ningún árbol coincide con el filtro.' : 'Aún no hay árboles. Regístralos en Registro de campo, con el botón Nuevo árbol o importando una hoja de cálculo.'}</p>`;
  const th = (kk, l, n) => `<th class="${n ? 'n' : ''}"><button data-act="sort" data-k="${kk}">${l}${S.orden.k === kk ? (S.orden.d > 0 ? ' ▲' : ' ▼') : ''}</button></th>`;
  const lim = rs.slice(0, 600);
  return `<p class="muted" style="margin:0 0 8px">${plural(rs.length, 'árbol', 'árboles')}</p><div class="tbl-wrap"><table><thead><tr>${th('codigo', 'Código')}${th('zona', 'Zona')}${th('especie', 'Especie')}${th('dap', 'DAP (cm)', 1)}${th('alt', 'Altura (m)', 1)}${th('copa', 'Copa (m)', 1)}${th('ica', 'Crecimiento (cm/año)', 1)}${th('nMed', 'Mediciones', 1)}${th('sanidad', 'Sanidad')}</tr></thead><tbody>${lim.map(r => { const z = nz.get(r.t.zonaId); return `<tr class="click" data-act="editar-arbol" data-id="${esc(r.t.id)}"><td>${esc(r.t.codigo || '—')}</td><td>${z ? sw(C.colorOf.get(z.id)) + esc(z.nombre) : '<span class="muted">Sin zona</span>'}</td><td>${esc(r.t.especie || '—')}</td><td class="n">${fmt(r.dap)}</td><td class="n">${fmt(r.alt)}</td><td class="n">${fmt(r.copa)}</td><td class="n">${fmt(r.ica, 2)}${r.metodo === 'edad' ? '<span class="tag">estimado</span>' : ''}</td><td class="n">${r.nMed}</td><td>${SANIDAD[num(r.t.sanidad)] ?? '—'}</td></tr>`; }).join('')}</tbody></table></div>${rs.length > lim.length ? `<p class="muted">Se muestran los primeros ${lim.length}. Usa el filtro para acotar.</p>` : ''}`;
}

/* ---------- Crecimiento y causas ---------- */
function viewCrecimiento(C) {
  if (!C.zonas.length) return vacio();
  const gv = S.gv, V = VARS[gv];
  const items = C.zonas.map(z => { const g = C.zst.get(z.id).g[gv]; return { label: z.nombre, value: g.m, color: C.colorOf.get(z.id), n: g.n }; });
  const an = anova(C.zonas.map(z => C.zst.get(z.id).g[gv].arr));
  const anT = anovaTxt(an, 'Las zonas crecen de forma distinta y la diferencia es estadísticamente significativa', 'Con los datos actuales no se puede afirmar que las zonas crezcan distinto; hacen falta más árboles o más años de medición') || 'Para comparar hacen falta al menos dos zonas con dos o más árboles medidos.';
  const corr = correlaciones(C, gv);
  const F = FACTORES.find(f => f.k === S.factor) || FACTORES[0];
  const pts = [], means = [], xsRaw = [];
  for (const z of C.zonas) {
    const s = C.zst.get(z.id);
    for (const r of C.byZone.get(z.id)) {
      const x = treeVal(F.k, r, z, s), y = r[gv];
      if (ok(x) && ok(y)) { pts.push({ x, y, color: C.colorOf.get(z.id), id: r.t.id, t: `${r.t.codigo} · ${z.nombre}\n${F.label}: ${fv(F, x)}\n${V.label}: ${fmt(y, V.d)} ${V.unit}` }); xsRaw.push(x); }
    }
    const mx = zoneLevel(F.k, C, z), my = s.g[gv].m; if (ok(mx) && ok(my)) means.push({ x: mx, y: my, color: C.colorOf.get(z.id) });
  }
  const fit = pearson(pts.map(p => p.x), pts.map(p => p.y));
  if (F.nivel === 'zona' && pts.length) { const rg = (Math.max(...xsRaw) - Math.min(...xsRaw)) || 1; const rr = rng(7); for (const p of pts) p.x += (rr() - 0.5) * rg * 0.025; }
  const cz = corr.find(c => c.F.k === F.k);
  const scatter = pts.length >= 3 ? `<div class="chart-box">${scatterSVG(pts, means, F.label + (F.unit ? ` (${F.unit})` : F.escala ? ` (${F.escala})` : ''), `${V.label} (${V.unit})`, fit)}</div><p class="muted" style="margin:8px 0 0">Puntos pequeños: árboles. Círculos grandes: promedio de cada zona. Línea discontinua: tendencia entre árboles. Toca un árbol para abrir su ficha. ${cz && cz.rt ? `Correlación entre árboles r = ${fmt(cz.rt.r, 2)} (n = ${cz.rt.n}).` : ''} ${cz && cz.rz ? `Entre zonas r = ${fmt(cz.rz.r, 2)} (n = ${cz.rz.n}).` : ''}</p>` : '<p class="muted">No hay suficientes árboles con este factor y crecimiento medido.</p>';
  const filas = corr.map(c => `<tr><td>${esc(c.F.label)}</td><td>${c.F.nivel === 'zona' ? 'Zona' : 'Árbol'}</td><td>${rTxt(c.rz)}</td><td>${rTxt(c.rt)}</td><td style="white-space:normal;min-width:240px">${esc(lecturaR(c))}</td></tr>`).join('');
  return `
  <section class="blk">
    <div class="hrow"><h2>Crecimiento por zona</h2><label class="ctl">Medida de crecimiento<select id="selGv" class="inline">${Object.entries(VARS).map(([k, v]) => `<option value="${k}"${gv === k ? ' selected' : ''}>${v.label} (${v.unit})</option>`).join('')}</select></label></div>
    <p class="lead">${anT}</p>
    ${barsHTML(items, V.unit, V.d)}
    <p class="note">El crecimiento de cada árbol se calcula entre su primera y su última medición (al menos seis meses de diferencia). Si un árbol tiene una sola medición y edad estimada, se usa tamaño dividido entre edad. En el bosque seco el algarrobo crece a pulsos en los años lluviosos, como los de El Niño, así que compara zonas medidas en el mismo periodo.</p>
  </section>
  <section class="blk">
    <h2>Por qué una zona crece más que otra</h2>
    <p class="lead">Para cada zona se compara su crecimiento con el promedio y se buscan las condiciones en que se diferencia de las demás y que, en el conjunto de datos, van en la misma dirección que el crecimiento.</p>
    <div class="diags">${diagnostico(C, gv, corr)}</div>
  </section>
  <section class="blk">
    <h2>Factores relacionados con el crecimiento</h2>
    <p class="lead">Correlación de cada factor con ${lcFirst(V.label)}. Positiva: el crecimiento sube cuando el factor sube. Negativa: baja. En negrita, las relaciones estadísticamente significativas. Una correlación señala una pista, no prueba la causa.</p>
    <div class="tbl-wrap"><table><thead><tr><th>Factor</th><th>Se mide en</th><th>r entre zonas</th><th>r entre árboles</th><th>Lectura</th></tr></thead><tbody>${filas}</tbody></table></div>
  </section>
  <section class="blk">
    <div class="hrow"><h2>Relación de un factor con el crecimiento</h2><label class="ctl">Factor<select id="selFactor" class="inline">${FACTORES.map(f => `<option value="${f.k}"${S.factor === f.k ? ' selected' : ''}>${esc(f.label)}</option>`).join('')}</select></label></div>
    <p class="lead">Elige un factor para ver cómo se relaciona con el crecimiento de cada árbol y de cada zona.</p>
    ${scatter}
  </section>`;
}
function diagnostico(C, gv, corr) {
  const V = VARS[gv];
  const zs = C.zonas.filter(z => ok(C.zst.get(z.id).g[gv].m));
  if (zs.length < 2) return '<p class="muted">Se necesita crecimiento medido en al menos dos zonas.</p>';
  const overall = mean(zs.map(z => C.zst.get(z.id).g[gv].m));
  const relev = corr.filter(c => c.use && Math.abs(c.use.r) >= 0.35);
  return zs.map(z => {
    const s = C.zst.get(z.id), m = s.g[gv].m;
    const dev = overall ? (m - overall) / Math.abs(overall) * 100 : 0;
    const head = Math.abs(dev) < 10 ? `Crece cerca del promedio de las zonas (${fmt(m, V.d)} ${V.unit}).` : `Crece ${fmt(Math.abs(dev), 0)} % ${dev > 0 ? 'más' : 'menos'} que el promedio de las zonas: ${fmt(m, V.d)} frente a ${fmt(overall, V.d)} ${V.unit}.`;
    const razones = [];
    if (Math.abs(dev) >= 10) for (const c of relev) {
      const vals = zs.map(o => ({ id: o.id, v: zoneLevel(c.F.k, C, o) })).filter(o => ok(o.v));
      const mine = vals.find(o => o.id === z.id); if (!mine || vals.length < 2) continue;
      const others = vals.filter(o => o.id !== z.id).map(o => o.v); const mo = mean(others); const sa = sd(vals.map(o => o.v)); if (!sa) continue;
      const zsc = (mine.v - mo) / sa; if (Math.abs(zsc) < 0.6) continue;
      if (Math.sign(c.use.r) * Math.sign(zsc) !== Math.sign(dev)) continue;
      razones.push({ txt: `${c.F.label}: ${fv(c.F, mine.v)} frente a ${fv(c.F, mo)} en las demás zonas${c.F.escala ? ` (escala ${c.F.escala})` : ''}.`, w: Math.abs(c.use.r * zsc) });
    }
    razones.sort((a, b) => b.w - a.w);
    const col = C.colorOf.get(z.id);
    return `<div class="diag" style="border-top-color:${col}"><h3>${sw(col)}${esc(z.nombre)}</h3><p>${head}</p>${razones.length ? `<p class="muted">Lo que la distingue y coincide con esa tendencia:</p><ul>${razones.slice(0, 3).map(r => `<li>${esc(r.txt)}</li>`).join('')}</ul>` : Math.abs(dev) >= 10 ? '<p class="muted">Ningún factor registrado explica bien esta diferencia. Revisa factores aún no medidos: edad del rodal, tala, riego cercano o el efecto de los años de El Niño.</p>' : ''}</div>`;
  }).join('');
}

/* ---------- Fisiología ---------- */
function viewFisiologia(C) {
  if (!C.zonas.length) return vacio();
  const R = RASGOS.find(r => r.k === S.rasgo) || RASGOS[0];
  const rows = C.zonas.map(z => { const f = C.zst.get(z.id).fisio[R.k]; return { label: z.nombre, color: C.colorOf.get(z.id), vals: f.arr, m: f.m }; });
  const an = anova(rows.map(r => r.vals));
  const svg = stripSVG(rows, R);
  const anT = anovaTxt(an, 'Las zonas difieren en este rasgo de forma estadísticamente significativa', 'No hay diferencias significativas entre zonas en este rasgo') || 'Faltan mediciones en al menos dos zonas para comparar.';
  const tabla = RASGOS.map(Rg => { const a = anova(C.zonas.map(z => C.zst.get(z.id).fisio[Rg.k].arr)); return `<tr><td>${esc(Rg.label)} <small class="muted">(${esc(Rg.unit)})</small></td>${C.zonas.map(z => { const f = C.zst.get(z.id).fisio[Rg.k]; return `<td class="n">${f.n ? `${fmt(f.m, Rg.d)}${ok(f.sd) ? ` <small class="muted">± ${fmt(f.sd, Rg.d)}</small>` : ''}` : '—'}</td>`; }).join('')}<td class="n">${a ? `<span class="${a.p < 0.05 ? 'sig' : ''}">${pTxt(a.p)}</span>` : '—'}</td></tr>`; }).join('');
  const cnt = field => C.zonas.map(z => { const m = new Map(); for (const r of C.byZone.get(z.id)) { const v = r.t[field]; if (v) m.set(v, (m.get(v) || 0) + 1); } return { label: z.nombre, color: C.colorOf.get(z.id), counts: m }; });
  return `
  <section class="blk">
    <div class="hrow"><h2>Diferencias fisiológicas entre zonas</h2><label class="ctl">Rasgo<select id="selRasgo" class="inline">${RASGOS.map(r => `<option value="${r.k}"${r.k === R.k ? ' selected' : ''}>${esc(r.label)}</option>`).join('')}</select></label></div>
    <p class="lead">${esc(R.info)} ${anT}</p>
    ${svg ? `<div class="chart-box">${svg}</div><p class="muted" style="margin:8px 0 0">Cada punto es un árbol (su valor más reciente); la raya vertical es la media de la zona.</p>` : '<p class="muted">Aún no hay mediciones de este rasgo. Se registran en cada medición de campo, en la sección Fisiología.</p>'}
  </section>
  <section class="blk">
    <h2>Resumen de rasgos por zona</h2>
    <p class="lead">Media y desviación estándar de cada rasgo. La última columna indica si las zonas difieren (en negrita cuando p es menor que 0.05).</p>
    <div class="tbl-wrap"><table><thead><tr><th>Rasgo</th>${C.zonas.map(z => `<th class="n">${sw(C.colorOf.get(z.id))}${esc(z.nombre)}</th>`).join('')}<th class="n">Diferencia</th></tr></thead><tbody>${tabla}</tbody></table></div>
  </section>
  <section class="blk">
    <h2>Forma de crecimiento</h2>
    <p class="lead">Porcentaje de árboles con fuste único, varios fustes o forma arbustiva. El pastoreo y el corte suelen aumentar las formas multifustales y arbustivas.</p>
    ${stackHTML(cnt('forma'), FORMAS)}
  </section>
  <section class="blk">
    <h2>Espinas</h2>
    <p class="lead">La cantidad de espinas varía entre individuos y poblaciones, y se usa junto con la hoja para describir morfotipos.</p>
    ${stackHTML(cnt('espinas'), ESPINAS)}
  </section>`;
}

/* ---------- Genética ---------- */
function viewGenetica(C) {
  if (!C.zonas.length) return vacio();
  const grupos = [...new Set(C.trees.map(r => r.t.gen && r.t.gen.grupo).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'es', { numeric: true }));
  const filas = C.zonas.map(z => {
    const rs = C.byZone.get(z.id); const conM = rs.filter(r => r.t.gen && r.t.gen.muestra).length;
    const m = new Map(); for (const r of rs) { const g = r.t.gen && r.t.gen.grupo; if (g) m.set(g, (m.get(g) || 0) + 1); }
    const tot = sum([...m.values()]); const H = tot ? Math.abs(sum([...m.values()].map(n => { const p = n / tot; return p * Math.log(p); }))) : null;
    const he = num(z.gen && z.gen.he), ho = num(z.gen && z.gen.ho); const fis = (ok(he) && ok(ho) && he > 0) ? 1 - ho / he : null;
    return `<tr><td>${sw(C.colorOf.get(z.id))}${esc(z.nombre)}</td><td class="n">${conM}</td><td class="n">${m.size || '—'}</td><td class="n">${fmt(H, 2)}</td><td class="n">${fmt(he, 2)}</td><td class="n">${fmt(ho, 2)}</td><td class="n">${fmt(fis, 2)}</td><td class="n">${fmt(num(z.gen && z.gen.alelos), 1)}</td><td>${esc((z.gen && z.gen.marcador) || '—')}</td></tr>`;
  }).join('');
  const cnt = fn => C.zonas.map(z => { const m = new Map(); for (const r of C.byZone.get(z.id)) { const v = fn(r.t); if (v) m.set(v, (m.get(v) || 0) + 1); } return { label: z.nombre, color: C.colorOf.get(z.id), counts: m }; });
  const gv = S.gv, V = VARS[gv];
  const gItems = grupos.map((g, i) => { const a = C.trees.filter(r => r.t.gen && r.t.gen.grupo === g).map(r => r[gv]).filter(ok); return { label: g, value: mean(a), color: COL_CAT[i % COL_CAT.length], n: a.length, arr: a }; });
  const an = anova(gItems.map(i => i.arr));
  const especies = [...new Set(C.trees.map(r => r.t.especie).filter(Boolean))];
  return `
  <section class="blk">
    <h2>Diversidad genética por zona</h2>
    <p class="lead">He, Ho y alelos por locus vienen del análisis de laboratorio de la población y se registran en la ficha de la zona. El número de grupos y la diversidad H′ se calculan con el grupo genético asignado a cada árbol.</p>
    <div class="tbl-wrap"><table><thead><tr><th>Zona</th><th class="n">Muestras de ADN</th><th class="n">Grupos genéticos</th><th class="n">Diversidad de grupos (H′)</th><th class="n">He</th><th class="n">Ho</th><th class="n">Endogamia (Fis)</th><th class="n">Alelos por locus</th><th>Marcador</th></tr></thead><tbody>${filas}</tbody></table></div>
    <p class="note">He es la heterocigosidad esperada y Ho la observada. Si Ho es bastante menor que He, el Fis sube y puede indicar cruzamiento entre parientes, típico de poblaciones pequeñas o fragmentadas.</p>
  </section>
  <section class="blk">
    <h2>Grupos genéticos en cada zona</h2>
    <p class="lead">Proporción de árboles de cada grupo genético (por ejemplo, grupos de un análisis de agrupamiento o haplotipos). Zonas con composiciones distintas pueden ser poblaciones diferenciadas.</p>
    ${grupos.length ? stackHTML(cnt(t => t.gen && t.gen.grupo), grupos) : '<p class="muted">Aún no hay grupos genéticos asignados. Se registran en la ficha de cada árbol, en la sección Genética.</p>'}
  </section>
  <section class="blk">
    <h2>Especie o morfotipo</h2>
    <p class="lead">En la costa norte conviven Neltuma pallida, Neltuma limensis y sus híbridos; la identificación firme requiere morfología detallada o marcadores genéticos.</p>
    ${especies.length ? stackHTML(cnt(t => t.especie), especies) : '<p class="muted">Sin especies registradas.</p>'}
  </section>
  <section class="blk">
    <h2>¿Crecen distinto los grupos genéticos?</h2>
    <p class="lead">${anovaTxt(an, 'Sí: el crecimiento difiere entre grupos genéticos. Revisa si se debe a la genética o a que cada grupo domina en zonas con condiciones distintas', 'No se detecta diferencia de crecimiento entre grupos genéticos') || 'Hacen falta al menos dos grupos con árboles medidos.'}</p>
    ${grupos.length ? barsHTML(gItems, V.unit, V.d) : ''}
  </section>`;
}

/* ---------- Datos, sincronización y cuenta ---------- */
function textoEstado(st) {
  if (st.modo === 'local') return { cls: 'local', txt: 'Modo local' };
  if (st.estado === 'sincronizando') return { cls: 'run', txt: 'Sincronizando…' };
  if (st.estado === 'sin-sesion') return { cls: 'err', txt: 'Sesión vencida' };
  if (!st.online || st.estado === 'offline') return { cls: st.pendientes ? 'pend' : '', txt: st.pendientes ? `Sin conexión: ${plural(st.pendientes, 'cambio', 'cambios')} por subir` : 'Sin conexión' };
  if (st.errores.length) return { cls: 'err', txt: `${plural(st.errores.length, 'cambio', 'cambios')} con error` };
  if (st.pendientes) return { cls: 'pend', txt: `${plural(st.pendientes, 'cambio', 'cambios')} por subir` };
  if (st.estado === 'error') return { cls: 'err', txt: 'Error al sincronizar' };
  return { cls: 'ok', txt: 'Sincronizado' };
}
function viewDatos() {
  const st = Almacen.estado(); const ed = puedeEditar(); const nube = st.modo === 'nube';
  const ej = [...S.zonas.values()].some(z => z.ejemplo) || [...S.arboles.values()].some(a => a.ejemplo);
  const nz = new Map(Almacen.todos('zonas').map(z => [z.id, z.nombre]));
  const descErr = p => { const f = Almacen.obtener(p.tabla, p.id) || {}; if (p.tabla === 'zonas') return 'Zona ' + (f.nombre || ''); if (p.tabla === 'arboles') return 'Árbol ' + (f.codigo || '') + (nz.get(f.zona_id) ? ' en ' + nz.get(f.zona_id) : ''); const a = Almacen.obtener('arboles', f.arbol_id); return 'Medición del ' + (f.fecha || '') + (a ? ' del árbol ' + a.codigo : ''); };
  let sync;
  if (!nube) {
    sync = `<section class="blk"><h2>Modo local</h2><p class="lead">Los datos se guardan solo en este dispositivo. Para trabajar en equipo y tener respaldo en la nube, conecta la app a Supabase completando el archivo config.js (ver la guía de instalación). Exporta un respaldo con frecuencia.</p><p class="muted">${plural(S.zonas.size, 'zona', 'zonas')}, ${plural(S.arboles.size, 'árbol', 'árboles')} y ${plural(Almacen.todos('mediciones').length, 'medición', 'mediciones')} en este dispositivo.</p></section>`;
  } else {
    const e = textoEstado(st);
    sync = `<section class="blk"><h2>Sincronización</h2>
      <p class="lead">Estado: ${esc(e.txt)}. ${st.ultimaSync ? 'Última sincronización: ' + esc(new Date(st.ultimaSync).toLocaleString('es-PE')) + '.' : 'Aún no se ha sincronizado en este dispositivo.'} ${st.pendientes ? `Hay ${plural(st.pendientes, 'cambio guardado', 'cambios guardados')} en este dispositivo que falta subir.` : ''}</p>
      ${st.errorSync && st.estado === 'error' ? `<p class="note">Último error: ${esc(st.errorSync)}</p>` : ''}
      <div class="row"><button class="btn" data-act="sincronizar"${st.estado === 'sincronizando' ? ' disabled' : ''}>Sincronizar ahora</button>${st.errores.length ? '<button class="btn sec" data-act="reintentar">Reintentar los que fallaron</button>' : ''}</div>
      ${st.errores.length ? `<h3 style="margin:22px 0 8px">Cambios que no se pudieron subir</h3><div class="errs">${st.errores.map(p => `<div class="err-i"><strong>${esc(descErr(p))}</strong><p>${esc(p.error)}</p><button class="btn warn" data-act="descartar" data-k="${esc(p.k)}">Descartar mi cambio</button></div>`).join('')}</div><p class="note">Corrige el registro (por ejemplo, cambia el código repetido) y vuelve a sincronizar, o descarta tu cambio para quedarte con la versión del servidor. Si descartas un árbol repetido, las mediciones que hiciste en este dispositivo pasan al árbol que ya está en la nube.</p>` : ''}
    </section>
    <section class="blk"><h2>Tu cuenta</h2>
      <p class="lead">${esc(Almacen.nombre)} (${esc(Almacen.usuario ? Almacen.usuario.email : '')}), rol ${esc(rolTexto(Almacen.rol))}. ${Almacen.rol === 'lector' ? 'Puedes consultar los datos; para registrar mediciones pide el rol de editor a un administrador.' : ''}</p>
      <div class="row"><button class="btn sec" data-act="salir">Cerrar sesión</button></div>
    </section>
    ${Almacen.esAdmin() ? `<section class="blk"><h2>Usuarios y permisos</h2><p class="lead">Las cuentas nuevas no ven ningún dato hasta que les asignas un rol: lector para consultar, editor para registrar datos y administrador para gestionar el equipo. Para quitarle el acceso a alguien, ponlo de nuevo como «Sin acceso».</p><div id="usuarios">${usuariosHTML()}</div></section>` : ''}`;
  }
  const instalar = S.instalar ? `<section class="blk"><h2>Instalar en este dispositivo</h2><p class="lead">Instala la app para abrirla desde la pantalla de inicio y usarla sin conexión en el campo.</p><button class="btn sec" data-act="instalar">Instalar Algarrobal</button></section>` : '';
  return `${sync}${instalar}
  ${ed ? `<section class="blk">
    <h2>Importar mediciones desde una hoja de cálculo</h2>
    <p class="lead">Sube un archivo CSV con una fila por medición. Columnas mínimas: zona, codigo, fecha y dap_cm. También reconoce altura_m, copa_m, sanidad, afe, spad, psi_mpa, vainas_kg, especie, forma, espinas, foliolo_mm, pinnas, muestra_adn, grupo_genetico y haplotipo. Las zonas y árboles que no existan se crean; una medición con la misma fecha reemplaza a la anterior.</p>
    <div class="row"><label class="btn">Elegir archivo CSV<input type="file" id="fCSV" accept=".csv,.txt,text/csv" class="hidden"></label><button class="btn sec" data-act="plantilla">Descargar plantilla</button></div>
    <p id="impMsg" class="muted" role="status">${esc(S.impMsg || '')}</p>
  </section>` : ''}
  <section class="blk">
    <h2>Exportar</h2>
    <p class="lead">Las mediciones salen en el mismo formato que la plantilla, así puedes editarlas en Excel y volver a importarlas. El respaldo completo guarda zonas, árboles y mediciones.</p>
    <div class="row"><button class="btn sec" data-act="exp-med">Mediciones (CSV)</button><button class="btn sec" data-act="exp-zonas">Resumen por zona (CSV)</button><button class="btn sec" data-act="exp-json">Respaldo completo (JSON)</button>${ed ? '<label class="btn sec">Restaurar respaldo<input type="file" id="fJSON" accept=".json,application/json" class="hidden"></label>' : ''}</div>
    ${ed ? '<p class="note">Restaurar también acepta el respaldo JSON de la primera versión de Algarrobal, así puedes traer esos datos a la base de datos.</p>' : ''}
  </section>
  ${ed ? `<section class="blk">
    <h2>Datos de ejemplo</h2>
    <p class="lead">Cuatro zonas ficticias con unos cien árboles medidos en 2022, 2024 y 2026, para ver cómo funciona cada sección.${nube ? ' Ojo: se guardan en la base de datos compartida y las verá todo el equipo hasta que las borres.' : ''}</p>
    <div class="row">${ej ? '<button class="btn warn" data-act="ejemplo-borrar">Borrar datos de ejemplo</button>' : '<button class="btn sec" data-act="ejemplo-cargar">Cargar datos de ejemplo</button>'}</div>
  </section>` : ''}`;
}
function usuariosHTML() {
  if (!navigator.onLine) return '<p class="muted">Necesitas conexión para ver y cambiar los usuarios.</p>';
  if (S.usuarios == null) { if (!S.cargandoUsuarios) cargarUsuarios(); return '<p class="muted">Cargando usuarios…</p>'; }
  if (S.usuarios.error) return `<p class="muted">${esc(S.usuarios.error)}</p>`;
  const yo = Almacen.usuario && Almacen.usuario.id;
  // Las cuentas que esperan aprobación van primero, las más recientes arriba
  const lista = [...S.usuarios.filter(u => u.rol === 'pendiente').reverse(), ...S.usuarios.filter(u => u.rol !== 'pendiente')];
  const n = lista.filter(u => u.rol === 'pendiente').length;
  const aviso = n ? `<p class="note" style="margin:0 0 14px">${n === 1 ? 'Una cuenta espera' : n + ' cuentas esperan'} tu aprobación. Elige su rol para darle acceso; si no conoces a esa persona, déjala sin acceso.</p>` : '';
  return `${aviso}<div class="tbl-wrap"><table><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th></tr></thead><tbody>${lista.map(u => `<tr><td>${esc(u.nombre || '—')}${u.id === yo ? ' <small class="muted">(tú)</small>' : ''}${u.rol === 'pendiente' ? ' <span class="estado-p pend">Nueva</span>' : ''}</td><td>${esc(u.email || '')}</td><td><select class="inline" data-rol="${esc(u.id)}" aria-label="Rol de ${esc(u.nombre || u.email)}">${Object.keys(ROLES).map(r => `<option value="${r}"${u.rol === r ? ' selected' : ''}>${ROLES[r]}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>`;
}
async function cargarUsuarios() {
  S.cargandoUsuarios = true;
  try { S.usuarios = await Almacen.usuarios(); } catch (e) { S.usuarios = { error: e.message }; }
  S.cargandoUsuarios = false;
  const el = $('#usuarios'); if (el) el.innerHTML = usuariosHTML();
}

/* ---------- Inicio de sesión ---------- */
function discoLogin() {
  // Corte de tronco: el mismo motivo del Panorama, a tamaño grande
  const r = rng(4021); const anillos = 13;
  const ph1 = r() * 6.283, ph2 = r() * 6.283;
  const ring = k => { const rr = 86 * k; let d = ''; for (let i = 0; i <= 64; i++) { const th = i / 64 * 2 * Math.PI; const rad = rr * (1 + 0.022 * Math.sin(3 * th + ph1) + 0.014 * Math.sin(5 * th + ph2)); d += (i ? 'L' : 'M') + (100 + rad * Math.cos(th)).toFixed(1) + ' ' + (100 + 4 * (1 - k) + rad * Math.sin(th)).toFixed(1); } return d + 'Z'; };
  let o = '<svg class="disco" viewBox="0 0 200 200" aria-hidden="true">';
  o += `<path d="${ring(1.08)}" fill="var(--bark)"/><path d="${ring(1)}" fill="var(--wood)"/>`;
  for (let i = 1; i < anillos; i++) o += `<path class="an" style="--i:${i}" d="${ring(i / anillos)}" fill="none" stroke="var(--ring)" stroke-width="1.3" stroke-opacity=".9"/>`;
  return o + '<circle cx="100" cy="104" r="2.6" fill="var(--bark)"/></svg>';
}
function campoClave(id, label, auto) {
  return `<label class="f clave">${label}<span class="cv"><input id="${id}" type="password" autocomplete="${auto}"><button type="button" class="ojo" data-act="ver-clave" data-t="${id}" aria-label="Mostrar la contraseña" aria-pressed="false">Ver</button></span></label>`;
}
function marcoLogin(titulo, intro, cuerpo, pie, msg, tipo, vista) {
  const aviso = msg || Almacen.avisoEnlace || (navigator.onLine ? '' : 'Necesitas conexión a internet para entrar por primera vez.');
  const cls = tipo || (Almacen.avisoEnlace || !navigator.onLine ? 'err' : '');
  return `<div class="auth"${vista ? ` data-v="${vista}"` : ''}>
    <aside class="auth-art">
      ${discoLogin()}
      <div class="auth-art-t">
        <h2>Cada anillo, un año de bosque seco</h2>
        <p>Registra zonas, árboles y mediciones en campo, aunque no haya señal, y compara cómo crece el algarrobo en cada lugar.</p>
      </div>
    </aside>
    <section class="auth-form">
      <div class="auth-in">
        <h1>${esc(titulo)}</h1>
        <p class="auth-sub">${intro}</p>
        <div class="grid" id="frmLogin">${cuerpo}</div>
        <p class="msg ${cls}" id="lMsg" role="status">${esc(aviso)}</p>
        ${pie}
      </div>
    </section>
  </div>`;
}
function viewLogin(msg, tipo) {
  if (Almacen.recuperando) return viewClaveNueva(msg, tipo);
  if (S.loginModo === 'recuperar') {
    return marcoLogin('Recuperar contraseña',
      'Escribe tu correo y te enviamos un enlace para crear una contraseña nueva.',
      '<label class="f">Correo<input id="lEmail" type="email" autocomplete="email" inputmode="email"></label>',
      `<div class="auth-acc"><button class="btn grande" data-act="recuperar">Enviar enlace</button><button class="enlace" data-act="login-modo" data-m="entrar">Volver a iniciar sesión</button></div>`,
      msg, tipo);
  }
  const reg = S.loginModo === 'registro';
  const cuerpo = (reg ? '<label class="f">Nombre<input id="lNombre" autocomplete="name" placeholder="Como te verá el equipo"></label>' : '')
    + '<label class="f">Correo<input id="lEmail" type="email" autocomplete="email" inputmode="email"></label>'
    + campoClave('lClave', 'Contraseña', reg ? 'new-password' : 'current-password')
    + (reg ? '<p class="pista">Mínimo 6 caracteres.</p>' : '');
  const pie = `<div class="auth-acc">
      <button class="btn grande" data-act="${reg ? 'registrar' : 'entrar'}">${reg ? 'Crear cuenta' : 'Entrar'}</button>
      ${reg ? '' : '<button class="enlace" data-act="login-modo" data-m="recuperar">Olvidé mi contraseña</button>'}
    </div>
    <p class="auth-alt">${reg ? '¿Ya tienes cuenta?' : '¿Primera vez aquí?'} <button class="enlace" data-act="login-modo" data-m="${reg ? 'entrar' : 'registro'}">${reg ? 'Inicia sesión' : 'Crea una cuenta'}</button></p>`;
  return marcoLogin(reg ? 'Crear cuenta' : 'Entrar a Algarrobal',
    reg ? 'Quien crea la primera cuenta queda como administrador. Las siguientes esperan a que un administrador las apruebe antes de ver los datos.'
        : 'Entra con tu cuenta del equipo. Después podrás trabajar sin conexión en el campo.',
    cuerpo, pie, msg, tipo);
}
function viewClaveNueva(msg, tipo) {
  return marcoLogin('Crea tu contraseña nueva', 'Escríbela dos veces para confirmarla. Después entrarás directo a la app.',
    campoClave('lClave', 'Contraseña nueva', 'new-password') + campoClave('lClave2', 'Repite la contraseña', 'new-password') + '<p class="pista">Mínimo 6 caracteres.</p>',
    `<div class="auth-acc"><button class="btn grande" data-act="guardar-clave">Guardar y entrar</button><button class="enlace" data-act="cancelar-recuperacion">Cancelar</button></div>`,
    msg, tipo);
}
function viewPendiente() {
  const st = Almacen.estado(); const ocupada = st.estado === 'sincronizando';
  const salir = '<button class="enlace" data-act="salir">Cerrar sesión</button>';
  let msg = S.msgEspera || '', tipo = S.msgEspera ? 'ok' : '';
  if (st.estado === 'sin-sesion') { msg = 'Tu sesión venció. Entra de nuevo para comprobar si ya te aprobaron.'; tipo = 'err'; }
  else if (!navigator.onLine || st.estado === 'offline') { msg = 'Sin conexión. Cuando vuelva el internet podrás comprobar si ya te aprobaron.'; tipo = 'err'; }
  else if (st.estado === 'error' && st.errorSync) { msg = 'No se pudo consultar tu cuenta: ' + st.errorSync; tipo = 'err'; }
  const boton = st.estado === 'sin-sesion'
    ? '<button class="btn grande" data-act="relogin">Iniciar sesión</button>'
    : `<button class="btn grande" data-act="comprobar-cuenta"${ocupada ? ' disabled' : ''}>${ocupada ? 'Comprobando…' : 'Comprobar de nuevo'}</button>`;
  if (!Almacen.perfilCargado) {
    return marcoLogin('Revisando tu cuenta…', 'Estamos consultando qué permisos tiene tu cuenta.', '', `<div class="auth-acc">${boton}${salir}</div>`, msg, tipo, 'espera');
  }
  const email = Almacen.usuario ? Almacen.usuario.email : '';
  return marcoLogin('Tu cuenta espera aprobación',
    `Ya creaste tu cuenta${email ? ` (${esc(email)})` : ''}. Un administrador del equipo tiene que aprobarla antes de que puedas ver y registrar datos. Avísale que ya te registraste.`,
    '<p class="pista">Esta pantalla se actualiza sola cada pocos minutos mientras la tengas abierta.</p>',
    `<div class="auth-acc">${boton}${salir}</div>`, msg, tipo, 'espera');
}
function msgLogin(t, tipo) { const m = $('#lMsg'); if (m) { m.textContent = t; m.className = 'msg ' + (tipo || ''); } }
function ocupado(on, texto) {
  const b = $('.auth-acc .btn'); if (!b) return;
  if (on) { b.dataset.txt = b.textContent; b.textContent = texto; b.disabled = true; b.classList.add('cargando'); }
  else { if (b.dataset.txt) b.textContent = b.dataset.txt; b.disabled = false; b.classList.remove('cargando'); }
}
async function accionLogin(tipo) {
  const vget = id => { const e = $('#' + id); return e ? e.value.trim() : ''; };
  const email = vget('lEmail'), clave = ($('#lClave') || {}).value || '', nombre = vget('lNombre');
  if (tipo === 'recuperar') {
    if (!email) { msgLogin('Escribe el correo de tu cuenta.', 'err'); return; }
    ocupado(true, 'Enviando…'); msgLogin('');
    try { await Almacen.enviarRecuperacion(email); S.loginModo = 'entrar'; S.loginVista = 'entrar'; $('#main').innerHTML = viewLogin(); msgLogin('Si ese correo tiene cuenta, te llegará un enlace en unos minutos. Revisa también la carpeta de spam.', 'ok'); }
    catch (e) { ocupado(false); msgLogin(e.message, 'err'); }
    return;
  }
  if (tipo === 'guardar-clave') {
    const c2 = ($('#lClave2') || {}).value || '';
    if (clave.length < 6) { msgLogin('La contraseña debe tener al menos 6 caracteres.', 'err'); return; }
    if (clave !== c2) { msgLogin('Las dos contraseñas no coinciden.', 'err'); return; }
    ocupado(true, 'Guardando…'); msgLogin('');
    try { await Almacen.cambiarClave(clave); S.usuarios = null; render(); toast('Contraseña actualizada.'); }
    catch (e) { ocupado(false); msgLogin(e.message, 'err'); }
    return;
  }
  if (!email || !clave) { msgLogin('Escribe tu correo y tu contraseña.', 'err'); return; }
  if (tipo === 'registrar' && clave.length < 6) { msgLogin('La contraseña debe tener al menos 6 caracteres.', 'err'); return; }
  ocupado(true, tipo === 'registrar' ? 'Creando cuenta…' : 'Entrando…'); msgLogin('');
  try {
    if (tipo === 'registrar') {
      const r = await Almacen.registrarse(nombre, email, clave);
      if (r.confirmar) { S.loginModo = 'entrar'; S.loginVista = 'entrar'; $('#main').innerHTML = viewLogin(); msgLogin('Te enviamos un correo para confirmar la cuenta. Confírmala y luego inicia sesión. Si el equipo ya tiene administrador, también deberá aprobarla.', 'ok'); return; }
    } else await Almacen.entrar(email, clave);
    cerrarDlg(); S.usuarios = null; render();
  } catch (e) { ocupado(false); msgLogin(e.message, 'err'); }
}

/* ================= Formularios ================= */
function fld(name, label, val, o = {}) {
  const dis = o.ro ? ' disabled' : '';
  let input;
  if (o.opts) input = `<select name="${name}"${dis}><option value="">—</option>${o.opts.map(([v, l]) => `<option value="${esc(v)}"${val != null && String(val) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  else if (o.type === 'textarea') input = `<textarea name="${name}" rows="3"${dis}>${esc(val ?? '')}</textarea>`;
  else input = `<input name="${name}" ${o.num ? 'inputmode="decimal"' : `type="${o.type || 'text'}"`} value="${esc(val ?? '')}"${dis}>`;
  return `<label class="f${o.full ? ' full' : ''}"><span>${esc(label)}${o.unit ? ` <span class="u">(${esc(o.unit)})</span>` : ''}</span>${input}${o.hint ? `<small>${esc(o.hint)}</small>` : ''}</label>`;
}
function readForm(root) { const o = {}; root.querySelectorAll('[name]').forEach(el => { if (el.type === 'radio' && !el.checked) return; const v = String(el.value).trim(); o[el.name] = v === '' ? null : v; }); return o; }
const rango = (v, lo, hi, loInc = true, hiInc = true) => { const n = num(v); if (n == null) return true; return (loInc ? n >= lo : n > lo) && (hiInc ? n <= hi : n < hi); };
function revisarNumeros(o, campos) {
  for (const [k, etiqueta] of campos) if (noEsNumero(o[k])) return `«${String(o[k]).trim()}» no es un número válido en ${etiqueta}.`;
  return null;
}
function fechaValida(f) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(f || '')); if (!m) return false;
  const y = +m[1], mo = +m[2], d = +m[3]; const dt = new Date(Date.UTC(y, mo - 1, d));
  return y >= 1900 && dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}
function limiteFecha() { const d = new Date(Date.now() + 864e5); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function validarZona(z) {
  const t = revisarNumeros(z, [['lat', 'Latitud'], ['lon', 'Longitud'], ['altitud_m', 'Altitud'], ['area_ha', 'Área muestreada'], ['precipitacion_mm', 'Precipitación anual'], ['napa_m', 'Profundidad de la napa freática'], ['gen_he', 'He'], ['gen_ho', 'Ho'], ['gen_alelos', 'Alelos por locus']]); if (t) return t;
  if (!rango(z.lat, -90, 90) || !rango(z.lon, -180, 180)) return 'La latitud o longitud no es válida.';
  if (!rango(z.area_ha, 0, 1e9, false)) return 'El área muestreada debe ser mayor que cero.';
  if (!rango(z.precipitacion_mm, 0, 1e5) || !rango(z.napa_m, 0, 1e4)) return 'La precipitación y la napa no pueden ser negativas.';
  if (!rango(z.gen_he, 0, 1) || !rango(z.gen_ho, 0, 1)) return 'He y Ho deben estar entre 0 y 1.';
  if (!rango(z.gen_alelos, 0, 1e4)) return 'Los alelos por locus no pueden ser negativos.';
  return null;
}
function validarArbol(a) {
  const t = revisarNumeros(a, [['lat', 'Latitud'], ['lon', 'Longitud'], ['foliolo_mm', 'Largo de foliolo'], ['pinnas', 'Pares de pinnas'], ['edad_estimada', 'Edad estimada']]); if (t) return t;
  if (!rango(a.lat, -90, 90) || !rango(a.lon, -180, 180)) return 'La latitud o longitud del árbol no es válida.';
  if (!rango(a.foliolo_mm, 0, 1e3, false) || !rango(a.pinnas, 0, 100, false)) return 'El foliolo y las pinnas deben ser mayores que cero.';
  if (!rango(a.edad_estimada, 0, 5000, false)) return 'La edad estimada debe ser mayor que cero.';
  return null;
}
function validarMed(m) {
  const t = revisarNumeros(m, [['dap_cm', 'DAP'], ['altura_m', 'Altura'], ['copa_m', 'Copa'], ['spad', 'SPAD'], ['psi_mpa', 'Potencial hídrico'], ['afe_cm2_g', 'Área foliar específica'], ['vainas_kg', 'Vainas']]); if (t) return t;
  const p = num(m.psi_mpa); if (ok(p) && p > 0) m.psi_mpa = -p; // el potencial hídrico siempre es negativo
  if (!rango(m.dap_cm, 0, 500, false, false)) return 'El DAP debe estar entre 0 y 500 cm.';
  if (!rango(m.altura_m, 0, 60, true, false)) return 'La altura debe estar entre 0 y 60 m.';
  if (!rango(m.copa_m, 0, 80, true, false)) return 'La copa debe estar entre 0 y 80 m.';
  if (!rango(m.afe_cm2_g, 0, 1e4, false) || !rango(m.spad, 0, 1e3) || !rango(m.vainas_kg, 0, 1e5)) return 'Revisa los valores de fisiología: no pueden ser negativos.';
  if (m.fecha != null && m.fecha !== '') {
    if (!fechaValida(m.fecha)) return 'La fecha no es válida.';
    if (m.fecha > limiteFecha()) return 'La fecha no puede ser posterior a hoy.';
  }
  return null;
}
const dlg = () => $('#dlg');
function abrirDlg(html) { const d = dlg(); d.innerHTML = html; if (!d.open) d.showModal(); const f = d.querySelector('input:not([disabled]),select:not([disabled])'); if (f) f.focus(); }
function cerrarDlg() { const d = dlg(); if (d.open) d.close(); }
function pieDlg(ro, tipo, existe) { return `<div class="dlg-f">${ro ? '<button class="btn sec" data-act="dlg-cerrar">Cerrar</button>' : `${existe ? `<button class="btn warn" data-act="borrar-${tipo}">Eliminar ${tipo === 'zona' ? 'zona' : 'árbol'}</button><span class="sp"></span>` : ''}<button class="btn sec" data-act="dlg-cerrar">Cancelar</button><button class="btn" data-act="guardar-${tipo}">Guardar ${tipo === 'zona' ? 'zona' : 'árbol'}</button>`}</div>`; }
function dlgZona(id) {
  const z = id ? Almacen.obtener('zonas', id) : {}; if (id && !z) return; const ro = !puedeEditar(); S.editId = id || null;
  abrirDlg(`<div class="dlg-h"><h2>${id ? esc(z.nombre || 'Zona') : 'Nueva zona'}</h2><button class="x" data-act="dlg-cerrar" aria-label="Cerrar">×</button></div>
  <div class="dlg-b" id="frm">
    <fieldset><legend>Identificación</legend><div class="grid">
      ${fld('nombre', 'Nombre de la zona', z.nombre, { ro, full: true })}
      ${fld('region', 'Ubicación', z.region, { ro, hint: 'Departamento, distrito o caserío' })}
      ${fld('tipo', 'Tipo de bosque', z.tipo, { ro, opts: TIPOS.map(t => [t, t]) })}
      ${fld('lat', 'Latitud', z.lat, { ro, num: true, hint: 'Decimal, por ejemplo -5.19' })}
      ${fld('lon', 'Longitud', z.lon, { ro, num: true, hint: 'Decimal, por ejemplo -80.63' })}
      ${fld('altitud_m', 'Altitud', z.altitud_m, { ro, num: true, unit: 'm s. n. m.' })}
      ${fld('area_ha', 'Área muestreada', z.area_ha, { ro, num: true, unit: 'ha', hint: 'Superficie donde registraste todos los árboles; permite calcular densidad.' })}
    </div></fieldset>
    <fieldset><legend>Condiciones que influyen en el crecimiento</legend><div class="grid">
      ${fld('precipitacion_mm', 'Precipitación anual', z.precipitacion_mm, { ro, num: true, unit: 'mm' })}
      ${fld('napa_m', 'Profundidad de la napa freática', z.napa_m, { ro, num: true, unit: 'm', hint: 'El algarrobo alcanza el agua subterránea con raíces muy profundas.' })}
      ${fld('suelo', 'Tipo de suelo', z.suelo, { ro, opts: SUELOS.map(s => [s[0], s[1]]) })}
      ${fld('salinidad', 'Salinidad del suelo', z.salinidad, { ro, opts: SALIN.map((l, i) => [i, l]) })}
      ${fld('pastoreo', 'Presión de pastoreo', z.pastoreo, { ro, opts: NIVEL4.map((l, i) => [i, l]), hint: 'Cabras y ganado comen plántulas y rebrotes.' })}
      ${fld('plagas', 'Incidencia de plagas', z.plagas, { ro, opts: NIVEL4.map((l, i) => [i, l]), hint: 'Incluye el daño de la mosca del algarrobo y otras plagas.' })}
    </div></fieldset>
    <fieldset><legend>Genética de la población</legend><div class="grid">
      ${fld('gen_he', 'Heterocigosidad esperada (He)', z.gen_he, { ro, num: true, hint: 'Valor entre 0 y 1' })}
      ${fld('gen_ho', 'Heterocigosidad observada (Ho)', z.gen_ho, { ro, num: true, hint: 'Valor entre 0 y 1' })}
      ${fld('gen_alelos', 'Alelos por locus', z.gen_alelos, { ro, num: true })}
      ${fld('gen_marcador', 'Marcador usado', z.gen_marcador, { ro, hint: 'Por ejemplo microsatélites (SSR) o SNP' })}
    </div></fieldset>
    <div class="grid">${fld('notas', 'Notas', z.notas, { ro, type: 'textarea', full: true })}</div>
  </div>${pieDlg(ro, 'zona', !!id)}`);
}
const MED_CAMPOS = ['fecha', 'dap_cm', 'altura_m', 'copa_m', 'sanidad', 'spad', 'psi_mpa', 'afe_cm2_g', 'vainas_kg', 'notas'];
const firmaMed = m => JSON.stringify(MED_CAMPOS.map(k => k === 'fecha' || k === 'notas' ? (m[k] || null) : num(m[k])));
function dlgArbol(id) {
  const zonas = S.C.zonas; if (!zonas.length) { toast('Primero crea una zona.'); return; }
  const a = id ? Almacen.obtener('arboles', id) : { zona_id: S.filtroZona || zonas[0].id, especie: 'Neltuma pallida' }; if (id && !a) return;
  const ro = !puedeEditar(); S.editId = id || null;
  const ms = id ? medicionesDe(id) : [];
  S.editMed = ms.map(m => ({ ...m })); S.editMedOrig = new Map(ms.map(m => [m.id, firmaMed(m)]));
  const calc = id ? treeCalc(S.arboles.get(id) || {}) : null;
  abrirDlg(`<div class="dlg-h"><h2>${id ? 'Árbol ' + esc(a.codigo || '') : 'Nuevo árbol'}</h2><button class="x" data-act="dlg-cerrar" aria-label="Cerrar">×</button></div>
  <div class="dlg-b" id="frm">
    ${calc && ok(calc.ica) ? `<p class="muted" style="margin-top:0">Crecimiento: ${fmt(calc.ica, 2)} cm/año en DAP, ${fmt(calc.bai, 1)} cm²/año en área basal${calc.metodo === 'edad' ? ' (estimado con la edad)' : ''}.</p>` : ''}
    <fieldset><legend>Identificación</legend><div class="grid">
      ${fld('codigo', 'Código del árbol', a.codigo, { ro, hint: 'Por ejemplo la placa o el número de campo' })}
      ${fld('zona_id', 'Zona', a.zona_id, { ro, opts: zonas.map(z => [z.id, z.nombre]) })}
      ${fld('especie', 'Especie', a.especie, { ro, opts: ESPECIES.map(e => [e, e]) })}
      ${fld('forma', 'Forma de crecimiento', a.forma, { ro, opts: FORMAS.map(e => [e, e]) })}
      ${fld('espinas', 'Espinas', a.espinas, { ro, opts: ESPINAS.map(e => [e, e]) })}
      ${fld('edad_estimada', 'Edad estimada', a.edad_estimada, { ro, num: true, unit: 'años', hint: 'Opcional; sirve si solo hay una medición.' })}
      ${fld('lat', 'Latitud', a.lat, { ro, num: true })}
      ${fld('lon', 'Longitud', a.lon, { ro, num: true })}
    </div></fieldset>
    <fieldset><legend>Mediciones</legend>
      <div id="medBox">${medRows(ro)}</div>
      ${ro ? '' : '<div class="row" style="margin-top:10px"><button class="btn sec" data-act="med-add">Añadir medición</button></div>'}
      <p class="muted" style="margin:8px 0 0;font-size:.88rem">DAP: diámetro del tronco a 1.30 m del suelo. En árboles con varios fustes, registra el diámetro equivalente. El potencial hídrico se guarda como valor negativo.</p>
    </fieldset>
    <fieldset><legend>Hoja</legend><div class="grid">
      ${fld('foliolo_mm', 'Largo de foliolo', a.foliolo_mm, { ro, num: true, unit: 'mm' })}
      ${fld('pinnas', 'Pares de pinnas por hoja', a.pinnas, { ro, num: true })}
    </div></fieldset>
    <fieldset><legend>Genética</legend><div class="grid">
      ${fld('muestra_adn', 'Código de muestra de ADN', a.muestra_adn, { ro })}
      ${fld('grupo_genetico', 'Grupo genético', a.grupo_genetico, { ro, hint: 'Resultado del laboratorio, por ejemplo G1' })}
      ${fld('haplotipo', 'Haplotipo', a.haplotipo, { ro })}
    </div></fieldset>
    <div class="grid">${fld('notas', 'Notas', a.notas, { ro, type: 'textarea', full: true })}</div>
  </div>${pieDlg(ro, 'arbol', !!id)}`);
}
function medRows(ro) {
  if (!S.editMed.length) return '<p class="muted" style="margin:0">Sin mediciones todavía. Añade la primera con fecha, DAP, altura y diámetro de copa.</p>';
  const dis = ro ? ' disabled' : '';
  const inp = (i, k, v, lab) => `<label class="f">${lab}<input inputmode="decimal" data-mi="${i}" data-mk="${k}" value="${esc(v ?? '')}"${dis}></label>`;
  return `<div class="meds">${S.editMed.map((m, i) => `<div class="med-c">
    <div class="med-top"><label class="f">Fecha<input type="date" data-mi="${i}" data-mk="fecha" value="${esc(m.fecha || '')}"${dis}></label>${ro ? '' : `<button class="x" type="button" data-act="med-del" data-i="${i}" aria-label="Quitar la medición del ${esc(m.fecha || 'día sin fecha')}">×</button>`}</div>
    <div class="med-g">
      ${inp(i, 'dap_cm', m.dap_cm, 'DAP (cm)')}${inp(i, 'altura_m', m.altura_m, 'Altura (m)')}${inp(i, 'copa_m', m.copa_m, 'Copa (m)')}
      <label class="f">Sanidad<select data-mi="${i}" data-mk="sanidad"${dis}><option value="">—</option>${SANIDAD.map((l, j) => `<option value="${j}"${num(m.sanidad) === j ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      ${inp(i, 'spad', m.spad, 'SPAD')}${inp(i, 'psi_mpa', m.psi_mpa, 'Potencial (MPa)')}${inp(i, 'afe_cm2_g', m.afe_cm2_g, 'AFE (cm²/g)')}${inp(i, 'vainas_kg', m.vainas_kg, 'Vainas (kg)')}
    </div></div>`).join('')}</div>`;
}
function askConfirm(msg, okLabel) {
  return new Promise(res => {
    const d = $('#conf'); let done = false; const fin = v => { if (done) return; done = true; if (d.open) d.close(); res(v); };
    d.innerHTML = `<div class="dlg-b"><p style="margin:0">${esc(msg)}</p></div><div class="dlg-f"><button class="btn sec" id="cNo">Cancelar</button><button class="btn warn" id="cSi">${esc(okLabel)}</button></div>`;
    $('#cNo', d).onclick = () => fin(false); $('#cSi', d).onclick = () => fin(true); d.oncancel = () => fin(false); d.onclose = () => fin(false);
    d.showModal(); $('#cNo', d).focus();
  });
}
function dlgLogin() {
  abrirDlg(`<div class="dlg-h"><h2>Tu sesión venció</h2><button class="x" data-act="dlg-cerrar" aria-label="Cerrar">×</button></div>
  <div class="dlg-b"><p class="muted" style="margin-top:0">Tus datos siguen guardados en este dispositivo. Entra con la misma cuenta para subirlos.</p>
  <div class="grid" id="frmLogin">
    <label class="f">Correo<input id="lEmail" type="email" autocomplete="email" inputmode="email"></label>
    ${campoClave('lClave', 'Contraseña', 'current-password')}
  </div>
  <p class="msg" id="lMsg" role="status"></p>
  <div class="auth-acc"><button class="btn" data-act="entrar">Entrar</button></div></div>`);
  const e = $('#lEmail'); if (e && Almacen.usuario) e.value = Almacen.usuario.email || '';
}

/* ================= Acciones ================= */
async function guardarZona() {
  const f = readForm($('#frm')); if (!f.nombre) { toast('Escribe un nombre para la zona.'); return; }
  const err = validarZona(f); if (err) { toast(err); return; }
  if (Almacen.todos('zonas').some(z => z.id !== S.editId && normTxt(z.nombre) === normTxt(f.nombre))) { toast('Ya existe una zona con ese nombre.'); return; }
  const old = S.editId ? Almacen.obtener('zonas', S.editId) : null;
  try { await Almacen.guardar('zonas', { ...(old || {}), ...f, id: S.editId || undefined }); cerrarDlg(); toast('Zona guardada.'); } catch (e) { toast('No se pudo guardar: ' + e.message); }
}
async function borrarZona() {
  const z = Almacen.obtener('zonas', S.editId); if (!z) return;
  const arbs = Almacen.todos('arboles').filter(a => a.zona_id === z.id); const ids = new Set(arbs.map(a => a.id));
  const meds = Almacen.todos('mediciones').filter(m => ids.has(m.arbol_id));
  if (!await askConfirm(`Se eliminará la zona «${z.nombre}»${arbs.length ? `, sus ${plural(arbs.length, 'árbol', 'árboles')} y ${plural(meds.length, 'medición', 'mediciones')}` : ''}. Esta acción no se puede deshacer desde la app.`, 'Eliminar zona')) return;
  cerrarDlg();
  await Almacen.guardarVarios([...meds.map(m => ({ tabla: 'mediciones', id: m.id, borrar: true })), ...arbs.map(a => ({ tabla: 'arboles', id: a.id, borrar: true })), { tabla: 'zonas', id: z.id, borrar: true }]);
  toast('Zona eliminada.');
}
async function guardarArbol() {
  const f = readForm($('#frm'));
  if (!f.codigo) { toast('Escribe el código del árbol.'); return; }
  if (!f.zona_id) { toast('Elige la zona del árbol.'); return; }
  const err = validarArbol(f); if (err) { toast(err); return; }
  const dup = Almacen.todos('arboles').find(a => a.id !== S.editId && a.zona_id === f.zona_id && normTxt(a.codigo) === normTxt(f.codigo));
  if (dup) { toast('Ya existe un árbol con ese código en esta zona.'); return; }
  const old = S.editId ? Almacen.obtener('arboles', S.editId) : null;
  const fila = { ...(old || {}), ...f, id: S.editId || Almacen.uuid() };
  const ops = [{ tabla: 'arboles', fila }];
  const vigentes = new Set();
  const lleno = v => v != null && String(v).trim() !== '';
  const tieneValor = m => ['dap_cm', 'altura_m', 'copa_m', 'sanidad', 'spad', 'psi_mpa', 'afe_cm2_g', 'vainas_kg', 'notas'].some(k => lleno(m[k]));
  for (const m of S.editMed) {
    if (!m.id && !tieneValor(m)) continue; // medición añadida y dejada vacía
    if (!m.fecha) { toast('Falta la fecha en una de las mediciones. Escríbela o quita esa medición con ×.'); return; }
    if (!tieneValor(m)) { toast(`La medición del ${m.fecha} no tiene ningún valor. Complétala o quítala con ×.`); return; }
    const row = { ...m, arbol_id: fila.id }; const e = validarMed(row); if (e) { toast(`Medición del ${m.fecha}: ${e}`); return; }
    if (!row.id) row.id = Almacen.uuid();
    vigentes.add(row.id);
    if (S.editMedOrig.get(row.id) !== firmaMed(row)) ops.push({ tabla: 'mediciones', fila: row });
  }
  for (const idm of S.editMedOrig.keys()) if (!vigentes.has(idm)) ops.push({ tabla: 'mediciones', id: idm, borrar: true });
  try { await Almacen.guardarVarios(ops); cerrarDlg(); toast('Árbol guardado.'); } catch (e) { toast('No se pudo guardar: ' + e.message); }
}
async function borrarArbol() {
  const a = Almacen.obtener('arboles', S.editId); if (!a) return;
  const meds = medicionesDe(a.id);
  if (!await askConfirm(`Se eliminará el árbol ${a.codigo} con ${plural(meds.length, 'medición', 'mediciones')}.`, 'Eliminar árbol')) return;
  await Almacen.guardarVarios([...meds.map(m => ({ tabla: 'mediciones', id: m.id, borrar: true })), { tabla: 'arboles', id: a.id, borrar: true }]);
  cerrarDlg(); toast('Árbol eliminado.');
}
async function guardarCampo() {
  if (S.guardandoCampo) return; // evita guardar dos veces con un doble toque
  S.guardandoCampo = true;
  const b = $('[data-act="guardar-campo"]'); if (b) b.disabled = true;
  try { await guardarCampoInterno(); } finally { S.guardandoCampo = false; const b2 = $('[data-act="guardar-campo"]'); if (b2) b2.disabled = false; }
}
async function guardarCampoInterno() {
  const v = S.campo.v, zid = S.campo.zona, cod = String(v.codigo || '').trim();
  if (!cod) { toast('Escribe el código del árbol.'); $('#cCodigo')?.focus(); return; }
  if (!v.fecha) { toast('Indica la fecha de la medición.'); return; }
  const med = { fecha: v.fecha, dap_cm: v.dap, altura_m: v.alt, copa_m: v.copa, sanidad: v.san, spad: v.spad, psi_mpa: v.psi, afe_cm2_g: v.afe, vainas_kg: v.vainas, notas: v.notas };
  // Primero se revisan los valores escritos: «2O» en el DAP debe avisar que no es un número, no que falta el DAP
  const e = validarMed(med); if (e) { toast(e); return; }
  if (![med.dap_cm, med.altura_m, med.copa_m, med.spad, med.psi_mpa, med.afe_cm2_g, med.vainas_kg].some(x => ok(num(x)))) { toast('Escribe al menos el DAP u otra medida.'); return; }
  const extra = { especie: v.especie, forma: v.forma, espinas: v.espinas, foliolo_mm: v.foliolo, pinnas: v.pinnas, muestra_adn: v.muestra, grupo_genetico: v.grupo };
  for (const k of Object.keys(extra)) if (extra[k] == null || String(extra[k]).trim() === '') delete extra[k];
  const ea = validarArbol(extra); if (ea) { toast(ea); return; }
  let arbol = buscarArbol(zid, cod); const ops = []; const g = S.campo.gps;
  const previo = arbol ? ultimoDap(arbol.id) : null;
  if (arbol && medicionesDe(arbol.id).some(m => m.fecha === med.fecha)
      && !await askConfirm(`El árbol ${arbol.codigo} ya tiene una medición con fecha ${med.fecha}. ¿Quieres guardar otra del mismo día?`, 'Guardar otra')) return;
  if (!arbol) { arbol = { id: Almacen.uuid(), zona_id: zid, codigo: cod, especie: 'Neltuma pallida', ...extra, lat: g ? g.lat : null, lon: g ? g.lon : null }; ops.push({ tabla: 'arboles', fila: arbol }); }
  else { const c = { ...extra }; if (g && !ok(num(arbol.lat))) { c.lat = g.lat; c.lon = g.lon; } if (Object.keys(c).length) ops.push({ tabla: 'arboles', fila: { ...arbol, ...c } }); }
  ops.push({ tabla: 'mediciones', fila: { ...med, id: Almacen.uuid(), arbol_id: arbol.id } });
  try { await Almacen.guardarVarios(ops); } catch (x) { toast('No se pudo guardar: ' + x.message); return; }
  const nd = num(med.dap_cm);
  const aviso = previo && ok(nd) && nd < previo.dap - 1 ? ` Ojo: el DAP es menor que el anterior (${fmt(previo.dap)} cm).` : '';
  toast((Almacen.modo === 'nube' && !navigator.onLine ? `Árbol ${cod} guardado en el dispositivo; se subirá al volver la señal.` : `Medición del árbol ${cod} guardada.`) + aviso);
  S.campo.v = { fecha: v.fecha, san: '0' }; S.campo.gps = null;
  render(); const c = $('#cCodigo'); if (c) c.focus();
}
function tomarGPS() {
  const out = $('#cGps');
  if (!navigator.geolocation) { toast('Este dispositivo no permite obtener la ubicación.'); return; }
  if (out) out.textContent = 'Buscando señal GPS…';
  navigator.geolocation.getCurrentPosition(p => {
    S.campo.gps = { lat: +p.coords.latitude.toFixed(6), lon: +p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy) };
    const o = $('#cGps'); if (o) o.textContent = gpsTxt();
  }, err => {
    const o = $('#cGps'); if (o) o.textContent = err.code === 1 ? 'Permiso de ubicación denegado. Actívalo en el navegador.' : 'No se pudo obtener la ubicación. Intenta al aire libre y espera unos segundos.';
  }, { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 });
}

/* ---------- Datos de ejemplo (ficticios) ---------- */
function generarEjemplo() {
  const r = rng(20260929), G = () => gauss(r);
  const defs = [
    { nombre: 'Quebrada con napa alta (ejemplo)', letra: 'Q', tipo: 'Quebrada', precip: 190, napa: 4, alt: 140, suelo: 'franco', sal: 0, past: 1, plaga: 0, gen: [0.72, 0.68, 8.4], n: 28, ica: 1.1, est: 'j', dapMed: 20, grupos: [0.45, 0.35, 0.2], hib: 0.04 },
    { nombre: 'Llanura arenosa (ejemplo)', letra: 'L', tipo: 'Llanura', precip: 85, napa: 15, alt: 55, suelo: 'arenoso', sal: 0, past: 2, plaga: 2, gen: [0.63, 0.56, 6.9], n: 24, ica: 0.5, est: 'mixta', dapMed: 28, grupos: [0.7, 0.2, 0.1], hib: 0.08 },
    { nombre: 'Colina pedregosa (ejemplo)', letra: 'C', tipo: 'Colina', precip: 150, napa: 28, alt: 420, suelo: 'pedregoso', sal: 0, past: 1, plaga: 1, gen: [0.58, 0.52, 5.8], n: 20, ica: 0.36, est: 'mixta', dapMed: 19, grupos: [0.2, 0.2, 0.6], hib: 0.15 },
    { nombre: 'Borde agrícola con pastoreo (ejemplo)', letra: 'B', tipo: 'Llanura', precip: 100, napa: 7, alt: 75, suelo: 'franco-arenoso', sal: 2, past: 3, plaga: 3, gen: [0.6, 0.47, 6.2], n: 22, ica: 0.5, est: 'vieja', dapMed: 46, grupos: [0.8, 0.15, 0.05], hib: 0.02 },
  ];
  const fechas = ['2022-03-15', '2024-03-20', '2026-03-18'];
  const pick = ps => { const u = r(); let acc = 0; for (let i = 0; i < ps.length; i++) { acc += ps[i]; if (u < acc) return i; } return ps.length - 1; };
  const rd = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
  const ops = [];
  for (const d of defs) {
    const zid = Almacen.uuid();
    ops.push({ tabla: 'zonas', fila: { id: zid, nombre: d.nombre, region: 'Datos ficticios', tipo: d.tipo, precipitacion_mm: d.precip, napa_m: d.napa, altitud_m: d.alt, suelo: d.suelo, salinidad: d.sal, pastoreo: d.past, plagas: d.plaga, area_ha: 1, gen_he: d.gen[0], gen_ho: d.gen[1], gen_alelos: d.gen[2], gen_marcador: 'Microsatélites (SSR)', notas: 'Zona ficticia para probar la app.', ejemplo: true } });
    for (let i = 0; i < d.n; i++) {
      let dapF;
      if (d.est === 'j') dapF = 4 + (-d.dapMed * Math.log(Math.max(1e-6, r())));
      else if (d.est === 'vieja') dapF = r() < 0.06 ? 5 + r() * 8 : Math.max(16, d.dapMed + 13 * G());
      else dapF = r() < 0.28 ? 4 + r() * 10 : Math.max(8, d.dapMed + 11 * G());
      dapF = Math.min(110, dapF);
      const gi = pick(d.grupos);
      const san = r() < 0.12 + 0.14 * d.plaga ? 1 + Math.floor(r() * Math.min(3, Math.max(1, d.plaga))) : 0;
      const ica = Math.max(0.05, d.ica * (0.75 + 0.5 * r()) * (1 - 0.13 * san) * [1, 1.12, 0.9][gi] * (dapF < 10 ? 0.8 : 1));
      const hf = 1.15 - 0.012 * d.napa; const hib = r() < d.hib; const conFisio = r() < 0.75, conADN = r() < 0.6;
      const aid = Almacen.uuid(); const cod = `${d.letra}-${String(i + 1).padStart(3, '0')}`;
      ops.push({ tabla: 'arboles', fila: { id: aid, zona_id: zid, codigo: cod, especie: hib ? 'Híbrido o indeterminado' : 'Neltuma pallida', forma: dapF < 9 ? 'Arbustivo o rastrero' : (r() < 0.25 + 0.1 * d.past ? 'Multifustal' : 'Fuste único'), espinas: ESPINAS[pick(hib ? [0.2, 0.3, 0.5] : [0.35, 0.45, 0.2])], foliolo_mm: conFisio ? rd(5.4 + (hib ? 1.4 : 0) + [0, 0.4, -0.3][gi] + 0.5 * G()) : null, pinnas: conFisio ? 2 + Math.floor(r() * 3) : null, muestra_adn: conADN ? `ADN-${d.letra}${String(i + 1).padStart(3, '0')}` : null, grupo_genetico: conADN ? 'G' + (gi + 1) : null, haplotipo: conADN ? 'H' + (1 + Math.floor(r() * 4)) : null, ejemplo: true } });
      fechas.forEach((f, k) => {
        const y = yrs(f, fechas[2]); const dd = Math.max(1.5, dapF - ica * y + 0.06 * G());
        const ultima = k === fechas.length - 1 && conFisio;
        ops.push({ tabla: 'mediciones', fila: { id: Almacen.uuid(), arbol_id: aid, fecha: f, dap_cm: rd(dd), altura_m: rd(Math.min(16, Math.max(0.5, (1.3 + 2.6 * Math.log(1 + dd / 3)) * hf + 0.3 * G()))), copa_m: rd(Math.max(0.5, (0.8 + 0.17 * dd) * (1 - 0.05 * d.past) + 0.4 * G())), sanidad: san, afe_cm2_g: ultima ? rd(Math.max(20, 88 - 0.5 * d.napa - 4 * d.sal + 7 * G())) : null, spad: ultima ? rd(Math.max(5, 50 - 0.35 * d.napa - 3 * d.sal - 1.5 * san + 2.5 * G())) : null, psi_mpa: ultima ? rd(-Math.abs(1 + 0.07 * d.napa + 0.4 * d.sal + 0.18 * G()), 2) : null, vainas_kg: ultima ? rd(Math.max(0, (0.9 * dapF - 6) * (1 - 0.18 * d.past) * (1 - 0.1 * san) * (0.7 + 0.6 * r()))) : null, ejemplo: true } });
      });
    }
  }
  return ops;
}
async function cargarEjemplo() {
  const ops = generarEjemplo();
  await Almacen.guardarVarios(ops);
  S.tab = 'panorama'; renderTabs(); render();
  toast('Datos de ejemplo cargados.');
}
async function borrarEjemplo() {
  // Lo registrado dentro de una zona o árbol de ejemplo se borra con él; si no, quedaría huérfano
  const zonas = Almacen.todos('zonas').filter(z => z.ejemplo); const idsZ = new Set(zonas.map(z => z.id));
  const arbs = Almacen.todos('arboles').filter(a => a.ejemplo || idsZ.has(a.zona_id)); const idsA = new Set(arbs.map(a => a.id));
  const meds = Almacen.todos('mediciones').filter(m => m.ejemplo || idsA.has(m.arbol_id));
  const propios = arbs.filter(a => !a.ejemplo).length + meds.filter(m => !m.ejemplo).length;
  const aviso = propios
    ? `Hay ${plural(propios, 'registro tuyo', 'registros tuyos')} (árboles o mediciones) dentro de las zonas de ejemplo; también se ${propios === 1 ? 'borrará' : 'borrarán'}. El resto de tus datos no se toca.`
    : 'Tus datos reales no se tocan.';
  if (!await askConfirm(`Se borrarán todas las zonas, árboles y mediciones de ejemplo. ${aviso}`, 'Borrar ejemplo')) return;
  const ops = [...meds.map(m => ({ tabla: 'mediciones', id: m.id, borrar: true })), ...arbs.map(a => ({ tabla: 'arboles', id: a.id, borrar: true })), ...zonas.map(z => ({ tabla: 'zonas', id: z.id, borrar: true }))];
  await Almacen.guardarVarios(ops); toast('Datos de ejemplo borrados.');
}

/* ---------- CSV y respaldos ---------- */
const COLS = ['zona', 'codigo', 'especie', 'fecha', 'dap_cm', 'altura_m', 'copa_m', 'sanidad', 'afe', 'spad', 'psi_mpa', 'vainas_kg', 'lat', 'lon', 'forma', 'espinas', 'edad', 'foliolo_mm', 'pinnas', 'muestra_adn', 'grupo_genetico', 'haplotipo'];
const ALIAS = { zona: ['zona', 'area', 'sitio', 'parcela'], codigo: ['codigo', 'cod', 'arbol', 'id_arbol', 'codigo_arbol'], especie: ['especie'], fecha: ['fecha', 'date', 'ano', 'anio'], dap: ['dap_cm', 'dap', 'diametro', 'diametro_cm'], alt: ['altura_m', 'altura', 'alt'], copa: ['copa_m', 'copa', 'diametro_copa'], lat: ['lat', 'latitud'], lon: ['lon', 'long', 'longitud'], forma: ['forma'], espinas: ['espinas'], sanidad: ['sanidad', 'estado_sanitario'], edad: ['edad', 'edad_estimada'], afe: ['afe', 'sla', 'area_foliar_especifica', 'afe_cm2_g'], foliolo: ['foliolo_mm', 'foliolo', 'largo_foliolo'], pinnas: ['pinnas', 'pares_pinnas'], spad: ['spad', 'clorofila'], psi: ['psi_mpa', 'psi', 'potencial_hidrico'], vainas: ['vainas_kg', 'vainas'], muestra: ['muestra_adn', 'muestra'], grupo: ['grupo_genetico', 'grupo'], haplotipo: ['haplotipo'] };
const normH = s => String(s).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
function parseCSV(text) {
  text = text.replace(/^\uFEFF/, '');
  const first = text.split(/\r?\n/)[0] || '';
  const delim = [',', ';', '\t'].reduce((b, c) => first.split(c).length > first.split(b).length ? c : b, ',');
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true; else if (ch === delim) { row.push(f); f = ''; } else if (ch === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else if (ch !== '\r') f += ch;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(c => String(c).trim() !== ''));
}
function parseFecha(s) { const f = parseFechaTexto(s); return f && fechaValida(f) ? f : null; }
function parseFechaTexto(s) {
  s = String(s || '').trim(); if (!s) return null; let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  if ((m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/))) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  if ((m = s.match(/^(\d{4})$/))) return `${m[1]}-07-01`;
  return null;
}
function sanidadDe(v) { const n = num(v); if (ok(n)) return Math.max(0, Math.min(3, Math.round(n))); const s = normH(v); if (!s) return null; if (s.startsWith('sano')) return 0; if (s.includes('leve')) return 1; if (s.includes('moder')) return 2; if (s.includes('sever')) return 3; return null; }
async function importarCSV(text) {
  const say = t => { S.impMsg = t; const m = $('#impMsg'); if (m) m.textContent = t; }; // se guarda para que el mensaje sobreviva al redibujado
  const rows = parseCSV(text); if (rows.length < 2) { say('El archivo no tiene filas de datos.'); return; }
  const head = rows[0].map(normH); const idx = {};
  for (const [k, al] of Object.entries(ALIAS)) { const i = head.findIndex(h => al.includes(h)); if (i >= 0) idx[k] = i; }
  if (idx.zona == null || idx.codigo == null) { say('Faltan las columnas zona y codigo. Descarga la plantilla para ver el formato.'); return; }
  const zPorNombre = new Map(Almacen.todos('zonas').map(z => [normH(z.nombre), { ...z }]));
  const aPorClave = new Map(Almacen.todos('arboles').map(a => [a.zona_id + '|' + normH(a.codigo), { ...a }]));
  const medPorClave = new Map(Almacen.todos('mediciones').map(m => [m.arbol_id + '|' + m.fecha, { ...m }]));
  const zCh = new Map(), aCh = new Map(), mCh = new Map(); let omit = 0, invalidas = 0, nFila = 1; const malas = [];
  const g = (r, k) => idx[k] != null ? String(r[idx[k]] ?? '').trim() : '';
  const NUMERICAS = ['dap', 'alt', 'copa', 'afe', 'spad', 'psi', 'vainas', 'lat', 'lon', 'edad', 'foliolo', 'pinnas'];
  for (const r of rows.slice(1)) {
    nFila++;
    const mala = () => { invalidas++; malas.push(nFila); };
    const zn = g(r, 'zona'), cod = g(r, 'codigo'); if (!zn || !cod) { omit++; continue; }
    const fRaw = g(r, 'fecha'); const f = parseFecha(fRaw);
    if (fRaw && !f) { mala(); continue; }
    if (NUMERICAS.some(k => noEsNumero(g(r, k)))) { mala(); continue; }
    let z = zPorNombre.get(normH(zn)); const zNueva = !z; if (zNueva) z = { id: Almacen.uuid(), nombre: zn };
    const key = z.id + '|' + normH(cod); const base = aPorClave.get(key);
    const a = base ? { ...base } : { id: Almacen.uuid(), zona_id: z.id, codigo: cod };
    const sS = (k, dst) => { const v = g(r, k); if (v) a[dst] = v; };
    const sN = (k, dst) => { const v = num(g(r, k)); if (ok(v)) a[dst] = v; };
    sS('especie', 'especie'); sS('forma', 'forma'); sS('espinas', 'espinas'); sN('lat', 'lat'); sN('lon', 'lon'); sN('edad', 'edad_estimada'); sN('foliolo', 'foliolo_mm'); sN('pinnas', 'pinnas'); sS('muestra', 'muestra_adn'); sS('grupo', 'grupo_genetico'); sS('haplotipo', 'haplotipo');
    if (validarArbol(a)) { mala(); continue; }
    const vals = { dap_cm: num(g(r, 'dap')), altura_m: num(g(r, 'alt')), copa_m: num(g(r, 'copa')), sanidad: sanidadDe(g(r, 'sanidad')), afe_cm2_g: num(g(r, 'afe')), spad: num(g(r, 'spad')), psi_mpa: num(g(r, 'psi')), vainas_kg: num(g(r, 'vainas')) };
    let m = null;
    if (f && Object.values(vals).some(ok)) {
      m = { ...(medPorClave.get(a.id + '|' + f) || { id: Almacen.uuid(), arbol_id: a.id, fecha: f }), ...Object.fromEntries(Object.entries(vals).filter(([, v]) => ok(v))) };
      if (validarMed(m)) { mala(); continue; }
    }
    // La fila es válida: recién ahora se crean o actualizan zona, árbol y medición
    if (zNueva) { zPorNombre.set(normH(zn), z); zCh.set(z.id, z); }
    aPorClave.set(key, a); aCh.set(a.id, a);
    if (m) { medPorClave.set(a.id + '|' + f, m); mCh.set(m.id, m); }
  }
  const ops = [...[...zCh.values()].map(f => ({ tabla: 'zonas', fila: f })), ...[...aCh.values()].map(f => ({ tabla: 'arboles', fila: f })), ...[...mCh.values()].map(f => ({ tabla: 'mediciones', fila: f }))];
  say('Guardando…');
  try { await Almacen.guardarVarios(ops); } catch (e) { say('No se pudo guardar: ' + e.message); return; }
  const lista = n => n.length === 1 ? String(n[0]) : n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1];
  const verMalas = malas.slice(0, 15);
  say(`Listo: ${plural(mCh.size, 'medición', 'mediciones')} en ${plural(aCh.size, 'árbol', 'árboles')}${zCh.size ? `, ${plural(zCh.size, 'zona nueva', 'zonas nuevas')}` : ''}.`
    + (omit ? ` Se omitieron ${plural(omit, 'fila', 'filas')} sin zona o sin código.` : '')
    + (invalidas ? ` ${plural(invalidas, 'fila tenía', 'filas tenían')} datos inválidos y no se ${invalidas === 1 ? 'importó' : 'importaron'} (${invalidas === 1 ? 'fila' : 'filas'} ${lista(verMalas)}${malas.length > verMalas.length ? ' y otras' : ''} del archivo): fecha inexistente o futura, texto en un campo numérico o valor fuera de rango.` : '')
    + (zCh.size ? ' Completa las condiciones de las zonas nuevas en la pestaña Zonas.' : ''));
}
const csvCell = v => { const s = v == null ? '' : String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const toCSV = rows => '\uFEFF' + rows.map(r => r.map(csvCell).join(',')).join('\r\n');
function csvMediciones() {
  const nz = new Map(Almacen.todos('zonas').map(z => [z.id, z.nombre])); const out = [COLS];
  const medPor = new Map(); for (const m of Almacen.todos('mediciones')) { if (!medPor.has(m.arbol_id)) medPor.set(m.arbol_id, []); medPor.get(m.arbol_id).push(m); }
  const arbs = Almacen.todos('arboles').sort((a, b) => String(nz.get(a.zona_id)).localeCompare(String(nz.get(b.zona_id)), 'es') || String(a.codigo).localeCompare(String(b.codigo), 'es', { numeric: true }));
  for (const a of arbs) {
    const base = m => [nz.get(a.zona_id) || '', a.codigo, a.especie, m ? m.fecha : '', m ? m.dap_cm : '', m ? m.altura_m : '', m ? m.copa_m : '', m ? m.sanidad : '', m ? m.afe_cm2_g : '', m ? m.spad : '', m ? m.psi_mpa : '', m ? m.vainas_kg : '', a.lat, a.lon, a.forma, a.espinas, a.edad_estimada, a.foliolo_mm, a.pinnas, a.muestra_adn, a.grupo_genetico, a.haplotipo];
    const ms = (medPor.get(a.id) || []).sort((x, y) => String(x.fecha).localeCompare(String(y.fecha)));
    if (!ms.length) out.push(base(null)); else for (const m of ms) out.push(base(m));
  }
  return toCSV(out);
}
function csvZonas() {
  const C = S.C; const head = ['zona', 'tipo', 'ubicacion', 'lat', 'lon', 'altitud_m', 'area_ha', 'precipitacion_mm', 'napa_m', 'suelo', 'salinidad', 'pastoreo', 'plagas', 'arboles', 'densidad_arb_ha', 'area_basal_m2_ha', 'dap_medio_cm', 'altura_media_m', 'copa_media_m', 'crec_dap_cm_anio', 'crec_area_basal_cm2_anio', 'crec_altura_m_anio', 'sanos_pct', ...RASGOS.map(R => R.k + '_media'), 'he', 'ho', 'alelos_locus', 'marcador'];
  const out = [head];
  for (const z of C.zonas) { const s = C.zst.get(z.id); out.push([z.nombre, z.tipo, z.region, z.lat, z.lon, z.altitud, z.areaHa, z.precip, z.napa, z.suelo, SALIN[z.salinidad] ?? '', NIVEL4[z.pastoreo] ?? '', NIVEL4[z.plaga] ?? '', s.n, r2(s.dens), r2(s.abHa), r2(s.dapM), r2(s.altM), r2(s.copaM), r2(s.g.ica.m), r2(s.g.bai.m), r2(s.g.altInc.m), r2(s.sanos), ...RASGOS.map(R => r2(s.fisio[R.k].m)), z.gen.he, z.gen.ho, z.gen.alelos, z.gen.marcador]); }
  return toCSV(out);
}
function plantilla() { return toCSV([COLS, ['Quebrada San Juan', 'Q-001', 'Neltuma pallida', '2024-03-20', '32.5', '7.8', '9.2', '0', '92', '46', '-1.4', '28', '-5.19', '-80.63', 'Fuste único', 'Escasas', '', '5.6', '3', 'ADN-001', 'G1', 'H2'], ['Quebrada San Juan', 'Q-001', 'Neltuma pallida', '2026-03-18', '34.1', '8.1', '9.6', '0', '', '', '', '', '', '', '', '', '', '', '', '', '', '']]); }
// Lee un archivo como UTF-8; si no lo es (CSV guardado por Excel en Windows), usa Windows-1252
async function leerTexto(file) {
  const buf = await file.arrayBuffer();
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch (e) { return new TextDecoder('windows-1252').decode(buf); }
}
function descargar(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo || 'text/csv;charset=utf-8' }); const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
function respaldoJSON() {
  const limpio = t => Almacen.todos(t).map(f => { const o = {}; for (const c of Almacen.COLUMNAS[t]) o[c] = f[c] ?? null; return o; });
  return JSON.stringify({ app: 'algarrobal', version: 2, exportado: new Date().toISOString(), zonas: limpio('zonas'), arboles: limpio('arboles'), mediciones: limpio('mediciones') }, null, 1);
}
const esUUID = s => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
function convertirV1(o) {
  // Respaldo de la primera versión (artefacto): árboles con mediciones anidadas
  const idZ = new Map(), ops = [];
  for (const z of o.zonas || []) {
    const id = esUUID(z.id) ? z.id : Almacen.uuid(); idZ.set(z.id, id);
    ops.push({ tabla: 'zonas', fila: { id, nombre: z.nombre, region: z.region, tipo: z.tipo, lat: z.lat, lon: z.lon, altitud_m: z.altitud, area_ha: z.areaHa, precipitacion_mm: z.precip, napa_m: z.napa, suelo: z.suelo, salinidad: z.salinidad, pastoreo: z.pastoreo, plagas: z.plaga, gen_he: z.gen && z.gen.he, gen_ho: z.gen && z.gen.ho, gen_alelos: z.gen && z.gen.alelos, gen_marcador: z.gen && z.gen.marcador, notas: z.notas, ejemplo: !!z.ejemplo } });
  }
  for (const a of o.arboles || []) {
    const zid = idZ.get(a.zonaId); if (!zid) continue;
    const id = esUUID(a.id) ? a.id : Almacen.uuid(); const fi = a.fisio || {}, ge = a.gen || {};
    ops.push({ tabla: 'arboles', fila: { id, zona_id: zid, codigo: a.codigo, especie: a.especie, forma: a.forma, espinas: a.espinas, foliolo_mm: fi.foliolo, pinnas: fi.pinnas, edad_estimada: a.edad, lat: a.lat, lon: a.lon, muestra_adn: ge.muestra, grupo_genetico: ge.grupo, haplotipo: ge.haplotipo, notas: a.notas, ejemplo: !!a.ejemplo } });
    const meds = (a.med || []).filter(m => m && m.f).sort((x, y) => String(x.f).localeCompare(String(y.f)));
    meds.forEach((m, i) => {
      const ult = i === meds.length - 1;
      ops.push({ tabla: 'mediciones', fila: { id: Almacen.uuid(), arbol_id: id, fecha: m.f, dap_cm: m.dap, altura_m: m.alt, copa_m: m.copa, sanidad: ult ? a.sanidad : null, afe_cm2_g: ult ? fi.sla : null, spad: ult ? fi.spad : null, psi_mpa: ult ? fi.psi : null, vainas_kg: ult ? fi.vainas : null, ejemplo: !!a.ejemplo } });
    });
  }
  return ops;
}
async function restaurarJSON(text) {
  let o; try { o = JSON.parse(text); } catch (e) { toast('El archivo no es un respaldo JSON válido.'); return; }
  let ops;
  if (Array.isArray(o.mediciones)) ops = [...(o.zonas || []).map(f => ({ tabla: 'zonas', fila: f })), ...(o.arboles || []).map(f => ({ tabla: 'arboles', fila: f })), ...o.mediciones.map(f => ({ tabla: 'mediciones', fila: f }))].filter(op => op.fila && esUUID(op.fila.id));
  else ops = convertirV1(o);
  const n = t => ops.filter(x => x.tabla === t).length;
  if (!ops.length) { toast('El respaldo no contiene datos.'); return; }
  if (!await askConfirm(`Se restaurarán ${plural(n('zonas'), 'zona', 'zonas')}, ${plural(n('arboles'), 'árbol', 'árboles')} y ${plural(n('mediciones'), 'medición', 'mediciones')}. Los registros con el mismo identificador se reemplazan.`, 'Restaurar')) return;
  try { await Almacen.guardarVarios(ops); toast('Respaldo restaurado.'); } catch (e) { toast('No se pudo restaurar: ' + e.message); }
}

/* ================= Tema ================= */
const TEMAS = [['auto', 'Según el sistema'], ['light', 'Claro'], ['dark', 'Oscuro']];
function aplicarTema() {
  const t = recordado('tema') || 'auto';
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
  const b = $('#tema');
  if (b) {
    const i = TEMAS.findIndex(x => x[0] === t);
    b.textContent = t === 'dark' ? '🌙' : t === 'light' ? '☀️' : '🌗';
    b.title = 'Tema: ' + TEMAS[i][1];
    b.setAttribute('aria-label', 'Cambiar el tema. Ahora: ' + TEMAS[i][1]);
  }
}
function siguienteTema() {
  const t = recordado('tema') || 'auto';
  const i = (TEMAS.findIndex(x => x[0] === t) + 1) % TEMAS.length;
  recordar('tema', TEMAS[i][0]); aplicarTema(); toast('Tema: ' + TEMAS[i][1]);
}

/* ================= Render ================= */
let rq = 0;
function programarRender() { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; render(true); }); }
function renderTabs() {
  $('#tabs').innerHTML = TABS.map(([k, l]) => `<button role="tab" data-act="tab" data-k="${k}" aria-selected="${S.tab === k}">${l}</button>`).join('');
  const act = $('#tabs [aria-selected="true"]'); const bar = $('#tabs');
  if (act && bar) bar.scrollLeft = act.offsetLeft - (bar.clientWidth - act.offsetWidth) / 2;
}
function renderCabecera() {
  const st = Almacen.estado(); const e = textoEstado(st);
  const sinSesion = st.modo === 'nube' && (!Almacen.usuario || Almacen.rol === 'pendiente');
  // Antes de iniciar sesión, o mientras la cuenta espera aprobación, no hay nada que sincronizar
  const b = $('#sync');
  b.className = 'sync ' + e.cls + (sinSesion ? ' hidden' : '');
  b.querySelector('span').textContent = e.txt;
  $('#quien').textContent = st.modo === 'nube' && Almacen.usuario && Almacen.perfilCargado ? `${Almacen.nombre}, ${rolTexto(Almacen.rol)}` : '';
}
function render(desdeDatos) {
  construir(); const C = computeAll(); S.C = C;
  renderCabecera();
  const main = $('#main');
  // El enlace de recuperación ya abre una sesión, pero primero hay que crear la contraseña
  const sinSesion = Almacen.modo === 'nube' && (!Almacen.usuario || Almacen.recuperando);
  const enEspera = !sinSesion && Almacen.modo === 'nube' && Almacen.rol === 'pendiente';
  $('#tabsBar').classList.toggle('hidden', sinSesion || enEspera);
  if (enEspera) {
    // Solo se cambia el formulario, para no repetir la animación del tronco en cada sincronización
    const actual = main.querySelector('.auth[data-v="espera"] .auth-in');
    if (!actual) { main.innerHTML = viewPendiente(); return; }
    const t = document.createElement('div'); t.innerHTML = viewPendiente();
    actual.replaceWith(t.querySelector('.auth-in'));
    return;
  }
  S.msgEspera = null;
  if (sinSesion) {
    const clave = (Almacen.recuperando ? 'nueva' : S.loginModo) + (Almacen.avisoEnlace ? '!' : '');
    if (!main.querySelector('.auth') || S.loginVista !== clave) { S.loginVista = clave; main.innerHTML = viewLogin(); }
    return;
  }
  if (desdeDatos && S.tab === 'campo' && $('#cHoy')) { actualizarCampoParcial(); return; }
  const ae = document.activeElement; const aid = ae && main.contains(ae) ? ae.id : null; const sel = aid && typeof ae.selectionStart === 'number' ? [ae.selectionStart, ae.selectionEnd] : null;
  const V = { campo: viewCampo, panorama: viewPanorama, zonas: viewZonas, arboles: viewArboles, crecimiento: viewCrecimiento, fisiologia: viewFisiologia, genetica: viewGenetica, datos: viewDatos }[S.tab] || viewPanorama;
  let banner = '';
  if (Almacen.modo === 'nube' && Almacen.estado().estado === 'sin-sesion') banner = `<div class="banner"><p>Tu sesión venció. Tus datos siguen guardados en este dispositivo; entra de nuevo para sincronizarlos.</p><button class="btn" data-act="relogin">Iniciar sesión</button></div>`;
  else if (Almacen.esAdmin() && Almacen.porAprobar) banner = `<div class="banner"><p>${Almacen.porAprobar === 1 ? 'Una cuenta nueva espera' : Almacen.porAprobar + ' cuentas nuevas esperan'} tu aprobación.</p><button class="btn" data-act="ir-usuarios">Revisar cuentas</button></div>`;
  const animar = S.animar; S.animar = false;
  try { main.innerHTML = banner + V(C); if (animar) { main.classList.remove('entra'); void main.offsetWidth; main.classList.add('entra'); } } catch (e) { console.error(e); main.innerHTML = '<p>Algo falló al mostrar esta sección. Revisa los datos importados o recarga la página.</p>'; }
  if (aid) { const el = document.getElementById(aid); if (el) { el.focus(); if (sel && el.setSelectionRange) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* nada */ } } }
}
let tt = 0;
function toast(m, tipo) {
  const t = $('#toast'); t.textContent = m;
  t.className = 'toast show ' + (tipo || (/no se pudo|revisa|ya existe|debe |falta|no es un número|no puede/i.test(m) ? 'err' : 'ok'));
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 4600);
}

/* ================= Eventos ================= */
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act;
  switch (a) {
    case 'tab': if (S.tab === el.dataset.k) break; S.tab = el.dataset.k; S.impMsg = ''; S.animar = true; renderTabs(); render(); window.scrollTo({ top: 0 }); break;
    case 'ir-datos': if (Almacen.modo === 'nube' && !Almacen.usuario) break; S.tab = 'datos'; renderTabs(); render(); window.scrollTo({ top: 0 }); break;
    case 'nueva-zona': if (puedeEditar()) dlgZona(null); break;
    case 'editar-zona': dlgZona(el.dataset.id); break;
    case 'nuevo-arbol': if (puedeEditar()) dlgArbol(null); break;
    case 'editar-arbol': dlgArbol(el.dataset.id); break;
    case 'dlg-cerrar': cerrarDlg(); break;
    case 'guardar-zona': guardarZona(); break;
    case 'borrar-zona': borrarZona(); break;
    case 'guardar-arbol': guardarArbol(); break;
    case 'borrar-arbol': borrarArbol(); break;
    case 'med-add': { S.editMed.push({ fecha: hoyISO() }); $('#medBox').innerHTML = medRows(false); const ins = $('#medBox').querySelectorAll('input[data-mk="dap_cm"]'); if (ins.length) ins[ins.length - 1].focus(); break; }
    case 'med-del': S.editMed.splice(+el.dataset.i, 1); $('#medBox').innerHTML = medRows(false); break;
    case 'sort': { const k = el.dataset.k; S.orden = S.orden.k === k ? { k, d: -S.orden.d } : { k, d: 1 }; $('#tblA').innerHTML = arbolesTabla(S.C); const b = $(`#tblA [data-k="${k}"]`); if (b) b.focus(); break; }
    case 'guardar-campo': guardarCampo(); break;
    case 'gps': tomarGPS(); break;
    case 'ejemplo-cargar': cargarEjemplo(); break;
    case 'ejemplo-borrar': borrarEjemplo(); break;
    case 'plantilla': descargar('plantilla_algarrobos.csv', plantilla()); break;
    case 'exp-med': descargar('mediciones_algarrobos.csv', csvMediciones()); break;
    case 'exp-zonas': descargar('resumen_zonas_algarrobos.csv', csvZonas()); break;
    case 'exp-json': descargar(`respaldo_algarrobal_${hoyISO()}.json`, respaldoJSON(), 'application/json'); break;
    case 'sincronizar': Almacen.sincronizar(); break;
    case 'comprobar-cuenta': {
      S.msgEspera = null;
      await Almacen.sincronizar();
      if (Almacen.rol === 'pendiente') { if (Almacen.estado().estado === 'ok') S.msgEspera = 'Tu cuenta todavía espera aprobación. Vuelve a comprobar más tarde.'; render(); }
      else { S.animar = true; renderTabs(); render(); toast('Tu cuenta ya tiene acceso.'); }
      break;
    }
    case 'ir-usuarios': {
      S.tab = 'datos'; S.usuarios = null; S.animar = true; renderTabs(); render();
      // La barra de pestañas queda fija arriba: se baja lo justo para que no tape el título
      const u = $('#usuarios'); if (u) window.scrollTo({ top: u.closest('section').getBoundingClientRect().top + window.scrollY - $('#tabsBar').offsetHeight - 12 });
      break;
    }
    case 'reintentar': Almacen.reintentar(); break;
    case 'descartar': if (await askConfirm('Se descartará tu cambio y se recuperará la versión guardada en el servidor.', 'Descartar')) Almacen.descartarPendiente(el.dataset.k); break;
    case 'salir': {
      const st = Almacen.estado();
      if (st.pendientes && !await askConfirm(`Tienes ${plural(st.pendientes, 'cambio', 'cambios')} sin subir. Si cierras sesión se perderán. Sincroniza antes si puedes.`, 'Cerrar sesión igual')) break;
      await Almacen.salir(); S.usuarios = null; S.tab = window.innerWidth < 700 ? 'campo' : 'panorama'; renderTabs(); render(); break;
    }
    case 'entrar': accionLogin('entrar'); break;
    case 'registrar': accionLogin('registrar'); break;
    case 'login-modo': S.loginModo = el.dataset.m || 'entrar'; S.loginVista = S.loginModo; $('#main').innerHTML = viewLogin(); { const c = $('#lEmail'); if (c) c.focus(); } break;
    case 'relogin': dlgLogin(); break;
    case 'tema': siguienteTema(); break;
    case 'recuperar': accionLogin('recuperar'); break;
    case 'guardar-clave': accionLogin('guardar-clave'); break;
    case 'cancelar-recuperacion': Almacen.salirRecuperacion(); S.loginModo = 'entrar'; render(); break;
    case 'ver-clave': {
      const c = $('#' + el.dataset.t); if (!c) break;
      const ver = c.type === 'password';
      c.type = ver ? 'text' : 'password';
      el.textContent = ver ? 'Ocultar' : 'Ver';
      el.setAttribute('aria-pressed', String(ver));
      el.setAttribute('aria-label', (ver ? 'Ocultar' : 'Mostrar') + ' la contraseña');
      c.focus(); break;
    }
    case 'usar-codigo': {
      const c = $('#cCodigo'); if (!c) break;
      S.campo.v.codigo = el.dataset.cod; c.value = el.dataset.cod;
      const inf = $('#cInfo'); if (inf) inf.innerHTML = campoInfo();
      const d = $('#cDap'); if (d) { d.focus(); d.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      break;
    }
    case 'instalar': if (S.instalar) { S.instalar.prompt(); S.instalar.userChoice.finally(() => { S.instalar = null; render(); }); } break;
  }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('tr.click, circle.pt.act')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  if (e.key === 'Enter' && e.target.closest && e.target.closest('#frmLogin')) {
    e.preventDefault();
    const b = $('.auth-acc .btn') || $('[data-act="entrar"]');
    if (b) b.click();
  }
  // La tecla «/» lleva al buscador de la lista de árboles
  if (e.key === '/' && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && !dlg().open) {
    const b = $('#fBusca'); if (b) { e.preventDefault(); b.focus(); b.select(); }
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset && t.dataset.mi != null) { const m = S.editMed[+t.dataset.mi]; if (m) m[t.dataset.mk] = t.value; return; }
  if (t.dataset && t.dataset.c) { S.campo.v[t.dataset.c] = t.value; if (t.dataset.c === 'codigo' || t.dataset.c === 'dap') { const inf = $('#cInfo'); if (inf) inf.innerHTML = campoInfo(); } return; }
  if (t.id === 'fBusca') { S.busca = t.value; $('#tblA').innerHTML = arbolesTabla(S.C); }
});
document.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.d) S.campo.abiertos[d.dataset.d] = d.open; }, true);
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'cZona') { S.campo.zona = t.value; recordar('zona', t.value); actualizarCampoParcial(); }
  else if (t.dataset && t.dataset.rol) {
    try { await Almacen.cambiarRol(t.dataset.rol, t.value); toast('Rol actualizado.'); } catch (x) { toast(x.message); }
    S.usuarios = null; const el = $('#usuarios'); if (el) el.innerHTML = usuariosHTML();
  }
  else if (t.id === 'fZona') { S.filtroZona = t.value; $('#tblA').innerHTML = arbolesTabla(S.C); }
  else if (t.id === 'selGv') { S.gv = t.value; render(); }
  else if (t.id === 'selFactor') { S.factor = t.value; render(); }
  else if (t.id === 'selRasgo') { S.rasgo = t.value; render(); }
  else if (t.id === 'fCSV' && t.files && t.files[0]) { const txt = await leerTexto(t.files[0]); t.value = ''; importarCSV(txt); }
  else if (t.id === 'fJSON' && t.files && t.files[0]) { const txt = await leerTexto(t.files[0]); t.value = ''; restaurarJSON(txt); }
});
new MutationObserver(() => { document.querySelectorAll('tr.click:not([tabindex])').forEach(tr => tr.setAttribute('tabindex', '0')); }).observe(document.getElementById('main'), { childList: true, subtree: true });
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.instalar = e; if (S.tab === 'datos') render(); });
let anchoPrevio = window.innerWidth;
window.addEventListener('resize', () => {
  // Solo cambios de ancho (girar el celular); abrir el teclado cambia la altura y no debe redibujar
  if (Math.abs(window.innerWidth - anchoPrevio) < 30) return;
  anchoPrevio = window.innerWidth;
  if (['crecimiento', 'fisiologia'].includes(S.tab)) programarRender();
  renderTabs();
});
window.addEventListener('online', () => renderCabecera());
window.addEventListener('offline', () => renderCabecera());

/* ================= Arranque ================= */
(async function arrancar() {
  aplicarTema();
  renderTabs();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker no registrado', err));
  try { await Almacen.iniciar(window.ALGARROBAL_CONFIG || {}); }
  catch (e) { console.error(e); $('#main').innerHTML = '<p>No se pudo abrir el almacenamiento del navegador. Revisa que no estés en modo privado y recarga la página.</p>'; return; }
  Almacen.alCambiar(programarRender);
  render();
})();
