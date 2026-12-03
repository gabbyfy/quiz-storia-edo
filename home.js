// La casa del quiz di Edo (Storia economica): due parziali separati, ognuno con crocette e domande aperte, più i modi di Esamone.
import { el, annuncia } from "./js/ui.js";
import { gioca, risultato, livelloDi } from "./js/gioco.js";
import { corretta } from "./js/risposte.js";
import { S } from "./js/gioco/suoni.js";
import { preparaMolle, anima, MENO } from "./js/gioco/molle.js";
import { volto } from "./js/gioco/volto.js";
import { PARZIALI } from "./quiz.js";

const CHIAVE = "esamone-edo-storia-economica";
const vuoto = () => ({ sbagliate: [], viste: [], record: {}, migliore: null });
const stato = (() => { let s = {}; try { s = JSON.parse(localStorage.getItem(CHIAVE) || "{}"); } catch {} for (const p of PARZIALI) s[p.chiave] = { ...vuoto(), ...(s[p.chiave] || {}) }; s.scheda ||= PARZIALI[0].chiave; return s; })();
const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(stato)); } catch {} };

const mescola = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// come il server (src/schema.js · mescolaOpzioni): la giusta non sta mai sempre al primo posto
function mescolaOpzioni(d) {
  d = structuredClone(d);
  if (d.tipo !== "scelta") return d;
  const ordine = mescola(d.opzioni.map((t, k) => ({ t, k })));
  d.opzioni = ordine.map(o => o.t); d.giusta = ordine.findIndex(o => o.k === d.giusta);
  return d;
}
// prima le sbagliate, poi quelle mai viste, poi le altre (ognuna mescolata)
function scegli(domande, n, s) {
  const sb = domande.filter(d => s.sbagliate.includes(d.id)), nuove = domande.filter(d => !s.sbagliate.includes(d.id) && !s.viste.includes(d.id)), altre = domande.filter(d => !s.sbagliate.includes(d.id) && s.viste.includes(d.id));
  return [...mescola(sb), ...mescola(nuove), ...mescola(altre)].slice(0, n);
}
// nelle flashcard la domanda aperta mostra i punti chiave sul retro (la risposta lunga sta nel gioco)
const perFlash = d => d.tipo === "aperta" ? { ...d, spiegazione: "Li hai detti quasi tutti? Allora la sai." } : d;

const radice = document.getElementById("gioco"), casa = document.getElementById("casa");
let facciaOra = null;
addEventListener("pointermove", e => facciaOra?.isConnected && facciaOra.guarda(e.clientX, e.clientY), { passive: true });
const parziale = () => PARZIALI.find(p => p.chiave === stato.scheda) || PARZIALI[0];

function avvia({ domande, titolo, modo = "misto", rifai }) {
  const P = parziale(), Q = P.quiz, s = stato[P.chiave];
  const quiz = { ...Q, titolo, domande: domande.map(mescolaOpzioni) };
  document.body.style.overflow = "hidden"; casa.inert = true;
  let ferma = null;
  const esci = () => { ferma?.(); radice.replaceChildren(); document.body.style.overflow = ""; casa.inert = false; disegnaCasa(); };
  ferma = gioca(radice, quiz, {
    modo, sbagliate: s.sbagliate, senzaModi: true, nota: `Dagli appunti di Edo · ${P.nome}`,
    onEsci: esci,
    onFine: ({ risposte, sapute, locale, modo: m }) => {
      const giocate = quiz.domande.filter(d => d.id in risposte || d.id in sapute);
      const male = giocate.filter(d => (d.id in sapute ? !sapute[d.id] : corretta(d, risposte[d.id]) !== true)).map(d => d.id);
      const bene = giocate.map(d => d.id).filter(id => !male.includes(id));
      s.sbagliate = [...new Set(s.sbagliate.filter(id => !bene.includes(id)).concat(male))];
      s.viste = [...new Set(s.viste.concat(giocate.map(d => d.id)))];
      const pct = Math.round(100 * locale.giuste / Math.max(1, locale.totale));
      for (const a of locale.argomenti) { const p = Math.round(100 * a.giuste / a.totale); s.record[a.nome] = Math.max(s.record[a.nome] || 0, p); }
      if (m !== "flashcard") s.migliore = Math.max(s.migliore || 0, pct);
      salva();
      const esito = { pct, giuste: locale.giuste, totale: locale.totale, livelli: Q.livelli, livello: livelloDi(pct, Q.livelli), sbagliate: male,
        argomenti: locale.argomenti.map(a => ({ ...a, pct: Math.round(100 * a.giuste / a.totale) })).sort((a, b) => a.pct - b.pct) };
      risultato(radice, esito, { titolo, materia: `Storia economica · ${P.nome}`, maxCombo: locale.maxCombo,
        onRipassa: () => avvia({ domande: Q.domande.filter(d => male.includes(d.id)), titolo: "Ripasso", modo: "tutte" }),
        onRifai: () => avvia(rifai ? rifai() : { domande, titolo, modo: m }),
        onEsci: esci });
      const fuori = radice.querySelector('.azioni [data-azione="esci"]'); if (fuori) fuori.textContent = "Torna all'inizio";
      radice.querySelector('.azioni [data-azione="salva"]')?.remove();   // nella pagina condivisa i download sono bloccati
    }
  });
}

