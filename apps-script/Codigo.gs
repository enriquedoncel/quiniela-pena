/**
 * La quiniela de la peña: almacén de datos en una hoja de Google.
 *
 * - Pestaña "Datos": una fila por documento (clave, JSON, fecha de actualización).
 * - Pestaña "Claves": el PIN de cada socio. Esta pestaña NUNCA se envía a la página.
 *
 * Lectura (GET): sin parámetros sirve la página (archivo Pagina.html); con ?api=1 devuelve los datos (sin PINs).
 * Escritura (POST): exige persona + PIN.
 *   - Robledo (o Enrique) guarda la columna de Robledo.
 *   - Pacheco (o Enrique) guarda la columna de Pacheco.
 *   - Solo Enrique guarda jornadas, resultados, caja y configuración.
 */

const HOJA_DATOS = 'Datos';
const HOJA_CLAVES = 'Claves';
const ZONA = 'Europe/Madrid';
const SOCIOS = ['Enrique', 'Pacheco', 'Robledo'];
const SIGNOS = ['', '1', 'X', '2'];
const PLENO = /^([012M]-[012M])?$/;

/** Ejecuta esta función UNA vez desde el editor: crea las pestañas, los PINs y la jornada 33. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  const d = ss.getSheetByName(HOJA_DATOS) || ss.insertSheet(HOJA_DATOS);
  if (d.getLastRow() === 0) d.appendRow(['clave', 'json', 'actualizado']);
  const c = ss.getSheetByName(HOJA_CLAVES) || ss.insertSheet(HOJA_CLAVES);
  if (c.getLastRow() === 0) {
    c.appendRow(['persona', 'pin']);
    SOCIOS.forEach(function (p) { c.appendRow([p, String(Math.floor(100000 + Math.random() * 900000))]); });
    c.getRange('B:B').setNumberFormat('@');
  }
  if (!getDoc_('config/general')) putDoc_('config/general', { precio: 0.75, apuestas: 4, umbral: 40 });
  if (!getDoc_('jornadas/J33')) putDoc_('jornadas/J33', J33_());
  SpreadsheetApp.flush();
  Logger.log('Listo. Los PIN están en la pestaña "Claves".');
}

/** Sin parámetros: la página. Con ?api=1: los datos (sin PINs). */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.api) return json_({ ok: true, datos: todo_() });
  return HtmlService.createHtmlOutputFromFile('Pagina')
    .setTitle('La quiniela de la Three')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'Petición no válida.' }); }
  const persona = String(req.persona || '');
  if (!pinOk_(persona, req.pin)) return json_({ ok: false, error: 'PIN incorrecto.' });
  if (req.accion === 'entrar') return json_({ ok: true, persona: persona, datos: todo_() });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const admin = persona === 'Enrique';
    const id = String(req.id || '');
    switch (req.accion) {
      case 'robledo':
      case 'pacheco': {
        const quien = req.accion === 'robledo' ? 'Robledo' : 'Pacheco';
        if (persona !== quien && !admin) return json_({ ok: false, error: 'Solo ' + quien + ' puede guardar esta columna.' });
        if (!/^J\d{1,3}$/.test(id)) return json_({ ok: false, error: 'Jornada no válida.' });
        const j = getDoc_('jornadas/' + id);
        if (!j) return json_({ ok: false, error: 'Esa jornada no existe.' });
        if (!admin && cerrada_(j)) return json_({ ok: false, error: 'La jornada está cerrada: ya no se puede cambiar.' });
        const col = req.columna || {};
        let doc;
        if (quien === 'Robledo') {
          const s = (Array.isArray(col.s) ? col.s : []).slice(0, 14).map(signo_);
          while (s.length < 14) s.push('');
          doc = { s: s, at: new Date().toISOString() };  // el Pleno al 15 lo pone KNIME
        } else {
          const s = {};
          Object.keys(col.s || {}).forEach(function (k) { if (/^\d{1,2}$/.test(k) && +k < 14 && signo_(col.s[k])) s[k] = signo_(col.s[k]); });
          doc = { s: s, nota: String(col.nota || '').slice(0, 500), at: new Date().toISOString() };
        }
        putDoc_(req.accion + '/' + id, doc);
        break;
      }
      case 'guardarJornada': {
        if (!admin) return json_({ ok: false, error: 'Solo Enrique puede cambiar las jornadas.' });
        if (!/^J\d{1,3}$/.test(id)) return json_({ ok: false, error: 'Jornada no válida.' });
        putDoc_('jornadas/' + id, jornada_(req.jornada || {}));
        break;
      }
      case 'borrarJornada': {
        if (!admin) return json_({ ok: false, error: 'Solo Enrique puede borrar jornadas.' });
        delDoc_('jornadas/' + id);
        break;
      }
      case 'movimiento': {
        if (!admin) return json_({ ok: false, error: 'Solo Enrique puede apuntar movimientos.' });
        if (!/^m[a-z0-9]{4,24}$/.test(id)) return json_({ ok: false, error: 'Movimiento no válido.' });
        const m = req.movimiento || {};
        if (SOCIOS.indexOf(m.socio) < 0) return json_({ ok: false, error: 'Socio no válido.' });
        putDoc_('caja/' + id, { socio: m.socio, importe: num_(m.importe), fecha: String(m.fecha || '').slice(0, 10), concepto: String(m.concepto || '').slice(0, 120) });
        break;
      }
      case 'borrarMovimiento': {
        if (!admin) return json_({ ok: false, error: 'Solo Enrique puede borrar movimientos.' });
        delDoc_('caja/' + id);
        break;
      }
      case 'config': {
        if (!admin) return json_({ ok: false, error: 'Solo Enrique puede cambiar la configuración.' });
        const c = req.config || {};
        putDoc_('config/general', { precio: num_(c.precio), apuestas: Math.max(1, Math.round(num_(c.apuestas)) || 4), umbral: Math.min(100, Math.max(0, num_(c.umbral))) });
        break;
      }
      default:
        return json_({ ok: false, error: 'Acción desconocida.' });
    }
    return json_({ ok: true, datos: todo_() });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- utilidades ---------- */

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function num_(v) { const x = parseFloat(String(v === undefined || v === null ? '' : v).replace(',', '.')); return isFinite(x) ? x : 0; }
function signo_(v) { v = String(v || '').toUpperCase(); return SIGNOS.indexOf(v) >= 0 ? v : ''; }
function txt_(v, n) { return String(v === undefined || v === null ? '' : v).slice(0, n); }

