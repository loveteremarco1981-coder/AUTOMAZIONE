'use strict';
/* ============================================================
   DASHBOARD — pagina a tutto schermo in vetro, aperta dal pulsante
   a griglia in alto (accanto ad Aggiorna).

   Struttura e stile adattati da «Hovira — Glassmorphism Smart Home
   Dashboard», pezzo gratuito di Code and Chill (21st.dev, licenza MIT).
   Riscritto senza React, Tailwind e immagini, e collegato ai dati veri
   della casa: termostati, tapparelle, telecamere, Vacanza, Override,
   meteo e scene. Tutti i comandi usano le stesse funzioni dell'app.

   L'app dice sempre "comando inviato": delle tapparelle e del clima non
   si conosce lo stato reale.
   ============================================================ */

const DASH = { aperta: false, vista: 'casa', piano: 'giorno', trascina: false };
const DASH_PIANI = [['giorno', '3° piano'], ['notte', '4° piano']];
const DASH_TONI = {
  verde:   { bg: '#7fcf98', ink: '#0d2716' },
  corallo: { bg: '#f0a184', ink: '#3a160b' },
  ambra:   { bg: '#ecc76a', ink: '#33240a' },
  viola:   { bg: '#b9a6f2', ink: '#1f1640' },
  blu:     { bg: '#8fbcf0', ink: '#0d2140' },
};
const DASH_TONO_SCENA = { amber: 'ambra', blue: 'blu', green: 'verde', purple: 'viola', red: 'corallo', orange: 'corallo', cyan: 'blu', pink: 'corallo' };
const DASH_PASSI = {
  alza_tutto: 'Alza le tapparelle', abbassa_tutto: 'Abbassa le tapparelle', piante: 'Tapparelle per le piante',
  termostato_auto: 'Termostati: riprende il programma', eco_termostato: 'Termostati in Ridotta', off_termostato: 'Spegne i termostati',
  ezviz_interne_on: 'Accende le cam interne', ezviz_interne_off: 'Spegne le cam interne',
  ezviz_esterne_on: 'Accende le cam esterne', ezviz_esterne_off: 'Spegne le cam esterne',
  accendi_clima: 'Accende il condizionatore', spegni_clima: 'Spegne il condizionatore',
};