// ---------- la casa ----------
const ICONE = {
  scelta: '<rect x="4" y="4" width="16" height="4" rx="2"/><rect x="4" y="10" width="16" height="4" rx="2"/><rect x="4" y="16" width="16" height="4" rx="2"/>',
  aperta: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  flashcard: '<rect x="3" y="6" width="14" height="12" rx="2.5"/><path d="M7 3.5h11.5A2.5 2.5 0 0 1 21 6v10"/>',
  sessanta: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/>', tutto: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  esamone: '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>',
  ripasso: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>'
};
const icona = k => { const sp = el("span", { class: "modo-icona", "aria-hidden": "true" }); sp.innerHTML = `<svg viewBox="0 0 24 24">${ICONE[k]}</svg>`; return sp; };
const voto = pct => pct == null ? null : pct >= 95 ? "30 e lode" : `${Math.max(1, Math.round(pct * 30 / 100))}/30`;

function disegnaCasa() {
  const P = parziale(), Q = P.quiz, s = stato[P.chiave];
  const crocette = Q.domande.filter(d => d.tipo === "scelta"), aperte = Q.domande.filter(d => d.tipo === "aperta");
  const pronto = Q.domande.length > 0;
  const faccia = volto({ classe: "casa-volto", etichetta: "L'esamone ti aspetta" });
  const nSb = s.sbagliate.length, viste = crocette.filter(d => s.viste.includes(d.id)).length;
  const N_CROCETTE = 20, N_APERTE = 5;
  const vaiCrocette = () => avvia({ domande: scegli(crocette, N_CROCETTE, s), titolo: `Crocette · ${P.nome}`, modo: "scelta", rifai: () => ({ domande: scegli(crocette, N_CROCETTE, stato[P.chiave]), titolo: `Crocette · ${P.nome}`, modo: "scelta" }) });
  const vaiAperte = () => avvia({ domande: scegli(aperte, N_APERTE, s), titolo: `Domande aperte · ${P.nome}`, modo: "aperta", rifai: () => ({ domande: scegli(aperte, N_APERTE, stato[P.chiave]), titolo: `Domande aperte · ${P.nome}`, modo: "aperta" }) });
  const schede = el("div", { class: "schede", role: "tablist", "aria-label": "Quale parziale" }, ...PARZIALI.map(p => el("button", { class: "scheda", type: "button", role: "tab", "aria-selected": String(p.chiave === P.chiave),
    onclick: () => { if (p.chiave === stato.scheda) return; stato.scheda = p.chiave; salva(); S.tocco?.(); disegnaCasa(); } }, el("b", {}, p.nome), el("small", {}, p.sotto))));
  const modi = [
    ["esamone", "Batti l'esamone", "15 crocette a caso", () => avvia({ domande: mescola(crocette).slice(0, 15), titolo: `Esamone · ${P.nome}`, modo: "scelta", rifai: () => ({ domande: mescola(crocette).slice(0, 15), titolo: `Esamone · ${P.nome}`, modo: "scelta" }) })],
    ["flashcard", "Flashcard", "domanda e punti chiave", () => avvia({ domande: mescola(Q.domande).slice(0, 20).map(perFlash), titolo: "Flashcard", modo: "flashcard" })],
    ["sessanta", "60 secondi", "più crocette che puoi", () => avvia({ domande: crocette, titolo: "60 secondi", modo: "sessanta" })],
    ["tutto", "Tutte le crocette", `${crocette.length} in ordine`, () => avvia({ domande: crocette, titolo: `Tutte le crocette · ${P.nome}`, modo: "scelta" })],
    ["aperta", "Tutte le aperte", `${aperte.length} domande`, () => avvia({ domande: aperte, titolo: `Tutte le aperte · ${P.nome}`, modo: "aperta" })]
  ];
  const vista = el("div", { class: "casa-dentro" },
    el("header", { class: "casa-testa" },
      el("img", { class: "casa-logo", src: "./marchio/logo-negativo.svg", alt: "esamone", width: 132, height: 30 }),
      voto(s.migliore) ? el("span", { class: "casa-record", title: "Il tuo voto migliore in questo parziale" }, "Record ", el("b", {}, voto(s.migliore))) : el("span", { class: "casa-record" }, "Storia economica")),
    el("section", { class: "casa-eroe" },
      el("div", { class: "casa-alone", "aria-hidden": "true" }),
      el("div", { class: "casa-boss" }, faccia),
      el("p", { class: "casa-sopra" }, "Dagli appunti di Edo"),
      el("h1", { class: "casa-titolo" }, "Storia ", el("span", { class: "ev" }, "economica")),
      el("p", { class: "casa-sotto" }, "Crocette e domande aperte, un parziale alla volta")),
    schede,
    pronto ? el("div", { class: "casa-vie" },
      el("button", { class: "btn grande-via", type: "button", onclick: () => { S.tocco?.(); vaiCrocette(); } },
        el("span", {}, "Crocette"), el("small", {}, `${N_CROCETTE} a caso su ${crocette.length} · prima quelle che sbagli`)),
      el("button", { class: "btn grande-via seconda", type: "button", onclick: () => { S.tocco?.(); vaiAperte(); } },
        el("span", {}, "Domande aperte"), el("small", {}, `${N_APERTE} da esame su ${aperte.length} · scrivi e confronta`)),
      el("p", { class: "casa-progresso" }, viste ? `Crocette già viste: ${viste} su ${crocette.length}` : `${crocette.length} crocette e ${aperte.length} domande aperte da tutti gli appunti`))
      : el("p", { class: "casa-arriva" }, "Le domande di questo parziale stanno arrivando."),
    pronto && nSb ? el("button", { class: "casa-ripasso", type: "button", onclick: () => { const sb = Q.domande.filter(d => s.sbagliate.includes(d.id)); avvia({ domande: [...sb.filter(d => d.tipo === "scelta"), ...sb.filter(d => d.tipo === "aperta")], titolo: "Ripasso", modo: "tutte" }); } },
      icona("ripasso"), el("span", {}, el("b", {}, `Ripassa le ${nSb === 1 ? "1 sbagliata" : nSb + " sbagliate"}`), el("small", {}, "Tornano finché non le sai")), el("i", { "aria-hidden": "true" }, "→")) : null,
    pronto ? el("h2", { class: "casa-h2" }, "Altri modi") : null,
    pronto ? el("div", { class: "casa-modi" }, ...modi.map(([k, nome, sotto, via]) => el("button", { class: "modo-carta", type: "button", "data-modo": k, onclick: via }, icona(k), el("b", {}, nome), el("small", {}, sotto)))) : null,
    pronto ? el("h2", { class: "casa-h2" }, "Per capitolo") : null,
    pronto ? el("div", { class: "casa-argomenti" }, ...Q.argomenti.map((a, i) => {
      const c = crocette.filter(d => d.argomento === a), ap = aperte.filter(d => d.argomento === a), r = s.record[a];
      return el("button", { class: "arg-riga", type: "button", onclick: () => avvia({ domande: [...c, ...ap], titolo: a, modo: "tutte" }) },
        el("span", { class: "arg-num" }, String(i + 1)),
        el("span", { class: "arg-testo" }, el("b", {}, a), el("small", {}, `${c.length} crocette · ${ap.length} ${ap.length === 1 ? "aperta" : "aperte"}${r != null ? ` · record ${r}%` : ""}`),
          el("span", { class: "arg-barra", "aria-hidden": "true" }, el("i", { style: `--w:${(r || 0) / 100}`, class: r === 100 ? "pieno" : "" }))),
        el("i", { class: "arg-freccia", "aria-hidden": "true" }, "→"));
    })) : null,
    el("p", { class: "casa-piede" }, "Fatto con il gioco di Esamone dagli appunti di Storia economica. Le domande aperte ti correggi da solo: scrivi, poi tocchi i punti chiave che hai detto. Se trovi un errore, dillo a Gabriele."));
  casa.replaceChildren(vista);
  facciaOra = faccia;
  faccia.addEventListener("click", () => { faccia.fa("ride", 900); S.tocco?.(); });
  if (!MENO()) {
    preparaMolle();
    [...vista.querySelectorAll(".casa-boss, .casa-sopra, .casa-titolo, .casa-sotto, .schede, .grande-via, .casa-progresso, .casa-ripasso, .casa-h2, .modo-carta, .arg-riga")].forEach((n, k) =>
      anima(n, [{ transform: "translateY(22px) scale(.97)", opacity: 0 }, { transform: "none", opacity: 1 }], { molla: "viva", ritardo: 60 + Math.min(k, 14) * 45, riempi: "backwards" }));
    setTimeout(() => vista.querySelectorAll(".arg-barra i").forEach(i => i.classList.add("vai")), 500);
  } else vista.querySelectorAll(".arg-barra i").forEach(i => i.classList.add("vai"));
  annuncia(`Storia economica, ${P.nome}.`);
}
disegnaCasa();
