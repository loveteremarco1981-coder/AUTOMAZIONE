'use strict';
/* ============================================================
   CASA · AUTOMAZIONE — app riscritta da zero (dicembre 2026)

   Un solo file, un solo stile (vetro), cinque sezioni:
   Casa · Scene · Persone · Log · Impostazioni.

   - Parla con lo script (Apps Script) come prima: stessi comandi.
   - config.js non viene toccato.
   - Delle tapparelle e delle telecamere si mostra l'ULTIMO COMANDO
     INVIATO, mai uno stato reale (non è noto).
   - La chiave di accesso si chiede una volta per dispositivo.

   Aspetto: adattato da «Hovira — Glassmorphism Smart Home Dashboard»,
   pezzo gratuito di Code and Chill (licenza MIT), senza React né foto.

   L'app precedente resta in classica.html (programma dei termostati,
   editor delle scene, grafici, luci di Natale).
   ============================================================ */

/* ---------- utilità ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = s => { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
const num = n => (n === null || n === undefined || n === '' || isNaN(Number(n)) ? '—' : String(Math.round(Number(n) * 10) / 10).replace('.', ','));
const ora = ms => new Date(Number(ms)).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
const mem = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (_) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
  del(k) { try { localStorage.removeItem(k); } catch (_) {} },
  json(k, d) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v === null ? d : v; } catch (_) { return d; } },
};
// "07:34" da un orario o da una data completa
function oraDi(v) {
  const s = String(v || '');
  if (/T\d{2}:\d{2}/.test(s) && !isNaN(new Date(s).getTime())) return ora(new Date(s).getTime());
  const x = /(\d{1,2}):(\d{2})/.exec(s);
  return x ? x[1].padStart(2, '0') + ':' + x[2] : '—';
}
function quando(ts) {
  const d = new Date(Number(ts)), oggi = new Date();
  if (d.toDateString() === oggi.toDateString()) return `alle ${ora(ts)}`;
  const ieri = new Date(oggi); ieri.setDate(oggi.getDate() - 1);
  if (d.toDateString() === ieri.toDateString()) return `ieri alle ${ora(ts)}`;
  return `il ${d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })} alle ${ora(ts)}`;
}

/* ---------- icone ---------- */
const ICONE = {
  up:       '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
  down:     '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  play:     '<polygon points="6 3 20 12 6 21 6 3"/>',
  power:    '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/>',
  leaf:     '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  plane:    '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  shield:   '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  refresh:  '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  camera:   '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  video:    '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  chart:    '<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 5-7"/>',
  users:    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  cloud:    '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  drop:     '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.100 5 13 5 15a7 7 0 0 0 7 7z"/>',
  clock:    '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  tree:     '<path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z"/><path d="M12 22v-3"/>',
  thermo:   '<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>',
  shutter:  '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>',
  check:    '<path d="M20 6 9 17l-5-5"/>',
  x:        '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  chevron:  '<path d="m9 18 6-6-6-6"/>',
  phone:    '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
  alert:    '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  bell:     '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  palette:  '<circle cx="13.5" cy="6.5" r=".6"/><circle cx="17.5" cy="10.5" r=".6"/><circle cx="8.5" cy="7.5" r=".6"/><circle cx="6.5" cy="12.5" r=".6"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
  lock:     '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  moon:     '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  door:     '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
  home:     '<path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z"/><path d="M9 21V12h6v9"/>',
  sun:      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  cloudsun: '<path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>',
  fog:      '<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 17H7"/><path d="M17 21H9"/>',
  rain:     '<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>',
  snow:     '<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M8 15h.01"/><path d="M8 19h.01"/><path d="M12 17h.01"/><path d="M12 21h.01"/><path d="M16 15h.01"/><path d="M16 19h.01"/>',
  storm:    '<path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973"/><path d="m13 12-3 5h4l-3 5"/>',
  list:     '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  gear:     '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  wifi:     '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>',
  search:   '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
};
const ico = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE[n] || ICONE.play}</svg>`;
function icoMeteo(code) {
  const n = parseInt(code, 10);
  if (isNaN(n)) return ico('thermo');
  if (n === 0) return ico('sun');
  if (n <= 3) return ico('cloudsun');
  if (n <= 48) return ico('fog');
  if (n <= 67) return ico('rain');
  if (n <= 77) return ico('snow');
  if (n <= 82) return ico('rain');
  return ico('storm');
}
const LOGO = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M24 78V46L50 24l26 22v32" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="57" r="9" fill="#ffd27a"/></svg>';

/* ---------- stato dell'app ---------- */
const S = {
  m: null,            // ultimo modello ricevuto dallo script
  vista: 'casa',
  piano: 'giorno',
  wx: null,           // meteo letto dal telefono
  online: true,
  carico: false,
  trascina: false,
  log: [], logF: 'all', logQ: '', logTs: 0, logErr: false,
  chiavePrima: null,
  wxInviato: 0,
};
const SEZIONI = [['casa', 'home', 'Casa'], ['scene', 'play', 'Scene'], ['persone', 'users', 'Persone'], ['log', 'list', 'Log'], ['imp', 'gear', 'Altro']];
const PIANI = [['giorno', '3° piano'], ['notte', '4° piano']];
const TONI = {
  verde: ['#7fcf98', '#0d2716'], corallo: ['#f0a184', '#3a160b'], ambra: ['#ecc76a', '#33240a'],
  viola: ['#b9a6f2', '#1f1640'], blu: ['#8fbcf0', '#0d2140'],
};
const TONO_SCENA = { amber: 'ambra', blue: 'blu', green: 'verde', purple: 'viola', red: 'corallo' };
const SCENE_BASE = [
  { id: 'buongiorno', label: 'Buongiorno', sub: 'Alza e programma', icon: 'sun', tone: 'amber',
    steps: [{ event: 'alza_tutto', params: { manual: 'TRUE' } }, { event: 'termostato_auto' }, { event: 'ezviz_interne_off' }] },
  { id: 'esco', label: 'Esco', sub: 'Chiudi, ridotta, cam', icon: 'door', tone: 'blue',
    steps: [{ event: 'abbassa_tutto', params: { manual: 'TRUE' } }, { event: 'eco_termostato' }, { event: 'ezviz_interne_on' }] },
  { id: 'rientro', label: 'Rientro', sub: 'Programma, cam off', icon: 'home', tone: 'green',
    steps: [{ event: 'termostato_auto' }, { event: 'ezviz_interne_off' }] },
  { id: 'notte', label: 'Notte', sub: 'Chiudi e cam esterne', icon: 'moon', tone: 'purple',
    steps: [{ event: 'abbassa_tutto', params: { manual: 'TRUE' } }, { event: 'ezviz_esterne_on' }, { event: 'ezviz_interne_off' }] },
];
const PASSI = {
  alza_tutto: 'Alza le tapparelle', abbassa_tutto: 'Abbassa le tapparelle', piante: 'Tapparelle per le piante',
  termostato_auto: 'Termostati: riprende il programma', eco_termostato: 'Termostati in Ridotta', off_termostato: 'Spegne i termostati',
  ezviz_interne_on: 'Accende le cam interne', ezviz_interne_off: 'Spegne le cam interne',
  ezviz_esterne_on: 'Accende le cam esterne', ezviz_esterne_off: 'Spegne le cam esterne',
  accendi_clima: 'Accende il condizionatore', spegni_clima: 'Spegne il condizionatore',
  clima_inverno: 'Condizionatore in inverno (caldo)', clima_estate: 'Condizionatore in estate (freddo)',
};
const solaLettura = () => !!(S.m && S.m.role === 'ro');
const termo = () => (S.m && S.m.termostato && S.m.termostato.zone ? S.m.termostato : null);
const vimar = t => !!(t && t.regola === 'vimar');

/* ---------- avvisi brevi ---------- */
let _toastT = 0;
function toast(msg, tipo, ms, azione) {
  const el = $('#toast'); if (!el) return;
  clearTimeout(_toastT);
  el.className = 'show ' + (tipo || 'info');
  el.innerHTML = `<i aria-hidden="true"></i><span>${esc(msg)}</span>${azione ? `<button type="button">${esc(azione.label)}</button>` : ''}`;
  if (azione) el.querySelector('button').addEventListener('click', () => { el.className = ''; azione.fn(); });
  _toastT = setTimeout(() => { el.className = ''; }, ms || (azione ? 8000 : 2600));
}
function tic() { try { if (navigator.vibrate) navigator.vibrate(10); } catch (_) {} }
async function occupato(el, fn) {
  if (!el || el.classList.contains('occupato')) return;
  el.classList.add('occupato'); el.setAttribute('aria-busy', 'true');
  try { return await fn(); } finally { el.classList.remove('occupato'); el.removeAttribute('aria-busy'); }
}

/* ============================================================
   RETE — richiesta normale senza cookie (così con più account Google
   nel browser non finisce sull'account sbagliato); se non va, JSONP.
   ============================================================ */
const chiave = () => mem.get('ui_key', '');
let _cb = 0, _soloJsonp = false;
function viaScript(url) {
  return new Promise((ok, no) => {
    const id = '__cb_' + (++_cb), el = document.createElement('script');
    const fine = () => { clearTimeout(t); try { delete window[id]; el.remove(); } catch (_) {} };
    const t = setTimeout(() => { fine(); no(new Error('timeout')); }, 15000);
    window[id] = d => { fine(); ok(d); };
    const k = chiave();
    el.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + id + (k ? '&key=' + encodeURIComponent(k) : '') + '&_=' + Date.now();
    el.onerror = () => { fine(); no(new Error('rete')); };
    document.head.appendChild(el);
  });
}
async function viaFetch(url) {
  const k = chiave();
  const u = url + (url.includes('?') ? '&' : '?') + (k ? 'key=' + encodeURIComponent(k) + '&' : '') + '_=' + Date.now();
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), 12000) : 0;
  try {
    const r = await fetch(u, { credentials: 'omit', cache: 'no-store', redirect: 'follow', signal: ctl ? ctl.signal : undefined });
    if (!r.ok) throw new Error('http ' + r.status);
    return JSON.parse(await r.text());
  } finally { clearTimeout(t); }
}
async function chiedi(url) {
  if (!_soloJsonp) {
    try { return await viaFetch(url); } catch (e) { if (e && e.name !== 'AbortError') _soloJsonp = true; }
  }
  return viaScript(url);
}
const negato = d => !!(d && d.error === 'unauthorized');

// Manda un comando allo script. Ritorna la risposta, oppure null se non è partito.
async function comando(evento, parametri, ancheSolaLettura) {
  if (solaLettura() && !ancheSolaLettura) { toast('Sola lettura: con questa chiave non puoi dare comandi.', 'err', 3200); return null; }
  const u = new URL(CONFIG.DOGET_URL);
  u.searchParams.set('event', evento);
  Object.entries(parametri || {}).forEach(([k, v]) => u.searchParams.set(k, String(v)));
  try {
    const d = await chiedi(u.toString());
    if (negato(d)) { mostraBlocco(); return null; }
    if (d && d.error === 'readonly') { toast('Questa chiave è di sola lettura.', 'err', 3200); return null; }
    rete(true);
    return d;
  } catch (_) {
    rete(false);
    toast('Connessione assente. Riprova tra poco.', 'err');
    return null;
  }
}
// Comando verso IFTTT: dice "inviato" oppure propone Riprova
async function invia(evento, parametri, okMsg, riprova) {
  const r = await comando(evento, parametri);
  if (!r) return null;
  if (r.ok === false) { toast('IFTTT non ha confermato il comando.', 'err', 8000, riprova ? { label: 'Riprova', fn: riprova } : null); return null; }
  if (r.result && r.result.manuale) toast('Gestione manuale attiva: nessun comando ai termostati.', 'info', 4000);
  else if (okMsg) toast(okMsg, 'ok');
  return r;
}

function rete(ok) {
  S.online = ok;
  document.body.classList.toggle('offline', !ok);
  disegnaTesta();
}

/* ---------- caricamento ---------- */
let _ricaricaT = 0;
function ricarica(ms) { clearTimeout(_ricaricaT); _ricaricaT = setTimeout(() => carica(), ms || 800); }

async function carica(aMano) {
  if (S.carico || !$('#blocco').hidden) return;
  S.carico = true;
  $('#btn-aggiorna').classList.add('gira');
  try {
    const m = await chiedi(CONFIG.DOGET_URL);
    if (negato(m)) { mostraBlocco(); return; }
    if (!m || m.ok === false) throw new Error((m && m.error) || 'risposta non valida');
    S.m = m;
    if (S.climaAttesa && m.clima) Object.assign(m.clima, S.climaAttesa);   // una regolazione ancora in partenza non torna indietro
    mem.set('ui_last_model', JSON.stringify(m)); mem.set('ui_last_ts', String(Date.now()));
    rete(true);
    disegna();
    // la sera, alla prima apertura: "Domani a che ora ti alzi?" (una volta per sessione, se nessun altro foglio è aperto)
    if (!S.svegliaVista && svegliaDaChiedere() && (!$('#foglio') || $('#foglio').hidden)) apriSveglia();
    if (aMano) toast('Dati aggiornati', 'ok', 1600);
    meteoTelefono();
    if (S.vista === 'log' || Date.now() - S.logTs > 5 * 60000) caricaLog(true);
  } catch (e) {
    rete(false);
    if (!S.m) disegna();
    else if (aMano) toast('Aggiornamento non riuscito', 'err');
  } finally {
    S.carico = false;
    $('#btn-aggiorna').classList.remove('gira');
  }
}

async function caricaLog(silenzioso) {
  S.logTs = Date.now();
  try {
    const d = await chiedi(CONFIG.DOGET_URL + '?logs=1');
    if (negato(d)) { mostraBlocco(); return; }
    S.log = (d && d.logs) || [];
    S.logErr = false;
  } catch (_) { S.logErr = true; if (!silenzioso) toast('Log non caricato', 'err'); }
  disegnaDock();
  if (S.vista === 'log') disegnaElencoLog();
}

// Meteo letto dal telefono (Open-Meteo) e passato allo script al massimo ogni 10 minuti
async function meteoTelefono() {
  const w = CONFIG.WEATHER || {};
  if (!w.lat || !w.lon) return;
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + encodeURIComponent(w.lat) + '&longitude=' + encodeURIComponent(w.lon) +
      '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=' + encodeURIComponent(w.tz || 'Europe/Rome'));
    if (!r.ok) return;
    const c = (await r.json()).current || {};
    S.wx = { tempC: c.temperature_2m ?? null, humidity: c.relative_humidity_2m ?? null, windKmh: c.wind_speed_10m ?? null, icon: String(c.weather_code ?? '') };
    disegnaTesta();
    if (S.vista === 'casa') disegna();
    if (solaLettura() || Date.now() - S.wxInviato < 10 * 60000) return;
    S.wxInviato = Date.now();
    const u = new URL(CONFIG.DOGET_URL);
    u.searchParams.set('event', 'update_weather');
    if (S.wx.tempC != null) u.searchParams.set('temp', Math.round(S.wx.tempC));
    if (S.wx.humidity != null) u.searchParams.set('hum', Math.round(S.wx.humidity));
    if (S.wx.windKmh != null) u.searchParams.set('wind', Math.round(S.wx.windKmh));
    chiedi(u.toString()).catch(() => {});
  } catch (_) {}
}
function meteo() {
  const b = (S.m && S.m.weather) || {};
  const w = S.wx || {};
  return {
    tempC: w.tempC ?? b.tempC ?? null,
    humidity: w.humidity ?? b.humidity ?? null,
    windKmh: w.windKmh ?? b.dashboardWindKmh ?? b.windKmh ?? null,
    icon: w.icon ?? '',
  };
}

/* ============================================================
   COSA SI SA DELLA CASA
   ============================================================ */
function statoCasa() {
  const st = String((S.m && S.m.state) || '').toUpperCase();
  return st.startsWith('COMFY') ? 'Comfort' : st.startsWith('SECURITY') ? 'Casa vuota' : '—';
}
const persone = () => (S.m && Array.isArray(S.m.people) ? S.m.people : []);

/* Tapparelle: ultimo comando inviato (da questo telefono o registrato dallo script) */
function ultimaTapparella() {
  let rec = mem.json('ui_shutter_last', {}).ALL || null;
  const sh = S.m && S.m.shutters;
  if (sh && Number(sh.since)) {
    const st = String(sh.state || '').toUpperCase();
    const dir = /PIANT/.test(st) ? 'piante' : /DOWN|CHIUS|ABBASS|CLOSE/.test(st) ? 'down' : 'up';
    if (st && (!rec || Number(sh.since) > rec.ts)) rec = { dir, ts: Number(sh.since) };
  }
  return rec;
}
function segnaTapparella(dir) {
  const log = mem.json('ui_shutter_last', {});
  log.ALL = { dir, ts: Date.now() };
  mem.set('ui_shutter_last', JSON.stringify(log));
}
const TAPP_TXT = { up: 'Apertura inviata', down: 'Chiusura inviata', piante: 'Apertura per le piante inviata' };

/* Telecamere: seguono lo stato della casa; un comando dato da qui vale finché lo stato non cambia */
function cam(key) {
  const stato = String((S.m && S.m.state) || '').toUpperCase();
  const daStato = key === 'int' ? stato.startsWith('SECURITY') : (stato.startsWith('SECURITY') || stato === 'COMFY_NIGHT');
  const rec = mem.json('ui_cam_last', {})[key];
  if (rec && rec.stato === stato && Date.now() - rec.ts < 24 * 3600e3) return { on: !!rec.on, ts: rec.ts };
  return { on: daStato, ts: null };
}
function segnaCam(evento) {
  const x = /^ezviz_(interne|esterne)_(on|off)$/.exec(evento); if (!x) return;
  const log = mem.json('ui_cam_last', {});
  log[x[1] === 'interne' ? 'int' : 'est'] = { on: x[2] === 'on', ts: Date.now(), stato: String((S.m && S.m.state) || '').toUpperCase() };
  mem.set('ui_cam_last', JSON.stringify(log));
}

/* Condizionatore: l'ultimo comando mandato da questo telefono, non uno stato letto dall'apparecchio.
   modo: 'inverno' (riscaldamento), 'estate' (raffreddamento) oppure '' se acceso senza stagione */
const CLIMA_EVENTI = { clima_inverno: 'inverno', clima_estate: 'estate', accendi_clima: '', spegni_clima: null };
const CLIMA_TXT = { clima_inverno: 'Condizionatore: inverno inviato', clima_estate: 'Condizionatore: estate inviato', accendi_clima: 'Condizionatore: accensione inviata', spegni_clima: 'Condizionatore: spegnimento inviato' };
function clima() {
  /* se lo script tiene il conto (auto clima installato) vale il suo, uguale su tutti i telefoni */
  const sc = S.m && S.m.clima;
  if (sc && sc.ts) return { on: !!sc.acceso, modo: sc.acceso === 'inverno' || sc.acceso === 'estate' ? sc.acceso : '', ts: sc.ts, da: sc.da || '' };
  const rec = mem.json('ui_clima_last', null);
  return rec && rec.ts ? { on: !!rec.on, modo: rec.on ? (rec.modo || '') : '', ts: rec.ts, da: '' } : { on: false, modo: '', ts: null, da: '' };
}
const climaStato = c => (!c.on ? 'Spento' : c.modo === 'inverno' ? 'Acceso · inverno' : c.modo === 'estate' ? 'Acceso · estate' : 'Acceso');
/* Comandi del condizionatore: si aprono in un foglio toccando la scheda, così la pagina Casa resta pulita */
function climaFoglioHtml() {
  const c = clima(), dis = solaLettura() ? 'disabled' : '';
  const voce = (ev, nome, icona, attivo) => `<button type="button" class="${attivo ? 'on' : ''}" data-clima="${ev}" aria-pressed="${attivo}" ${dis}>${ico(icona)}${nome}</button>`;
  return `<div class="foglio-clima">
    <div class="scelta tre" role="group" aria-label="Condizionatore">${voce('clima_inverno', 'Inverno', 'sun', c.on && c.modo === 'inverno')}${voce('clima_estate', 'Estate', 'snow', c.on && c.modo === 'estate')}${voce('spegni_clima', 'Spento', 'power', !c.on && !!c.ts)}</div>
    <div class="piede">${ico(c.on ? 'check' : 'x')}<b>${climaStato(c)}</b>
      <small>${c.ts ? `${c.da === 'uscita' ? 'Spento all’uscita di casa' : c.on ? 'Accensione inviata' : 'Spegnimento inviato'} ${quandoClima(c.ts)}${c.da === 'auto' ? ' · automatico' : ''}` : 'Nessun comando finora'}${S.m.clima && S.m.clima.spinta ? ` · 3° piano al massimo fino alle ${ora(S.m.clima.spinta.fino)}` : ''}</small></div>
    ${autoClimaHtml(dis)}
  </div>`;
}
function apriClima() { tic(); S.foglioClima = true; apriFoglio('Condizionatore', climaFoglioHtml()); }
function aggiornaFoglioClima() {
  const f = $('#foglio'), corpo = $('#foglio-corpo');
  if (!S.foglioClima || !f || f.hidden || !corpo || !$('.foglio-clima', corpo)) { S.foglioClima = false; return; }
  corpo.innerHTML = climaFoglioHtml();
}
/* Riquadro "Auto" del condizionatore: levetta e le due soglie decise dall'utente */
function autoClimaHtml(dis) {
  const k = S.m && S.m.clima;
  if (!k) return '';
  const lim = k.limiti || { caldo: [10, 24], freddo: [22, 35] };
  const soglia = (campo, etichetta) => `<div class="soglia"><span>${etichetta}</span>
      <div class="passi-num"><button type="button" data-soglia="${campo}" data-passo="-0.5" aria-label="${etichetta}: diminuisci" ${dis || k[campo] <= lim[campo][0] ? 'disabled' : ''}>−</button>
      <button type="button" class="valore" data-rotella="${campo}" aria-label="${etichetta}: ${num(k[campo])} gradi, tocca per scegliere" ${dis}>${num(k[campo])}°</button>
      <button type="button" data-soglia="${campo}" data-passo="0.5" aria-label="${etichetta}: aumenta" ${dis || k[campo] >= lim[campo][1] ? 'disabled' : ''}>+</button></div></div>`;
  let nota;
  if (!k.attivo) nota = 'Da attivare una volta in Apps Script: esegui «attivaAutoClima».';
  else if (!k.auto) nota = 'Spento: il condizionatore si comanda solo a mano.';
  else if (k.sospeso) nota = `Sospeso: ${k.sospeso === 'override' ? 'Override' : 'Vacanza'} attivo, l’automatico non manda comandi.`;
  else {
    const pezzi = [k.temp != null ? (k.fonte === 'esterna' ? `Decide con la temperatura esterna: ${num(k.temp)}°` : `In casa ${num(k.temp)}°`) : 'Nessuna temperatura disponibile: l’Auto non accende'];
    if (k.blocco) pezzi.push('spento a mano: riparte dopo la prossima uscita');
    else if (k.pre) pezzi.push('acceso prima del rientro');
    else if (k.rientriOggi && k.rientriOggi.length) pezzi.push(`rientro abituale oggi ${k.rientriOggi.join(', ')}`);
    else pezzi.push('sto ancora imparando gli orari di rientro');
    if (k.partenzaOggi) pezzi.push(`oggi lavora dalle ${k.partenzaOggi} alle ${k.fineOggi || '23:00'}${k.uscitaAbituale ? ` (uscita abituale ${k.uscitaAbituale})` : ''}${k.festivo && !k.svegliaOggi ? ' (periodo festivo)' : ''}`);
    nota = pezzi.join(' · ');
  }
  const limW = k.limitiWeekend || ['05:00', '14:00'];
  const passoOra = (campo, nome) => `<div class="soglia"><span>${nome}</span>
      <div class="passi-num"><button type="button" data-orario="${campo}" data-passo="-30" aria-label="${nome}: prima" ${dis || k[campo] <= limW[0] ? 'disabled' : ''}>−</button>
      <button type="button" class="valore" data-rotella="${campo}" aria-label="${nome} ${esc(k[campo])}, tocca per scegliere" ${dis}>${esc(k[campo])}</button>
      <button type="button" data-orario="${campo}" data-passo="30" aria-label="${nome}: dopo" ${dis || k[campo] >= limW[1] ? 'disabled' : ''}>+</button></div></div>`;
  const orario = k.weekend ? `${passoOra('weekend', 'Sabato e domenica dalle')}
      ${k.festivoOra ? `<div class="auto-riga festivo"><div><b>Periodo festivo</b><small>${k.festivo ? 'Attivo: tutti i giorni dall’ora qui sotto' : 'Per ferie e feste: stesso orario tutti i giorni'}</small></div>
        <label class="inter"><input type="checkbox" data-festivo ${k.festivo ? 'checked' : ''} ${dis} aria-label="Periodo festivo"><span></span></label></div>
      ${k.festivo ? passoOra('festivoOra', 'Nei giorni festivi dalle') : ''}` : ''}
      <p class="auto-orari">${k.festivo ? 'Con il periodo festivo attivo le uscite del mattino non vengono imparate.' : `Dal lunedì al venerdì parte da solo 2 ore prima della prima uscita abituale${k.uscitaAbituale ? '' : ' (finché la impara: dalle 06:00)'}.`} Alle ${esc(k.fineOggi || '23:00')} spegne.</p>` : '';
  return `<div class="auto-clima${k.auto ? ' attivo' : ''}">
      <div class="auto-riga"><div><b>Auto</b><small>Accende da solo in base alle tue temperature</small></div>
        <label class="inter"><input type="checkbox" data-autoclima ${k.auto ? 'checked' : ''} ${dis} aria-label="Auto clima"><span></span></label></div>
      ${soglia('caldo', 'Caldo se sotto')}${soglia('freddo', 'Freddo se sopra')}${orario}
      <p class="auto-nota">${esc(nota)}</p>
      ${k.auto && k.attivo && k.domani ? `<div class="auto-domani"><span>Domani parte alle <b>${esc(k.domani.partenza)}</b>${k.domani.sveglia ? ` (sveglia ${esc(k.domani.sveglia)} di ${esc(cap(k.domani.chi))})` : ''}</span><button type="button" class="piede-btn" data-sveglia-apri>La mia sveglia</button></div>` : ''}</div>`;
}
function quandoClima(ts) {
  const d = new Date(ts), oggi = new Date();
  if (d.toDateString() === oggi.toDateString()) return `alle ${ora(ts)}`;
  if (d.toDateString() === new Date(Date.now() - 864e5).toDateString()) return `ieri alle ${ora(ts)}`;
  return `il ${d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })} alle ${ora(ts)}`;
}
function segnaClima(evento) {
  if (!(evento in CLIMA_EVENTI)) return;
  const modo = CLIMA_EVENTI[evento];
  mem.set('ui_clima_last', JSON.stringify({ on: modo !== null, modo: modo || '', ts: Date.now() }));
}

/* Termostato di un piano: etichetta di stato */
function statoZona(z, t) {
  if (!z) return ['ign', '—'];
  if (z.modo && /\boff\b|spent|disattiv|stop/i.test(String(z.modo.v))) return ['spento', 'OFF'];
  if (t.manuale) return ['mano', 'MANUALE'];
  if (t.stagione && t.stagione !== 'inverno') return ['ign', 'ESTATE'];
  if (z.hold) return ['mano', 'A MANO'];
  if (z.comando === 'scalda') return ['acceso', vimar(t) ? 'COMFORT' : 'SCALDA'];
  if (z.comando === 'ferma') return [vimar(t) ? 'eco' : 'fermo', vimar(t) ? 'RIDOTTA' : 'FERMO'];
  if (z.comando === 'comfort') return ['acceso', 'COMFORT'];
  if (z.comando === 'ridotta') return ['eco', 'RIDOTTA'];
  return ['ign', '—'];
}

function scene() {
  if (S.m && Array.isArray(S.m.scenes) && S.m.scenes.length) return S.m.scenes;
  const loc = mem.json('ui_scenes', null);
  if (Array.isArray(loc) && loc.length) return loc;
  return CONFIG.SCENES || SCENE_BASE;
}

/* ============================================================
   DISEGNO
   ============================================================ */
function disegnaTesta() {
  const st = $('#testa-stato'); if (!st) return;
  if (!S.m) { st.textContent = S.online ? 'Carico…' : 'Senza connessione'; return; }
  const n = persone().filter(p => p.onlineSmart).length;
  const ts = Number(mem.get('ui_last_ts', 0));
  const vuota = !n && persone().length > 0, stato = statoCasa();
  st.innerHTML = `<i class="vivo${S.online ? '' : ' fermo'}" aria-hidden="true"></i>${vuota ? (stato === 'Casa vuota' ? 'Casa vuota' : `Tutti fuori · ${esc(stato)}`) : `${esc(stato)} · ${n ? `${n} in casa` : 'nessuno in casa'}`}${S.online ? '' : ` · dati delle ${ora(ts)}`}`;
  // tutti fuori: la testata prende il rosso delle persone fuori casa
  const testa = $('#testa');
  if (testa) {
    testa.classList.toggle('vuota', vuota);
    if (vuota) { testa.style.setProperty('--bg', TONI.corallo[0]); testa.style.setProperty('--ink-tono', TONI.corallo[1]); }
  }
  const w = meteo(), p = $('#testa-meteo');
  p.hidden = w.tempC == null;
  p.innerHTML = `${icoMeteo(w.icon)}${num(w.tempC)}°`;
}

function disegnaDock() {
  const err = S.log.some(x => erroreLog(x) && Date.now() - new Date(x.ts).getTime() < 24 * 3600e3);
  $('#dock').innerHTML = SEZIONI.map(([id, ic, nome]) =>
    `<button type="button" class="${S.vista === id ? 'on' : ''}" data-vista="${id}" ${S.vista === id ? 'aria-current="page"' : ''}>${ico(ic)}<span>${nome}</span>${id === 'log' && err ? '<i class="punto" aria-label="Ci sono errori"></i>' : ''}</button>`).join('');
}

// ---- Controlli dello script: comandi non riusciti, uscite notturne ignorate, crediti IFTTT ----
const NOMI_EVENTO = {
  alza_tutto: 'Alza tapparelle', abbassa_tutto: 'Abbassa tapparelle', piante: 'Posizione piante',
  clima_inverno: 'Condizionatore inverno', clima_estate: 'Condizionatore estate', spegni_clima: 'Spegni condizionatore',
  clima_p3_normale: 'Condizionatore 3° piano', off_termostato: 'Spegni termostati', eco_termostato: 'Ridotta termostati',
  termostato_auto: 'Programma termostati', ezviz_interne_on: 'Accendi telecamere interne', ezviz_interne_off: 'Spegni telecamere interne',
  ezviz_esterne_on: 'Accendi telecamere esterne', ezviz_esterne_off: 'Spegni telecamere esterne'
};
// quelli che si possono rimandare dall'app con un tocco
const RIPROVABILI = ['alza_tutto', 'abbassa_tutto', 'piante', 'clima_inverno', 'clima_estate', 'spegni_clima', 'off_termostato', 'eco_termostato', 'termostato_auto', 'ezviz_interne_on', 'ezviz_interne_off', 'ezviz_esterne_on', 'ezviz_esterne_off'];
function nomeEvento(e) { return NOMI_EVENTO[e] || String(e || '').replace(/_/g, ' '); }
function vistiLeggi() { try { return JSON.parse(localStorage.getItem('ui_visti') || '[]') || []; } catch (_) { return []; } }
function vistoSegna(id) { try { const v = vistiLeggi().filter(x => x !== id); v.push(id); localStorage.setItem('ui_visti', JSON.stringify(v.slice(-30))); } catch (_) {} if (!S.visti) S.visti = []; S.visti.push(id); }
function visto(id) { return (S.visti || []).includes(id) || vistiLeggi().includes(id); }
function numero(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+$)/g, '.'); }
function creditiInfo() {
  const c = S.m && S.m.controlli && S.m.controlli.crediti;
  if (!c || !c.mese) return null;
  return { ...c, oltre: c.previsti > c.mese, quasi: c.usati > c.mese * 0.8 };
}
function creditiTesto() {
  const c = creditiInfo(); if (!c) return '—';
  return `circa ${numero(c.usati)} di ${numero(c.mese)} · a fine mese ${numero(c.previsti)}`;
}
function avvisiControlli() {
  const k = S.m && S.m.controlli; if (!k) return '';
  const ro = solaLettura();
  let html = '';
  (k.falliti || []).forEach(x => {
    const id = 'f' + x.evento + x.ts; if (visto(id)) return;
    const puo = !ro && RIPROVABILI.includes(x.evento);
    html += `<div class="avviso forte">${ico('alert')}<span><b>Comando non riuscito: ${esc(nomeEvento(x.evento))}</b> alle ${esc(ora(Number(x.ts)))}.</span>${puo ? `<button type="button" class="btn" data-riprova-ev="${esc(x.evento)}" data-visto="${esc(id)}">Riprova</button>` : ''}<button type="button" class="chiudi" data-visto="${esc(id)}" aria-label="Nascondi l’avviso">${ico('x')}</button></div>`;
  });
  (k.usciteIgnorate || []).forEach(x => {
    const id = 'u' + x.nome + x.ts; if (visto(id)) return;
    const p = ((S.m.people) || []).find(q => String(q.name).toLowerCase() === String(x.nome).toLowerCase());
    if (p && !p.onlineSmart) return;                     // nel frattempo è uscito davvero
    html += `<div class="avviso">${ico('lock')}<span><b>Uscita di ${esc(cap(x.nome))} alle ${esc(ora(Number(x.ts)))} ignorata</b>: ${esc(x.motivo)}.</span>${ro ? '' : `<button type="button" class="btn" data-forza="force_out" data-nome="${esc(x.nome)}" data-visto="${esc(id)}">È uscito</button>`}<button type="button" class="chiudi" data-visto="${esc(id)}" aria-label="Nascondi l’avviso">${ico('x')}</button></div>`;
  });
  const c = creditiInfo();
  if (c && (c.oltre || c.quasi)) {
    const id = 'c' + c.dal + (c.quasi ? 'q' : 'o');
    if (!visto(id)) html += `<div class="avviso forte">${ico('alert')}<span><b>Crediti IFTTT: ${c.quasi ? 'quasi finiti' : 'di questo passo non bastano'}.</b> Usati circa ${numero(c.usati)} di ${numero(c.mese)}, a fine mese ${numero(c.previsti)}.</span><button type="button" class="chiudi" data-visto="${esc(id)}" aria-label="Nascondi l’avviso">${ico('x')}</button></div>`;
  }
  return html;
}

function disegnaAvvisi() {
  const host = $('#avvisi'); if (!host) return;
  const a = (S.m && S.m.ifttt && S.m.ifttt.avvisi) || [];
  let html = '';
  if (solaLettura()) html += `<div class="avviso">${ico('lock')}<span>Sola lettura: con questa chiave puoi guardare ma non dare comandi.</span></div>`;
  if (a.length) {
    html += `<div class="avviso forte">${ico('alert')}<span><b>IFTTT ha perso l’accesso a ${esc(a.map(x => x.servizio || x).join(', '))}.</b> Ricollegalo dall’app IFTTT, poi tocca Fatto.</span>${solaLettura() ? '' : '<button type="button" class="btn" data-ifttt>Fatto</button>'}</div>`;
  }
  html += avvisiControlli();
  if (S.svegliaVista && svegliaDaChiedere()) html += `<div class="avviso">${ico('clock')}<span>Domani a che ora ti alzi?</span><button type="button" class="btn" data-sveglia-apri>Rispondi</button></div>`;
  host.innerHTML = html;
}

function disegna() {
  disegnaTesta(); disegnaDock(); disegnaAvvisi();
  if (S.foglioClima) aggiornaFoglioClima();
  const v = $('#vista'); if (!v || S.trascina) return;
  // non si ridisegna mentre stai scrivendo in un campo
  const att = document.activeElement;
  if (att && v.contains(att) && /^(INPUT|SELECT|TEXTAREA)$/.test(att.tagName) && att.type !== 'checkbox') return;
  document.body.dataset.piano = S.vista === 'casa' ? S.piano : 'giorno';
  if (!S.m) {
    v.innerHTML = S.online
      ? `<div class="griglia">${'<div class="scheda scheletro"></div>'.repeat(4)}</div>`
      : `<div class="scheda vuoto"><p>Impossibile caricare i dati. Controlla la connessione.</p><button type="button" class="btn pieno" data-riprova>Riprova</button></div>`;
    return;
  }
  const sc = $('#scorri'), y = sc.scrollTop;
  v.dataset.vista = S.vista;
  v.innerHTML = ({ casa: vistaCasa, scene: vistaScene, persone: vistaPersone, log: vistaLog, imp: vistaImp })[S.vista]();
  if (S.vista === 'casa') legaQuadrante();
  if (S.vista === 'log') disegnaElencoLog();
  sc.scrollTop = y;
}

function vai(vista) {
  if (S.vista === vista) { $('#scorri').scrollTo({ top: 0, behavior: 'smooth' }); return; }
  S.vista = vista;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  disegna();
  $('#scorri').scrollTop = 0;
  if (vista === 'log' && Date.now() - S.logTs > 30000) caricaLog();
}

/* ---------- Casa ---------- */
const DQ = { A0: 150, SW: 240, CX: 150, CY: 140, R: 112 };
const dqPt = a => [DQ.CX + DQ.R * Math.cos(a * Math.PI / 180), DQ.CY + DQ.R * Math.sin(a * Math.PI / 180)];
const DQ_ARCO = (() => { const [x0, y0] = dqPt(DQ.A0), [x1, y1] = dqPt(DQ.A0 + DQ.SW); return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${DQ.R} ${DQ.R} 0 1 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; })();
const DQ_SCALA = [[58, 160, 240], [79, 208, 138], [241, 210, 74], [243, 148, 54]];
function dqColore(f) {
  f = Math.min(1, Math.max(0, f));
  const p = f * 3, i = Math.min(2, Math.floor(p)), k = p - i;
  return 'rgb(' + DQ_SCALA[i].map((v, j) => Math.round(v + (DQ_SCALA[i + 1][j] - v) * k)).join(', ') + ')';
}
function saluto() {
  const h = new Date().getHours();
  const s = h < 5 ? 'Buonanotte' : h < 12 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : h < 23 ? 'Buonasera' : 'Buonanotte';
  const io = mem.get('ui_io', '');
  return io ? `${s}, ${cap(io)}` : s;
}

function vistaCasa() {
  const m = S.m, t = termo(), ro = solaLettura(), dis = ro ? 'disabled' : '';
  const w = meteo();

  let risc = '';
  if (t) {
    const z = t.zone[S.piano] || {}, c = z.cfg || {};
    const [cls, txt] = statoZona(z, t);
    const lo = 15, hi = Math.max(23, Number(c.base) || 0, (Number(c.comfort) || 0) + 1);
    const ob = typeof z.obiettivo === 'number' ? z.obiettivo : (z.volo ? z.volo.v : c[z.programma]);
    const fresca = z.temp && typeof z.temp.v === 'number' && Date.now() - Number(z.temp.ts || 0) < 3 * 3600e3;
    const fermo = t.manuale || (t.stagione && t.stagione !== 'inverno');
    const attivo = !ro && !vimar(t) && !fermo && ob != null;
    const f = ob != null ? (Math.min(hi, Math.max(lo, ob)) - lo) / (hi - lo) : 0;
    const [kx, ky] = dqPt(DQ.A0 + DQ.SW * f), [x0, y0] = dqPt(DQ.A0), [x1, y1] = dqPt(DQ.A0 + DQ.SW);
    const modo = cls === 'spento' ? 'off' : cls === 'eco' ? 'eco' : cls === 'acceso' || cls === 'fermo' ? 'auto' : '';
    const centro = t.manuale
      ? '<small>Gestione manuale</small><b class="spento">—</b><em>lo comandi tu da casa</em>'
      : `<small>${cls === 'eco' ? 'Ridotta' : cls === 'acceso' && vimar(t) ? 'Comfort' : 'Obiettivo'}</small><b>${ob != null ? num(ob) + '°' : '—'}</b><em>${fresca ? `Stanza ${num(z.temp.v)}°` : vimar(t) ? 'Tenuta dal termostato' : ''}</em>`;
    risc = `
      <section class="scheda risc" style="grid-area:big">
        <div class="capo"><div><h2>Riscaldamento</h2><p><span class="stato ${cls}"><i></i>${txt}</span></p></div>
          <div class="seg" role="group" aria-label="Piano">${PIANI.map(([id, nome]) => `<button type="button" class="${S.piano === id ? 'on' : ''}" data-piano="${id}" aria-pressed="${S.piano === id}">${nome}</button>`).join('')}</div></div>
        <div class="quadrante${attivo ? ' attivo' : ''}" data-lo="${lo}" data-hi="${hi}" data-v="${ob != null ? ob : lo}">
          <svg viewBox="0 0 300 230" role="slider" aria-label="Obiettivo" aria-valuemin="${lo}" aria-valuemax="${hi}" aria-valuenow="${ob != null ? ob : lo}" ${attivo ? 'tabindex="0"' : 'aria-readonly="true"'}>
            <defs><linearGradient id="dq" gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="260" y2="0"><stop offset="0" stop-color="#3aa0f0"/><stop offset=".42" stop-color="#4fd08a"/><stop offset=".7" stop-color="#f1d24a"/><stop offset="1" stop-color="#f39436"/></linearGradient></defs>
            <path d="${DQ_ARCO}" fill="none" stroke="url(#dq)" stroke-width="10" stroke-linecap="round" opacity=".26"/>
            <path class="dq-pieno" d="${DQ_ARCO}" fill="none" stroke="url(#dq)" stroke-width="10" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${(1 - f).toFixed(4)}" opacity="${fermo ? .3 : 1}"/>
            <circle cx="${DQ.CX}" cy="${DQ.CY}" r="${DQ.R - 26}" fill="none" class="dq-anello"/>
            <g class="dq-scritte" aria-hidden="true"><text x="${(x0 - 6).toFixed(1)}" y="${(y0 + 20).toFixed(1)}" text-anchor="middle">${lo}°</text><text x="${(x1 + 6).toFixed(1)}" y="${(y1 + 20).toFixed(1)}" text-anchor="middle">${num(hi)}°</text></g>
            ${ob != null && !fermo ? `<g class="dq-pomello"><circle class="dq-alone" cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="15"/><circle cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="10" fill="#fff"/><circle class="dq-punto" cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="5.5" fill="${dqColore(f)}"/></g>` : ''}
          </svg>
          <div class="dq-centro" aria-hidden="true">${centro}</div>
        </div>
        ${attivo ? '<p class="nota">Trascina il pallino: vale fino al prossimo cambio di fascia.</p>' : ''}
        <div class="tre" role="group" aria-label="Termostati, tutti e due i piani">
          ${[['auto', 'termostato_auto', 'clock', 'Programma'], ['eco', 'eco_termostato', 'moon', 'Ridotta'], ['off', 'off_termostato', 'power', 'Spegni']].map(([id, ev, ic, lab]) =>
            `<button type="button" class="${modo === id ? 'on' : ''}" data-termo="${ev}" aria-pressed="${modo === id}" ${dis}>${ico(ic)}<span>${lab}</span></button>`).join('')}
        </div>
        <p class="nota">I tre pulsanti valgono per tutti e due i piani.</p>
        <button type="button" class="collegamento orari-apri" data-apri-orari>${ico('clock')}<span><b>Orari e temperature</b><small>${esc(orariRiassunto(c))}</small></span>${ico('chevron')}</button>
      </section>`;
  }

  const rec = ultimaTapparella(), dir = rec ? rec.dir : null;
  const tapp = `
    <section class="scheda tapp" style="grid-area:light">
      <div class="capo"><div><h2>Tapparelle</h2><p>${rec ? `${TAPP_TXT[rec.dir] || 'Comando inviato'} ${quando(rec.ts)}` : 'Nessun comando recente'}</p></div></div>
      <div class="barra ${dir || ''}" aria-hidden="true"><span style="width:${dir === 'up' ? 100 : dir === 'piante' ? 42 : dir === 'down' ? 8 : 0}%"></span>${ico('shutter')}<b>${dir === 'up' ? 'Apertura' : dir === 'piante' ? 'Piante' : dir === 'down' ? 'Chiusura' : '—'}</b></div>
      <div class="pillole" role="group" aria-label="Tapparelle">
        ${[['up', 'alza_tutto', 'up', 'Alza'], ['piante', 'piante', 'leaf', 'Piante'], ['down', 'abbassa_tutto', 'down', 'Abbassa']].map(([d, ev, ic, lab]) =>
          `<button type="button" class="${dir === d ? 'on' : ''}" data-tapp="${ev}" data-dir="${d}" ${dis}>${ico(ic)}${lab}</button>`).join('')}
      </div>
    </section>`;

  const tassCam = (key, area, tono, nome, ic) => {
    const c = cam(key), [bg, ink] = TONI[tono];
    return `
      <section class="tassello${c.on ? ' on' : ''}" style="grid-area:${area};--bg:${bg};--ink-tono:${ink}">
        <div class="capo"><div><h2>${nome}</h2><p>Telecamere</p></div>
          <label class="inter"><input type="checkbox" data-cam="${key}" ${c.on ? 'checked' : ''} ${dis} aria-label="Telecamere ${nome.toLowerCase()}"><span></span></label></div>
        <span class="tass-ico" aria-hidden="true">${ico(ic)}</span>
        <div class="piede">${ico(c.on ? 'check' : 'x')}<b>${c.on ? 'Accese' : 'Spente'}</b><small>${c.ts ? `${c.on ? 'Accensione inviata' : 'Spegnimento inviato'} alle ${ora(c.ts)}` : 'Secondo lo stato della casa'}</small></div>
      </section>`;
  };

  const mini = (ev, chiaveM, nome, ic) => {
    const on = !!m[chiaveM];
    return `<button type="button" class="mini${on ? ' on' : ''}" data-inter="${ev}" data-on="${on}" data-nome="${nome}" aria-pressed="${on}" ${dis}>
      <span class="mini-riga"><b>${nome}</b>${ico('power')}</span><span class="mini-ico" aria-hidden="true">${ico(ic)}</span><small>${on ? 'Attiva' : 'Disattiva'}</small></button>`;
  };

  return `<div class="griglia casa${t ? '' : ' senza-risc'}">
    ${risc}${tapp}
    ${tassCam('int', 't1', 'verde', 'Interne', 'camera')}
    ${tassCam('est', 't2', 'corallo', 'Esterne', 'video')}
    <section class="scheda meteo" style="grid-area:wx" data-meteo role="button" tabindex="0" aria-label="Previsioni del tempo">
      <span class="meteo-ico" aria-hidden="true">${icoMeteo(w.icon)}</span>
      <div><p class="muto forte">${esc(saluto())}</p><p class="meteo-t"><b>${num(w.tempC)}°</b><span>fuori</span></p><p class="muto">Umidità ${num(w.humidity)}% · vento ${num(w.windKmh)} km/h</p></div>
      <span class="meteo-vai" aria-hidden="true">${ico('chevron')}</span>
    </section>
    <div class="minis" style="grid-area:small">${mini('set_vacanza', 'vacanza', 'Vacanza', 'plane')}${mini('set_override', 'override', 'Override', 'shield')}</div>