function pinOk_(persona, pin) {
  if (SOCIOS.indexOf(persona) < 0 || !pin) return false;
  const c = SpreadsheetApp.getActive().getSheetByName(HOJA_CLAVES);
  if (!c) return false;
  const filas = c.getDataRange().getValues();
  for (let i = 1; i < filas.length; i++) {
    if (String(filas[i][0]).trim() === persona) return String(filas[i][1]).trim() !== '' && String(filas[i][1]).trim() === String(pin).trim();
  }
  return false;
}

function cerrada_(j) {
  if ((j.res || []).some(function (x) { return !!x; })) return true;
  if (!j.cierre) return false;
  try {
    const t = Utilities.parseDate(String(j.cierre), ZONA, "yyyy-MM-dd'T'HH:mm");
    return t.getTime() < Date.now();
  } catch (err) { return false; }
}

function jornada_(j) {
  const p = (Array.isArray(j.partidos) ? j.partidos : []).slice(0, 15).map(function (m) {
    m = m || {};
    const pr = function (v) { return v === '' || v === null || v === undefined ? '' : Math.min(100, Math.max(0, num_(v))); };
    const gl = String(m.g || '');
    return { l: txt_(m.l, 60), v: txt_(m.v, 60), c: txt_(m.c, 40), p1: pr(m.p1), px: pr(m.px), p2: pr(m.p2), o1: signo_(m.o1), o2: signo_(m.o2), o3: signo_(m.o3), g: PLENO.test(gl) ? gl : '' };
  });
  while (p.length < 15) p.push({ l: '', v: '', c: '', p1: '', px: '', p2: '', o1: '', o2: '', o3: '', g: '' });
  const res = (Array.isArray(j.res) ? j.res : []).slice(0, 14).map(signo_);
  while (res.length < 14) res.push('');
  return {
    num: Math.round(num_(j.num)),
    fecha: txt_(j.fecha, 10),
    cierre: txt_(j.cierre, 16),
    coste: j.coste === '' || j.coste === null || j.coste === undefined ? '' : num_(j.coste),
    premio: num_(j.premio),
    plenoK: PLENO.test(String(j.plenoK || '')) ? String(j.plenoK || '') : '',
    resPleno: PLENO.test(String(j.resPleno || '')) ? String(j.resPleno || '') : '',
    res: res,
    partidos: p
  };
}

