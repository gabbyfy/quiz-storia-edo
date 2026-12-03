// P5 · Il motore del gioco, rifatto all'asticella di DESIGN.md (8/11 sera). Una regia unica: l'esamone entra, ogni domanda ha
// la sua scena (8 tipi, molti da toccare), ogni giusta è un colpo che vola al boss, ogni sbagliata il boss ti rompe uno scudo,
// 5 livelli fino al 30 e lode, combo 3/5/10 con feste che crescono, suoni sintetizzati, vibrazione, «meno movimento».
// Regole: R20 (la giusta si vede solo dopo, con la spiegazione), R21 (modalità), R22, R23, R25 (segnala), R83 (creato con l'AI).
// Sicurezza: testi sempre come testo; l'unico HTML è il disegno SVG già pulito dal server (S01, S02).
import { el, annuncia, toast } from "./ui.js";
import { corretta, brevGiusta, testoGiusta, puntiServono } from "./risposte.js";
import { S, vibra, suoniAccesi, accendiSuoni } from "./gioco/suoni.js";
import { MENO, preparaMolle, anima } from "./gioco/molle.js";
import { s } from "./gioco/scene.js";
import { disegnaDomanda } from "./gioco/tipi.js";
import { creaBoss, entrata, livelloNuovo, ultimaVita, ko, bolla, leggenda } from "./gioco/boss.js";
export { risultato } from "./gioco/risultato.js";
export { S };

export const MODI = [["misto", "Misto"], ["scelta", "Crocette"], ["aperta", "Domande aperte"], ["vf", "Vero o falso"], ["completa", "Completa"], ["flashcard", "Flashcard"], ["sessanta", "60 secondi"], ["ripasso", "Ripasso"]];
const mescola = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let tastiera = false;
addEventListener("keydown", () => (tastiera = true), true); addEventListener("pointerdown", () => (tastiera = false), true);