${(() => {
      const c = clima(), [bg, ink] = TONI[c.modo === 'inverno' ? 'ambra' : 'blu'], auto = !!(m.clima && m.clima.auto);
      return `<section class="tassello clima${c.on ? ' on' : ''}" style="grid-area:ac;--bg:${bg};--ink-tono:${ink}" data-apri-clima role="button" tabindex="0" aria-label="Condizionatore: ${climaStato(c)}. Apri i comandi">
      <div class="capo"><span class="clima-ico" aria-hidden="true">${ico(c.modo === 'inverno' ? 'sun' : 'snow')}</span><div><h2>Condizionatore</h2><p>${climaStato(c)}${auto ? ' · Auto' : ''}</p></div>
        <span class="meteo-vai" aria-hidden="true">${ico('chevron')}</span></div>
    </section>`; })()}
  </div>`;
}

function legaQuadrante() {
  const box = $('.quadrante.attivo'); if (!box) return;
  const svg = $('svg', box), pieno = $('.dq-pieno', box), pom = $('.dq-pomello', box), centro = $('.dq-centro b', box);
  const lo = Number(box.dataset.lo), hi = Number(box.dataset.hi), zona = S.piano;
  let v = Number(box.dataset.v), giu = false, cambiato = false, tt = 0;
  const mostra = () => {
    const f = (v - lo) / (hi - lo), [x, y] = dqPt(DQ.A0 + DQ.SW * f);
    pieno.setAttribute('stroke-dashoffset', (1 - f).toFixed(4));
    $$('circle', pom).forEach(c => { c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); });
    $('.dq-punto', pom).setAttribute('fill', dqColore(f));
    centro.textContent = num(v) + '°'; svg.setAttribute('aria-valuenow', v);
  };
  const daPunto = e => {
    const r = svg.getBoundingClientRect();
    const a = (Math.atan2((e.clientY - r.top) / r.height * 230 - DQ.CY, (e.clientX - r.left) / r.width * 300 - DQ.CX) * 180 / Math.PI + 360) % 360;
    let rel = (a - DQ.A0 + 360) % 360;
    if (rel > DQ.SW) rel = rel > DQ.SW + (360 - DQ.SW) / 2 ? 0 : DQ.SW;
    const nv = Math.round((lo + rel / DQ.SW * (hi - lo)) * 2) / 2;
    if (nv !== v) { v = nv; cambiato = true; mostra(); tic(); }
  };
  const manda = async () => {
    S.trascina = false;
    if (!cambiato) return;
    cambiato = false;
    box.classList.add('occupato');
    const r = await comando('set_termostato', { ['volo_' + zona]: v });
    if (r && r.ok !== false) {
      if (r.termostato) S.m.termostato = r.termostato;
      toast(`${zona === 'giorno' ? '3°' : '4°'} piano: ${num(v)}° fino al prossimo cambio di fascia`, 'ok');
    } else if (r) toast(r.error ? `Non salvato: ${r.error}` : 'Lo script non ha registrato la temperatura.', 'err', 3200);
    disegna();
  };
  svg.addEventListener('pointerdown', e => { giu = true; S.trascina = true; try { svg.setPointerCapture(e.pointerId); } catch (_) {} daPunto(e); e.preventDefault(); });
  svg.addEventListener('pointermove', e => { if (giu) daPunto(e); });
  const fine = () => { if (giu) { giu = false; manda(); } };
  svg.addEventListener('pointerup', fine); svg.addEventListener('pointercancel', fine);
  svg.addEventListener('keydown', e => {
    const d = { ArrowUp: .5, ArrowRight: .5, ArrowDown: -.5, ArrowLeft: -.5 }[e.key]; if (!d) return;
    e.preventDefault(); v = Math.min(hi, Math.max(lo, v + d)); cambiato = true; S.trascina = true; mostra();
    clearTimeout(tt); tt = setTimeout(manda, 1000);
  });
}

/* ---------- Previsioni del tempo (foglio) ---------- */
const TEMPO = [[0, 'Sereno'], [1, 'Quasi sereno'], [2, 'Poco nuvoloso'], [3, 'Coperto'], [48, 'Nebbia'], [57, 'Pioviggine'], [65, 'Pioggia'], [67, 'Pioggia gelata'],
  [75, 'Neve'], [77, 'Nevischio'], [82, 'Rovesci'], [86, 'Rovesci di neve'], [99, 'Temporale']];
const tempoTxt = c => { const n = parseInt(c, 10); if (isNaN(n)) return ''; return (TEMPO.find(x => n <= x[0]) || TEMPO[TEMPO.length - 1])[1]; };

/* ---------- ORARI DEL RISCALDAMENTO (programma dei termostati) ----------
   Fasce in Comfort per i feriali e per il weekend, temperature Comfort e Ridotta, piano per piano.
   Si lavora su una bozza: «Salva» manda tutto allo script (set_termostato), come faceva l'app precedente. */
const RISC_LIM = { comfort: [10, 26], ridotta: [8, 26] };
const RISC_GIORNI = [['feriali', 'Dal lunedì al venerdì'], ['weekend', 'Sabato e domenica']];
function hmMin(t) { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; }
function minHm(x) { return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; }
// "06:30-08:30, 17:00-24:00" → [[390, 510], [1020, 1440]]
function fasceLeggi(testo) {
  return String(testo || '').split(/[,;]+/).map(x => x.trim()).filter(Boolean).map(x => {
    const m = /^(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})$/.exec(x);
    if (!m) return null;
    const a = +m[1] * 60 + +m[2]; let b = +m[3] * 60 + +m[4]; if (b === 0) b = 1440;
    return [a, b];
  }).filter(Boolean).sort((x, y) => x[0] - y[0]);
}
function fasceTesto(f) { return f.map(([a, b]) => `${minHm(a)}-${minHm(b)}`).join(', '); }
function fasceErrore(f) {
  for (const [a, b] of f) if (b <= a) return `la fascia ${minHm(a)}–${minHm(b)} finisce prima di cominciare`;
  const o = [...f].sort((x, y) => x[0] - y[0]);
  for (let i = 1; i < o.length; i++) if (o[i][0] < o[i - 1][1]) return `le fasce ${minHm(o[i - 1][0])}–${minHm(o[i - 1][1])} e ${minHm(o[i][0])}–${minHm(o[i][1])} si sovrappongono`;
  return '';
}
function orariRiassunto(c) {
  const f = fasceLeggi(c && c.feriali);
  if (!c || c.comfort == null) return 'Fasce Comfort e Ridotta';
  return `Comfort ${num(c.comfort)}° · Ridotta ${num(c.ridotta)}°${f.length ? ` · feriali ${f.map(([a, b]) => `${minHm(a)}–${minHm(b)}`).join(', ')}` : ''}`;
}
function durataMin(x) { x = Number(x) || 0; const h = Math.floor(x / 60), m = x % 60; return h && m ? `${h} h ${m} min` : h ? (h === 1 ? '1 ora' : `${h} ore`) : `${m} min`; }
function orariBozza() {
  if (S.orari) return S.orari;
  const t = termo() || { zone: {} };
  const z = {};
  PIANI.forEach(([id]) => {
    const c = (t.zone[id] || {}).cfg || {};
    z[id] = { comfort: Number(c.comfort), ridotta: Number(c.ridotta), base: Number(c.base), feriali: fasceLeggi(c.feriali), weekend: fasceLeggi(c.weekend) };
  });
  S.orari = { piano: S.piano || 'giorno', z, cambiato: false, errore: '',
              slim: t.progr === 'slim', slimMin: Number(t.slimMin) || 60 };
  return S.orari;
}
function orariBarra(f) {
  return `<div class="orari-barra" aria-hidden="true">${f.map(([a, b]) => `<i style="left:${(a / 14.4).toFixed(2)}%;width:${((b - a) / 14.4).toFixed(2)}%"></i>`).join('')}</div>
    <div class="orari-tacche" aria-hidden="true"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>`;
}
function orariHtml() {
  const o = orariBozza(), t = termo() || {}, dis = solaLettura() ? 'disabled' : '';
  const p = o.piano, z = o.z[p], nomeP = (PIANI.find(x => x[0] === p) || [, ''])[1], altro = PIANI.find(x => x[0] !== p) || [];
  const gradi = (campo, nome) => `<div class="soglia"><span>${nome}</span>
      <button type="button" class="valore" data-orari-gradi="${campo}" aria-label="${nome} ${num(z[campo])} gradi, tocca per scegliere" ${dis}>${isFinite(z[campo]) ? num(z[campo]) + '°' : '—'}</button></div>`;
  const giorni = RISC_GIORNI.map(([k, nome]) => `
    <div class="orari-blocco">
      <div class="orari-titolo"><b>${nome}</b><small>${z[k].length ? 'In Comfort in queste ore, Ridotta nel resto del giorno' : 'Nessuna fascia: tutto il giorno in Ridotta'}</small></div>
      ${orariBarra(z[k])}
      ${z[k].map(([a, b], i) => `<div class="fascia">
        <button type="button" class="valore" data-fascia="${k}:${i}:0" aria-label="Inizio fascia ${i + 1}: ${minHm(a)}" ${dis}>${minHm(a)}</button><span>–</span>
        <button type="button" class="valore" data-fascia="${k}:${i}:1" aria-label="Fine fascia ${i + 1}: ${minHm(b)}" ${dis}>${minHm(b)}</button>
        <button type="button" class="fascia-via" data-fascia-via="${k}:${i}" aria-label="Togli la fascia ${minHm(a)}–${minHm(b)}" ${dis}>${ico('x')}</button></div>`).join('')}
      ${z[k].length < 6 ? `<button type="button" class="btn fascia-nuova" data-fascia-nuova="${k}" ${dis}>Aggiungi fascia</button>` : ''}
    </div>`).join('');
  const note = [];
  if (t.manuale) note.push('Adesso è attiva la gestione manuale: gli orari si salvano, ma lo script non li applica finché non la spegni (Altro → Automazioni).');
  else if (t.stagione && t.stagione !== 'inverno') note.push('Adesso è primavera-estate: il programma riparte con l’autunno-inverno.');
  note.push('Valgono quando i termostati sono su Programma. Con Ridotta o Spegni gli orari vengono ignorati.');
  return `<div class="foglio-orari">
    <div class="seg" role="group" aria-label="Piano">${PIANI.map(([id, nome]) => `<button type="button" class="${p === id ? 'on' : ''}" data-orari-piano="${id}" aria-pressed="${p === id}">${nome}</button>`).join('')}</div>
    <div class="orari-blocco">${gradi('comfort', 'Comfort')}${gradi('ridotta', 'Ridotta')}</div>
    ${giorni}
    <div class="orari-blocco">
      <div class="auto-riga"><div><b>Comfort che finisce prima</b><small>${o.slim ? `Ogni fascia parte all’ora di sempre e passa in Ridotta ${esc(durataMin(o.slimMin))} prima della fine` : 'Spento: il Comfort dura tutta la fascia'}</small></div>
        <label class="inter"><input type="checkbox" data-orari-slim ${o.slim ? 'checked' : ''} ${dis} aria-label="Comfort che finisce prima"><span></span></label></div>
      ${o.slim ? `<div class="soglia"><span>Quanto prima</span><button type="button" class="valore" data-orari-slimmin aria-label="${esc(durataMin(o.slimMin))} prima, tocca per scegliere" ${dis}>${esc(durataMin(o.slimMin))}</button></div>` : ''}
      <small class="orari-piccola">Vale per tutti e due i piani.</small>
    </div>
    ${altro[0] ? `<button type="button" class="btn" data-orari-copia ${dis}>Usa gli stessi orari per il ${esc(altro[1])}</button>` : ''}
    ${o.errore ? `<p class="orari-errore" role="alert">${esc(o.errore)}</p>` : ''}
    <button type="button" class="btn pieno" data-orari-salva ${dis || (!o.cambiato ? 'disabled' : '')}>${o.cambiato ? 'Salva tutti e due i piani' : 'Nessuna modifica'}</button>
    <p class="auto-nota">${note.map(esc).join(' ')}</p>
  </div>`;
}
function apriOrari() { tic(); S.orari = null; orariBozza(); S.foglioOrari = true; apriFoglio('Orari e temperature', orariHtml()); }
function ridisegnaOrari() {
  const corpo = $('#foglio-corpo'); if (!corpo || !$('.foglio-orari', corpo)) return;
  const dentro = $('.foglio-dentro'), y = dentro ? dentro.scrollTop : 0;
  corpo.innerHTML = orariHtml();
  if (dentro) dentro.scrollTop = y;
}
function orariCambia(fn) { const o = orariBozza(); fn(o.z[o.piano], o); o.cambiato = true; o.errore = ''; ridisegnaOrari(); }
async function orariSalva(b) {
  const o = orariBozza(), t = termo() || {};
  const ferma = t.cfg && typeof t.cfg.ferma === 'number' ? t.cfg.ferma : null;
  const params = {};
  for (const [id, nome] of PIANI) {
    const z = o.z[id];
    let e = '';
    if (!isFinite(z.comfort) || !isFinite(z.ridotta)) e = 'temperature mancanti';
    else if (z.ridotta > z.comfort) e = 'la Ridotta non può superare il Comfort';
    else if (isFinite(z.base) && z.comfort > z.base) e = `il Comfort non può superare il massimo (${num(z.base)}°)`;
    else if (t.regola === 'script' && ferma != null && z.ridotta < ferma) e = `la Ridotta non può stare sotto ${num(ferma)}°`;
    else for (const [k] of RISC_GIORNI) { const x = fasceErrore(z[k]); if (x) { e = x; break; } }
    if (e) { o.errore = `${nome}: ${e}.`; o.piano = id; ridisegnaOrari(); return; }
    Object.assign(params, { ['comfort_' + id]: z.comfort, ['ridotta_' + id]: z.ridotta, ['feriali_' + id]: fasceTesto(z.feriali), ['weekend_' + id]: fasceTesto(z.weekend) });
  }
  params.progr = o.slim ? 'slim' : 'fasce';
  params.slimMin = o.slimMin;
  if (b) b.disabled = true;
  const r = await comando('set_termostato', params);
  if (b) b.disabled = false;
  if (r && r.ok !== false) {
    if (r.termostato) S.m.termostato = r.termostato;
    S.orari = null; S.foglioOrari = false;
    toast('Orari del riscaldamento salvati', 'ok');
    chiudiFoglio(); disegna(); ricarica(1500);
  } else if (r) { o.errore = r.error ? `Lo script non li ha accettati: ${r.error}` : 'Lo script non ha salvato gli orari.'; ridisegnaOrari(); }
}

function apriFoglio(titolo, html) {
  if (titolo !== 'Condizionatore') S.foglioClima = false;
  if (titolo !== 'Orari e temperature') { S.foglioOrari = false; S.orari = null; }
  let f = $('#foglio');
  if (!f) {
    f = document.createElement('div'); f.id = 'foglio';
    f.innerHTML = '<div class="foglio-dentro vetro" role="dialog" aria-modal="true" aria-labelledby="foglio-titolo"><div class="foglio-capo"><h2 id="foglio-titolo"></h2><button type="button" class="tondo" data-chiudi-foglio aria-label="Chiudi"></button></div><div id="foglio-corpo"></div></div>';
    document.body.appendChild(f);
    $('[data-chiudi-foglio]', f).innerHTML = ico('x');
    f.addEventListener('click', e => { if (e.target === f) chiudiFoglio(); });
  }
  $('#foglio-titolo').textContent = titolo;
  $('#foglio-corpo').innerHTML = html;
  f.hidden = false;
  document.body.classList.add('foglio-aperto');
  requestAnimationFrame(() => f.classList.add('in'));
  setTimeout(() => $('[data-chiudi-foglio]', f).focus({ preventScroll: true }), 60);
}
/* Soglie e orario dell'Auto clima: il numero cambia subito a ogni tocco, e allo script
   parte una sola richiesta quando smetti di toccare (prima ogni tocco aspettava la risposta). */
let _climaT = 0;
function climaRegola(campo, valore) {
  const k = S.m && S.m.clima; if (!k) return;
  if (!S.climaPrima) S.climaPrima = { caldo: k.caldo, freddo: k.freddo, weekend: k.weekend, festivoOra: k.festivoOra };
  S.climaAttesa = Object.assign(S.climaAttesa || {}, { [campo]: valore });
  k[campo] = valore;
  disegna();
  clearTimeout(_climaT);
  _climaT = setTimeout(async () => {
    const inviati = S.climaAttesa, prima = S.climaPrima;
    S.climaAttesa = null; S.climaPrima = null;
    const r = await comando('set_autoclima', inviati);
    if (S.climaAttesa) return;                       // nel frattempo hai toccato ancora: decide la prossima richiesta
    if (!r || r.ok === false) {
      if (S.m && S.m.clima) Object.assign(S.m.clima, prima);
      if (r) toast('Lo script non ha registrato la modifica.', 'err', 3200);
    } else {
      if (r.clima) S.m.clima = r.clima;
      toast('Salvato', 'ok', 1400);
    }
    disegna();
  }, 900);
}

/* Ora scelta direttamente toccando il numero (selettore del telefono): vale quando il selettore si chiude,
   così girando le rotelle non parte nessuna richiesta. Fuori dai limiti viene riportata al limite più vicino. */
function oraNeiLimiti(v, lim, passo) {
  if (!/^\d\d:\d\d/.test(String(v || ''))) return null;
  const [h, m] = v.split(':').map(Number), a = lim[0].split(':').map(Number), b = lim[1].split(':').map(Number);
  const tot = Math.min(b[0] * 60 + b[1], Math.max(a[0] * 60 + a[1], Math.round((h * 60 + m) / passo) * passo));
  return `${String(Math.floor(tot / 60)).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`;
}
/* ROTELLE: toccando un orario o una temperatura si apre un selettore a rotella (come l'orologio dell'iPhone),
   uguale su telefono, iPad e PC: si trascina, si usa la rotella del mouse o si tocca una voce. Vale con «Fatto». */
const ROT_H = 44;                    // altezza di una voce, uguale nel CSS
let _rotella = null;
function apriRotella(titolo, colonne, fatto) {
  chiudiRotella();
  const r = document.createElement('div'); r.id = 'rotella';
  r.innerHTML = `<div class="rot-dentro vetro" role="dialog" aria-modal="true" aria-label="${esc(titolo)}">
    <h2>${esc(titolo)}</h2>
    <div class="rot-corpo"><div class="rot-banda" aria-hidden="true"></div>
      ${colonne.map((c, i) => `${i ? `<span class="rot-sep" aria-hidden="true">${esc(c.prima || '')}</span>` : ''}<div class="rot-col" data-col="${i}" tabindex="0" role="listbox" aria-label="${esc(c.nome)}">${c.valori.map((v, j) => `<div class="rot-voce" role="option" data-i="${j}">${esc(c.testo ? c.testo(v) : v)}</div>`).join('')}</div>`).join('')}
    </div>
    <div class="conferma-tasti"><button type="button" class="btn" data-rot="no">Annulla</button><button type="button" class="btn pieno" data-rot="si">Fatto</button></div></div>`;
  document.body.appendChild(r);
  _rotella = { colonne, fatto };
  $$('.rot-col', r).forEach((col, i) => {
    col.scrollTop = Math.max(0, colonne[i].sel) * ROT_H;
    const segna = () => { const s = Math.round(col.scrollTop / ROT_H); $$('.rot-voce', col).forEach((v, j) => v.classList.toggle('sel', j === s)); };
    col.addEventListener('scroll', segna, { passive: true }); segna();
    // PC: la rotella si trascina anche con il mouse (sul telefono basta il dito, che scorre da solo)
    let tr = null, mosso = false;
    col.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; tr = { y: e.clientY, top: col.scrollTop }; mosso = false; col.setPointerCapture(e.pointerId); });
    col.addEventListener('pointermove', e => {
      if (!tr) return;
      const dy = e.clientY - tr.y;
      if (Math.abs(dy) > 4) { mosso = true; col.classList.add('trascina'); }
      if (mosso) col.scrollTop = tr.top - dy;
    });
    const fine = () => { if (!tr) return; tr = null; col.classList.remove('trascina'); if (mosso) col.scrollTo({ top: Math.round(col.scrollTop / ROT_H) * ROT_H, behavior: 'smooth' }); };
    col.addEventListener('pointerup', fine); col.addEventListener('pointercancel', fine);
    col.addEventListener('click', e => {
      if (mosso) { mosso = false; return; }              // era un trascinamento, non un tocco su una voce
      const v = e.target.closest('.rot-voce') || document.elementFromPoint(e.clientX, e.clientY).closest('.rot-voce');
      if (v && col.contains(v)) col.scrollTo({ top: Number(v.dataset.i) * ROT_H, behavior: 'smooth' });
    });
    col.addEventListener('keydown', e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault(); col.scrollTo({ top: (Math.round(col.scrollTop / ROT_H) + (e.key === 'ArrowDown' ? 1 : -1)) * ROT_H, behavior: 'smooth' });
    });
  });
  r.addEventListener('click', e => {
    if (e.target === r) { chiudiRotella(); return; }
    const b = e.target.closest('[data-rot]'); if (!b) return;
    tic();
    if (b.dataset.rot === 'si') {
      const scelti = $$('.rot-col', r).map((col, i) => colonne[i].valori[Math.min(colonne[i].valori.length - 1, Math.max(0, Math.round(col.scrollTop / ROT_H)))]);
      chiudiRotella(); fatto(scelti);
    } else chiudiRotella();
  });
  requestAnimationFrame(() => { r.classList.add('in'); const c0 = $('.rot-col', r); if (c0) c0.focus({ preventScroll: true }); });
}
function chiudiRotella() { const r = $('#rotella'); if (r) r.remove(); _rotella = null; }

function rotellaOra(titolo, valore, lim, passoMin, fatto) {
  const [h0, m0] = String(valore || lim[0]).split(':').map(Number), a = lim[0].split(':').map(Number), b = lim[1].split(':').map(Number);
  const ore = [], min = [];
  for (let h = a[0]; h <= b[0]; h++) ore.push(String(h).padStart(2, '0'));
  for (let m = 0; m < 60; m += passoMin) min.push(String(m).padStart(2, '0'));
  apriRotella(titolo, [
    { nome: 'Ore', valori: ore, sel: Math.max(0, ore.indexOf(String(h0).padStart(2, '0'))) },
    { nome: 'Minuti', valori: min, sel: Math.max(0, Math.round(m0 / passoMin) % min.length), prima: ':' }
  ], s => fatto(oraNeiLimiti(`${s[0]}:${s[1]}`, lim, passoMin)));
}
function rotellaGradi(titolo, valore, lim, fatto) {
  const valori = [];
  for (let v = lim[0]; v <= lim[1] + 1e-9; v += 0.5) valori.push(Math.round(v * 2) / 2);
  apriRotella(titolo, [{ nome: 'Gradi', valori, sel: Math.max(0, valori.indexOf(Number(valore))), testo: v => `${num(v)}°` }], s => fatto(s[0]));
}
function orariClick(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset, o = orariBozza();
  if (d.orariPiano) { tic(); o.piano = d.orariPiano; o.errore = ''; ridisegnaOrari(); return; }
  if (d.orariGradi) {
    const k = d.orariGradi, z = o.z[o.piano];
    rotellaGradi(k === 'comfort' ? 'Comfort' : 'Ridotta', z[k], RISC_LIM[k], v => { if (v !== z[k]) orariCambia(zz => { zz[k] = v; }); });
    return;
  }
  if (d.fascia) {
    const [k, i, lato] = d.fascia.split(':'), z = o.z[o.piano], f = z[k][+i];
    const lim = lato === '0' ? ['00:00', '23:45'] : ['00:15', '24:00'];
    rotellaOra(lato === '0' ? 'Comfort dalle' : 'Comfort fino alle', minHm(f[+lato]), lim, 15, v => {
      if (!v) return;
      orariCambia(zz => { zz[k][+i][+lato] = hmMin(v); zz[k].sort((x, y) => x[0] - y[0]); });
      const x = fasceErrore(o.z[o.piano][k]); if (x) { o.errore = x[0].toUpperCase() + x.slice(1) + '.'; ridisegnaOrari(); }
    });
    return;
  }
  if ('orariSlimmin' in d) {
    const valori = []; for (let x = 15; x <= 240; x += 15) valori.push(x);
    apriRotella('Comfort che finisce prima', [{ nome: 'Minuti', valori, sel: Math.max(0, valori.indexOf(o.slimMin)), testo: x => x < 60 ? `${x} min` : `${Math.floor(x / 60)} h${x % 60 ? ' ' + (x % 60) : ''}` }],
      sc => { if (sc[0] !== o.slimMin) { o.slimMin = sc[0]; o.cambiato = true; o.errore = ''; ridisegnaOrari(); } });
    return;
  }
  if (d.fasciaVia) { tic(); const [k, i] = d.fasciaVia.split(':'); orariCambia(z => { z[k].splice(+i, 1); }); return; }
  if (d.fasciaNuova) {
    tic(); const k = d.fasciaNuova, f = o.z[o.piano][k];
    const da = f.length ? f[f.length - 1][1] + 60 : 6 * 60;
    if (da > 23 * 60) { toast('Dopo l’ultima fascia non c’è più spazio: cambia gli orari di quella.', 'err', 3200); return; }
    orariCambia(z => { z[k].push([da, Math.min(1440, da + 120)]); });
    return;
  }
  if ('orariCopia' in d) {
    tic(); const altro = PIANI.find(x => x[0] !== o.piano);
    const z = o.z[o.piano], dest = o.z[altro[0]];
    dest.feriali = z.feriali.map(x => [...x]); dest.weekend = z.weekend.map(x => [...x]);
    o.cambiato = true; o.errore = ''; ridisegnaOrari();
    toast(`Orari copiati sul ${altro[1]} (le temperature restano le sue)`, 'ok');
    return;
  }
  if ('orariSalva' in d) { tic(); orariSalva(b); }
}
/* Quale rotella aprire per il valore toccato */
function rotellaPer(campo) {
  const k = S.m && S.m.clima; if (!k) return;
  if (campo === 'sveglia') {
    rotellaOra('A che ora ti alzi?', S.svegliaOra, k.limitiSveglia || ['03:00', '13:00'], 5, v => { if (!v) return; S.svegliaOra = v; const el = $('#sveglia-val'); if (el) el.textContent = v; });
  } else if (campo === 'weekend' || campo === 'festivoOra') {
    rotellaOra(campo === 'weekend' ? 'Sabato e domenica dalle' : 'Nei giorni festivi dalle', k[campo], k.limitiWeekend || ['05:00', '14:00'], 15, v => { if (v && v !== k[campo]) climaRegola(campo, v); });
  } else if (campo === 'caldo' || campo === 'freddo') {
    const lim = (k.limiti || { caldo: [10, 24], freddo: [22, 35] })[campo];
    rotellaGradi(campo === 'caldo' ? 'Caldo se sotto' : 'Freddo se sopra', k[campo], lim, v => {
      const altro = campo === 'caldo' ? k.freddo : k.caldo;
      if (Math.abs(altro - v) < 2 || (campo === 'caldo' ? v > altro : v < altro)) { toast('Tra le due soglie servono almeno 2 gradi.', 'err', 3200); return; }
      if (v !== k[campo]) climaRegola(campo, v);
    });
  }
}

/* "Domani a che ora ti alzi?": la sera, aprendo l'app con l'Auto clima attivo, compare la domanda.
   La risposta va allo script, che il mattino dopo parte prima della sveglia più presto di casa. */
const SVEGLIA_DALLE = 17;      // la domanda compare dalle 17:00
function svegliaInfo() {
  const k = S.m && S.m.clima;
  if (!k || !k.auto || !k.attivo || !k.domani) return null;
  const io = mem.get('ui_io', '');
  return { k, io, risposta: io ? (k.domani.risposte || {})[io] : undefined };
}
function svegliaDaChiedere() {
  const s = svegliaInfo();
  return !!s && !s.k.sospeso && new Date().getHours() >= SVEGLIA_DALLE && s.risposta === undefined;
}
function svegliaPasso(ora, passo, lim) {
  const [h, m] = ora.split(':').map(Number), a = lim[0].split(':').map(Number), b = lim[1].split(':').map(Number);
  const tot = Math.min(b[0] * 60 + b[1], Math.max(a[0] * 60 + a[1], h * 60 + m + passo));
  return `${String(Math.floor(tot / 60)).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`;
}
function svegliaHtml() {
  const s = svegliaInfo(); if (!s) return '';
  const nomi = persone().map(p => p.name);
  const chi = s.io
    ? `<p class="sveglia-chi">${esc(cap(s.io))}</p>`
    : `<label class="sveglia-chi">Chi sei? <select id="sveglia-io" aria-label="Chi sei">${['', ...nomi].map(n => `<option value="${esc(n)}">${n ? esc(cap(n)) : 'Scegli'}</option>`).join('')}</select></label>`;
  return `<div class="sveglia">${chi}
    <div class="sveglia-ora"><button type="button" data-sveglia-passo="-15" aria-label="Prima">−</button><button type="button" class="valore grande" id="sveglia-val" data-rotella="sveglia" aria-label="Ora della sveglia, tocca per scegliere">${esc(S.svegliaOra)}</button><button type="button" data-sveglia-passo="15" aria-label="Dopo">+</button></div>
    <p class="sveglia-nota">Il condizionatore parte ${s.k.anticipoSveglia || 30} minuti prima della sveglia più presto di casa.</p>
    <div class="conferma-tasti"><button type="button" class="btn" data-sveglia="no">Non lo so</button><button type="button" class="btn pieno" data-sveglia="ok">Conferma</button></div></div>`;
}
function apriSveglia() {
  const s = svegliaInfo(); if (!s) return;
  const prima = s.risposta && /^\d\d:\d\d$/.test(s.risposta) ? s.risposta : mem.get('ui_sveglia', '07:00');
  S.svegliaOra = /^\d\d:\d\d$/.test(prima) ? prima : '07:00';
  S.svegliaVista = true;
  apriFoglio('Domani a che ora ti alzi?', svegliaHtml());
}
async function rispondiSveglia(ora) {
  const s = svegliaInfo(); if (!s) return;
  const sel = $('#sveglia-io'), io = s.io || (sel && sel.value) || '';
  if (!io) { toast('Scegli prima chi sei.', 'info', 2600); return; }
  if (!s.io) mem.set('ui_io', io);
  const r = await comando('set_sveglia', { name: io, data: s.k.domani.data, ora }, true);
  if (!r || r.ok === false) { if (r) toast('Sveglia non salvata.', 'err', 3200); return; }
  if (ora !== 'no') mem.set('ui_sveglia', ora);
  if (r.clima) S.m.clima = r.clima;
  chiudiFoglio();
  const d = S.m.clima && S.m.clima.domani;
  toast(ora === 'no' ? 'Va bene, niente sveglia per domani.' : `Sveglia ${ora} salvata${d && d.partenza ? `: domani il condizionatore parte alle ${d.partenza}` : ''}.`, 'ok', 3600);
  disegna();
}

/* Conferma prima di attivare Override o Vacanza: un tocco per sbaglio non deve fermare la casa */
const CONFERME = {
  set_override: ['Attivare Override?', 'Sospende tutte le automazioni finché non lo spegni: tapparelle, telecamere, termostati e Auto clima restano fermi. I comandi a mano continuano a funzionare.', 'Attiva Override'],
  set_vacanza: ['Attivare Vacanza?', 'Modalità assenza finché non la spegni: le tapparelle seguono il programma vacanza, niente accensioni anticipate, Auto clima fermo.', 'Attiva Vacanza']
};
let _conferma = null;
function chiediConferma(ev) {
  const c = CONFERME[ev]; if (!c) return Promise.resolve(true);
  if (_conferma) { _conferma(false); _conferma = null; }
  return new Promise(risolvi => {
    apriFoglio(c[0], `<div class="conferma"><p>${c[1]}</p><div class="conferma-tasti"><button type="button" class="btn" data-conferma="no">Annulla</button><button type="button" class="btn pieno" data-conferma="si">${c[2]}</button></div></div>`);
    _conferma = risolvi;
  });
}
function rispondiConferma(si) { const r = _conferma; _conferma = null; if (r) { chiudiFoglio(); r(si); } }

function chiudiFoglio() {
  S.foglioClima = false; S.foglioOrari = false; S.orari = null;
  setTimeout(disegnaAvvisi, 0);            // es. la domanda della sveglia chiusa senza rispondere resta come riga in alto
  if (_conferma) { const r = _conferma; _conferma = null; r(false); }
  const f = $('#foglio'); if (!f || f.hidden) return;
  f.classList.remove('in');
  document.body.classList.remove('foglio-aperto');
  setTimeout(() => { if (!f.classList.contains('in')) f.hidden = true; }, 260);
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('#rotella')) chiudiRotella(); else chiudiFoglio(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('section[data-meteo]')) { e.preventDefault(); apriMeteo(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('section[data-apri-clima]')) { e.preventDefault(); apriClima(); }
});

/* Previsione completa del giorno su meteoblue (sito esterno): l'indirizzo usa le coordinate arrotondate a circa 1 km */
function sitoMeteo(giorno) {
  const w = (typeof CONFIG !== 'undefined' && CONFIG.WEATHER) || {};
  const lat = Number(w.lat), lon = Number(w.lon);
  if (!isFinite(lat) || !isFinite(lon)) return 'https://www.meteoblue.com/it/';
  const dove = `${Math.abs(lat).toFixed(2)}${lat >= 0 ? 'N' : 'S'}${Math.abs(lon).toFixed(2)}${lon >= 0 ? 'E' : 'W'}`;
  return giorno === 0 ? `https://www.meteoblue.com/it/tempo/oggi/${dove}` : `https://www.meteoblue.com/it/tempo/settimana/${dove}?day=${giorno + 1}`;
}

async function apriMeteo() {
  tic();
  const w = meteo();
  const adesso = `<div class="prev-ora"><span class="meteo-ico" aria-hidden="true">${icoMeteo(w.icon)}</span><div><p class="meteo-t"><b>${num(w.tempC)}°</b><span>${esc(tempoTxt(w.icon) || 'adesso')}</span></p><p class="muto">Umidità ${num(w.humidity)}% · vento ${num(w.windKmh)} km/h</p></div></div>`;
  apriFoglio('Meteo', adesso + '<p class="muto prev-attesa">Carico le previsioni…</p>');
  const c = CONFIG.WEATHER || {};
  if (!c.lat || !c.lon) { $('.prev-attesa').textContent = 'Posizione di casa non impostata: previsioni non disponibili.'; return; }
  try {
    if (!S.prev || Date.now() - S.prev.ts > 30 * 60000) {
      const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + encodeURIComponent(c.lat) + '&longitude=' + encodeURIComponent(c.lon) +
        '&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset' +
        '&forecast_days=7&timezone=' + encodeURIComponent(c.tz || 'Europe/Rome'));
      if (!r.ok) throw new Error('http ' + r.status);
      S.prev = { ts: Date.now(), d: await r.json() };
    }
    const corpo = $('#foglio-corpo'); if (!corpo || $('#foglio').hidden) return;
    const h = S.prev.d.hourly || {}, g = S.prev.d.daily || {};
    const ora0 = Date.now() - 30 * 60000;
    const ore = (h.time || []).map((t, i) => ({ t: new Date(t).getTime(), temp: h.temperature_2m[i], code: h.weather_code[i], p: (h.precipitation_probability || [])[i] }))
      .filter(x => x.t >= ora0).slice(0, 12);
    const tutteMin = Math.min(...(g.temperature_2m_min || [0])), tutteMax = Math.max(...(g.temperature_2m_max || [1]));
    const giorni = (g.time || []).map((t, i) => {
      const d = new Date(t + 'T12:00:00'), min = g.temperature_2m_min[i], max = g.temperature_2m_max[i];
      const nome = i === 0 ? 'Oggi' : i === 1 ? 'Domani' : cap(d.toLocaleDateString('it-IT', { weekday: 'long' }));
      const sx = (min - tutteMin) / (tutteMax - tutteMin || 1) * 100, lg = Math.max(8, (max - min) / (tutteMax - tutteMin || 1) * 100);
      const p = (g.precipitation_probability_max || [])[i];
      return `<a class="prev-giorno" href="${esc(sitoMeteo(i))}" target="_blank" rel="noopener noreferrer" aria-label="${nome}: apri la previsione completa su meteoblue"><b>${nome}<small>${d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}</small></b>
        <span class="prev-ico" title="${esc(tempoTxt(g.weather_code[i]))}">${icoMeteo(g.weather_code[i])}<small>${p != null && p >= 20 ? p + '%' : ''}</small></span>
        <span class="prev-min">${Math.round(min)}°</span><span class="prev-barra" aria-hidden="true"><i style="margin-left:${sx.toFixed(1)}%;width:${Math.min(100 - sx, lg).toFixed(1)}%"></i></span><span class="prev-max">${Math.round(max)}°</span></a>`;
    }).join('');
    const alba = (g.sunrise || [])[0], tram = (g.sunset || [])[0];
    corpo.innerHTML = adesso +
      `<h3 class="prev-tit">Prossime ore</h3><div class="prev-ore">${ore.map(x => `<div><small>${ora(x.t)}</small>${icoMeteo(x.code)}<b>${Math.round(x.temp)}°</b><small class="pioggia">${x.p != null && x.p >= 20 ? x.p + '%' : '&nbsp;'}</small></div>`).join('')}</div>
       <h3 class="prev-tit">Prossimi giorni</h3><div class="prev-giorni">${giorni}</div>
       <p class="muto prev-piede">${alba ? `Alba ${oraDi(alba)} · tramonto ${oraDi(tram)} · ` : ''}la percentuale è la probabilità di pioggia. Dati Open‑Meteo. Toccando un giorno si apre la previsione completa su meteoblue.</p>`;
  } catch (_) {
    const a = $('.prev-attesa'); if (a) a.textContent = 'Previsioni non disponibili: controlla la connessione.';
  }
}