function hoja_() {
  const ss = SpreadsheetApp.getActive();
  let d = ss.getSheetByName(HOJA_DATOS);
  if (!d) { d = ss.insertSheet(HOJA_DATOS); d.appendRow(['clave', 'json', 'actualizado']); }
  return d;
}
function fila_(clave) {
  const d = hoja_();
  const n = d.getLastRow();
  if (n < 2) return -1;
  const claves = d.getRange(2, 1, n - 1, 1).getValues();
  for (let i = 0; i < claves.length; i++) if (claves[i][0] === clave) return i + 2;
  return -1;
}
function getDoc_(clave) {
  const r = fila_(clave);
  if (r < 0) return null;
  try { return JSON.parse(hoja_().getRange(r, 2).getValue()); } catch (err) { return null; }
}
function putDoc_(clave, obj) {
  const d = hoja_();
  const r = fila_(clave);
  const fila = [clave, JSON.stringify(obj), new Date()];
  if (r < 0) d.appendRow(fila); else d.getRange(r, 1, 1, 3).setValues([fila]);
}
function delDoc_(clave) {
  const r = fila_(clave);
  if (r > 0) hoja_().deleteRow(r);
}
function todo_() {
  const out = { jornadas: {}, robledo: {}, pacheco: {}, caja: {}, config: {} };
  const d = hoja_();
  const n = d.getLastRow();
  if (n < 2) return out;
  d.getRange(2, 1, n - 1, 2).getValues().forEach(function (f) {
    const k = String(f[0]), i = k.indexOf('/');
    if (i < 0) return;
    const col = k.slice(0, i), id = k.slice(i + 1);
    if (!out.hasOwnProperty(col)) return;
    try { out[col][id] = JSON.parse(f[1]); } catch (err) { /* fila dañada: se ignora */ }
  });
  return out;
}

/* ---------- jornada 33 (modelo KNIME optimizado, 22/12/2026) ---------- */
function J33_() {
  const fila = function (l, v, c, p1, px, p2, g) { return { l: l, v: v, c: c, p1: p1, px: px, p2: p2, o1: '', o2: '', o3: '', g: g || '' }; };
  return {
    num: 33, fecha: '2027-01-03', cierre: '2027-01-02T14:00', coste: '', premio: 0, plenoK: '0-M', resPleno: '',
    res: ['', '', '', '', '', '', '', '', '', '', '', '', '', ''],
    partidos: [
      fila('Rayo Vallecano', 'Atlético de Madrid', 'Primera', 22.1, 24.4, 53.5, '1-2'),
      fila('Levante', 'Valencia', 'Primera', 39.2, 31.2, 29.6, '1-1'),
      fila('Real Sociedad', 'Osasuna', 'Primera', 51.1, 26, 23, '1-1'),
      fila('Villarreal', 'Sevilla', 'Primera', 56.1, 21.7, 22.2, 'M-1'),
      fila('Real Madrid', 'Getafe', 'Primera', 84.1, 10.3, 5.6, 'M-0'),
      fila('Málaga', 'Elche', 'Primera', 20.9, 30.9, 48.3, '1-2'),
      fila('Racing Santander', 'Athletic Club', 'Primera', 23.3, 30.1, 46.6, '1-2'),
      fila('Celta', 'Deportivo', 'Primera', 46, 30.2, 23.8, '1-1'),
      fila('Betis', 'Alavés', 'Primera', 56.6, 21.1, 22.3, '1-1'),
      fila('Girona', 'Sabadell', 'Segunda', 56.4, 26.6, 17, '1-0'),
      fila('Valladolid', 'Burgos', 'Segunda', 33.2, 32.6, 34.2, '1-1'),
      fila('Granada', 'Almería', 'Segunda', 35, 32.8, 32.2, '1-1'),
      fila('Las Palmas', 'Tenerife', 'Segunda', 47.3, 29.2, 23.6, '1-1'),
      fila('Real Oviedo', 'Castellón', 'Segunda', 20, 26.6, 53.4, '0-1'),
      fila('Espanyol', 'Barcelona', 'Primera · Pleno al 15', 14.2, 16, 69.8, '0-M')
    ]
  };
}
