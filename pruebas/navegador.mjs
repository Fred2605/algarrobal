// Prueba de punta a punta de la app en un navegador real.
// En modo local: datos de ejemplo, registro de campo, importación de CSV
// (incluido el formato de Excel y un archivo con errores), exportación,
// respaldo y restauración, uso sin conexión, tema oscuro y borrado del ejemplo.
// En modo nube, con un Supabase simulado: la primera cuenta administra, las
// siguientes esperan aprobación, la administradora aprueba y quita el acceso,
// y el enlace de recuperación pide la contraseña nueva.
// Uso: node pruebas/navegador.mjs
//      NAVEGADOR=/ruta/al/chrome node pruebas/navegador.mjs
//      LENTO=6 node pruebas/navegador.mjs   (con la CPU seis veces más lenta)
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from './servidor.mjs';
import { crearSupabaseSimulado } from './supabase-simulado/servidor.mjs';

const CSV = fileURLToPath(new URL('./csv/', import.meta.url));
const RUTAS = {
  win32: ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'],
  darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
  linux: ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
};
const ejecutable = process.env.NAVEGADOR || (RUTAS[process.platform] || []).find((r) => fs.existsSync(r));
if (!ejecutable) { console.error('No encontré Chrome ni Edge. Indica la ruta con la variable NAVEGADOR.'); process.exit(2); }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'algarrobal-'));
const descargas = path.join(tmp, 'descargas');
fs.mkdirSync(descargas);
const servidor = await servir(0);
const base = `http://127.0.0.1:${servidor.address().port}`;

const nav = await puppeteer.launch({
  executablePath: ejecutable,
  headless: true,
  userDataDir: path.join(tmp, 'perfil'),
  args: ['--no-first-run', '--lang=es-PE', ...(process.env.CI ? ['--no-sandbox'] : [])],
});
const p = await nav.newPage();
const errores = [];
p.on('pageerror', (e) => errores.push('error en la página: ' + e.message));
p.on('console', (m) => { if (m.type() === 'error') errores.push('consola: ' + m.text()); });
p.on('dialog', async (d) => { errores.push('diálogo nativo inesperado: ' + d.message()); await d.dismiss(); });
const cdp = await p.createCDPSession();
await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: descargas });
await p.setViewport({ width: 1366, height: 900 });
// LENTO=6 frena la CPU seis veces, para comprobar que la prueba no depende de la velocidad de la máquina
if (process.env.LENTO) await p.emulateCPUThrottling(Number(process.env.LENTO));

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const resultados = [];
const check = (nombre, ok, detalle = '') => resultados.push({ nombre, ok: !!ok, detalle });
const tab = async (k) => { await p.click(`#tabs [data-k="${k}"]`); await espera(400); };
const toast = () => p.$eval('#toast', (t) => t.textContent.trim()).catch(() => '');
// [zonas, árboles, mediciones] guardados en el dispositivo. Se leen de los datos y no del texto
// de la pantalla, que se redibuja en el cuadro siguiente y puede ir un paso atrás.
const cuenta = () => p.evaluate(() => ['zonas', 'arboles', 'mediciones'].map((t) => Almacen.todos(t).length));
const confirmar = async () => { await p.waitForSelector('#conf[open] #cSi', { timeout: 5000 }); await p.click('#cSi'); };
// Espera a que los conteos de «Datos y sincronización» lleguen a un valor (las escrituras en IndexedDB son asíncronas)
const esperarCuenta = (esperado) => p.waitForFunction((e) => JSON.stringify(['zonas', 'arboles', 'mediciones'].map((t) => Almacen.todos(t).length)) === e,
  { timeout: 15000 }, JSON.stringify(esperado)).catch(() => {});