/* ---------- Scene ---------- */
function vistaScene() {
  const lista = scene();
  return `<h1 class="titolo">Scene</h1><p class="sotto">Un tocco manda tutti i comandi della scena.</p>
    <div class="griglia scene">${lista.map((sc, i) => {
      const [bg, ink] = TONI[TONO_SCENA[sc.tone] || 'verde'];
      const passi = (sc.steps || []).slice(0, 5);
      return `<button type="button" class="tassello on scena" data-scena="${i}" style="--bg:${bg};--ink-tono:${ink}" ${solaLettura() ? 'disabled' : ''}>
        <span class="capo"><span><b class="scena-nome">${esc(sc.label)}</b><span class="scena-sub">${esc(sc.sub || '')}</span></span>
          <span class="conta">${passi.length}</span></span>
        <span class="tass-ico" aria-hidden="true">${ico(sc.icon || 'play')}</span>
        <span class="passi">${passi.map(p => `<span><i aria-hidden="true"></i>${esc(PASSI[p.event] || p.event)}</span>`).join('')}</span>
        <span class="piede">${ico('play')}<b>Avvia</b></span></button>`;
    }).join('')}</div>`;
}
async function avviaScena(sc, soloPassi) {
  toast(`${sc.label}…`);
  const falliti = [];
  let saltati = 0;
  for (const p of (soloPassi || sc.steps || [])) {
    const r = await comando(p.event, p.params);
    if (!r) return;                                  // senza rete o senza permesso: inutile continuare
    if (r.ok === false) { falliti.push(p); continue; }
    if (r.result && r.result.manuale) saltati++;
    segnaCam(p.event); segnaClima(p.event);
    if (p.event === 'alza_tutto') segnaTapparella('up');
    if (p.event === 'abbassa_tutto') segnaTapparella('down');
    if (p.event === 'piante') segnaTapparella('piante');
  }
  if (falliti.length) toast(`${sc.label}: ${falliti.length === 1 ? '1 comando non confermato' : falliti.length + ' comandi non confermati'}`, 'err', 8000, { label: 'Riprova', fn: () => avviaScena(sc, falliti) });
  else toast(`${sc.label}: comandi inviati${saltati ? ' (termostati non toccati: gestione manuale)' : ''}`, 'ok', 3200);
  ricarica();
}