// lo stesso calcolo del server (src/limiti.js · livello): 95% = ultimo livello
export function livelloDi(pct, nomi) { const n = nomi.length; const idx = pct >= 95 ? n - 1 : Math.max(0, Math.min(n - 2, Math.floor((pct / 95) * (n - 1)))); return { idx, nome: nomi[idx] }; }
export function domandePerModo(quiz, modo, sbagliate = []) {
  const d = quiz.domande;
  if (["vf", "scelta", "completa", "aperta"].includes(modo)) return d.filter(x => x.tipo === modo);
  if (modo === "ripasso") return d.filter(x => sbagliate.includes(x.id));
  if (modo === "flashcard" || modo === "tutte") return d;   // «tutte»: la lista già scelta fuori (capitolo, ripasso), aperte comprese
  return d.filter(x => x.tipo !== "aperta");   // le aperte (da scrivere) non entrano nel misto né nei 60 secondi
}
const NOTA_LOCALE = { locale: "Modalità locale: quiz fatto dal Mac con regole semplici, senza AI.", esempio: "Modalità di prova: questo è il quiz d'esempio.", dimostrazione: "Quiz d'esempio scritto da noi. Con i tuoi appunti nasce il tuo." };
const icona = acceso => s("svg", { viewBox: "0 0 24 24", width: 22, height: 22, "aria-hidden": "true" }, s("path", { d: "M4 9h4l5-4v14l-5-4H4z", fill: "currentColor" }),
  acceso ? s("path", { d: "M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round" }) : s("path", { d: "M16 9l6 6M22 9l-6 6", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round" }));

// gioca(radice, quiz, opz) → apre il gioco a tutto schermo; ritorna una funzione per chiuderlo
export function gioca(radice, quiz, { modo = "misto", sbagliate = [], onFine, onEsci, onCambiaModo, onSegnala, onRigenera = null, rigenRimaste = 0, nonControllato = false, senzaModi = false, senzaEntrata = false, verifica = null, nota = "" } = {}) {
  preparaMolle();
  // l'ordine del regista conta (la difficoltà sale verso il boss): si mescola solo nei 60 secondi
  let lista = domandePerModo(quiz, modo, sbagliate);
  const sessanta = modo === "sessanta", flash = modo === "flashcard";
  if (sessanta) lista = mescola(lista).concat(mescola(lista), mescola(lista));
  const n = sessanta ? quiz.domande.length : lista.length, livelli = ["Matricola", "Primo appello", "Laureando", "Quasi pronto", "30 e lode"];   // N21: gli stessi nomi ovunque (anche nei quiz salvati prima)
  const risposte = {}, sapute = {}, esiti = {};
  let fermo = 0, primaSbagliata = false, resistiDetto = false, i = 0, combo = 0, maxCombo = 0, giuste = 0, corrente = null, attuale = null, fine60 = 0, timer = null, chiuso = false, livIdx = 0, ultimaDetta = false, tasto = null;

  const boss = creaBoss({ nome: quiz.materia || quiz.titolo });
  const comboEl = el("div", { class: "combo", role: "status", "aria-label": "0 di fila" }, "×0");
  const contatore = el("div", { class: "contatore", "aria-live": "off" });
  const suono = el("button", { class: "tondo suono", type: "button", "aria-pressed": String(suoniAccesi()), "aria-label": "Suoni" }, icona(suoniAccesi()));
  suono.addEventListener("click", () => { const si = !suoniAccesi(); accendiSuoni(si); suono.setAttribute("aria-pressed", String(si)); suono.replaceChildren(icona(si)); if (si) S.tocco(); annuncia(si ? "Suoni accesi" : "Suoni spenti"); });
  const scena = el("div", { class: "scena" });
  const fTit = el("p", { class: "esito" }), fFrase = el("p", { class: "frase-vf" }), fTxt = el("p", { class: "spiega" }), fGiusta = el("p", { class: "giusta-era" }), fFonte = el("p", { class: "fonte" }), fSegnala = el("button", { class: "segnala", type: "button" }, "Segnala un errore");
  const fAv = el("button", { class: "btn", type: "button" }, "Continua");
  const foglio = el("div", { class: "foglio", role: "status", "aria-live": "polite" }, fTit, fFrase, fGiusta, fTxt, fFonte, el("div", { class: "riga-azioni" }, onSegnala ? fSegnala : el("span")), fAv);
  const nomeModo = (MODI.find(m => m[0] === modo) || [modo, "Tutte"])[1];
  const modoBtn = el("button", { class: "modo-btn", type: "button", "aria-haspopup": "dialog", "aria-label": `Modalità: ${nomeModo}. Cambia` }, nomeModo, " ▾");
  const locale = NOTA_LOCALE[quiz.origine];
  const dentro = el("div", { class: "gioco-dentro" },
    el("div", { class: "gioco-testa" }, el("button", { class: "tondo", type: "button", "aria-label": "Esci dal quiz", onclick: () => esci() }, "✕"), boss.arena, suono),
    el("div", { class: "gioco-riga" }, el("div", { class: "riga-sx" }, boss.scudiEl, comboEl), contatore, senzaModi ? el("span", { class: "spazio-modo" }) : modoBtn),
    nonControllato ? el("p", { class: "nota-ai", role: "note" }, "Questo quiz non è stato ricontrollato dalla seconda AI. Se trovi un errore, tocca «Segnala»: se hai ragione, ti ridiamo il quiz.") : null,
    scena, el("p", { class: "ai" }, nota || locale || "Quiz creato con l'AI dai tuoi appunti. Può sbagliare: ogni domanda ha «Segnala»."), foglio);
  const fx = el("canvas", { class: "fx", "aria-hidden": "true" }), annuncio = el("div", { class: "annuncio", "aria-hidden": "true" });
  const tela = el("div", { class: "gioco", role: "main", "aria-label": `Quiz: ${quiz.titolo}` }, dentro, fx, annuncio);
  addEventListener("resize", ridisegna);
  function ridisegna() { if (corrente) adatta(corrente); }
  radice.replaceChildren(tela);
  modoBtn.addEventListener("click", () => sceltaModo(tela, modo, m => { if (m !== modo) { pulisci(); onCambiaModo?.(m); } }, onRigenera && { rimaste: rigenRimaste, fai: m => { pulisci(); onRigenera(m); } }));

  if (!lista.length) {
    scena.append(el("section", { class: "pannello qui vuoto-gioco" },
      el("h1", { class: "domanda" }, modo === "ripasso" ? "Niente da ripassare" : "Nessuna domanda di questo tipo"),
      el("p", { class: "sotto" }, modo === "ripasso" ? "Le hai fatte tutte giuste l'ultima volta. Prova un'altra modalità." : "In questo quiz non ci sono domande così. Scegli un'altra modalità in alto."),
      el("button", { class: "btn", onclick: () => onCambiaModo?.("misto") }, "Gioca il quiz misto")));
    return pulisci;
  }

  // percentuale arrotondata come il server (src/rotte/quiz.js): stesso livello, stesso KO
  const pctDi = g => Math.round((g / Math.max(1, n)) * 100), vitaDi = g => Math.max(0, 1 - Math.min(1, pctDi(g) / 95));
  function testa() {
    contatore.textContent = sessanta ? `${Math.max(0, Math.ceil((fine60 - Date.now()) / 1000))} secondi` : `${Math.min(i + 1, lista.length)} di ${lista.length}`;
    comboEl.textContent = "×" + combo; comboEl.setAttribute("aria-label", `${combo} di fila`);
    comboEl.className = "combo" + (combo >= 10 ? " leggenda" : combo >= 5 ? " fuoco" : combo >= 3 ? " calda" : "");
  }
  function pannello() {
    const p = el("section", { class: "pannello" });
    scena.append(p); tela.style.setProperty("--passo", i);
    requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add("qui")));
    if (corrente) { const v = corrente; v.classList.add("via"); v.setAttribute("aria-hidden", "true"); v.inert = true; setTimeout(() => v.remove(), 700); }
    corrente = p; return p;
  }
  function mostra() {
    if (chiuso) return;
    if (i >= lista.length) return chiudi();
    testa(); attuale?.via?.(); tasto = null;
    const d = lista[i], p = pannello(); p.dataset.domanda = d.id; p.dataset.tipo = d.tipo;
    p.append(el("span", { class: "tag" }, d.argomento));
    const h = el("h1", { class: "domanda", tabindex: "-1" }, d.testo);
    p.append(h);
    if (flash) carta(p, h, d);
    else attuale = disegnaDomanda(p, h, d, { rispondi: (v, origine) => rispondi(d, v, origine), tasti: f => (tasto = f), annuncia, senzaDisegno: sessanta });
    impagina(p);
    boss.viso.volto?.guarda(innerWidth / 2, innerHeight * 0.75);   // l'esamone guarda le tue risposte
    aspetta();
    h.focus({ preventScroll: true });   // anche col lettore di schermo al tocco il fuoco va alla domanda nuova (revisione 9/11)
    p.classList.add("fresco"); setTimeout(() => p.classList.remove("fresco"), 280);   // un doppio tocco su «Continua» non risponde alla domanda dopo
  }
  // C08 · tutto in uno schermo: domanda e disegno a sinistra, risposte a destra (in orizzontale e al computer); in verticale
  // se le risposte escono dallo schermo, prima si stringe il disegno, poi si toglie (se è solo decorativo), poi si rimpicciolisce il testo.
  function impagina(p) {
    const sx = el("div", { class: "lato-domanda" }), dx = el("div", { class: "lato-risposte" });
    for (const c of [...p.children]) (c.matches(".tag,.domanda,.flash") || (c.matches(".palco") && !c.matches(".grande")) ? sx : dx).append(c);
    p.append(sx, dx);
    if (!p.querySelector(".palco,.flash,.mazzo,.ordina,.abbina")) p.classList.add("una-colonna");
    if (p.querySelector(".abbina")) p.classList.add("larga");   // C08: l'abbina ha bisogno di tutta la larghezza (due colonne sue)   // N5: al computer niente colonna vuota sotto la domanda
    adatta(p);
  }
  // N4: si misura DOPO le animazioni d'entrata (le risposte che salgono di 18 px non devono far sparire il disegno)
  async function adatta(p) {
    const fine = Promise.all(p.getAnimations?.({ subtree: true }).map(a => a.finished.catch(() => {})) || []);
    await Promise.race([fine, new Promise(r => setTimeout(r, 900))]);
    await new Promise(r => requestAnimationFrame(r));
    if (!p.isConnected) return;
    p.classList.remove("stretto", "senza-disegno", "compatto", "minimo");
    for (const passo of ["stretto", "senza-disegno", "compatto", "minimo"]) {
      if (p.scrollHeight <= p.clientHeight + 2) return;
      if (passo === "senza-disegno" && !p.querySelector(".lato-domanda .palco")) continue;
      p.classList.add(passo);
    }
  }
  // la risposta: subito movimento + suono + vibrazione (< 100 ms), poi il colpo al boss, poi il foglio con la spiegazione
  async function rispondi(d, v, origine) {
    if (esiti[i] || chiuso) return;
    const qui = i; let ok, dalServer = null;
    if (verifica) {   // B2 · sfida: la giusta la sa solo il server, che conferma risposta per risposta
      esiti[qui] = { attesa: true }; S.tocco();
      dalServer = await verifica(d, v);
      if (chiuso || qui !== i) return;
      if (!dalServer) { delete esiti[qui]; toast("La risposta non è arrivata: riprova."); corrente?.remove(); corrente = null; return mostra(); }
      ok = !!dalServer.ok; attuale?.sfida?.(); corrente?.classList.add(ok ? "esito-ok" : "esito-ko");
    } else { ok = corretta(d, v) === true; attuale?.esito(ok, v); }
    risposte[d.id] = v; esiti[qui] = { ok, arg: d.argomento, id: d.id };
    if (ok) { S.giusto(); vibra(combo + 1 >= 3 ? [12, 30, 12] : 14); } else { S.sbagliato(); vibra([30, 40, 30]); }
    await Promise.all([conta(ok, origine), new Promise(r => setTimeout(r, ok ? 0 : MENO() ? 120 : 480))]);   // la sbagliata si vede un attimo prima del foglio
    if (chiuso || qui !== i) return;
    if (sessanta) return setTimeout(() => { i++; mostra(); }, 260);
    fTit.className = "esito " + (ok ? "giusto" : "sbagliato");
    fTit.replaceChildren(el("span", { class: "bollo", "aria-hidden": "true" }, ok ? "✓" : "✕"), ok ? (combo >= 10 ? `${combo} di fila. Leggendario.` : combo >= 8 ? `${combo} di fila. Inarrestabile.` : combo >= 3 ? `Esatto. ${combo} di fila.` : "Esatto.") : "Non proprio.");
    fGiusta.textContent = ok ? "" : dalServer ? "La giusta la scopri alla fine della sfida." : `La giusta: ${brevGiusta(d)}`; fGiusta.hidden = ok;
    if (d.tipo === "aperta" && !dalServer) {   // la domanda aperta: quanti punti hai detto, e sotto la risposta da esame
      const detti = Array.isArray(v) ? v.length : 0, tot = d.punti.length;
      fTit.replaceChildren(el("span", { class: "bollo", "aria-hidden": "true" }, ok ? "✓" : "✕"), ok ? (detti === tot ? "Risposta completa." : "Risposta da esame.") : "Ancora incompleta.");
      fGiusta.textContent = `Hai detto ${detti} ${detti === 1 ? "punto" : "punti"} su ${tot}${ok ? "." : `: per passarla ne servono almeno ${puntiServono(d)}.`}`; fGiusta.hidden = false;
    }
    fFrase.textContent = d.tipo === "vf" ? `«${d.testo}»` : ""; fFrase.hidden = d.tipo !== "vf";   // C19: nel vero/falso la frase resta nel foglio
    fTxt.textContent = dalServer ? (ok ? "Un colpo all'esamone." : "Vai avanti: il confronto arriva alla fine.") : (d.tipo === "aperta" ? "Come risponderesti all'esame: " : "") + d.spiegazione;
    fFonte.textContent = d.fonte ? `${quiz.origine === "esempio" || quiz.origine === "dimostrazione" ? "Dagli appunti dell'esempio" : "Dai tuoi appunti"}: «${d.fonte}»` : ""; fFonte.hidden = !d.fonte;
    fSegnala.hidden = !onSegnala; fSegnala.disabled = false; fSegnala.textContent = "Segnala un errore";
    fSegnala.onclick = async () => { if (fSegnala.disabled) return; fSegnala.disabled = true; const r = await onSegnala(d); fSegnala.textContent = r ? "Segnalata: la controlliamo" : "Non è partita: riprova"; if (!r) fSegnala.disabled = false; };
    fAv.textContent = i + 1 < lista.length ? "Continua" : "Vedi come è andata";
    foglio.classList.add("su"); alza();
    if (tastiera) fAv.focus({ preventScroll: true });
  }
  // il conto: colpo al boss, scudi, combo, livelli; i momenti grandi fermano il gioco finché non tocchi
  async function conta(ok, origine) {
    if (ok) {
      giuste++; combo++; maxCombo = Math.max(maxCombo, combo); testa();
      if (combo >= 3) setTimeout(() => S.combo(combo), 120);
      await boss.colpisci(vitaDi(giuste), origine, (x, y) => spruzzo(combo >= 5 ? 40 : 22, 0.9, x, y));
      comboEl.classList.remove("batte"); void comboEl.offsetWidth; comboEl.classList.add("batte");
      festa(combo);
      if (combo === 10 && !sessanta && !flash) { await leggenda(tela, combo); if (chiuso) return; }   // il momento più grande dopo il KO
      if (combo % 3 === 0 && boss.scudi < 3 && boss.ripara()) annuncia("Uno scudo è tornato.");
      if (chiuso) return;
      const l = livelloDi(pctDi(giuste), livelli);
      if (sessanta || flash) { livIdx = l.idx; return; }
      if (l.idx > livIdx) {
        livIdx = l.idx;
        if (l.idx === livelli.length - 1) { await ko(tela, { nome: l.nome, materia: quiz.materia }); return; }
        await livelloNuovo(tela, { nome: l.nome, idx: l.idx, totale: livelli.length, vive: Math.ceil(boss.vita * 5 - 1e-9) });
        if (chiuso) return;
      }
      if (!ultimaDetta && boss.vita > 0 && boss.vita <= 0.2 + 1e-9 && i + 1 < lista.length) { ultimaDetta = true; await ultimaVita(tela); }
    } else {
      combo = 0; testa();
      const resta = boss.attacca(tela);
      setTimeout(() => boss.viso.volto?.fa("gonfio", 900), 900);   // si gonfia, sicuro di sé
      if (!primaSbagliata && !sessanta) { primaSbagliata = true; bolla(tela, "ride", "", 900); }   // la prima volta l'esamone si fa vedere grande
      if (resta === 0) annuncia("Niente scudi. Fai 3 di fila e ne torna uno.");
      if (resta === 0 && !sessanta && !resistiDetto) { resistiDetto = true; mostraAnnuncio("Resisti: 3 di fila e torna lo scudo", "piccolo"); }   // N10: una volta sola, sopra il boss
    }
  }
  // il foglio sale: le risposte salgono quanto basta per restare visibili, mai sopra la domanda (prototipo F)
  function alza() {
    const opz = corrente?.querySelector(".opz, .doppio:not(.direzioni)"); if (!opz) return;
    const cima = dentro.getBoundingClientRect().bottom - foglio.offsetHeight, r = opz.getBoundingClientRect(), h = (corrente.querySelector(".palco, .mazzo") || corrente.querySelector("h1")).getBoundingClientRect().bottom;
    const serve = r.bottom - cima + 12, spazio = r.top - h - 12;
    if (serve > 0) opz.style.transform = `translateY(${-Math.max(0, Math.min(serve, spazio))}px)`;
  }
  fAv.addEventListener("click", () => { if (!foglio.classList.contains("su") || !esiti[i]) return; tela.querySelectorAll(".bolla-boss").forEach(b => b.remove()); foglio.classList.remove("su"); i++; setTimeout(mostra, 60); });   // N17: la bolla non arriva mai sulla domanda nuova
  addEventListener("keydown", tasti);
  function tasti(e) {
    if (e.key === "Escape" && document.querySelector(".velo")) return document.querySelector(".velo").remove();
    if (document.querySelector(".momento, .velo") || foglio.classList.contains("su") || e.target.closest?.("input,textarea,[role=slider],.carta-ordine,.scena-curva")) return;
    tasto?.(e);
  }
  // flashcard: davanti la domanda, dietro la risposta giusta detta a parole (vale per tutti i tipi)
  function carta(p, h, d) {
    h.textContent = d.tipo === "vf" ? "Vero o falso?" : "La sai?";   // C27: la domanda sta sulla carta, non due volte
    const f = el("div", { class: "flash", role: "button", tabindex: "0", "aria-label": "Gira la carta" },
      el("div", { class: "flash-dentro" }, el("div", { class: "faccia" }, el("b", {}, senzaIstruzioni(d.testo)), el("span", { class: "nota" }, "Tocca per girare")), el("div", { class: "faccia retro" }, el("b", {}, d.tipo === "vf" ? `${d.opzioni[d.giusta]}.` : testoGiusta(d)), el("span", {}, d.spiegazione))));
    const sapevo = el("button", { class: "btn", type: "button", disabled: true }, "Lo sapevo"), no = el("button", { class: "btn chiaro", type: "button", disabled: true }, "Non lo sapevo");
    const gira = () => { f.classList.toggle("girata"); sapevo.disabled = no.disabled = false; S.tocco(); };
    f.addEventListener("click", gira); f.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); gira(); } });
    const vai = async ok => { if (sapevo.dataset.f) return; sapevo.dataset.f = "1"; sapute[d.id] = ok; esiti[i] = { ok, arg: d.argomento, id: d.id }; if (ok) S.giusto(); else S.sbagliato(); await conta(ok, ok ? sapevo : null); setTimeout(() => { i++; mostra(); }, 120); };
    sapevo.addEventListener("click", () => vai(true)); no.addEventListener("click", () => vai(false));
    p.append(f, el("div", { class: "doppio", style: "margin-top:auto;padding-top:14px" }, no, sapevo));
  }

  // feste che crescono: 3, 5, 10 di fila (DESIGN.md, punto 5); niente coriandoli con «meno movimento»
  const cx = fx.getContext("2d"); let parti = [], gira = false;
  function mostraAnnuncio(t, classe = "") { if (MENO()) return; annuncio.textContent = t; annuncio.className = "annuncio " + classe; void annuncio.offsetWidth; annuncio.classList.add("va"); }
  function festa(k) {
    if (MENO()) return;
    // il crescendo: 3 → l'esamone si spaventa, 5 → barcolla e la scena si accende, 10 → momento «Leggendario» a tutto schermo
    if (k === 3) { spruzzo(70, 1); bolla(tela, "paura", ["Ehi, piano.", "Così mi preoccupi.", "Un momento…"][Math.floor(Math.random() * 3)]); }
    else if (k === 5) { spruzzo(150, 1.35); bolla(tela, "colpito", ["Così no!", "Ahia.", "Basta con le giuste!"][Math.floor(Math.random() * 3)], 1200); tela.classList.remove("lavaggio"); void tela.offsetWidth; tela.classList.add("lavaggio"); }
    else if (k === 10) { spruzzo(320, 1.8); }
    else if (k > 5 && k % 5 === 0) { spruzzo(200, 1.5); bolla(tela, "furia", `${k} di fila. Non vale!`, 1200); }
  }
  function spruzzo(k, forza, x0 = innerWidth / 2, y0 = innerHeight * 0.62) {
    if (MENO() || chiuso) return;
    const W = innerWidth, H = innerHeight, st = getComputedStyle(document.documentElement), cols = ["--e-giallo", "--e-inchiostro", "--e-giallo", "--e-bianco", "--e-giallo"].map(v => st.getPropertyValue(v).trim());
    const dpr = Math.min(2, devicePixelRatio || 1), lw = Math.round(W * dpr), lh = Math.round(H * dpr);   // tetto 2×: niente tela enorme che si rialloca
    if (fx.width !== lw || fx.height !== lh) { fx.width = lw; fx.height = lh; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (let m = 0; m < k; m++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2; parti.push({ x: x0, y: y0, vx: Math.cos(a) * (3 + Math.random() * 7) * forza, vy: Math.sin(a) * (5 + Math.random() * 8) * forza, r: 2.5 + Math.random() * 4, c: cols[m % 5], vita: 60 + Math.random() * 40, rot: Math.random() * 6, forma: m % 3 }); }
    if (gira) return; gira = true;
    (function f() {
      cx.clearRect(0, 0, W, H);
      for (const q of parti) { q.x += q.vx; q.y += q.vy; q.vy += 0.3; q.vx *= 0.985; q.vita--; q.rot += 0.18; cx.save(); cx.translate(q.x, q.y); cx.rotate(q.rot); cx.fillStyle = q.c; cx.globalAlpha = Math.min(1, q.vita / 25);
        if (q.forma === 0) cx.fillRect(-q.r, -q.r / 2.4, q.r * 2, q.r / 1.2); else if (q.forma === 1) { cx.beginPath(); cx.arc(0, 0, q.r / 1.6, 0, 7); cx.fill(); } else cx.fillRect(-q.r / 2, -q.r / 2, q.r, q.r); cx.restore(); }
      parti = parti.filter(q => q.vita > 0 && q.y < H + 40);
      if (parti.length && !chiuso) requestAnimationFrame(f); else { cx.clearRect(0, 0, W, H); gira = false; }
    })();
  }
  // quando stai fermo l'esamone si annoia: si guarda intorno, sbadiglia, tamburella (ogni 8 s, finché non tocchi)
  function aspetta() { clearTimeout(fermo); fermo = setTimeout(function giro() { if (chiuso || document.querySelector(".momento") || foglio.classList.contains("su")) return; const v = boss.viso.volto; if (!v) return;
    v.fa("noia", 2200); [[0, innerHeight / 3, 200], [innerWidth, innerHeight / 3, 900], [innerWidth / 2, innerHeight, 1700]].forEach(([x, y, t]) => setTimeout(() => v.guarda(x, y), t)); fermo = setTimeout(giro, 8000); }, 8000); }
  function sveglia() { if (!chiuso) aspetta(); }
  addEventListener("pointerdown", sveglia, true); addEventListener("keydown", sveglia, true);
  function pulisci() { clearTimeout(fermo); removeEventListener("pointerdown", sveglia, true); removeEventListener("keydown", sveglia, true); chiuso = true; clearInterval(timer); removeEventListener("keydown", tasti); removeEventListener("resize", ridisegna); attuale?.via?.(); }
  function esci() { pulisci(); onEsci?.(); }
  function chiudi() {
    if (chiuso) return; pulisci(); S.fine();
    // una domanda conta una volta (nei 60 secondi tornano): vale l'ultima risposta, come sul server
    const ultime = new Map(); Object.keys(esiti).sort((a, b) => a - b).forEach(k => ultime.set(esiti[k].id, esiti[k]));
    const argomenti = {}; [...ultime.values()].forEach(e => { const a = (argomenti[e.arg] ||= { nome: e.arg, giuste: 0, totale: 0 }); a.totale++; if (e.ok) a.giuste++; });
    onFine?.({ modo, risposte, sapute, locale: { giuste: [...ultime.values()].filter(e => e.ok).length, totale: ultime.size, maxCombo, argomenti: Object.values(argomenti) } });
  }
  boss.imposta(1); testa();
  // C32: un filtro con 1 o 2 domande sole non è un quiz: lo diciamo e si sceglie
  if (["vf", "scelta", "completa", "aperta"].includes(modo) && lista.length < 3) {
    const pochi = el("section", { class: "pannello qui vuoto-gioco" },
      el("h1", { class: "domanda" }, `${lista.length === 1 ? "C'è 1 domanda sola" : `Ci sono solo ${lista.length} domande`} di questo tipo`),
      el("p", { class: "sotto" }, "Il quiz misto le ha tutte, con il boss da battere."),
      el("button", { class: "btn", type: "button", onclick: () => onCambiaModo?.("misto") }, "Gioca il quiz misto"),
      el("button", { class: "btn chiaro", type: "button", onclick: () => { pochi.remove(); comincia(); } }, lista.length === 1 ? "Giocala lo stesso" : "Giocale lo stesso"));
    scena.append(pochi);
    return pulisci;
  }
  comincia();
  return pulisci;
  function comincia() {
  const avvia = () => { if (chiuso) return; if (sessanta) { fine60 = Date.now() + 60000; timer = setInterval(() => { if (Date.now() >= fine60) { clearInterval(timer); chiudi(); } else testa(); }, 250); } mostra(); };
  // l'entrata del boss: la prima volta per intero, poi corta (si salta toccando)
  const visto = (() => { try { const k = "esamone-entrata:" + (quiz.titolo || ""); const v = sessionStorage.getItem(k); sessionStorage.setItem(k, "1"); return !!v; } catch { return false; } })();
  if (senzaEntrata || flash) avvia();
  else entrata(tela, { materia: quiz.materia || quiz.titolo, domande: lista.length, rapida: visto || sessanta }).then(() => { if (!chiuso) { anima(boss.viso, [{ transform: "scale(1.6)" }, { transform: "none" }], { molla: "elastica" }); avvia(); } });
  }
}