// Cada acción muestra un aviso: se vacía antes y se espera el nuevo, para no leer el de la acción anterior
const vaciarAviso = () => p.$eval('#toast', (t) => { t.textContent = ''; });
const esperarAviso = () => p.waitForFunction(() => document.querySelector('#toast').textContent.trim() !== '', { timeout: 10000 }).catch(() => {});
const escribir = async (sel, v) => { await p.$eval(sel, (e) => { e.value = ''; }); await p.type(sel, v); };
const guardarCampo = async () => { await vaciarAviso(); await p.click('[data-act="guardar-campo"]'); await esperarAviso(); return toast(); };
const importar = async (archivo) => {
  // se borra el resultado de la importación anterior (también del estado, para que un redibujado no lo traiga de vuelta)
  await p.evaluate(() => { S.impMsg = ''; document.querySelector('#impMsg').textContent = ''; });
  await (await p.$('#fCSV')).uploadFile(archivo);
  await p.waitForFunction(() => /^(Listo|No se|Faltan|El archivo)/.test(document.querySelector('#impMsg')?.textContent || ''), { timeout: 15000 }).catch(() => {});
  return p.$eval('#impMsg', (e) => e.textContent.trim());
};

try {
  await p.goto(base + '/', { waitUntil: 'networkidle0' });
  await espera(800);
  check('abre en modo local', (await p.$eval('#sync', (e) => e.textContent.trim())) === 'Modo local');

  // 1. Datos de ejemplo
  await vaciarAviso();
  await p.click('[data-act="ejemplo-cargar"]');
  await esperarAviso();
  check('carga los datos de ejemplo', (await toast()).includes('cargados'), await toast());
  await tab('datos');
  const ej = await cuenta();
  check('el ejemplo trae 4 zonas y 3 mediciones por árbol', ej && ej[0] === 4 && ej[2] === ej[1] * 3, JSON.stringify(ej));
  for (const k of await p.$$eval('#tabs [data-k]', (bs) => bs.map((b) => b.dataset.k))) {
    await tab(k);
    const texto = await p.$eval('#main', (m) => m.innerText);
    check(`la pestaña «${k}» muestra contenido`, texto.length > 200 && !/NaN|undefined/.test(texto), texto.match(/NaN|undefined/)?.[0] || '');
  }

  // 2. Registro de campo
  await tab('campo');
  const quebrada = await p.$$eval('#cZona option', (os) => os.find((o) => o.textContent.startsWith('Quebrada')).value);
  await p.select('#cZona', quebrada); await espera(300);
  await escribir('#cCodigo', 'Q-001'); await espera(200);
  const info = await p.$eval('#cInfo', (e) => e.textContent);
  check('campo: reconoce un árbol existente y muestra su última medición', info.includes('Árbol existente') && info.includes('Última medición'), info.slice(0, 100));
  const hoy = await p.evaluate(() => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); });
  check('campo: la fecha viene puesta en hoy', (await p.$eval('[data-c="fecha"]', (e) => e.value)) === hoy);
  await escribir('#cDap', '-3');
  check('campo: rechaza un DAP negativo', (await guardarCampo()).includes('entre 0 y 500'), await toast());
  await escribir('#cDap', '2O');
  check('campo: rechaza texto en el DAP («2O» con letra O)', (await guardarCampo()).includes('no es un número'), await toast());
  const previo = parseFloat(info.match(/DAP ([\d.]+) cm/)[1]);
  await escribir('#cDap', (previo - 5).toFixed(1));
  await p.$eval('#cDap', (e) => e.dispatchEvent(new Event('input', { bubbles: true }))); await espera(200);
  check('campo: avisa si el DAP es menor que el anterior', (await p.$eval('#cInfo', (e) => e.textContent)).includes('menor que el anterior'));
  await escribir('#cDap', (previo + 0.6).toFixed(1));
  await escribir('[data-c="alt"]', '6.2'); await escribir('[data-c="copa"]', '7.1');
  check('campo: guarda la medición', (await guardarCampo()).includes('Q-001 guardada'), await toast());
  check('campo: aparece en «Mediciones de hoy»', (await p.$$eval('#cHoy tbody tr', (r) => r.length)) === 1);
  await escribir('#cCodigo', 'Q-001'); await escribir('#cDap', '25');
  await p.click('[data-act="guardar-campo"]');
  const pide = await p.waitForSelector('#conf[open]', { timeout: 3000 }).then(() => true).catch(() => false);
  check('campo: pide confirmar una segunda medición del mismo día', pide);
  if (pide) { await p.click('#cNo'); await espera(300); }
  await escribir('#cCodigo', 'Q-900'); await espera(200);
  check('campo: avisa que el código es nuevo', (await p.$eval('#cInfo', (e) => e.textContent)).includes('Código nuevo'));
  await escribir('#cDap', '5.5');
  check('campo: un código nuevo crea el árbol', (await guardarCampo()).includes('Q-900 guardada'), await toast());

  // 3. Importar CSV
  await tab('datos');
  let msg = await importar(path.join(CSV, 'prueba_1_mediciones_2024.csv'));
  check('CSV 1: 8 mediciones en 8 árboles y 2 zonas nuevas', msg.includes('8 mediciones en 8 árboles, 2 zonas nuevas'), msg);
  msg = await importar(path.join(CSV, 'prueba_2_formato_excel.csv'));
  check('CSV 2, guardado por Excel (punto y coma, coma decimal, Windows-1252)', msg.includes('3 mediciones en 2 árboles, 1 zona nueva'), msg);
  msg = await importar(path.join(CSV, 'prueba_3_errores.csv'));
  check('CSV 3: importa lo válido y señala las filas con errores', msg.includes('2 mediciones en 1 árbol') && msg.includes('omitieron 2 filas') && msg.includes('filas 5, 6, 7, 8 y 9'), msg);
  const det = await p.evaluate(() => {
    const z = Almacen.todos('zonas'), a = Almacen.todos('arboles'), m = Almacen.todos('mediciones');
    const de = (zona, cod) => a.find((x) => x.zona_id === z.find((y) => y.nombre === zona)?.id && x.codigo.toLowerCase() === cod);
    const meds = (arbol) => m.filter((x) => x.arbol_id === arbol?.id).sort((x, y) => x.fecha.localeCompare(y.fecha));
    return {
      f1: meds(de('Prueba Formato', 'f-01')).map((x) => [x.fecha, x.dap_cm, x.altura_m, x.sanidad]),
      f2: meds(de('Prueba Formato', 'f-02')).map((x) => x.sanidad),
      n5: meds(de('Prueba Norte', 'n-05')).map((x) => [x.fecha, x.dap_cm, x.psi_mpa]),
      norte: z.filter((x) => x.nombre.toLowerCase() === 'prueba norte').length,
      arbolesN5: a.filter((x) => x.codigo.toLowerCase() === 'n-05').length,
      s3: a.find((x) => x.codigo === 'S-03')?.especie,
    };
  });
  check('CSV 2: lee la coma decimal y «Daño leve» / «daño moderado» con tilde de Excel',
    JSON.stringify(det.f1) === '[["2025-05-10",18.5,4.2,0],["2026-05-10",19.7,4.5,1]]' && det.f2[0] === 2, JSON.stringify(det.f1));
  check('CSV 3: «prueba norte» y «n-05» no duplican la zona ni el árbol', det.norte === 1 && det.arbolesN5 === 1);
  check('CSV 3: la misma fecha reemplaza la medición y el potencial hídrico pasa a negativo',
    JSON.stringify(det.n5) === '[["2025-03-15",7.9,null],["2026-03-15",8.6,-1.5]]', JSON.stringify(det.n5));
  check('CSV 1: lee las tildes en UTF-8', det.s3 === 'Híbrido o indeterminado', det.s3);

  // 4. Exportar, reimportar y restaurar
  const total = await cuenta();
  await p.click('[data-act="exp-json"]'); await p.click('[data-act="exp-med"]'); await p.click('[data-act="exp-zonas"]');
  await espera(2000);
  const bajados = fs.readdirSync(descargas);
  const json = bajados.find((f) => f.endsWith('.json')), csvMed = bajados.find((f) => f.startsWith('mediciones'));
  check('exporta el respaldo JSON y los dos CSV', json && csvMed && bajados.filter((f) => f.endsWith('.csv')).length === 2, bajados.join(', '));
  const r = JSON.parse(fs.readFileSync(path.join(descargas, json), 'utf8'));
  check('el respaldo tiene todos los registros', JSON.stringify([r.zonas.length, r.arboles.length, r.mediciones.length]) === JSON.stringify(total));
  msg = await importar(path.join(descargas, csvMed));
  check('volver a importar el CSV exportado no duplica nada', JSON.stringify(await cuenta()) === JSON.stringify(total) && !msg.includes('nueva'), msg.slice(0, 80));
  await p.evaluate(() => new Promise((ok) => { const rq = indexedDB.deleteDatabase('algarrobal'); rq.onsuccess = rq.onerror = rq.onblocked = () => ok(); }));
  await p.reload({ waitUntil: 'networkidle0' }); await espera(800);
  await tab('datos');
  const vacia = await cuenta();
  await (await p.$('#fJSON')).uploadFile(path.join(descargas, json));
  await confirmar(); await esperarCuenta(total);
  check('restaurar el respaldo en un dispositivo vacío recupera todo', JSON.stringify(vacia) === '[0,0,0]' && JSON.stringify(await cuenta()) === JSON.stringify(total), `${JSON.stringify(vacia)} → ${JSON.stringify(await cuenta())}`);

  // 5. Persistencia y uso sin conexión
  await p.reload({ waitUntil: 'networkidle0' }); await espera(800);
  await tab('datos');
  check('los datos siguen ahí al recargar', JSON.stringify(await cuenta()) === JSON.stringify(total));
  const enPantalla = await p.waitForFunction((t) => document.querySelector('#main').innerText.includes(`${t[0]} zonas, ${t[1]} árboles y ${t[2]} mediciones`), { timeout: 5000 }, total).then(() => true).catch(() => false);
  check('la pantalla de datos muestra esos conteos', enPantalla);
  check('el service worker queda activo', await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.active));
  await p.setOfflineMode(true);
  await p.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
  await espera(5000);
  const sinRed = await p.$$eval('#tabs [data-k]', (b) => b.length).catch(() => 0);
  check('abre sin conexión con los datos guardados', sinRed === 8 && (await p.$eval('#main', (m) => m.innerText).catch(() => '')).includes('Zonas'));
  await p.setOfflineMode(false);
  await p.reload({ waitUntil: 'networkidle0' }); await espera(800);

  // 6. Tema
  const temas = [];
  for (let i = 0; i < 3; i++) { await p.click('#tema'); await espera(200); temas.push(await p.evaluate(() => document.documentElement.getAttribute('data-theme') || 'auto')); }
  check('el botón de tema pasa por claro, oscuro y automático', temas.join(',') === 'light,dark,auto', temas.join(','));

  // 7. Borrar el ejemplo
  await tab('datos');
  await p.click('[data-act="ejemplo-borrar"]');
  await p.waitForSelector('#conf[open]');
  const aviso = await p.$eval('#conf', (d) => d.innerText);
  check('al borrar el ejemplo avisa de los registros propios que hay dentro', aviso.includes('3 registros tuyos'), aviso.replace(/\s+/g, ' ').slice(0, 120));
  await confirmar(); await esperarCuenta([3, 11, 13]);
  check('borrar el ejemplo deja solo lo importado', JSON.stringify(await cuenta()) === '[3,11,13]', JSON.stringify(await cuenta()));
  check('no quedan árboles ni mediciones huérfanos', await p.evaluate(() => {
    const z = new Set(Almacen.todos('zonas').map((x) => x.id)); const a = Almacen.todos('arboles'); const ia = new Set(a.map((x) => x.id));
    return a.every((x) => z.has(x.zona_id)) && Almacen.todos('mediciones').every((m) => ia.has(m.arbol_id));
  }));
} catch (e) {
  check('la prueba en modo local terminó sin excepciones', false, e.stack || e.message);
}
check('sin errores en la consola', errores.length === 0, errores.join(' | '));