/* ---------- Persone ---------- */
function vistaPersone() {
  const lista = [...persone()].sort((a, b) => (a.onlineSmart === b.onlineSmart ? String(a.name).localeCompare(String(b.name), 'it') : a.onlineSmart ? -1 : 1));
  const dentro = lista.filter(p => p.onlineSmart).length;
  if (!lista.length) return '<h1 class="titolo">Persone</h1><div class="scheda vuoto"><p>Nessuna persona configurata nello script.</p></div>';
  return `<h1 class="titolo">Persone</h1><p class="sotto">${dentro} su ${lista.length} in casa${S.m.outPending && S.m.outPending.pending ? ' · un’uscita è in attesa di conferma' : ''}</p>
    <div class="griglia persone">${lista.map(p => {
      const t = /(\d{1,2}:\d{2})/.exec(String(p.lastSeen || ''));
      const dentro = !!p.onlineSmart, [bg, ink] = TONI[dentro ? 'verde' : 'corallo'];
      return `<section class="tassello on persona ${dentro ? 'dentro' : 'fuori'}" style="--bg:${bg};--ink-tono:${ink}">
        <div class="capo"><div><h2>${esc(cap(p.name))}</h2><p>${dentro ? 'In casa' : 'Fuori'}${t ? ` dalle ${t[1]}` : ''}</p></div>
          <span class="targa">${dentro ? 'IN' : 'OUT'}</span></div>
        <span class="avatar" aria-hidden="true">${esc(String(p.name || '?').charAt(0).toUpperCase())}</span>
        <small class="rete${p.wifiOnline ? '' : ' no'}">${ico('wifi')}${p.wifiOnline ? 'Wi‑Fi collegato' : 'Wi‑Fi non collegato'}</small>
        ${solaLettura() ? '' : `<div class="scelta" role="group" aria-label="Correggi la presenza di ${esc(cap(p.name))}"><button type="button" class="${dentro ? 'on' : ''}" data-forza="force_in" data-nome="${esc(p.name)}" aria-pressed="${dentro}">In</button><button type="button" class="${dentro ? '' : 'on'}" data-forza="force_out" data-nome="${esc(p.name)}" aria-pressed="${!dentro}">Out</button></div>`}
      </section>`;
    }).join('')}</div>
    <p class="nota sinistra">«In» e «Out» correggono a mano la presenza: «Out» sull’ultima persona fa partire subito le azioni di casa vuota.</p>`;
}

