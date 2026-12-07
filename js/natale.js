'use strict';
/* ============================================================
   LUCI DI NATALE (Dispositivi → Luci di Natale)
   Le gestisce lo script (33.natale.gs). Si attiva e si spegne con
   l'interruttore (anche in Impostazioni → Natale) e può lavorare:
   - quando la accendi tu, senza date, oppure
   - solo in un periodo dell'anno (es. 1 dicembre – 6 gennaio).
   Orari: uguali tutti i giorni, feriali e weekend, o giorno per
   giorno. Accensione al tramonto (con anticipo o ritardo) o a un
   orario; spegnimento a un orario (dopo mezzanotte vale per la notte).
   L'app mostra "comando inviato": lo stato vero delle prese
   non è noto.
   ============================================================ */

const NAT_MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
// sere della settimana in ordine lunedì → domenica (g0 = domenica, come getDay)
const NAT_GIORNI = [['g1', 'Lunedì'], ['g2', 'Martedì'], ['g3', 'Mercoledì'], ['g4', 'Giovedì'], ['g5', 'Venerdì'], ['g6', 'Sabato'], ['g0', 'Domenica']];
const NAT_FASCIA_STD = { accendi: 'tramonto', offset: 0, ora: '17:00', spegni: '01:00' };

const natale = m => (m && m.natale && m.natale.versione ? m.natale : null);

// Impostazioni nella forma nuova, anche se lo script è ancora la versione 1
function natCfg(n) {
  const c = n.cfg || {};
  if (c.fasce) return c;
  const base = { accendi: c.accendi === 'orario' ? 'orario' : 'tramonto', offset: Number(c.offset) || 0, ora: c.ora || '17:00', spegni: c.spegni || '01:00' };
  const fasce = { tutti: { ...base }, feriali: { ...base }, weekend: { ...base, spegni: c.spegniWe || base.spegni } };
  NAT_GIORNI.forEach(([k]) => { fasce[k] = { ...base }; });
  return { attiva: !!c.attiva, modo: 'sempre', dal: '12-01', al: '01-06', schema: c.spegniWe && c.spegniWe !== base.spegni ? 'ferwe' : 'tutti', fasce };
}

// "12-01" → "1 dicembre" (corto: "1 dic")
function natData(md, corto) {
  const [mm, gg] = String(md || '').split('-').map(Number);
  if (!mm || !gg) return '—';
  const mese = NAT_MESI[mm - 1];
  return `${gg} ${corto ? mese.slice(0, 3) : mese}`;
}

// "2026-12-07" → "oggi" / "domani" / "il 7 dicembre"
function natGiorno(key) {
  const d = new Date();
  const k = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  if (key === k(d)) return 'oggi';
  const dom = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  if (key === k(dom)) return 'domani';
  const [, mm, gg] = String(key).split('-').map(Number);
  return `il ${gg} ${NAT_MESI[mm - 1]}`;
}

function natAccensioneTxt(f) {
  if (!f || f.accendi === 'no') return 'spente';
  if (f.accendi === 'orario') return `alle ${f.ora}`;
  const o = Number(f.offset) || 0;
  if (!o) return 'al tramonto';
  return o > 0 ? `${o} min dopo il tramonto` : `${-o} min prima del tramonto`;
}

function natFasciaTxt(f) {
  if (!f || f.accendi === 'no') return 'spente';
  return `${natAccensioneTxt(f)} → ${f.spegni}`;
}

// Riassunto degli orari, per scheda e Impostazioni
function natOrariTxt(c) {
  if (c.schema === 'giorni') return 'Orari giorno per giorno';
  if (c.schema === 'ferwe') return `Dom–gio: ${natFasciaTxt(c.fasce.feriali)} · ven–sab: ${natFasciaTxt(c.fasce.weekend)}`;
  return `Ogni sera: ${natFasciaTxt(c.fasce.tutti)}`;
}

function natQuandoTxt(c, corto) {
  if (c.modo === 'periodo') return `Dal ${natData(c.dal, corto)} al ${natData(c.al, corto)}`;
  return corto ? 'Finché la tieni accesa' : 'Finché non la spegni';
}