/* Quadrante: arco di 240° dal blu all'arancio (come in Hovira) */
const DQ = { A0: 150, SW: 240, CX: 150, CY: 140, R: 112 };
const dqPt = a => [DQ.CX + DQ.R * Math.cos(a * Math.PI / 180), DQ.CY + DQ.R * Math.sin(a * Math.PI / 180)];
const DQ_ARCO = (() => { const [x0, y0] = dqPt(DQ.A0), [x1, y1] = dqPt(DQ.A0 + DQ.SW); return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${DQ.R} ${DQ.R} 0 1 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; })();
const DQ_SCALA = [[58, 160, 240], [79, 208, 138], [241, 210, 74], [243, 148, 54]];
function dqColore(f) {
  f = Math.min(1, Math.max(0, f));
  const p = f * (DQ_SCALA.length - 1), i = Math.min(DQ_SCALA.length - 2, Math.floor(p)), t = p - i;
  const c = DQ_SCALA[i].map((v, k) => Math.round(v + (DQ_SCALA[i + 1][k] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function dashSaluto() {
  const h = new Date().getHours();
  const s = h < 5 ? 'Buonanotte' : h < 12 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : h < 23 ? 'Buonasera' : 'Buonanotte';
  const io = typeof avvioIo === 'function' ? avvioIo() : '';
  return io ? `${s}, ${cap(io)}` : s;
}

const dashSi = n => (n === null || n === undefined || isNaN(Number(n)) ? '—' : String(Math.round(Number(n) * 10) / 10).replace('.', ','));
const dashStato = m => {
  const st = String((m && m.state) || '').toUpperCase();
  return st.startsWith('COMFY') ? 'Comfort' : st.startsWith('SECURITY') ? 'Casa vuota' : st ? cap(st.toLowerCase().replace('_', ' ')) : '—';
};

/* ---------- apertura e chiusura ---------- */
function openDash() {
  let el = $('#dash');
  if (!el) {
    el = document.createElement('div');
    el.id = 'dash';
    el.className = 'dash';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Dashboard');
    document.body.appendChild(el);
    el.addEventListener('click', dashClick);
    el.addEventListener('change', dashChange);
  }
  DASH.aperta = true;
  el.hidden = false;
  document.body.classList.add('dash-aperta');
  renderDash(MODEL);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(() => el.querySelector('.dash-chiudi')?.focus({ preventScroll: true }), 60);
}

function closeDash() {
  const el = $('#dash'); if (!el) return;
  DASH.aperta = false;
  el.classList.remove('in');
  document.body.classList.remove('dash-aperta');
  setTimeout(() => { if (!DASH.aperta) el.hidden = true; }, 260);
  $('#btn-dash')?.focus({ preventScroll: true });
}

document.addEventListener('keydown', e => { if (e.key === 'Escape' && DASH.aperta && !document.body.classList.contains('sheet-open')) closeDash(); });

/* ---------- disegno ---------- */
function renderDash(m) {
  const el = $('#dash');
  if (!el || !DASH.aperta || DASH.trascina) return;
  m = m || MODEL || {};
  const t = typeof termo === 'function' ? termo(m) : null;
  const nomePiano = (DASH_PIANI.find(p => p[0] === DASH.piano) || DASH_PIANI[0])[1];
  const persone = (Array.isArray(m.people) ? m.people : []).filter(p => p.onlineSmart).length;
  const w = _wx || m.weather || {};
  const vista = DASH.vista;

  const scrollPrima = el.querySelector('.dash-corpo')?.scrollTop || 0;
  el.dataset.piano = DASH.piano;
  el.innerHTML = `
    <div class="dash-sfondo" aria-hidden="true"><i class="s-giorno"></i><i class="s-notte"></i></div>
    <div class="dash-wrap">
      <div class="dash-top">
        <nav class="dash-chrome dash-nav" aria-label="Viste">
          ${[['casa', 'home', 'Casa'], ['scene', 'play', 'Scene']].map(([id, ic, lab]) =>
            `<button type="button" class="dash-navbtn${vista === id ? ' on' : ''}" data-vista="${id}" aria-label="${lab}" ${vista === id ? 'aria-current="page"' : ''}>${svg(ic)}<span>${lab}</span></button>`).join('')}
        </nav>
        <div class="dash-chrome dash-addr" aria-hidden="true">${svg('lock')}<b>casa</b><span>/ ${vista === 'casa' ? esc(nomePiano.toLowerCase()) : 'scene'}</span></div>
        <div class="dash-chrome"><button type="button" class="dash-tondo dash-chiudi" aria-label="Chiudi la dashboard">${svg('x')}</button></div>
      </div>

      <main class="dash-vetro">
        <header class="dash-card dash-testa">
          <span class="dash-logo" aria-hidden="true">${svg('home')}</span>
          <span class="dash-testa-txt">
            <b>Casa</b>
            <small><i class="dash-live" aria-hidden="true"></i>${esc(dashStato(m))} · ${persone ? `${persone} in casa` : 'nessuno in casa'}</small>
          </span>
          <span class="dash-pill" title="Temperatura fuori">${svg('thermo')}${dashSi(w.tempC)}° fuori</span>
        </header>
        <div class="dash-corpo">${vista === 'scene' ? dashScene() : dashCasa(m, t, nomePiano)}</div>
      </main>

      ${vista === 'casa' && t ? `<nav class="dash-dock" aria-label="Piani">
        ${DASH_PIANI.map(([id, nome]) => `<button type="button" class="${DASH.piano === id ? 'on' : ''}" data-piano="${id}" aria-pressed="${DASH.piano === id}">${nome}${DASH.piano === id ? '<i aria-hidden="true"></i>' : ''}</button>`).join('')}
      </nav>` : ''}
    </div>`;
  const corpo = el.querySelector('.dash-corpo'); if (corpo) corpo.scrollTop = scrollPrima;
  dashLegaQuadrante(el, t);
}

function dashCasa(m, t, nomePiano) {
  const ro = isReadOnly();
  const w = _wx || m.weather || {};
  const dis = ro ? 'disabled' : '';

  /* Riscaldamento del piano scelto */
  let clima = '';
  if (t) {
    const z = t.zone[DASH.piano], s = statoZona(z, t);
    const c = (z && z.cfg) || {};
    const lo = 15, hi = Math.max(23, Number(c.base) || 0, (Number(c.comfort) || 0) + 1);
    const ob = z && typeof z.obiettivo === 'number' ? z.obiettivo : (z && z.volo ? z.volo.v : c[z && z.programma]);
    const st = z && z.temp && typeof z.temp.v === 'number' && tempFresca(z) ? z.temp.v : null;
    const attivo = !ro && !regolaVimar(t) && !t.manuale && t.stagione === 'inverno';
    const f = ob != null ? (Math.min(hi, Math.max(lo, ob)) - lo) / (hi - lo) : 0;
    const [kx, ky] = dqPt(DQ.A0 + DQ.SW * f);
    const [x0, y0] = dqPt(DQ.A0), [x1, y1] = dqPt(DQ.A0 + DQ.SW);
    const modoAttivo = s.cls === 'off' ? 'off' : (z && (z.comando === 'ferma' || z.comando === 'ridotta' || z.programma === 'ridotta')) ? 'eco' : (z && (z.comando === 'scalda' || z.comando === 'comfort' || z.programma === 'comfort')) ? 'auto' : '';
    const centro = t.manuale
      ? `<small>Gestione manuale</small><b class="spento">—</b><em>lo comandi tu</em>`
      : `<small>${z && z.comando ? esc(SCENARIO_NOME[z.comando] || 'Obiettivo') : 'Obiettivo'}</small><b>${ob != null ? dashSi(ob) + '°' : '—'}</b><em>${st != null ? `Stanza ${dashSi(st)}°` : (regolaVimar(t) ? 'Tenuta dal termostato' : '')}</em>`;
    clima = `
      <section class="dash-card dash-clima" style="grid-area:big">
        <div class="dash-head"><div><h3>Riscaldamento</h3><p>${esc(nomePiano)}</p></div><span class="onoff ${s.cls}" title="${esc(s.tip)}"><i></i>${esc(s.txt)}</span></div>
        <div class="dash-quadrante${attivo ? ' attivo' : ''}" data-lo="${lo}" data-hi="${hi}" data-v="${ob != null ? ob : lo}">
          <svg viewBox="0 0 300 230" role="slider" aria-label="Obiettivo ${esc(nomePiano)}" aria-valuemin="${lo}" aria-valuemax="${hi}" aria-valuenow="${ob != null ? ob : lo}" ${attivo ? 'tabindex="0"' : 'aria-readonly="true"'}>
            <defs><linearGradient id="dq-grad" gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="260" y2="0">
              <stop offset="0" stop-color="#3aa0f0"/><stop offset=".42" stop-color="#4fd08a"/><stop offset=".7" stop-color="#f1d24a"/><stop offset="1" stop-color="#f39436"/></linearGradient></defs>
            <path d="${DQ_ARCO}" fill="none" stroke="url(#dq-grad)" stroke-width="10" stroke-linecap="round" opacity=".26"/>
            <path class="dq-pieno" d="${DQ_ARCO}" fill="none" stroke="url(#dq-grad)" stroke-width="10" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${(1 - f).toFixed(4)}" opacity="${t.manuale ? .3 : 1}"/>
            <circle cx="${DQ.CX}" cy="${DQ.CY}" r="${DQ.R - 26}" fill="none" stroke="var(--d-line)" stroke-width="1.5"/>
            <g class="dq-scritte" aria-hidden="true">
              <text x="${(x0 - 6).toFixed(1)}" y="${(y0 + 20).toFixed(1)}" text-anchor="middle">${lo}°</text>
              <text x="${(x1 + 6).toFixed(1)}" y="${(y1 + 20).toFixed(1)}" text-anchor="middle">${hi}°</text>
            </g>
            ${ob != null && !t.manuale ? `<g class="dq-pomello">
              <circle class="dq-alone" cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="15"/>
              <circle cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="10" fill="#fff"/>
              <circle class="dq-punto" cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="5.5" fill="${dqColore(f)}"/>
            </g>` : ''}
          </svg>
          <div class="dq-centro" aria-hidden="true">${centro}</div>
        </div>
        ${attivo ? '<p class="dash-nota">Trascina il pallino: vale fino al prossimo cambio di fascia.</p>' : ''}
        <div class="dash-modi" role="group" aria-label="Termostati">
          ${[['auto', 'termostato_auto', 'clock', 'Programma'], ['eco', 'eco_termostato', 'moon', 'Ridotta'], ['off', 'off_termostato', 'power', 'Spegni']].map(([id, ev, ic, lab]) =>
            `<button type="button" class="${modoAttivo === id ? 'on' : ''}" data-termo="${ev}" aria-pressed="${modoAttivo === id}" ${dis}>${svg(ic)}<span>${lab}</span></button>`).join('')}
        </div>
        <p class="dash-nota">I pulsanti valgono per tutti e due i piani.</p>
      </section>`;
  }

  /* Tapparelle (solo l'ultimo comando inviato: lo stato vero non è noto) */
  const rec = lastShutter(null);
  const dir = rec ? rec.dir : null;
  const livello = dir === 'up' ? 100 : dir === 'piante' ? 42 : dir === 'down' ? 8 : 0;
  const tapp = `
    <section class="dash-card dash-tapp" style="grid-area:light">
      <div class="dash-head"><div><h3>Tapparelle</h3><p>${esc(shutterText(rec))}</p></div></div>
      <div class="dash-barra" aria-hidden="true">
        <span class="dash-barra-pieno" style="width:${livello}%"></span>
        ${svg('shutter')}
        <b>${dir === 'up' ? 'Apertura' : dir === 'piante' ? 'Piante' : dir === 'down' ? 'Chiusura' : '—'}</b>
      </div>
      <div class="dash-chip3" role="group" aria-label="Tapparelle">
        ${[['up', 'alza_tutto', 'up', 'Alza'], ['piante', 'piante', 'leaf', 'Piante'], ['down', 'abbassa_tutto', 'down', 'Abbassa']].map(([d, ev, ic, lab]) =>
          `<button type="button" class="${dir === d ? 'on' : ''}" data-tapp="${ev}" aria-pressed="${dir === d}" ${dis}>${svg(ic)}${lab}</button>`).join('')}
      </div>
    </section>`;

  /* Telecamere: due tasselli colorati quando accese */
  const cam = (key, area, tono, nome, ic) => {
    const c = camStato(key, m), on = c.on, tn = DASH_TONI[tono];
    const sotto = c.manuale ? `${on ? 'Accensione' : 'Spegnimento'} inviat${on ? 'a' : 'o'} alle ${oraTxt(c.manuale)}` : 'Secondo lo stato della casa';
    return `
      <section class="dash-tile${on ? ' on' : ''}" style="grid-area:${area};--t-bg:${tn.bg};--t-ink:${tn.ink}">
        <div class="dash-head"><div><h3>${nome}</h3><p>Telecamere</p></div>
          <label class="dash-sw"><input type="checkbox" data-cam="${key}" ${on ? 'checked' : ''} ${dis} aria-label="${nome}"><span></span></label></div>
        <span class="dash-tile-ico" aria-hidden="true">${svg(ic)}</span>
        <div class="dash-tile-piede">${svg(on ? 'check' : 'x')}<b>${on ? 'Accese' : 'Spente'}</b><small>${esc(sotto)}</small></div>
      </section>`;
  };

  /* Meteo con il saluto */
  const meteo = `
    <section class="dash-card dash-meteo" style="grid-area:wx">
      <span class="dash-meteo-ico" aria-hidden="true">${weatherIcon(w.icon)}</span>
      <div>
        <p class="dash-muto">${esc(dashSaluto())}</p>
        <p class="dash-meteo-t"><b>${dashSi(w.tempC)}°</b><span>fuori</span></p>
        <p class="dash-muto">Umidità ${dashSi(w.humidity)}% · vento ${dashSi(w.windKmh)} km/h</p>
      </div>
      <button type="button" class="dash-tondo dash-meteo-vai" data-vai="hist:temp" aria-label="Andamento della temperatura">${svg('chart')}</button>
    </section>`;

  /* Vacanza e Override: tasselli piccoli, pieni quando attivi */
  const mini = (id, ev, nome, ic, on) => `
    <button type="button" class="dash-mini${on ? ' on' : ''}" data-mini="${ev}" data-on="${on}" aria-pressed="${on}" aria-label="${nome}" ${dis}>
      <span class="dash-mini-riga"><b>${nome}</b>${svg('power')}</span>
      <span class="dash-mini-ico" aria-hidden="true">${svg(ic)}</span>
      <small>${on ? 'Attiva' : 'Disattiva'}</small>
    </button>`;

  return `<div class="dash-griglia">
    ${clima}${tapp}
    ${cam('int', 't1', 'verde', 'Interne', 'camera')}
    ${cam('est', 't2', 'corallo', 'Esterne', 'video')}
    ${meteo}
    <div class="dash-minis" style="grid-area:small">
      ${mini('vacanza', 'set_vacanza', 'Vacanza', 'plane', !!m.vacanza)}
      ${mini('override', 'set_override', 'Override', 'shield', !!m.override)}
    </div>
  </div>`;
}

function dashScene() {
  const lista = typeof getScenes === 'function' ? getScenes() : (CONFIG.SCENES || DEFAULT_SCENES);
  if (!lista.length) return '<p class="dash-vuoto">Nessuna scena. Si creano in Impostazioni → Scene.</p>';
  return `<div class="dash-scene">${lista.map((sc, i) => {
    const tn = DASH_TONI[DASH_TONO_SCENA[sc.tone] || 'verde'];
    const passi = (sc.steps || []).map(p => DASH_PASSI[p.event] || p.event).slice(0, 4);
    return `<button type="button" class="dash-card dash-scena" data-scena="${i}" ${isReadOnly() ? 'disabled' : ''}>
      <span class="dash-scena-ico" style="background:${tn.bg};color:${tn.ink}" aria-hidden="true">${svg(sc.icon || 'play')}</span>
      <b>${esc(sc.label)}</b>
      <span class="dash-muto">${esc(sc.sub || '')}</span>
      <span class="dash-passi">${passi.map(p => `<span><i aria-hidden="true"></i>${esc(p)}</span>`).join('')}</span>
      <span class="dash-scena-vai">Tocca per avviare</span>
    </button>`;
  }).join('')}</div>`;
}

/* ---------- comandi ---------- */
async function dashClick(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.classList.contains('dash-chiudi')) { closeDash(); return; }
  if (b.dataset.vista) { haptic(); DASH.vista = b.dataset.vista; renderDash(MODEL); return; }
  if (b.dataset.piano) { haptic(); DASH.piano = b.dataset.piano; renderDash(MODEL); return; }
  if (b.dataset.vai) { closeDash(); if (typeof vai === 'function') vai(b.dataset.vai); return; }

  if (b.dataset.scena !== undefined) {
    const lista = typeof getScenes === 'function' ? getScenes() : (CONFIG.SCENES || DEFAULT_SCENES);
    const sc = lista[Number(b.dataset.scena)];
    if (sc) busy(b, () => runScene(sc));
    return;
  }

  if (b.dataset.termo) {
    const ev = b.dataset.termo;
    busy(b, async () => {
      haptic();
      const r = await callAdmin(ev);
      if (!r) return;
      if (r.ok === false) toast('Termostati: comando non confermato.', 'err', 3200);
      else if (r.result && r.result.manuale) toast('Gestione manuale attiva: nessun comando ai termostati. Si spegne in Impostazioni.', 'info', 4200);
      else iftttEsito([ev], ev === 'off_termostato' ? 'Spegnimento inviato ai termostati' : ev === 'eco_termostato' ? 'Ridotta inviata ai termostati' : 'Programma ripreso');
      if (r.termostato) applicaTermostato(r.termostato);
      reloadSoon(800);
    });
    return;
  }

  if (b.dataset.tapp) {
    const ev = b.dataset.tapp;
    busy(b, async () => {
      haptic();
      const r = await callAdmin(ev, ev === 'piante' ? null : { manual: 'TRUE' });
      if (!r) return;
      if (r.ok === false) { failToast('Tapparelle: IFTTT non ha confermato il comando.', () => b.click()); return; }
      if (ev === 'alza_tutto') { setShuttersUp(true); markShutters('up'); }
      else if (ev === 'abbassa_tutto') { setShuttersUp(false); markShutters('down'); }
      else markShutters('piante');
      iftttEsito([ev], ev === 'alza_tutto' ? 'Apertura inviata' : ev === 'abbassa_tutto' ? 'Chiusura inviata' : 'Apertura per le piante inviata');
      renderDash(MODEL);
      if (MODEL) { renderFavorites(MODEL); if (typeof renderOttone === 'function') renderOttone(MODEL); }
      reloadSoon(800);
    });
    return;
  }

  if (b.dataset.mini) {
    const ev = b.dataset.mini, next = b.dataset.on !== 'true';
    const nome = ev === 'set_vacanza' ? 'Vacanza' : 'Override';
    busy(b, async () => {
      haptic();
      const r = await callAdmin(ev, { value: String(next) });
      if (!r) return;
      if (r.ok === false) { toast(`${nome}: lo script non ha registrato la modifica.`, 'err', 3200); return; }
      if (MODEL) MODEL[ev === 'set_vacanza' ? 'vacanza' : 'override'] = next;
      toast(`${nome} ${next ? 'attiva' : 'disattivata'}`, 'ok');
      renderDash(MODEL);
      reloadSoon(500);
    });
  }
}

async function dashChange(e) {
  const inp = e.target.closest('input[data-cam]'); if (!inp) return;
  const key = inp.dataset.cam, on = inp.checked;
  const ev = `ezviz_${key === 'int' ? 'interne' : 'esterne'}_${on ? 'on' : 'off'}`;
  haptic();
  inp.disabled = true;
  const r = await callAdmin(ev);
  inp.disabled = false;
  if (!r || r.ok === false) {
    inp.checked = !on;
    if (r) toast('Telecamere: IFTTT non ha confermato il comando.', 'err', 3200);
    return;
  }
  ricordaCam(ev);
  iftttEsito([ev], `Telecamere ${key === 'int' ? 'interne' : 'esterne'}: ${on ? 'accensione' : 'spegnimento'} inviato`);
  renderDash(MODEL);
  if (MODEL && typeof renderDevices === 'function') renderDevices(MODEL);
}

/* Quadrante trascinabile (solo se lo script regola le temperature) */
function dashLegaQuadrante(el, t) {
  const box = el.querySelector('.dash-quadrante.attivo'); if (!box || !t) return;
  const svgEl = box.querySelector('svg'), pieno = box.querySelector('.dq-pieno');
  const pom = box.querySelector('.dq-pomello'), centro = box.querySelector('.dq-centro b');
  const lo = Number(box.dataset.lo), hi = Number(box.dataset.hi);
  const zona = DASH.piano;
  let v = Number(box.dataset.v), giu = false, cambiato = false;
  const mostra = () => {
    const f = (v - lo) / (hi - lo), [x, y] = dqPt(DQ.A0 + DQ.SW * f);
    pieno.setAttribute('stroke-dashoffset', (1 - f).toFixed(4));
    if (pom) pom.querySelectorAll('circle').forEach(c => { c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); });
    pom?.querySelector('.dq-punto')?.setAttribute('fill', dqColore(f));
    if (centro) centro.textContent = dashSi(v) + '°';
    svgEl.setAttribute('aria-valuenow', v);
  };
  const daPunto = ev => {
    const r = svgEl.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width * 300, y = (ev.clientY - r.top) / r.height * 230;
    const a = (Math.atan2(y - DQ.CY, x - DQ.CX) * 180 / Math.PI + 360) % 360;
    let rel = (a - DQ.A0 + 360) % 360;
    if (rel > DQ.SW) rel = rel > DQ.SW + (360 - DQ.SW) / 2 ? 0 : DQ.SW;
    const nv = Math.round((lo + rel / DQ.SW * (hi - lo)) * 2) / 2;
    if (nv !== v) { v = nv; cambiato = true; mostra(); haptic(); }
  };
  const invia = async () => {
    DASH.trascina = false;
    if (!cambiato) return;
    cambiato = false;
    box.classList.add('is-busy');
    const r = await callAdmin('set_termostato', { ['volo_' + zona]: v }, { noUndo: true });
    box.classList.remove('is-busy');
    if (!r || r.ok === false) { if (r) toast(r.error ? `Non salvato: ${r.error}` : 'Lo script non ha registrato la temperatura.', 'err', 3200); renderDash(MODEL); return; }
    if (r.termostato) applicaTermostato(r.termostato);
    toast(`${zona === 'giorno' ? '3°' : '4°'} piano: ${gradi(v)} fino al prossimo cambio di fascia`, 'ok', 2600);
    renderDash(MODEL);
  };
  svgEl.addEventListener('pointerdown', ev => { giu = true; DASH.trascina = true; try { svgEl.setPointerCapture(ev.pointerId); } catch (_) {} daPunto(ev); ev.preventDefault(); });
  svgEl.addEventListener('pointermove', ev => { if (giu) daPunto(ev); });
  const fine = () => { if (!giu) return; giu = false; invia(); };
  svgEl.addEventListener('pointerup', fine);
  svgEl.addEventListener('pointercancel', fine);
  svgEl.addEventListener('keydown', ev => {
    const d = { ArrowUp: .5, ArrowRight: .5, ArrowDown: -.5, ArrowLeft: -.5 }[ev.key];
    if (!d) return; ev.preventDefault();
    v = Math.min(hi, Math.max(lo, v + d)); cambiato = true; mostra();
    clearTimeout(box._t); box._t = setTimeout(invia, 1000);
  });
}

/* Pulsante in alto */
function initDash() {
  const right = document.querySelector('#topbar .tb-right'); if (!right || $('#btn-dash')) return;
  const b = document.createElement('button');
  b.className = 'icon-btn'; b.id = 'btn-dash'; b.type = 'button';
  b.title = 'Dashboard'; b.setAttribute('aria-label', 'Apri la dashboard');
  b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>';
  b.addEventListener('click', () => { haptic(); openDash(); });
  right.insertBefore(b, $('#btn-refresh'));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initDash); else initDash();