/* ---------- Log ---------- */
const RE_ROUTINE = /^(WATCHDOG|SUPERVISOR|REPORT|HEARTBEAT)$/i;
const RE_PRESENZE = /^(IN|OUT|OUT_REQ|OUT_PENDING|FORCE_IN|FORCE_OUT|IN_SKIP|OUT_SKIP)$/i;
const erroreLog = x => /(^|_)ERR(OR)?(_|$)|FAIL/i.test(x.code || '') || (/^IFTTT$/i.test(x.code || '') && !/HTTP_2/i.test(x.desc || ''));
const FILTRI = [['all', 'Tutti', () => true], ['err', 'Errori', erroreLog], ['noroutine', 'Senza routine', x => !RE_ROUTINE.test(x.code || '')], ['presenze', 'Entrate e uscite', x => RE_PRESENZE.test(x.code || '')], ['comandi', 'Comandi', x => /^(IFTTT|ACTIONS|SHUTTERS|TERMOSTATO|STATE)$/i.test(x.code || '')]];

function vistaLog() {
  return `<h1 class="titolo">Log</h1>
    <label class="cerca">${ico('search')}<input type="search" id="log-cerca" placeholder="Cerca (evento, persona, testo)" aria-label="Cerca nel log" value="${esc(S.logQ)}" autocomplete="off"></label>
    <div class="filtri" id="log-filtri" role="group" aria-label="Filtri"></div>
    <div id="log-elenco"></div>`;
}
function disegnaElencoLog() {
  const f = $('#log-filtri'), host = $('#log-elenco'); if (!f || !host) return;
  f.innerHTML = FILTRI.map(([id, nome, fn]) => `<button type="button" class="${S.logF === id ? 'on' : ''}" data-filtro="${id}">${nome} <b>${S.log.filter(fn).length}</b></button>`).join('');
  const q = S.logQ.trim().toLowerCase(), fn = (FILTRI.find(x => x[0] === S.logF) || FILTRI[0])[2];
  const righe = S.log.filter(fn).filter(x => !q || `${x.code} ${x.desc}`.toLowerCase().includes(q));
  if (!righe.length) {
    host.innerHTML = `<div class="scheda vuoto"><p>${S.logErr ? 'Impossibile caricare il log. Riprova più tardi.' : S.log.length ? 'Nessuna riga con questo filtro.' : 'Carico il log…'}</p></div>`;
    return;
  }
  let giorno = '', html = '';
  const oggi = new Date().toDateString(), ieri = new Date(Date.now() - 864e5).toDateString();
  righe.forEach(x => {
    const d = new Date(x.ts), valida = !isNaN(d.getTime());
    const g = !valida ? '' : d.toDateString() === oggi ? 'Oggi' : d.toDateString() === ieri ? 'Ieri' : d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
    if (g !== giorno) { giorno = g; html += `<h3 class="giorno">${esc(cap(g))}</h3>`; }
    html += `<div class="riga-log${erroreLog(x) ? ' err' : ''}"><time>${valida ? ora(d.getTime()) : ''}</time><b>${esc(x.code)}</b><span>${esc(x.desc)}</span></div>`;
  });
  host.innerHTML = html;
}