function nataleRiassunto(m) {
  const n = natale(m); if (!n) return '';
  const c = natCfg(n);
  if (!c.attiva) return 'Automazione spenta';
  if (c.modo === 'periodo' && n.inPeriodo === false) return `Riparte il ${natData(c.dal)}`;
  const p = n.prossimo;
  return p ? `${p.azione === 'accendi' ? 'Accensione' : 'Spegnimento'} ${natGiorno(p.data)} alle ${p.ora}` : 'Automazione attiva';
}

// Riga in Impostazioni → Natale
function nataleImpostazioniTxt(m) {
  const n = natale(m); if (!n) return '';
  const c = natCfg(n);
  return `${natQuandoTxt(c, true)} · ${natOrariTxt(c).replace('Ogni sera: ', 'ogni sera ')}`;
}

function natUltimoTxt(u) {
  if (!u || !u.ts) return '';
  const d = new Date(u.ts);
  const ora = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const quando = natGiorno(k);
  const cosa = u.cmd === 'on' ? 'Accensione inviata' : 'Spegnimento inviato';
  const chi = u.auto ? 'in automatico' : 'dall’app';
  return `${cosa} ${quando === 'oggi' ? '' : quando + ' '}alle ${ora}, ${chi}${u.ok === false ? ' — IFTTT non ha confermato' : ''}.`;
}

// Attiva o spegne l'automazione (scheda e Impostazioni)
async function nataleAttiva(next, input) {
  haptic();
  const r = await callAdmin('set_natale', { attiva: String(next) }, { noUndo: true });
  if (!r || r.ok === false) {
    if (input) input.checked = !next;
    if (r) toast('Natale: lo script non ha registrato la modifica' + (r.error ? ` (${r.error})` : '') + '.', 'err', 3600);
    return false;
  }
  applicaNatale(r.natale);
  toast(next ? 'Natale attivo' : 'Natale disattivato', 'ok', 2400);
  return true;
}

function renderNatale(m) {
  const el = $('#natale-card'); if (!el) return;
  const n = natale(m);
  if (!n) { el.hidden = true; el.innerHTML = ''; return; }
  const c = natCfg(n), ro = isReadOnly(), o = n.oggi || {};

  const righe = [];
  if (!c.attiva) {
    righe.push('Automazione spenta: le luci si accendono e si spengono solo con i pulsanti qui sotto.');
  } else if (c.modo === 'periodo' && n.inPeriodo === false) {
    righe.push(`Fuori periodo: l’automazione riparte il ${esc(natData(c.dal))}.`);
  } else if (o.spente) {
    righe.push('Stasera restano spente (orari giorno per giorno).');
  } else if (o.accendi) {
    righe.push(`Stasera: accensione alle ${esc(o.accendi)}${o.accendi === o.tramonto ? ' (tramonto)' : ''}, spegnimento alle ${esc(o.spegni)}.`);
  }
  righe.push(esc(natOrariTxt(c)) + '.');
  if (n.prossimo) righe.push(`Prossimo comando: <b>${n.prossimo.azione === 'accendi' ? 'accensione' : 'spegnimento'} ${esc(natGiorno(n.prossimo.data))} alle ${esc(n.prossimo.ora)}</b>.`);
  const ult = natUltimoTxt(n.ultimo);
  if (ult) righe.push(esc(ult));
  if (c.attiva && n.trigger === false) righe.push('<b class="termo-man">Controllo automatico assente:</b> in Apps Script esegui una volta la funzione attivaNatale.');

  el.innerHTML = `
    <div class="termo-head">
      <span class="dev-icon t-red">${svg('tree')}</span>
      <span class="shutter-text">
        <span class="shutter-label">Luci di Natale</span>
        <span class="shutter-sub">${c.attiva ? esc(natQuandoTxt(c)) : 'Spenta'}</span>
      </span>
      <label class="toggle-wrap"><input type="checkbox" id="nat-attiva" aria-label="Automazione luci di Natale" ${c.attiva ? 'checked' : ''} ${ro ? 'disabled' : ''}><span class="toggle-slider"></span></label>
    </div>
    <div class="nat-righe">${righe.map(r => `<p>${r}</p>`).join('')}</div>
    ${ro ? '' : `
    <div class="nat-btns">
      <button class="small-btn" type="button" data-nat="natale_on">${svg('power')}Accendi ora</button>
      <button class="small-btn" type="button" data-nat="natale_off">${svg('x')}Spegni ora</button>
      <button class="small-btn" type="button" id="nat-edit">${svg('clock')}Periodo e orari</button>
    </div>`}`;
  el.hidden = false;

  const sw = el.querySelector('#nat-attiva');
  sw?.addEventListener('change', () => nataleAttiva(sw.checked, sw));

  el.querySelectorAll('[data-nat]').forEach(b => b.addEventListener('click', () => busy(b, async function run() {
    haptic();
    const on = b.dataset.nat === 'natale_on';
    const r = await callAdmin(b.dataset.nat, null, { noUndo: true });
    if (!r) return;
    if (r.ok === false) { failToast(`Luci di Natale: IFTTT non ha confermato ${on ? 'l’accensione' : 'lo spegnimento'}.`, () => busy(b, run)); }
    else toast(`Luci di Natale: ${on ? 'accensione' : 'spegnimento'} inviato`, 'ok', 2400);
    if (r.natale) applicaNatale(r.natale);
  })));

  el.querySelector('#nat-edit')?.addEventListener('click', () => openNataleSheet(MODEL || m));
}