// 8. Modo nube con un Supabase simulado: cuentas, aprobación y permisos
const sim = crearSupabaseSimulado();
const servidorNube = await servir(0, {
  'config.js': "window.ALGARROBAL_CONFIG = { supabaseUrl: 'https://simulado.supabase.co', supabaseAnonKey: 'clave-publica-simulada' };",
  'vendor/supabase.js': fs.readFileSync(new URL('./supabase-simulado/cliente.js', import.meta.url), 'utf8'),
});
const baseNube = `http://127.0.0.1:${servidorNube.address().port}/`;
const erroresNube = [];
// Cada persona usa su propio perfil de navegador (como dos celulares distintos)
async function abrirDispositivo() {
  const ctx = await nav.createBrowserContext();
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => erroresNube.push('error en la página: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') erroresNube.push('consola: ' + m.text()); });
  pg.on('dialog', async (d) => { erroresNube.push('diálogo nativo inesperado: ' + d.message()); await d.dismiss(); });
  await pg.setViewport({ width: 1280, height: 860 });
  if (process.env.LENTO) await pg.emulateCPUThrottling(Number(process.env.LENTO));
  await pg.exposeFunction('__supabaseSimulado', (m) => sim.atender(m));
  // Se espera la pantalla de inicio y no a que la red quede quieta (las fuentes vienen de internet)
  await pg.goto(baseNube, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('#main .auth h1', { timeout: 20000 });
  return pg;
}
// La app redibuja la pantalla en cada sincronización. Un clic de Puppeteer busca el elemento y
// luego hace clic, y entre ambos pasos el elemento puede haberse reemplazado; por eso aquí se
// busca y se pulsa en un solo paso dentro de la página. Si el botón está desactivado (por ejemplo,
// mientras sincroniza), se espera a que se active.
const pulsar = async (pg, sel) => {
  const activo = `${sel}:not([disabled])`;
  await pg.waitForSelector(activo, { timeout: 15000 });
  await pg.$eval(activo, (el) => el.click());
};
const titulo = (pg) => pg.$eval('#main h1', (h) => h.textContent.trim()).catch(() => '');
const esperarTitulo = (pg, t) => pg.waitForFunction((t) => document.querySelector('#main h1')?.textContent.trim() === t, { timeout: 15000 }, t).catch(() => {});
const conPestanas = (pg) => pg.$eval('#tabsBar', (e) => !e.classList.contains('hidden'));
const cuentaEn = (pg) => pg.evaluate(() => ['zonas', 'arboles', 'mediciones'].map((t) => Almacen.todos(t).length));
const avisoEn = (pg) => pg.$eval('#toast', (t) => t.textContent.trim()).catch(() => '');
const accionConAviso = async (pg, fn) => {
  await pg.$eval('#toast', (t) => { t.textContent = ''; });
  await fn();
  await pg.waitForFunction(() => document.querySelector('#toast').textContent.trim() !== '', { timeout: 15000 }).catch(() => {});
  return avisoEn(pg);
};
async function registrar(pg, nombre, email, clave) {
  await pulsar(pg, '[data-act="login-modo"][data-m="registro"]');
  await pg.type('#lNombre', nombre); await pg.type('#lEmail', email); await pg.type('#lClave', clave);
  await pulsar(pg, '[data-act="registrar"]');
}
const usuarios = (pg) => pg.$$eval('#usuarios tbody tr', (trs) => trs.map((tr) => [...tr.cells].slice(0, 2).map((c) => c.innerText.trim()).join(' · ')));
async function cambiarRol(pg, email, rol) {
  await pg.waitForSelector('#usuarios select[data-rol]', { timeout: 10000 });
  return accionConAviso(pg, () => pg.$eval(`#usuarios select[data-rol="${sim.cuenta(email).id}"]`, (el, v) => {
    el.value = v; el.dispatchEvent(new Event('change', { bubbles: true }));
  }, rol));
}