/* ---------- Impostazioni ---------- */
function vistaImp() {
  const m = S.m, t = termo(), ro = solaLettura(), dis = ro ? 'disabled' : '';
  const hhmm = v => { const x = /(\d{1,2}):(\d{2})/.exec(String(v || '')); return x ? x[1].padStart(2, '0') + ':' + x[2] : ''; };
  const s = m.schedule || {}, nx = m.next || {};
  const riga = (ic, nome, sotto, destra) => `<div class="riga"><span class="riga-ico" aria-hidden="true">${ico(ic)}</span><span class="riga-txt"><b>${nome}</b><small>${sotto}</small></span>${destra}</div>`;
  const inter = (ev, on, nome) => `<label class="inter"><input type="checkbox" data-imp="${ev}" data-nome="${nome}" ${on ? 'checked' : ''} ${dis} aria-label="${nome}"><span></span></label>`;
  const tema = mem.get('ui_theme', 'auto');
  const stato = String(m.state || '').toUpperCase();
  return `<h1 class="titolo">Impostazioni</h1>
    <div class="griglia imp">
    <section class="scheda lista">
      <h2>Automazioni</h2>
      ${riga('shutter', 'Escludi tapparelle', 'Blocca solo i movimenti automatici', inter('set_shutters_excluded', m.shuttersExcluded, 'Escludi tapparelle'))}
      ${riga('plane', 'Vacanza', 'Modalità assenza', inter('set_vacanza', m.vacanza, 'Vacanza'))}
      ${riga('shield', 'Override', 'Sospende tutte le automazioni', inter('set_override', m.override, 'Override'))}
      ${m.clima
        ? riga('snow', 'Auto clima', m.clima.sospeso ? `Sospeso: ${m.clima.sospeso === 'override' ? 'Override' : 'Vacanza'} attivo` : m.clima.auto ? `Attivo: caldo sotto ${num(m.clima.caldo)}°, freddo sopra ${num(m.clima.freddo)}°` : 'Spento: il condizionatore si comanda solo a mano', `<label class="inter"><input type="checkbox" data-autoclima ${m.clima.auto ? 'checked' : ''} ${dis} aria-label="Auto clima"><span></span></label>`)
        : riga('snow', 'Auto clima', 'Non ancora disponibile: in Apps Script manca il file 34.autoclima o la «Nuova versione»', '<label class="inter"><input type="checkbox" disabled aria-label="Auto clima"><span></span></label>')}
      ${t ? riga('thermo', 'Termostati: gestione manuale', t.manuale ? 'Attiva: lo script non manda nessun comando ai termostati' : 'Spenta: lo script sceglie Comfort o Ridotta', inter('manuale', t.manuale, 'Gestione manuale')) : ''}
    </section>

    <section class="scheda lista">
      <h2>Orari delle tapparelle</h2>
      <p class="muto">${hhmm(s.open) || hhmm(s.close) ? 'Orari scelti da te.' : 'Automatici (alba e tramonto).'} Oggi: apre ${esc(hhmm(s.open) || hhmm(nx.shuttersOpenTime) || '—')}, chiude ${esc(hhmm(s.close) || hhmm(nx.shuttersCloseTime) || '—')}.</p>
      <div class="campi">
        <label class="campo"><span>Apertura</span><input type="time" id="or-apre" value="${hhmm(s.open) || hhmm(nx.shuttersOpenTime)}" ${dis}></label>
        <label class="campo"><span>Chiusura</span><input type="time" id="or-chiude" value="${hhmm(s.close) || hhmm(nx.shuttersCloseTime)}" ${dis}></label>
      </div>
      ${ro ? '' : '<div class="azioni"><button type="button" class="btn pieno" data-orari="salva">Salva</button><button type="button" class="btn" data-orari="auto">Torna all’automatico</button></div>'}
    </section>

    <section class="scheda lista">
      <h2>Questo dispositivo</h2>
      ${riga('palette', 'Tema', 'Scuro, chiaro o come il telefono', `<div class="seg">${[['auto', 'Auto'], ['dark', 'Scuro'], ['light', 'Chiaro']].map(([id, n]) => `<button type="button" class="${tema === id ? 'on' : ''}" data-tema="${id}">${n}</button>`).join('')}</div>`)}
      ${riga('users', 'Chi usa questo telefono', 'Per il saluto in Casa', `<select id="imp-io" aria-label="Chi usa questo telefono"><option value="">Nessuno</option>${persone().map(p => `<option value="${esc(p.name)}"${mem.get('ui_io', '') === p.name ? ' selected' : ''}>${esc(cap(p.name))}</option>`).join('')}</select>`)}
      ${riga('lock', 'Chiave di accesso', ro ? 'Chiave di sola lettura' : 'Salvata su questo dispositivo', '<button type="button" class="btn" data-chiave>Cambia</button>')}
      ${riga('refresh', 'Aggiorna l’app', 'Scarica l’ultima versione', '<button type="button" class="btn" data-ricarica-app>Aggiorna</button>')}
    </section>

    <section class="scheda lista">
      <h2>Stato</h2>
      <dl class="info">
        <dt>Stato della casa</dt><dd>${esc(statoCasa())} · ${/_NIGHT$/.test(stato) ? 'notte' : 'giorno'}</dd>
        <dt>Alba e tramonto</dt><dd>${esc(oraDi(nx.alba))} · ${esc(oraDi(nx.tramonto))}</dd>
        <dt>Controllo dello script</dt><dd>${esc((m.health && m.health.status) || '—')}</dd>
        ${creditiInfo() ? `<dt>Crediti IFTTT stimati</dt><dd>${numero(creditiInfo().usati)} di ${numero(creditiInfo().mese)}</dd><dt>A fine mese</dt><dd>circa ${numero(creditiInfo().previsti)}</dd>` : ''}
        <dt>Aggiornato</dt><dd>${esc((m.meta && m.meta.nowLocal) || '—')}</dd>
      </dl>
      <a class="collegamento" href="classica.html">${ico('clock')}<span><b>App precedente</b><small>Programma dei termostati, modifica delle scene, grafici</small></span>${ico('chevron')}</a>
    </section>
    </div>`;
}

