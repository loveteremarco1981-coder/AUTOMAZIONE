'use strict';
/* ============================================================
   LUCI DI NATALE (Dispositivi → Luci di Natale)
   Le gestisce lo script (33.natale.gs): finché l'automazione è
   attiva (Impostazioni → Natale) accende al tramonto o a un orario
   e spegne di notte. Nessun periodo: la attivi e la spegni tu.
   L'app mostra "comando inviato": lo stato vero delle prese
   non è noto.
   ============================================================ */

const NAT_MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

const natale = m => (m && m.natale && m.natale.versione ? m.natale : null);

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

function natAccensioneTxt(c) {
  if (c.accendi === 'orario') return `alle ${c.ora}`;
  const o = Number(c.offset) || 0;
  if (!o) return 'al tramonto';
  return o > 0 ? `${o} min dopo il tramonto` : `${-o} min prima del tramonto`;
}

function nataleRiassunto(m) {
  const n = natale(m); if (!n) return '';
  if (!n.cfg.attiva) return 'Automazione spenta';
  const p = n.prossimo;
  return p ? `${p.azione === 'accendi' ? 'Accensione' : 'Spegnimento'} ${natGiorno(p.data)} alle ${p.ora}` : 'Automazione attiva';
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

function renderNatale(m) {
  const el = $('#natale-card'); if (!el) return;
  const n = natale(m);
  if (!n) { el.hidden = true; el.innerHTML = ''; return; }
  const c = n.cfg, ro = isReadOnly();

  const righe = [];
  if (!c.attiva) {
    righe.push('Automazione spenta: le luci si accendono e si spengono solo con i pulsanti qui sotto.');
  } else {
    righe.push(`Stasera: accensione ${c.accendi === 'orario' ? 'alle ' + esc(n.oggi.accendi) : `alle ${esc(n.oggi.accendi)} (${esc(natAccensioneTxt(c))})`}, spegnimento alle ${esc(n.oggi.spegni)}. Resta attiva finché non la spegni.`);
  }
  if (n.prossimo) righe.push(`Prossimo comando: <b>${n.prossimo.azione === 'accendi' ? 'accensione' : 'spegnimento'} ${esc(natGiorno(n.prossimo.data))} alle ${esc(n.prossimo.ora)}</b>.`);
  const ult = natUltimoTxt(n.ultimo);
  if (ult) righe.push(esc(ult));
  if (c.attiva && n.trigger === false) righe.push('<b class="termo-man">Controllo automatico assente:</b> in Apps Script esegui una volta la funzione attivaNatale.');

  el.innerHTML = `
    <div class="termo-head">
      <span class="dev-icon t-red">${svg('tree')}</span>
      <span class="shutter-text">
        <span class="shutter-label">Luci di Natale</span>
        <span class="shutter-sub">${c.attiva ? 'Attiva' : 'Spenta'} · accensione ${esc(natAccensioneTxt(c))}, spegnimento ${esc(c.spegni)}</span>
      </span>
      <label class="toggle-wrap"><input type="checkbox" id="nat-attiva" aria-label="Automazione luci di Natale" ${c.attiva ? 'checked' : ''} ${ro ? 'disabled' : ''}><span class="toggle-slider"></span></label>
    </div>
    <div class="nat-righe">${righe.map(r => `<p>${r}</p>`).join('')}</div>
    ${ro ? '' : `
    <div class="nat-btns">
      <button class="small-btn" type="button" data-nat="natale_on">${svg('power')}Accendi ora</button>
      <button class="small-btn" type="button" data-nat="natale_off">${svg('x')}Spegni ora</button>
      <button class="small-btn" type="button" id="nat-edit">${svg('clock')}Orari</button>
    </div>`}`;
  el.hidden = false;

  const sw = el.querySelector('#nat-attiva');
  sw?.addEventListener('change', async () => {
    const next = sw.checked;
    haptic();
    const r = await callAdmin('set_natale', { attiva: String(next) }, { noUndo: true });
    if (!r || r.ok === false) {
      sw.checked = !next;
      if (r) toast('Luci di Natale: lo script non ha registrato la modifica' + (r.error ? ` (${r.error})` : '') + '.', 'err', 3600);
      return;
    }
    applicaNatale(r.natale);
    toast(next ? 'Automazione luci di Natale attiva' : 'Automazione luci di Natale spenta', 'ok', 2400);
  });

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

// Aggiorna scheda, gruppi e modello con la risposta dello script
function applicaNatale(n) {
  if (!n || !MODEL) return;
  MODEL.natale = n;
  try { if (typeof _liveModel !== 'undefined' && _liveModel) _liveModel.natale = n; } catch (_) {}
  renderNatale(MODEL);
  if (typeof renderDevGroups === 'function') renderDevGroups(MODEL);
  if (typeof renderSettings === 'function') renderSettings(MODEL);
}

function openNataleSheet(m) {
  const n = natale(m); if (!n) return;
  const c = { ...n.cfg }, d = n.predefiniti || {};
  const opt = (v, sel, lab) => `<option value="${v}"${String(v) === String(sel) ? ' selected' : ''}>${lab ?? v}</option>`;
  const offsets = [-60, -45, -30, -15, 0, 15, 30, 45, 60, 90, 120];
  const offLab = o => (o === 0 ? 'Al tramonto' : `${Math.abs(o)} min ${o < 0 ? 'prima' : 'dopo'}`);

  const wrap = document.createElement('div');
  wrap.className = 'se';
  wrap.innerHTML = `
    <p class="sheet-note">Lo script manda a IFTTT <b>natale_on</b> per accendere e <b>natale_off</b> per spegnere. Il tramonto lo calcola ogni giorno dalla posizione di casa (oggi alle ${esc(n.oggi.tramonto)}). L’automazione la attivi e la spegni tu, in Impostazioni → Natale.</p>
    <div class="tm-zone">
      <h3>Accensione</h3>
      <div class="fld-row">
        <label class="fld"><span>Quando</span><select id="nat-modo">
          ${opt('tramonto', c.accendi, 'Al tramonto')}
          ${opt('orario', c.accendi, 'A un orario')}
        </select></label>
        <label class="fld nat-solo-tramonto"${c.accendi === 'orario' ? ' hidden' : ''}><span>Rispetto al tramonto</span><select id="nat-offset">${offsets.map(o => opt(o, Number(c.offset) || 0, offLab(o))).join('')}</select></label>
        <label class="fld nat-solo-orario"${c.accendi === 'orario' ? '' : ' hidden'}><span>Orario</span><input type="time" id="nat-ora" value="${esc(c.ora)}"></label>
      </div>
    </div>
    <div class="tm-zone">
      <h3>Spegnimento</h3>
      <div class="fld-row">
        <label class="fld"><span>Da domenica a giovedì sera</span><input type="time" id="nat-spegni" value="${esc(c.spegni)}"></label>
        <label class="fld"><span>Venerdì e sabato sera</span><input type="time" id="nat-spegni-we" value="${esc(c.spegniWe)}"></label>
      </div>
      <p class="fld-hint">Un orario dopo mezzanotte (es. 01:00) vale per la notte: le luci accese il venerdì sera si spengono sabato all’01:00.</p>
    </div>
    <p class="sheet-error" id="nat-err" role="alert"></p>
    <div class="sheet-actions">
      <button class="btn-primary" type="button" id="nat-save">Salva</button>
      <button class="btn-ghost" type="button" id="nat-reset">Ripristina predefiniti</button>
    </div>
    <p class="sheet-note small">Predefiniti: accensione al tramonto, spegnimento alle ${esc(d.spegni)} (venerdì e sabato alle ${esc(d.spegniWe)}).</p>`;
  openSheet('Luci di Natale', wrap);

  const $w = s => wrap.querySelector(s);
  const err = $w('#nat-err');
  const oraOk = s => /^\d{2}:\d{2}$/.test(s);

  $w('#nat-modo').addEventListener('change', e => {
    const orario = e.target.value === 'orario';
    wrap.querySelectorAll('.nat-solo-orario').forEach(x => { x.hidden = !orario; });
    wrap.querySelectorAll('.nat-solo-tramonto').forEach(x => { x.hidden = orario; });
  });

  const finito = (r, msg) => {
    if (r && r.ok !== false) { applicaNatale(r.natale); toast(msg, 'ok'); closeSheet(); }
    else if (r) err.textContent = 'Lo script non ha accettato i valori' + (r.error ? ` (${r.error})` : '') + '.';
  };

  $w('#nat-save').addEventListener('click', e => busy(e.currentTarget, async () => {
    err.textContent = '';
    const params = {
      accendi: $w('#nat-modo').value, offset: $w('#nat-offset').value,
      ora: $w('#nat-ora').value, spegni: $w('#nat-spegni').value, spegniWe: $w('#nat-spegni-we').value
    };
    if (params.accendi === 'orario' && !oraOk(params.ora)) { err.textContent = 'Scegli l’orario di accensione.'; return; }
    if (!oraOk(params.spegni) || !oraOk(params.spegniWe)) { err.textContent = 'Scegli gli orari di spegnimento.'; return; }
    finito(await callAdmin('set_natale', params, { noUndo: true }), 'Luci di Natale: impostazioni salvate');
  }));

  $w('#nat-reset').addEventListener('click', e => busy(e.currentTarget, async () => {
    err.textContent = '';
    finito(await callAdmin('set_natale', { reset: '1' }, { noUndo: true }), 'Luci di Natale: predefiniti ripristinati');
  }));
}