// N7: sulla flashcard la domanda senza le istruzioni dei tipi da toccare («Trascina la linea dove va.»)
const senzaIstruzioni = t => String(t).replace(/\s*(Trascina[^.?!]*|Porta il cursore[^.?!]*|Tocca[^.?!]*|Metti in ordine[^.?!]*|Abbina[^.?!]*)[.?!]?\s*$/i, "").replace(/^(Porta il cursore sul valore giusto\.|Tocca[^:]*:)\s*/i, "").trim() || t;
// R21 · la scelta della modalità: un foglio dal basso, non consuma niente
function sceltaModo(tela, attuale, scegli, rigenera) {
  const velo = el("div", { class: "velo", role: "dialog", "aria-modal": "true", "aria-label": "Scegli la modalità" });
  const chiudi = () => velo.remove();
  velo.addEventListener("click", e => { if (e.target === velo) chiudi(); });
  velo.append(el("div", { class: "lenzuolo" }, ...[el("h2", { style: "font-size:var(--t-h3);margin-bottom:6px" }, "Come vuoi giocare?"),
    ...MODI.map(([k, nome]) => el("button", { class: "voce", type: "button", "aria-current": String(k === attuale), onclick: () => { chiudi(); scegli(k); } }, nome, k === attuale ? el("span", { "aria-hidden": "true" }, "✓") : "")),
    rigenera ? el("h2", { style: "font-size:var(--t-h3);margin:10px 0 2px" }, "Rifai le domande") : null,
    rigenera ? el("p", { class: "nota" }, rigenera.rimaste > 0 ? `Gratis ancora ${rigenera.rimaste} ${rigenera.rimaste === 1 ? "volta" : "volte"} per questo quiz. Poi vale 1 quiz del mese.` : "Le 2 gratis le hai usate: adesso vale 1 quiz del mese.") : null,
    ...(rigenera ? [["difficile", "Più difficile"], ["facile", "Più facile"], ["stile", "Cambia stile"]].map(([k, nome]) => el("button", { class: "voce", type: "button", onclick: () => { chiudi(); rigenera.fai(k); } }, nome)) : []),
    el("button", { class: "btn chiaro", type: "button", onclick: chiudi }, "Chiudi")].filter(Boolean)));
  tela.append(velo); velo.querySelector("button.voce[aria-current=true]")?.focus();
}