try {
  const ana = await abrirDispositivo();
  check('en modo nube pide iniciar sesión', (await titulo(ana)) === 'Entrar a Algarrobal', await titulo(ana));
  await registrar(ana, 'Ana', 'ana@ejemplo.org', 'clave-de-ana');
  await ana.waitForFunction(() => Almacen.rol === 'admin' && !document.querySelector('#tabsBar').classList.contains('hidden'), { timeout: 15000 }).catch(() => {});
  check('la primera cuenta queda como administradora y entra a la app', sim.cuenta('ana@ejemplo.org').rol === 'admin' && await conPestanas(ana));

  await pulsar(ana, '#tabs [data-k="datos"]');
  await ana.waitForSelector('[data-act="ejemplo-cargar"]');
  await pulsar(ana, '[data-act="ejemplo-cargar"]');
  await ana.waitForFunction(() => Almacen.todos('mediciones').length === 282 && Almacen.estado().pendientes === 0 && Almacen.estado().estado === 'ok', { timeout: 30000 }).catch(() => {});
  check('los datos de ejemplo se suben a la nube', JSON.stringify(sim.contar()) === '[4,94,282]', JSON.stringify(sim.contar()));

  const beto = await abrirDispositivo();
  await registrar(beto, 'Beto', 'beto@ejemplo.org', 'clave-de-beto');
  await esperarTitulo(beto, 'Tu cuenta espera aprobación');
  check('una cuenta nueva queda en espera y ve esa pantalla, sin pestañas',
    sim.cuenta('beto@ejemplo.org').rol === 'pendiente' && (await titulo(beto)) === 'Tu cuenta espera aprobación' && !(await conPestanas(beto)), await titulo(beto));
  check('la cuenta en espera no recibe datos', JSON.stringify(await cuentaEn(beto)) === '[0,0,0]', JSON.stringify(await cuentaEn(beto)));
  await pulsar(beto, '[data-act="comprobar-cuenta"]');
  await beto.waitForFunction(() => /todavía espera/.test(document.querySelector('#lMsg')?.textContent || ''), { timeout: 10000 }).catch(() => {});
  check('«Comprobar de nuevo» avisa que sigue en espera', /todavía espera/.test(await beto.$eval('#lMsg', (e) => e.textContent).catch(() => '')));

  await ana.evaluate(() => Almacen.sincronizar());
  await ana.waitForSelector('.banner [data-act="ir-usuarios"]', { timeout: 10000 }).catch(() => {});
  const banner = await ana.$eval('.banner', (e) => e.textContent.trim()).catch(() => '');
  check('la administradora ve el aviso de la cuenta por aprobar', banner.includes('Una cuenta nueva espera tu aprobación'), banner);
  await pulsar(ana, '.banner [data-act="ir-usuarios"]');
  await ana.waitForSelector('#usuarios select[data-rol]', { timeout: 10000 }).catch(() => {});
  const lista = await usuarios(ana);
  check('la lista de usuarios muestra primero la cuenta nueva', lista.length === 2 && lista[0] === 'Beto Nueva · beto@ejemplo.org', lista.join(' | '));
  const rolAprobado = await cambiarRol(ana, 'beto@ejemplo.org', 'lector');
  check('la administradora aprueba a Beto como lector', rolAprobado === 'Rol actualizado.' && sim.cuenta('beto@ejemplo.org').rol === 'lector', rolAprobado);
  await ana.waitForFunction(() => !document.querySelector('.banner'), { timeout: 5000 }).catch(() => {});
  check('al aprobarla desaparece el aviso', !(await ana.$('.banner')));

  const accesoBeto = await accionConAviso(beto, () => pulsar(beto, '[data-act="comprobar-cuenta"]'));
  await beto.waitForFunction(() => Almacen.todos('mediciones').length === 282, { timeout: 20000 }).catch(() => {});
  check('Beto entra a la app con un aviso y recibe los datos', accesoBeto === 'Tu cuenta ya tiene acceso.' && await conPestanas(beto)
    && JSON.stringify(await cuentaEn(beto)) === '[4,94,282]', accesoBeto + ' ' + JSON.stringify(await cuentaEn(beto)));
  await pulsar(beto, '#tabs [data-k="campo"]');
  await beto.waitForFunction(() => document.querySelector('#main').innerText.includes('solo lectura'), { timeout: 5000 }).catch(() => {});
  check('como lector no puede registrar datos', await beto.evaluate(() => !Almacen.puedeEditar()) && (await beto.$eval('#main', (m) => m.innerText)).includes('solo lectura')
    && (await beto.$eval('#quien', (e) => e.textContent)) === 'Beto, lector');

  await ana.waitForSelector('#usuarios select[data-rol]', { timeout: 10000 }).catch(() => {});
  const rolQuitado = await cambiarRol(ana, 'beto@ejemplo.org', 'pendiente');
  await beto.evaluate(() => Almacen.sincronizar());
  await esperarTitulo(beto, 'Tu cuenta espera aprobación');
  check('al quitarle el acceso vuelve a la espera y se borran los datos del dispositivo', rolQuitado === 'Rol actualizado.' && (await titulo(beto)) === 'Tu cuenta espera aprobación'
    && JSON.stringify(await cuentaEn(beto)) === '[0,0,0]', rolQuitado + ' ' + JSON.stringify(await cuentaEn(beto)));
  await ana.waitForSelector('.banner [data-act="ir-usuarios"]', { timeout: 10000 }).catch(() => {});
  const ultimoAdmin = await cambiarRol(ana, 'ana@ejemplo.org', 'editor');
  check('no deja quitar el rol a la única administradora', ultimoAdmin === 'Debe quedar al menos un administrador.' && sim.cuenta('ana@ejemplo.org').rol === 'admin', ultimoAdmin);

  // El enlace de «Olvidé mi contraseña» abre la app con una sesión: primero debe pedir la contraseña nueva
  await beto.goto(baseNube + '?enlace=1#type=recovery', { waitUntil: 'domcontentloaded' });
  await esperarTitulo(beto, 'Crea tu contraseña nueva');
  check('el enlace de recuperación pide la contraseña nueva aunque ya haya sesión', (await titulo(beto)) === 'Crea tu contraseña nueva', await titulo(beto));
  await beto.type('#lClave', 'otra-clave-beto'); await beto.type('#lClave2', 'otra-clave-beto');
  const claveNueva = await accionConAviso(beto, () => pulsar(beto, '[data-act="guardar-clave"]'));
  await esperarTitulo(beto, 'Tu cuenta espera aprobación');
  check('guarda la contraseña nueva y vuelve a la pantalla de espera', claveNueva === 'Contraseña actualizada.' && sim.cuenta('beto@ejemplo.org').clave === 'otra-clave-beto'
    && (await titulo(beto)) === 'Tu cuenta espera aprobación', claveNueva + ' ' + (await titulo(beto)));
  await pulsar(beto, '[data-act="salir"]');
  await esperarTitulo(beto, 'Entrar a Algarrobal');
  check('cerrar sesión desde la pantalla de espera vuelve al inicio', (await titulo(beto)) === 'Entrar a Algarrobal');
} catch (e) {
  check('la prueba en modo nube terminó sin excepciones', false, e.stack || e.message);
} finally {
  check('sin errores en la consola en modo nube', erroresNube.length === 0, erroresNube.join(' | '));
  await nav.close();
  servidor.close();
  servidorNube.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}

for (const r of resultados) console.log(`${r.ok ? 'ok   ' : 'FALLA'}  ${r.nombre}${!r.ok && r.detalle ? `\n       ${r.detalle}` : ''}`);
const fallas = resultados.filter((r) => !r.ok).length;
console.log(`\n${resultados.length - fallas} de ${resultados.length} pruebas en el navegador pasaron`);
process.exit(fallas ? 1 : 0);
