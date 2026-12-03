// Pezzi comuni dell'interfaccia. Regola di sicurezza: i testi (degli utenti e del regista) si inseriscono SEMPRE come testo,
// mai come HTML. L'unico HTML che entra è il disegno SVG già pulito dal server (S01, S02).
import { conta } from "./parole.js";
export const el = (tag, attrs = {}, ...figli) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === "class") e.className = v; else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v);
  }
  for (const f of figli.flat()) if (f != null && f !== false) e.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return e;
};
export async function api(url, opz = {}) {
  try {
    const r = await fetch(url, { credentials: "same-origin", headers: { "content-type": "application/json" }, ...opz, body: opz.body ? JSON.stringify(opz.body) : undefined });
    const d = await r.json().catch(() => ({}));
    return { stato: r.status, ...d };
  } catch { return { stato: 0, errore: "senza_rete" }; }   // senza connessione: lo diciamo, non si rompe niente
}
export function toast(t) {
  document.querySelectorAll(".toast").forEach(x => x.remove());
  const x = el("div", { class: "toast", role: "status" }, t); document.body.append(x); setTimeout(() => x.remove(), 3200);
}
export const annuncia = t => { const a = document.getElementById("annuncia"); if (a) { a.textContent = ""; setTimeout(() => (a.textContent = t), 30); } };
// il logo: positivo sul chiaro, negativo sullo scuro (marchio/LOGO-E-ICONA.md); sotto i 160 px senza barra
export function logo(classe = "logo", conBarra = false) {
  const n = conBarra ? "" : "-senza-barra";
  return el("picture", {}, el("source", { srcset: `/marchio/logo-negativo${n}.svg`, media: "(prefers-color-scheme: dark)" }), el("img", { class: classe, src: `/marchio/logo-positivo${n}.svg`, alt: "Esamone", width: conBarra ? 175 : 160, height: 40 }));
}
// la barra del boss: 5 tacche, «perse» = tacche vuote (marchio/LIBRO §3)
export function boss(perse = 0, { classe = "", etichetta } = {}) {
  const b = el("div", { class: "boss " + classe, role: "img", "aria-label": etichetta || `L'esamone ha ${conta(5 - perse, "vita")} su 5` });
  for (let k = 0; k < 5; k++) b.append(el("i", { class: k >= 5 - perse ? "persa" : "" }));
  return b;
}
// Un titolo con UNA parola evidenziata in giallo (regola del marchio: una per titolo)
export function titoloEv(tag, prima, parola, dopo = "", attrs = {}) { return el(tag, attrs, prima, el("span", { class: "ev" }, parola), dopo); }
export const dataIt = t => new Date(t).toLocaleDateString("it-IT", { day: "numeric", month: "long" });
// Messaggi d'errore: calmi, 3 cose, niente boss (SISTEMA §3.8)
export const MESSAGGI = {
  senza_rete: () => "Sei senza connessione. I quiz già fatti funzionano lo stesso.",
  email_non_valida: () => "Controlla l'email: sembra scritta male.",
  servono_i_termini: () => "Per iscriverti spunta la casella dei termini e della privacy.",
  troppe_iscrizioni: () => "Troppe iscrizioni da questa rete oggi. Riprova domani o da un'altra rete.",
  troppe_richieste: () => "Hai chiesto troppi codici. Usa l'ultimo che ti è arrivato o riprova tra un'ora.",
  email_non_partita: () => "L'email non è partita. Non è colpa tua: riprova tra un minuto.",
  codice_sbagliato: () => "Codice sbagliato. Controlla l'ultima email che ti è arrivata.",
  troppi_tentativi: () => "Troppi tentativi. Chiedi un codice nuovo.",
  codice_scaduto: () => "Il codice è scaduto. Chiedine uno nuovo.",
  troppe_pagine: l => `Puoi caricare al massimo ${l} pagine (o ${l / 2} foto).`,
  troppe_foto: l => `Puoi caricare al massimo ${l} foto per quiz.`,
  troppo_testo: () => "Il testo è troppo lungo per un quiz: dividilo in due.",
  vuoto: () => "Carica un PDF o delle foto, oppure incolla il testo.",
  appunti_non_adatti: () => "Da questi appunti il Mac non riesce a fare un quiz sensato (modalità locale, senza AI). Prova con appunti con definizioni, date o numeri. Non ti abbiamo scalato niente.",
  foto_in_locale: () => "In modalità locale (sul Mac) le foto non si leggono: incolla il testo degli appunti. Non ti abbiamo scalato niente.",
  testo_troppo_corto: () => "Il testo è troppo corto per un quiz: incolla almeno mezza pagina. Non ti abbiamo scalato niente.",
  lista_attesa: () => "Questo mese i quiz gratis sono finiti. Ti mettiamo in lista d'attesa e ti avvisiamo noi.",
  foto_troppo_grande: () => "Una foto è troppo grande. Riprova con una foto normale del telefono.",
  foto_non_jpeg: () => "Questa foto non si legge. Riprova scattandola dall'app.",
  quiz_non_bastano: (l, r) => `Questo caricamento vale ${conta(r.costo, "quiz")} e te ne ${r.restano === 1 ? "resta 1" : `restano ${r.restano}`}. Carica meno pagine.`,
  gratis_gia_usato_dispositivo: () => "Da questo telefono il quiz gratis è già stato usato.",
  riprova_tra_poco: () => "Il quiz non si è creato. Non ti abbiamo scalato niente. Riprova tra 1 minuto.",
  foto_poco_leggibili: () => "Dalle foto si legge troppo poco. Rifalle più vicine e con più luce. Non ti abbiamo scalato niente.",
  corpo_non_valido: () => "Qualcosa non torna nel caricamento. Riprova.",
  pagamenti_non_disponibili: () => "I pagamenti non rispondono. Non ti abbiamo addebitato niente. Riprova tra poco.",
  rigenerazioni_finite: () => "Per questo mese le rigenerazioni sono finite: i quiz del mese sono esauriti.",
  solo_paganti: () => "Rifare le domande è per chi ha un piano.",
  quiz_finiti_mese: () => "Hai usato i 10 quiz del mese. Rifare quelli che hai è sempre gratis.",
  errore_interno: () => "Qualcosa si è rotto da noi. Non hai perso niente. Riprova tra poco."
};
export const messaggio = (r, ...a) => (MESSAGGI[r?.errore] || (() => "Qualcosa non va. Riprova tra poco."))(r?.limite, r, ...a);