/* ============================================================
   TOCCHI
   ============================================================ */
document.addEventListener('click', async e => {
  if (e.target.closest('[data-meteo]')) { apriMeteo(); return; }
  if (e.target.closest('[data-apri-clima]')) { apriClima(); return; }
  if (e.target.closest('[data-apri-orari]')) { apriOrari(); return; }
  if (S.foglioOrari && e.target.closest('.foglio-orari')) { orariClick(e); return; }
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if ('chiudiFoglio' in d) { chiudiFoglio(); return; }

  if (d.vista) { tic(); vai(d.vista); return; }
  if (b.id === 'btn-aggiorna') { tic(); carica(true); return; }
  if ('riprova' in d) { S.online = true; disegna(); carica(true); return; }
  if (d.piano) { tic(); S.piano = d.piano; disegna(); return; }
  if (d.tema) { mem.set('ui_theme', d.tema); applicaTema(); disegna(); return; }
  if (d.filtro) { S.logF = d.filtro; disegnaElencoLog(); return; }
  if ('chiave' in d) { mostraBlocco('', true); return; }
  if ('ricaricaApp' in d) { ricaricaApp(); return; }

  if ('ifttt' in d) {
    occupato(b, async () => { const r = await comando('ifttt_ricollegato'); if (r && r.ok !== false) { toast('Segnato come ricollegato', 'ok'); carica(); } });
    return;
  }

  if (d.scena !== undefined) { const sc = scene()[Number(d.scena)]; if (sc) { tic(); occupato(b, () => avviaScena(sc)); } return; }

  if (d.termo) {
    tic();
    occupato(b, async function vai2() {
      const r = await invia(d.termo, null, d.termo === 'off_termostato' ? 'Spegnimento inviato ai termostati' : d.termo === 'eco_termostato' ? 'Ridotta inviata ai termostati' : 'Programma ripreso', () => b.click());
      if (r && r.termostato) { S.m.termostato = r.termostato; disegna(); }
      if (r) ricarica();
    });
    return;
  }

  if (d.tapp) {
    tic();
    occupato(b, async () => {
      const r = await invia(d.tapp, d.tapp === 'piante' ? null : { manual: 'TRUE' }, TAPP_TXT[d.dir], () => b.click());
      if (r) { segnaTapparella(d.dir); disegna(); ricarica(); }
    });
    return;
  }

  if (d.orario && S.m && S.m.clima) {
    const kc = S.m.clima, lim = kc.limitiWeekend || ['05:00', '14:00'];
    tic(); climaRegola(d.orario, svegliaPasso(String(kc[d.orario] || '10:00'), Number(d.passo), lim));
    return;
  }

  if (d.soglia && S.m && S.m.clima) {
    const k = S.m.clima, campo = d.soglia, v = Math.round((Number(k[campo]) + Number(d.passo)) * 2) / 2;
    const altro = campo === 'caldo' ? k.freddo : k.caldo;
    if (Math.abs(altro - v) < 2 || (campo === 'caldo' ? v > altro : v < altro)) { toast('Tra le due soglie servono almeno 2 gradi.', 'err', 3200); return; }
    tic(); climaRegola(campo, v);
    return;
  }

  if (d.clima) {
    tic();
    occupato(b, async () => {
      const r = await invia(d.clima, null, CLIMA_TXT[d.clima] || 'Comando inviato', () => b.click());
      if (r) {
        segnaClima(d.clima);
        if (S.m && S.m.clima) Object.assign(S.m.clima, { acceso: CLIMA_EVENTI[d.clima] === null ? '' : (CLIMA_EVENTI[d.clima] || 'on'), ts: Date.now(), da: 'app' });
        disegna(); ricarica(1500);
      }
    });
    return;
  }

  if (d.rotella) { tic(); rotellaPer(d.rotella); return; }
  if (d.conferma) { tic(); rispondiConferma(d.conferma === 'si'); return; }
  if ('svegliaApri' in d) { tic(); apriSveglia(); return; }
  if (d.svegliaPasso) {
    const s = svegliaInfo(); if (!s) return;
    tic(); S.svegliaOra = svegliaPasso(S.svegliaOra, Number(d.svegliaPasso), s.k.limitiSveglia || ['03:00', '13:00']);
    const el = $('#sveglia-val'); if (el) el.textContent = S.svegliaOra;
    return;
  }
  if (d.sveglia) { tic(); occupato(b, () => rispondiSveglia(d.sveglia === 'ok' ? S.svegliaOra : 'no')); return; }

  if (d.inter) {
    tic();
    const prossimo = d.on !== 'true';
    if (prossimo && !(await chiediConferma(d.inter))) return;
    occupato(b, async () => {
      const r = await comando(d.inter, { value: String(prossimo) });
      if (!r) return;
      if (r.ok === false) { toast(`${d.nome}: lo script non ha registrato la modifica.`, 'err', 3200); return; }
      S.m[d.inter === 'set_vacanza' ? 'vacanza' : 'override'] = prossimo;
      toast(`${d.nome} ${prossimo ? 'attiva' : 'disattivata'}`, 'ok');
      disegna(); ricarica(500);
    });
    return;
  }

  if (d.riprovaEv) {
    tic();
    occupato(b, async () => {
      const ev = d.riprovaEv;
      const r = await invia(ev, /^(alza|abbassa)_tutto$/.test(ev) ? { manual: 'TRUE' } : null, `${nomeEvento(ev)}: comando inviato`);
      if (!r) return;
      vistoSegna(d.visto); disegnaAvvisi(); ricarica(1500);
    });
    return;
  }
  if (d.visto && !d.forza) { vistoSegna(d.visto); disegnaAvvisi(); return; }

  if (d.forza) {
    tic();
    occupato(b, async () => {
      const r = await comando(d.forza, { name: d.nome });
      if (!r) return;
      if (r.ok === false) { toast(r.error ? `Non riuscito: ${r.error}` : 'Lo script non ha registrato la modifica.', 'err', 3200); return; }
      if (d.visto) vistoSegna(d.visto);
      toast(`${cap(d.nome)} ${d.forza === 'force_in' ? 'è in casa' : 'è fuori'}`, 'ok');
      await carica();
    });
    return;
  }

  if (d.orari) {
    const apre = $('#or-apre').value, chiude = $('#or-chiude').value;
    if (d.orari === 'salva' && (!apre || !chiude)) { toast('Imposta tutti e due gli orari.', 'err'); return; }
    occupato(b, async () => {
      const r = await comando('set_schedule', d.orari === 'auto' ? { open: 'auto', close: 'auto' } : { open: apre, close: chiude });
      if (!r) return;
      if (r.ok === false) { toast('Lo script non ha accettato gli orari' + (r.error ? ` (${r.error})` : '') + '.', 'err', 3600); return; }
      toast(d.orari === 'auto' ? 'Orari automatici ripristinati' : 'Orari salvati', 'ok');
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      await carica();
    });
  }
});