// Aggiorna scheda, gruppi, Impostazioni e modello con la risposta dello script
function applicaNatale(n) {
  if (!n || !MODEL) return;
  MODEL.natale = n;
  try { if (typeof _liveModel !== 'undefined' && _liveModel) _liveModel.natale = n; } catch (_) {}
  renderNatale(MODEL);
  if (typeof renderDevGroups === 'function') renderDevGroups(MODEL);
  if (typeof renderSettings === 'function') renderSettings(MODEL);
}

/* ---------- Foglio "Periodo e orari" ---------- */
function openNataleSheet(m) {
  const n = natale(m); if (!n) return;
  const c = natCfg(n), vecchio = Number(n.versione) < 2;
  // copia locale di tutte le fasce: cambiando schema non si perde niente
  const F = {};
  ['tutti', 'feriali', 'weekend', ...NAT_GIORNI.map(g => g[0])].forEach(k => { F[k] = { ...NAT_FASCIA_STD, ...(c.fasce[k] || {}) }; });

  const opt = (v, sel, lab) => `<option value="${v}"${String(v) === String(sel) ? ' selected' : ''}>${lab ?? v}</option>`;
  const offsets = [-120, -90, -60, -45, -30, -15, 0, 15, 30, 45, 60, 90, 120, 180];
  const offLab = o => (o === 0 ? 'All’ora esatta' : `${Math.abs(o)} min ${o < 0 ? 'prima' : 'dopo'}`);
  const giorni = sel => Array.from({ length: 31 }, (_, i) => opt(i + 1, sel)).join('');
  const mesi = sel => NAT_MESI.map((x, i) => opt(i + 1, sel, x)).join('');
  const [daM, daG] = String(c.dal).split('-').map(Number);
  const [aM, aG] = String(c.al).split('-').map(Number);

  const fasciaHtml = (k, titolo, nota, permettiNo) => {
    const f = F[k], no = f.accendi === 'no', orario = f.accendi === 'orario';
    return `
      <div class="nat-fascia" data-k="${k}">
        <div class="nat-fascia-tit"><b>${titolo}</b>${nota ? `<span>${nota}</span>` : ''}</div>
        <div class="fld-row">
          <label class="fld"><span>Accensione</span><select data-f="accendi">
            ${opt('tramonto', f.accendi, 'Al tramonto')}${opt('orario', f.accendi, 'A un orario')}${permettiNo ? opt('no', f.accendi, 'Spente') : ''}
          </select></label>
          <label class="fld" data-solo="tramonto"${no || orario ? ' hidden' : ''}><span>Rispetto al tramonto</span><select data-f="offset">${offsets.map(o => opt(o, Number(f.offset) || 0, offLab(o))).join('')}</select></label>
          <label class="fld" data-solo="orario"${orario ? '' : ' hidden'}><span>Ore</span><input type="time" data-f="ora" value="${esc(f.ora)}"></label>
          <label class="fld" data-solo="acceso"${no ? ' hidden' : ''}><span>Spegnimento</span><input type="time" data-f="spegni" value="${esc(f.spegni)}"></label>
        </div>
      </div>`;
  };

  const fasceHtml = schema => {
    if (schema === 'ferwe') return fasciaHtml('feriali', 'Feriali', 'sere da domenica a giovedì') + fasciaHtml('weekend', 'Weekend', 'sere di venerdì e sabato');
    if (schema === 'giorni') return NAT_GIORNI.map(([k, nome], i) => fasciaHtml(k, `${nome} sera`, '', true) + (i === 0 ? '<button type="button" class="small-btn nat-copia">Copia il lunedì su tutti i giorni</button>' : '')).join('');
    return fasciaHtml('tutti', 'Ogni sera', '');
  };

  const wrap = document.createElement('div');
  wrap.className = 'se';
  wrap.innerHTML = `
    ${vecchio ? '<p class="sheet-error">Per usare periodo e orari per giorno aggiorna il file 33.natale.gs in Apps Script (Nuova versione).</p>' : ''}
    <p class="sheet-note">Lo script manda a IFTTT <b>natale_on</b> per accendere e <b>natale_off</b> per spegnere. Il tramonto lo calcola ogni giorno dalla posizione di casa (oggi alle ${esc(n.oggi.tramonto)}).</p>
    <div class="tm-zone">
      <h3>Quando lavora</h3>
      <label class="fld"><span>Con l’interruttore acceso</span><select id="nat-quando">
        ${opt('sempre', c.modo, 'Sempre, finché lo spengo io')}
        ${opt('periodo', c.modo, 'Solo in un periodo dell’anno')}
      </select></label>
      <div id="nat-periodo"${c.modo === 'periodo' ? '' : ' hidden'}>
        <div class="fld-row">
          <div class="fld"><span>Dal</span><div class="fld-row"><select id="nat-da-g" aria-label="Giorno di inizio">${giorni(daG)}</select><select id="nat-da-m" aria-label="Mese di inizio">${mesi(daM)}</select></div></div>
          <div class="fld"><span>Al (compreso)</span><div class="fld-row"><select id="nat-a-g" aria-label="Giorno di fine">${giorni(aG)}</select><select id="nat-a-m" aria-label="Mese di fine">${mesi(aM)}</select></div></div>
        </div>
        <p class="fld-hint">Ogni anno, anche a cavallo di Capodanno. L’ultima sera le luci si spengono comunque all’orario previsto.</p>
      </div>
    </div>
    <div class="tm-zone">
      <h3>Orari</h3>
      <label class="fld"><span>Programma</span><select id="nat-schema">
        ${opt('tutti', c.schema, 'Uguali tutti i giorni')}
        ${opt('ferwe', c.schema, 'Feriali e weekend')}
        ${opt('giorni', c.schema, 'Giorno per giorno')}
      </select></label>
      <div id="nat-fasce">${fasceHtml(c.schema)}</div>
      <p class="fld-hint">Uno spegnimento dopo mezzanotte (es. 01:00) vale per la notte: le luci accese il venerdì sera si spengono sabato all’01:00.</p>
    </div>
    <p class="sheet-error" id="nat-err" role="alert"></p>
    <div class="sheet-actions">
      <button class="btn-primary" type="button" id="nat-save">Salva</button>
      <button class="btn-ghost" type="button" id="nat-reset">Ripristina predefiniti</button>
    </div>
    <p class="sheet-note small">Predefiniti: sempre attiva finché la spegni, ogni sera dal tramonto all’01:00. Ripristinare non cambia l’interruttore.</p>`;
  openSheet('Luci di Natale', wrap);

  const $w = s => wrap.querySelector(s);
  const err = $w('#nat-err');
  const oraOk = s => /^\d{2}:\d{2}$/.test(s);
  const pad = x => String(x).padStart(2, '0');

  // legge i campi visibili nella copia locale
  const leggi = () => {
    wrap.querySelectorAll('.nat-fascia').forEach(box => {
      const f = F[box.dataset.k];
      box.querySelectorAll('[data-f]').forEach(inp => { f[inp.dataset.f] = inp.dataset.f === 'offset' ? Number(inp.value) : inp.value; });
    });
  };
  const aggiornaVisibili = box => {
    const v = box.querySelector('[data-f="accendi"]').value;
    box.querySelector('[data-solo="tramonto"]').hidden = v !== 'tramonto';
    box.querySelector('[data-solo="orario"]').hidden = v !== 'orario';
    box.querySelector('[data-solo="acceso"]').hidden = v === 'no';
  };
  const collega = () => {
    wrap.querySelectorAll('.nat-fascia').forEach(box => box.querySelector('[data-f="accendi"]').addEventListener('change', () => aggiornaVisibili(box)));
    $w('.nat-copia')?.addEventListener('click', () => {
      leggi();
      NAT_GIORNI.forEach(([k]) => { if (k !== 'g1') F[k] = { ...F.g1 }; });
      $w('#nat-fasce').innerHTML = fasceHtml('giorni'); collega();
      toast('Orari del lunedì copiati su tutti i giorni', 'ok', 2000);
    });
  };
  collega();

  $w('#nat-quando').addEventListener('change', e => { $w('#nat-periodo').hidden = e.target.value !== 'periodo'; });
  $w('#nat-schema').addEventListener('change', e => { leggi(); $w('#nat-fasce').innerHTML = fasceHtml(e.target.value); collega(); });

  const finito = (r, msg) => {
    if (r && r.ok !== false) { applicaNatale(r.natale); toast(msg, 'ok'); closeSheet(); }
    else if (r) err.textContent = 'Lo script non ha accettato i valori' + (r.error ? ` (${r.error})` : '') + '.';
  };

  $w('#nat-save').addEventListener('click', e => busy(e.currentTarget, async () => {
    err.textContent = '';
    leggi();
    const schema = $w('#nat-schema').value, modo = $w('#nat-quando').value;
    const chiavi = schema === 'giorni' ? NAT_GIORNI.map(g => g[0]) : schema === 'ferwe' ? ['feriali', 'weekend'] : ['tutti'];
    const nomi = { tutti: 'ogni sera', feriali: 'feriali', weekend: 'weekend' };
    NAT_GIORNI.forEach(([k, nome]) => { nomi[k] = nome.toLowerCase(); });
    for (const k of chiavi) {
      const f = F[k];
      if (f.accendi === 'orario' && !oraOk(f.ora)) { err.textContent = `Scegli l’orario di accensione (${nomi[k]}).`; return; }
      if (f.accendi !== 'no' && !oraOk(f.spegni)) { err.textContent = `Scegli l’orario di spegnimento (${nomi[k]}).`; return; }
    }
    const params = { modo, schema, fasce: JSON.stringify(Object.fromEntries(chiavi.map(k => [k, F[k]]))) };
    if (modo === 'periodo') {
      params.dal = `${pad($w('#nat-da-m').value)}-${pad($w('#nat-da-g').value)}`;
      params.al = `${pad($w('#nat-a-m').value)}-${pad($w('#nat-a-g').value)}`;
      const giorniMese = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      for (const [k, nome] of [['dal', 'inizio'], ['al', 'fine']]) {
        const [mm, gg] = params[k].split('-').map(Number);
        if (gg > giorniMese[mm - 1]) { err.textContent = `La data di ${nome} non esiste (${gg} ${NAT_MESI[mm - 1]}).`; return; }
      }
      if (params.dal === params.al) { err.textContent = 'Inizio e fine del periodo sono lo stesso giorno: scegli un periodo più lungo.'; return; }
    }
    finito(await callAdmin('set_natale', params, { noUndo: true }), 'Luci di Natale: impostazioni salvate');
  }));

  $w('#nat-reset').addEventListener('click', e => busy(e.currentTarget, async () => {
    err.textContent = '';
    finito(await callAdmin('set_natale', { reset: '1' }, { noUndo: true }), 'Luci di Natale: predefiniti ripristinati');
  }));
}
