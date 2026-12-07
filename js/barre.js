'use strict';
/* ============================================================
   BARRE CLICCABILI (tutte le pagine)
   Un tocco in qualsiasi punto di una barra esegue la sua azione,
   come se avessi toccato il pulsante o l'interruttore.
   Vale per le barre con UN solo comando (es. Clima On, Clima Off,
   Ridotta, le righe di Impostazioni con un interruttore o un
   pulsante). Le barre con più comandi (Alza/Abbassa, Accendi/
   Spegni telecamere) restano a pulsanti, per non sbagliare azione.
   I link nel testo (es. "periodo e orari") non contano come comando.
   ============================================================ */

const BARRE_SEL = '.shutter-card, .setting-row';
const BARRE_INTERATTIVI = 'button, a, input, select, textarea, label, summary, [data-vai], [role="button"], [contenteditable]';

function barraVisibile(el) {
  return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && !el.closest('[hidden]');
}

// L'unico comando della barra, oppure null
function barraComando(row) {
  if (!row || row.closest('.termo-card')) return null;
  const ctrls = [...row.querySelectorAll('button:not(.link-btn), input[type="checkbox"]')].filter(barraVisibile);
  if (ctrls.length !== 1) return null;
  const c = ctrls[0];
  if (c.disabled || c.classList.contains('busy') || c.getAttribute('aria-busy') === 'true') return null;
  return c;
}

function barraDa(e) {
  const t = e.target;
  if (!(t instanceof Element)) return null;
  if (t.closest(BARRE_INTERATTIVI)) return null;      // il tocco è già su un comando
  const row = t.closest(BARRE_SEL);
  return row && barraComando(row) ? row : null;
}

document.addEventListener('click', e => {
  const row = barraDa(e); if (!row) return;
  const c = barraComando(row);
  if (!c) return;
  c.click();                                          // per un interruttore scatta anche "change"
});

// Effetto "premuto" sulla barra
document.addEventListener('pointerdown', e => {
  const row = barraDa(e); if (!row) return;
  row.classList.add('barra-premuta');
  const via = () => { row.classList.remove('barra-premuta'); ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => row.removeEventListener(t, via)); };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => row.addEventListener(t, via));
});