document.addEventListener('change', async e => {
  const el = e.target;
  if (el.id === 'imp-io') { el.value ? mem.set('ui_io', el.value) : mem.del('ui_io'); toast('Salvato', 'ok', 1400); return; }
  if ('orariSlim' in el.dataset) { tic(); const o = orariBozza(); o.slim = el.checked; o.cambiato = true; o.errore = ''; ridisegnaOrari(); return; }

  if (el.dataset.cam) {
    const on = el.checked, ev = `ezviz_${el.dataset.cam === 'int' ? 'interne' : 'esterne'}_${on ? 'on' : 'off'}`;
    tic(); el.disabled = true;
    const r = await invia(ev, null, `Telecamere ${el.dataset.cam === 'int' ? 'interne' : 'esterne'}: ${on ? 'accensione inviata' : 'spegnimento inviato'}`);
    el.disabled = false;
    if (!r) { el.checked = !on; return; }
    segnaCam(ev); disegna();
    return;
  }

  if ('festivo' in el.dataset) {
    const on = el.checked;
    tic(); el.disabled = true;
    const r = await comando('set_autoclima', { festivo: String(on) });
    el.disabled = false;
    if (!r || r.ok === false) { el.checked = !on; if (r) toast('Periodo festivo: lo script non ha registrato la modifica.', 'err', 3200); return; }
    if (r.clima) S.m.clima = r.clima; else if (S.m.clima) S.m.clima.festivo = on;
    toast(`Periodo festivo: ${on ? 'attivo' : 'spento'}`, 'ok');
    disegna();
    return;
  }

  if ('autoclima' in el.dataset) {
    const on = el.checked;
    tic(); el.disabled = true;
    const r = await comando('set_autoclima', { value: String(on) });
    el.disabled = false;
    if (!r || r.ok === false) { el.checked = !on; if (r) toast('Auto clima: lo script non ha registrato la modifica.', 'err', 3200); return; }
    if (r.clima) S.m.clima = r.clima; else if (S.m.clima) S.m.clima.auto = on;
    toast(`Auto clima: ${on ? 'attivo' : 'spento'}`, 'ok');
    disegna();
    return;
  }

  if (el.dataset.imp) {
    const on = el.checked, ev = el.dataset.imp;
    tic();
    if (on && CONFERME[ev] && !(await chiediConferma(ev))) { el.checked = false; return; }
    el.disabled = true;
    const r = ev === 'manuale' ? await comando('set_termostato', { manuale: on ? '1' : '0' }) : await comando(ev, { value: String(on) });
    el.disabled = false;
    if (!r || r.ok === false) { el.checked = !on; if (r) toast(`${el.dataset.nome}: lo script non ha registrato la modifica.`, 'err', 3200); return; }
    if (ev === 'manuale') { if (r.termostato) S.m.termostato = r.termostato; else if (S.m.termostato) S.m.termostato.manuale = on; }
    else S.m[{ set_shutters_excluded: 'shuttersExcluded', set_vacanza: 'vacanza', set_override: 'override' }[ev]] = on;
    toast(`${el.dataset.nome}: ${on ? 'attiva' : 'spenta'}`, 'ok');
    disegna(); ricarica(600);
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'log-cerca') { S.logQ = e.target.value; disegnaElencoLog(); }
});

/* ============================================================
   CHIAVE, TEMA, AGGIORNAMENTI
   ============================================================ */
function mostraBlocco(msg, cambia) {
  const el = $('#blocco'); if (!el.hidden && !cambia) return;
  S.chiavePrima = cambia ? (chiave() || null) : null;
  if (!cambia) mem.del('ui_key');
  $('#blocco-annulla').hidden = !S.chiavePrima;
  $('#blocco-msg').textContent = msg || '';
  el.hidden = false;
  const inp = $('#blocco-chiave'); inp.value = ''; setTimeout(() => inp.focus(), 60);
}
function avviaBlocco() {
  $('#blocco-form').addEventListener('submit', async e => {
    e.preventDefault();
    const v = $('#blocco-chiave').value.trim(); if (!v) return;
    const msg = $('#blocco-msg'); msg.textContent = 'Verifico…';
    mem.set('ui_key', v);
    try {
      const m = await chiedi(CONFIG.DOGET_URL);
      if (negato(m)) { S.chiavePrima ? mem.set('ui_key', S.chiavePrima) : mem.del('ui_key'); msg.textContent = 'Chiave non valida. Riprova.'; $('#blocco-chiave').select(); return; }
      S.chiavePrima = null; $('#blocco').hidden = true; msg.textContent = '';
      carica(true);
    } catch (_) {
      if (S.chiavePrima) mem.set('ui_key', S.chiavePrima);
      msg.textContent = 'Connessione assente. Riprova.';
    }
  });
  $('#blocco-annulla').addEventListener('click', () => { if (S.chiavePrima) { mem.set('ui_key', S.chiavePrima); S.chiavePrima = null; $('#blocco').hidden = true; } });
}

function applicaTema() {
  const p = mem.get('ui_theme', 'auto');
  const t = p === 'light' || p === 'dark' ? p : (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  document.documentElement.dataset.theme = t;
  const tc = $('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', t === 'light' ? '#d9d4cc' : '#1d1b19');
}

function ricaricaApp() {
  const fine = () => window.location.reload();
  try {
    const lavori = [];
    if ('serviceWorker' in navigator) lavori.push(navigator.serviceWorker.getRegistrations().then(rs => Promise.all(rs.map(r => r.unregister()))));
    if (window.caches) lavori.push(caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))));
    Promise.all(lavori).then(fine, fine);
  } catch (_) { fine(); }
}
function avviaServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  let ricaricato = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!ricaricato) { ricaricato = true; window.location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(reg => {
    const offri = w => { if (w) toast('Nuova versione disponibile', 'info', 60000, { label: 'Aggiorna', fn: () => w.postMessage('SKIP_WAITING') }); };
    if (reg.waiting && navigator.serviceWorker.controller) offri(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing; if (!nw) return;
      nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) offri(nw); });
    });
    setInterval(() => reg.update().catch(() => {}), 60 * 60000);
  }).catch(() => {});
}

/* ---------- iPhone: dopo tastiera o selettore ----------
   La pagina non deve mai scorrere (scorre solo #scorri): se dopo la tastiera Safari
   la lascia spostata, la si riporta a zero appena nessun campo è più attivo. */
function rimettiSchermo() {
  const a = document.activeElement;
  if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.type !== 'checkbox') return;   // stai ancora scrivendo
  if (window.scrollY || window.scrollX || (window.visualViewport && window.visualViewport.offsetTop > 1)) window.scrollTo(0, 0);
}
function dopoTastiera() { [60, 300, 700].forEach(ms => setTimeout(rimettiSchermo, ms)); }
document.addEventListener('focusout', dopoTastiera);
document.addEventListener('change', e => { if (/^(SELECT|INPUT)$/.test(e.target.tagName) && e.target.type !== 'checkbox') { if (e.target.tagName === 'SELECT') e.target.blur(); dopoTastiera(); } });
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', dopoTastiera);
  let _vvT = 0;
  window.visualViewport.addEventListener('scroll', () => { clearTimeout(_vvT); _vvT = setTimeout(rimettiSchermo, 250); });
}
window.addEventListener('orientationchange', dopoTastiera);
window.addEventListener('pageshow', dopoTastiera);

/* ---------- avvio ---------- */
(function avvia() {
  $$('.logo').forEach(l => { l.innerHTML = LOGO; });
  $('#btn-aggiorna').innerHTML = ico('refresh');
  applicaTema();
  if (window.matchMedia) {
    const mq = matchMedia('(prefers-color-scheme: light)'), fn = () => applicaTema();
    mq.addEventListener ? mq.addEventListener('change', fn) : mq.addListener && mq.addListener(fn);
  }
  avviaBlocco();
  S.m = mem.json('ui_last_model', null);             // si apre subito con l'ultimo stato noto
  disegna();
  carica();
  setInterval(() => { if (!document.hidden) carica(); }, Math.max(20000, Number(CONFIG.AUTO_REFRESH_MS) || 60000));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) carica(); });
  window.addEventListener('online', () => carica());
  avviaServiceWorker();
})();
