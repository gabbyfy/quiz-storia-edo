// Le domande, una per tipo (DESIGN.md, punto 4: «ogni domanda ha la sua scena e, quando si può, si tocca»).
// Ogni tipo si usa col dito E con la tastiera / il lettore di schermo (bottoni veri, frecce, Invio).
// disegna(p, h, d, ctx) → { esito(ok, valore) }   ctx: { rispondi(valore, origine), tasti(fn), sfida, annuncia }
// Sicurezza: tutti i testi entrano come testo; l'unico HTML è il disegno già pulito dal server (scene.palco).
import { el } from "../ui.js";
import { spaziDi, formatta } from "../risposte.js";
import { S, vibra } from "./suoni.js";
import { anima, flip, scuoti, MENO } from "./molle.js";
import { s, palco, inSvg, segno, freccia } from "./scene.js";

const mescola = (a, fisso) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } if (fisso && a.length > 1 && a.every((x, i) => x === i)) [a[0], a[1]] = [a[1], a[0]]; return a; };
const segnoTesto = ok => el("span", { class: "segno", "aria-hidden": "true" }, ok ? "✓" : "✕");
const controlla = (testo = "Controlla") => el("button", { class: "btn controlla", type: "button", disabled: true }, testo);
const guida = t => el("p", { class: "guida" }, t);
// dopo un trascinamento il browser manda un «click»: non deve contare come tocco (solo per un attimo)
const ingoiaClic = b => { const f = e => { e.stopImmediatePropagation(); e.preventDefault(); }; b.addEventListener("click", f, { capture: true, once: true }); setTimeout(() => b.removeEventListener("click", f, { capture: true }), 350); };
const centro = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

// ---------- scelta multipla (rifinita): entrata a cascata, tasti 1–5 ----------
function scelta(p, h, d, ctx) {
  const box = el("div", { class: "opz", role: "group", "aria-label": "Risposte" });
  const ordine = mescola(d.opzioni.map((t, k) => ({ t, k })));
  ordine.forEach((o, m) => {
    const b = el("button", { type: "button" }, el("span", { class: "lettera", "aria-hidden": "true" }, String.fromCharCode(65 + m)), el("span", { class: "testo-opz" }, o.t));
    b.addEventListener("click", () => { if (box.dataset.fatto) return; box.dataset.fatto = "1"; b.classList.add("scelto"); ctx.rispondi(o.k, b); });
    box.append(b);
  });
  ctx.tasti(e => { const n = Number(e.key) - 1; if (n >= 0 && n < ordine.length && !e.target.closest("input,textarea")) box.children[n].click(); });
  p.append(box);
  return { esito(ok, k) {
    [...box.children].forEach((x, m) => {
      const o = ordine[m], giusta = o.k === d.giusta, mia = o.k === k;
      x.classList.add(giusta ? "ok" : mia ? "ko" : "spento"); x.setAttribute("aria-disabled", "true");
      if (giusta || mia) x.append(segnoTesto(giusta));
      if (giusta) x.setAttribute("aria-label", `${o.t}: risposta giusta`); else if (mia) x.setAttribute("aria-label", `${o.t}: la tua risposta, sbagliata`);
    });
  }, sfida() { [...box.children].forEach(x => x.setAttribute("aria-disabled", "true")); } };
}

// ---------- vero o falso: la carta da scorrere (molla al rilascio, frecce della tastiera) ----------
function vf(p, h, d, ctx) {
  h.textContent = "Vero o falso?";
  const carta = el("div", { class: "carta", role: "group", "aria-label": d.testo }, el("span", { class: "eti si", "aria-hidden": "true" }, "VERO"), el("span", { class: "eti no", "aria-hidden": "true" }, "FALSO"), el("span", { class: "frase" }, d.testo));
  const [si, no] = [carta.children[0], carta.children[1]];
  const alt = [el("button", { class: "alt", type: "button" }, "← Falso"), el("button", { class: "alt", type: "button" }, "Vero →")];
  let x0 = null, dx = 0, fatto = false;
  const decidi = k => {   // 0 = Vero, 1 = Falso
    if (fatto) return; fatto = true; S.tocco();
    const destra = k === 0;
    carta.style.transition = ""; carta.style.transform = `translateX(${destra ? 22 : -22}px) rotate(${destra ? 3 : -3}deg)`;
    (destra ? si : no).style.opacity = 1; (destra ? no : si).style.opacity = 0;
    ctx.rispondi(k, alt[destra ? 1 : 0]);
  };
  alt[0].addEventListener("click", () => decidi(1)); alt[1].addEventListener("click", () => decidi(0));
  ctx.tasti(e => { if (e.key === "ArrowRight") decidi(0); if (e.key === "ArrowLeft") decidi(1); });
  carta.addEventListener("pointerdown", e => { if (fatto) return; x0 = e.clientX; dx = 0; try { carta.setPointerCapture(e.pointerId); } catch {} carta.style.transition = "none"; });
  carta.addEventListener("pointermove", e => {
    if (x0 === null) return; dx = e.clientX - x0; const t = Math.sign(dx) * Math.min(Math.abs(dx), 140) + (Math.abs(dx) > 140 ? (dx - Math.sign(dx) * 140) * 0.25 : 0);
    carta.style.transform = `translateX(${t}px) rotate(${t / 16}deg)`; si.style.opacity = Math.max(0, dx / 90); no.style.opacity = Math.max(0, -dx / 90);
  });
  const lascia = () => { if (x0 === null) return; carta.style.transition = ""; if (Math.abs(dx) > 80) decidi(dx > 0 ? 0 : 1); else { carta.style.transform = ""; si.style.opacity = no.style.opacity = 0; } x0 = null; dx = 0; };
  carta.addEventListener("pointerup", lascia); carta.addEventListener("pointercancel", lascia);
  p.append(el("div", { class: "mazzo" }, carta), guida("Scorri a destra se è vero, a sinistra se è falso"), el("div", { class: "doppio" }, ...alt));
  return { esito(ok, k) {
    carta.classList.add(ok ? "ok" : "ko");
    alt.forEach((b, j) => { const mia = (j === 1 ? 0 : 1) === k; b.classList.add(mia ? (ok ? "ok" : "ko") : "spento"); b.setAttribute("aria-disabled", "true"); });
  }, sfida() { alt.forEach(b => b.setAttribute("aria-disabled", "true")); } };
}

// ---------- completa con le tessere (Duolingo): la tessera vola nello spazio; 2–3 spazi → «Controlla» ----------
// Nello spazio va una copia della parola (mai un bottone dentro un bottone); la tessera vera resta al suo posto, vuota.
function completa(p, h, d, ctx) {
  const n = spaziDi(d), spazi = [];
  h.replaceChildren();
  d.testo.split(/(_{3,})/).forEach(pz => {
    if (/^_{3,}$/.test(pz) && spazi.length < n) { const b = el("button", { class: "spazio", type: "button", "aria-label": `Spazio ${spazi.length + 1} di ${n}: vuoto` }, el("span", { class: "vuoto-segno", "aria-hidden": "true" })); spazi.push(b); h.append(b); }
    else if (/^_{3,}$/.test(pz)) h.append("…");
    else if (pz) h.append(pz);
  });
  const tessere = el("div", { class: "tessere", role: "group", "aria-label": "Parole da mettere negli spazi" });
  const fatte = mescola(d.opzioni.map((t, k) => ({ t, k })));
  const dentro = new Array(n).fill(null);
  const chk = n > 1 ? controlla() : null;
  let fatto = false;
  const metti = (b, k) => {
    if (fatto) return;
    const libero = dentro.indexOf(null); if (libero === -1) return;
    const prima = b.getBoundingClientRect(), copia = el("span", { class: "tessera nello-spazio", "aria-hidden": "true" }, d.opzioni[k]);
    dentro[libero] = { b, k }; b.classList.add("usata"); b.setAttribute("aria-disabled", "true");
    spazi[libero].replaceChildren(copia); spazi[libero].classList.add("pieno"); spazi[libero].setAttribute("aria-label", `Spazio ${libero + 1}: ${d.opzioni[k]}. Tocca per togliere`);
    flip(copia, prima, { molla: "viva" }); S.aggancio(); vibra(6);
    if (n === 1) { fatto = true; ctx.rispondi(k, spazi[0]); }
    else chk.disabled = dentro.includes(null);
  };
  const togli = i => {
    if (fatto || !dentro[i]) return;
    const { b } = dentro[i], copia = spazi[i].firstChild, prima = copia?.getBoundingClientRect(); dentro[i] = null;
    b.classList.remove("usata"); b.removeAttribute("aria-disabled");
    spazi[i].replaceChildren(el("span", { class: "vuoto-segno", "aria-hidden": "true" })); spazi[i].classList.remove("pieno"); spazi[i].setAttribute("aria-label", `Spazio ${i + 1} di ${n}: vuoto`);
    if (prima) flip(b, prima, { molla: "viva" }); S.tocco(); if (chk) chk.disabled = true;
  };
  fatte.forEach(({ t, k }) => { const b = el("button", { class: "tessera", type: "button" }, t); b.addEventListener("click", () => { if (b.classList.contains("usata")) { const i = dentro.findIndex(x => x?.b === b); if (i !== -1) togli(i); return; } metti(b, k); }); tessere.append(b); });
  spazi.forEach((sp, i) => sp.addEventListener("click", () => { if (dentro[i]) togli(i); }));
  if (chk) chk.addEventListener("click", () => { if (fatto || dentro.includes(null)) return; fatto = true; ctx.rispondi(dentro.map(x => x.k), chk); });
  p.append(...[tessere, guida(n > 1 ? "Tocca le parole nell'ordine degli spazi" : "Tocca la parola che manca"), chk ? el("div", { class: "piede-domanda" }, chk) : null].filter(Boolean));   // C01: append(null) scrive «null»
  return { esito(ok, v) {
    const giuste = n > 1 ? d.giuste : [d.giusta], mie = Array.isArray(v) ? v : [v];
    spazi.forEach((sp, i) => {
      const bene = mie[i] === giuste[i] || d.opzioni[mie[i]] === d.opzioni[giuste[i]];
      sp.classList.add(bene ? "ok" : "ko"); sp.setAttribute("aria-label", `${d.opzioni[mie[i]]}: ${bene ? "giusta" : "sbagliata, era " + d.opzioni[giuste[i]]}`);
      if (!bene) sp.after(el("span", { class: "correzione" }, d.opzioni[giuste[i]]));
    });
    [...tessere.children].forEach(b => b.setAttribute("aria-disabled", "true")); if (chk) chk.hidden = true;
  }, sfida() { [...tessere.children].forEach(b => b.setAttribute("aria-disabled", "true")); if (chk) chk.hidden = true; } };
}

// ---------- metti in ordine: trascini le carte (le altre si spostano a molla) o le sposti con le frecce ----------
function ordina(p, h, d, ctx) {
  let ordine = mescola(d.opzioni.map((_, i) => i), true), preso = null, fatto = false;
  const lista = el("ol", { class: "ordina", "aria-label": "Metti in ordine: tocca una voce, poi le frecce su e giù" });
  const voci = d.opzioni.map((t, i) => el("li", { class: "voce-ordine", "data-i": i }, el("button", { type: "button", class: "carta-ordine", "aria-roledescription": "voce da ordinare" },
    el("span", { class: "numero", "aria-hidden": "true" }), el("span", { class: "testo-voce" }, t), el("span", { class: "maniglia", "aria-hidden": "true" }, s("svg", { viewBox: "0 0 16 16", width: 16, height: 16 }, s("path", { d: "M3 5h10M3 8h10M3 11h10", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round" }))))));
  const chk = controlla();
  const disegna = (anim = true) => {
    const prima = new Map(voci.map(v => [v, v.getBoundingClientRect()]));
    lista.replaceChildren(...ordine.map(i => voci[i]));
    ordine.forEach((i, pos) => { const b = voci[i].firstChild; b.querySelector(".numero").textContent = pos + 1; b.setAttribute("aria-label", `${pos + 1} di ${ordine.length}: ${d.opzioni[i]}${preso === i ? ". Presa: frecce per spostarla, Invio per lasciarla" : ""}`); b.setAttribute("aria-pressed", String(preso === i)); });
    if (anim) voci.forEach(v => flip(v, prima.get(v), { molla: "viva" }));
  };
  const sposta = (i, verso) => { const pos = ordine.indexOf(i), nuova = pos + verso; if (nuova < 0 || nuova >= ordine.length) return; ordine.splice(pos, 1); ordine.splice(nuova, 0, i); disegna(); S.scatto(); vibra(4); ctx.annuncia(`${d.opzioni[i]}: posizione ${nuova + 1} di ${ordine.length}`); voci[i].firstChild.focus({ preventScroll: true }); };
  voci.forEach((v, i) => {
    const b = v.firstChild;
    b.addEventListener("keydown", e => {
      if (fatto) return;
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); preso = preso === i ? null : i; v.classList.toggle("presa", preso === i); disegna(false); ctx.annuncia(preso === i ? `Presa: ${d.opzioni[i]}. Frecce su e giù per spostarla` : `Lasciata in posizione ${ordine.indexOf(i) + 1}`); }
      else if (preso === i && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); sposta(i, e.key === "ArrowUp" ? -1 : 1); }
      else if (e.key === "Escape" && preso === i) { preso = null; v.classList.remove("presa"); disegna(false); }
    });
    // trascinare: la carta segue il dito, le altre fanno spazio
    let y0 = null, mossa = false, alto = 0;
    b.addEventListener("pointerdown", e => { if (fatto || e.button > 0) return; y0 = e.clientY; mossa = false; alto = v.getBoundingClientRect().height + 8; try { b.setPointerCapture(e.pointerId); } catch {} });
    b.addEventListener("pointermove", e => {
      if (y0 === null) return; const dy = e.clientY - y0;
      if (!mossa && Math.abs(dy) < 6) return;
      if (!mossa) { mossa = true; v.classList.add("trascina"); S.tocco(); vibra(5); }
      v.style.transform = `translateY(${dy}px) scale(1.03)`;
      const pos = ordine.indexOf(i), meta = Math.max(0, Math.min(ordine.length - 1, pos + Math.round(dy / alto)));
      ordine.forEach((j, k) => { if (j === i) return; const sp = k > pos && k <= meta ? -alto : k < pos && k >= meta ? alto : 0; voci[j].style.transform = sp ? `translateY(${sp}px)` : ""; });
      v.dataset.meta = meta;
    });
    const lascia = () => {
      if (y0 === null) return; y0 = null;
      if (!mossa) return;
      const meta = Number(v.dataset.meta ?? ordine.indexOf(i)), prima = new Map(voci.map(x => [x, x.getBoundingClientRect()]));
      voci.forEach(x => { x.style.transform = ""; }); v.classList.remove("trascina");
      ordine.splice(ordine.indexOf(i), 1); ordine.splice(meta, 0, i);
      lista.replaceChildren(...ordine.map(j => voci[j])); disegna(false);
      voci.forEach(x => flip(x, prima.get(x), { molla: "viva" })); S.aggancio(); vibra(6);
      ingoiaClic(b);   // il rilascio non è un tocco
    };
    b.addEventListener("pointerup", lascia);
    b.addEventListener("pointercancel", () => { if (y0 === null) return; y0 = null; voci.forEach(x => { x.style.transform = ""; }); v.classList.remove("trascina"); delete v.dataset.meta; });   // annullato: niente si sposta
    b.addEventListener("click", () => { if (fatto) return; preso = preso === i ? null : i; v.classList.toggle("presa", preso === i); voci.forEach((x, j) => j !== i && x.classList.remove("presa")); if (preso === i) { S.tocco(); } disegna(false); });
  });
  // con una voce presa, tocchi il posto dove metterla
  lista.addEventListener("click", e => { const li = e.target.closest(".voce-ordine"); if (preso == null || !li || Number(li.dataset.i) === preso) return; const a = preso; preso = null; voci[a].classList.remove("presa"); const pos = ordine.indexOf(Number(li.dataset.i)); ordine.splice(ordine.indexOf(a), 1); ordine.splice(pos, 0, a); disegna(); S.aggancio(); e.stopPropagation(); }, true);
  chk.disabled = false; chk.textContent = "Controlla l'ordine";
  chk.addEventListener("click", () => { if (fatto) return; fatto = true; preso = null; voci.forEach(x => x.classList.remove("presa")); ctx.rispondi(ordine.slice(), chk); });
  disegna(false);
  p.append(lista, guida("Trascina le voci, oppure toccane una e poi il posto dove va"), el("div", { class: "piede-domanda" }, chk));
  return { esito(ok) {
    chk.hidden = true;
    ordine.forEach((i, pos) => { const b = voci[i].firstChild; const bene = i === pos || d.opzioni[i] === d.opzioni[pos]; voci[i].classList.add(bene ? "ok" : "ko"); b.setAttribute("aria-disabled", "true"); b.append(segnoTesto(bene)); });
    if (!ok) setTimeout(() => { ordine = d.opzioni.map((_, i) => i); disegna(); voci.forEach(v => { v.classList.remove("ko"); v.classList.add("rimessa"); }); }, MENO() ? 0 : 900);
  }, sfida() { chk.hidden = true; voci.forEach(v => v.firstChild.setAttribute("aria-disabled", "true")); } };
}

// ---------- abbina le coppie: tocchi a sinistra e poi a destra (o trascini il filo); le linee si disegnano ----------
function abbina(p, h, d, ctx) {
  const n = d.opzioni.length, destra = mescola(d.coppie.map((_, j) => j), true), coppia = new Array(n).fill(null);
  let sel = null, fatto = false, filo = null;
  const linee = s("svg", { class: "fili", "aria-hidden": "true" });
  const sx = d.opzioni.map((t, i) => el("button", { type: "button", class: "capo sx", "data-i": i }, el("span", {}, t)));
  const dx = destra.map(j => el("button", { type: "button", class: "capo dx", "data-j": j }, el("span", {}, d.coppie[j])));
  const area = el("div", { class: "abbina" }, linee, el("div", { class: "colonna", role: "group", "aria-label": "Da abbinare" }, ...sx), el("div", { class: "colonna", role: "group", "aria-label": "Coppie" }, ...dx));
  const chk = controlla("Controlla le coppie");
  const punto = (b, lato) => { const a = area.getBoundingClientRect(), r = b.getBoundingClientRect(); return { x: (lato === "sx" ? r.right : r.left) - a.left, y: r.top + r.height / 2 - a.top }; };
  const curva = (a, b) => `M${a.x} ${a.y} C ${(a.x + b.x) / 2} ${a.y}, ${(a.x + b.x) / 2} ${b.y}, ${b.x} ${b.y}`;
  const disegnaFili = (esiti) => {
    const a = area.getBoundingClientRect(); linee.setAttribute("viewBox", `0 0 ${a.width} ${a.height}`);
    linee.replaceChildren(...coppia.map((j, i) => j == null ? null : s("path", { class: "filo" + (esiti ? (esiti[i] ? " ok" : " ko") : ""), d: curva(punto(sx[i], "sx"), punto(dx[destra.indexOf(j)], "dx")) })).filter(Boolean), ...(filo ? [filo] : []));
  };
  const aggiorna = () => {
    sx.forEach((b, i) => { b.classList.toggle("scelto", sel?.lato === "sx" && sel.i === i); b.setAttribute("aria-pressed", String(sel?.lato === "sx" && sel.i === i)); b.classList.toggle("accoppiato", coppia[i] != null); b.dataset.n = coppia[i] != null ? i + 1 : ""; b.setAttribute("aria-label", `${d.opzioni[i]}${coppia[i] != null ? ": con " + d.coppie[coppia[i]] : ""}`); });
    dx.forEach((b, k) => { const j = destra[k], i = coppia.indexOf(j); b.classList.toggle("scelto", sel?.lato === "dx" && sel.j === j); b.setAttribute("aria-pressed", String(sel?.lato === "dx" && sel.j === j)); b.classList.toggle("accoppiato", i !== -1); b.dataset.n = i !== -1 ? i + 1 : ""; b.setAttribute("aria-label", `${d.coppie[j]}${i !== -1 ? ": con " + d.opzioni[i] : ""}`); });
    chk.disabled = coppia.includes(null); disegnaFili();
  };
  const unisci = (i, j) => { const prima = coppia.indexOf(j); if (prima !== -1) coppia[prima] = null; coppia[i] = j; sel = null; S.aggancio(); vibra(8); aggiorna(); ctx.annuncia(`${d.opzioni[i]} con ${d.coppie[j]}`); const nuovo = linee.children[coppia.slice(0, i).filter(x => x != null).length]; if (nuovo && !MENO()) { const l = nuovo.getTotalLength?.() || 200; nuovo.style.strokeDasharray = l; anima(nuovo, [{ strokeDashoffset: l }, { strokeDashoffset: 0 }], { molla: "morbida" }); } };
  sx.forEach((b, i) => b.addEventListener("click", () => { if (fatto) return; if (coppia[i] != null && !(sel?.lato === "dx")) { coppia[i] = null; S.tocco(); aggiorna(); return; } if (sel?.lato === "dx") return unisci(i, sel.j); sel = { lato: "sx", i }; S.tocco(); aggiorna(); }));
  dx.forEach((b, k) => b.addEventListener("click", () => { if (fatto) return; const j = destra[k]; if (sel?.lato === "sx") return unisci(sel.i, j); const i = coppia.indexOf(j); if (i !== -1) { coppia[i] = null; S.tocco(); aggiorna(); return; } sel = { lato: "dx", j }; S.tocco(); aggiorna(); }));
  // il filo trascinato da una voce di sinistra
  sx.forEach((b, i) => {
    let su = null, quadro = 0;
    // le posizioni si leggono una volta al tocco; durante il movimento cambia solo la «d» del filo, una volta per fotogramma
    b.addEventListener("pointerdown", e => { if (fatto || e.pointerType === "mouse" && e.button) return; su = { x: e.clientX, y: e.clientY, via: false, a: area.getBoundingClientRect(), da: punto(b, "sx") }; try { b.setPointerCapture(e.pointerId); } catch {} });
    b.addEventListener("pointermove", e => {
      if (!su) return; if (!su.via && Math.hypot(e.clientX - su.x, e.clientY - su.y) < 8) return;
      if (!su.via) { su.via = true; filo = s("path", { class: "filo vivo" }); disegnaFili(); }
      const x = e.clientX - su.a.left, y = e.clientY - su.a.top;
      cancelAnimationFrame(quadro); quadro = requestAnimationFrame(() => filo?.setAttribute("d", curva(su?.da || { x: 0, y: 0 }, { x, y })));
    });
    const lascia = e => {
      if (!su) return; const era = su.via; su = null; filo = null;
      if (!era) return disegnaFili();
      const sotto = document.elementFromPoint(e.clientX, e.clientY)?.closest(".capo.dx");
      if (sotto) unisci(i, Number(sotto.dataset.j)); else disegnaFili();
      ingoiaClic(b);
    };
    b.addEventListener("pointerup", lascia); b.addEventListener("pointercancel", () => { su = null; filo = null; disegnaFili(); });
  });
  chk.addEventListener("click", () => { if (fatto || coppia.includes(null)) return; fatto = true; ctx.rispondi(coppia.slice(), chk); });
  const oss = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => disegnaFili(fatto ? coppia.map((j, i) => j === i) : null)) : null; oss?.observe(area);
  p.append(area, guida("Tocca una voce a sinistra e poi la sua coppia a destra"), el("div", { class: "piede-domanda" }, chk));
  requestAnimationFrame(aggiorna);
  return { esito(ok) {
    chk.hidden = true; const esiti = coppia.map((j, i) => j === i || d.coppie[j] === d.coppie[i]);
    [...sx, ...dx].forEach(b => b.setAttribute("aria-disabled", "true"));
    sx.forEach((b, i) => b.classList.add(esiti[i] ? "ok" : "ko")); dx.forEach(b => { const i = coppia.indexOf(Number(b.dataset.j)); b.classList.add(esiti[i] ? "ok" : "ko"); });
    disegnaFili(esiti);
    if (!ok) setTimeout(() => { for (let i = 0; i < n; i++) coppia[i] = i; sx.forEach(b => b.classList.remove("ko")); dx.forEach(b => b.classList.remove("ko")); aggiorna(); disegnaFili(coppia.map(() => true)); linee.classList.add("corrette"); }, MENO() ? 0 : 1000);
  }, sfida() { chk.hidden = true; [...sx, ...dx].forEach(b => b.setAttribute("aria-disabled", "true")); }, via: () => oss?.disconnect() };
}

// ---------- tocca il punto giusto del disegno ----------
function punto(p, h, d, ctx) {
  const pal = palco(d.disegno || `<svg viewBox="0 0 320 210" xmlns="http://www.w3.org/2000/svg"><path class="linea" d="M31 14 V181 H306" fill="none" stroke-width="2"/></svg>`, { classe: "grande tocca" });
  pal.removeAttribute("aria-hidden");
  const svg = pal.querySelector("svg"); svg.setAttribute("role", "group"); svg.setAttribute("aria-label", "Il disegno: tocca il punto giusto");
  const gruppo = s("g", { class: "bersagli" }), segni = s("g", { class: "segni" });
  const bersagli = d.zone.map((z, k) => {
    const g = s("g", { class: "bersaglio", tabindex: "0", role: "button", "aria-label": d.opzioni[k], transform: `translate(${z.x} ${z.y})` }, s("circle", { class: "alone", r: 17 }), s("circle", { class: "anello", r: 11 }), s("circle", { class: "centro", r: 3.5 }));
    g.style.animationDelay = `${k * 0.12}s`; return g;
  });
  gruppo.append(...bersagli); svg.append(gruppo, segni);
  let fatto = false;
  const scegli = k => { if (fatto) return; fatto = true; bersagli[k].classList.add("scelto"); S.tocco(); ctx.rispondi(k, bersagli[k]); };
  // si decide al rilascio e solo se il dito non si è mosso (uno scroll che parte sul disegno non è una risposta)
  let giu = null;
  svg.addEventListener("pointerdown", e => { giu = { x: e.clientX, y: e.clientY }; });
  svg.addEventListener("pointerup", e => {
    if (fatto || !giu || Math.hypot(e.clientX - giu.x, e.clientY - giu.y) > 8) { giu = null; return; }
    giu = null;
    const q = inSvg(svg, e.clientX, e.clientY);
    const onda = s("circle", { class: "onda-tocco", cx: q.x, cy: q.y, r: 4 }); segni.append(onda);
    anima(onda, [{ r: 4, opacity: 0.9 }, { r: 26, opacity: 0 }], { ms: 450, easing: "cubic-bezier(.2,.8,.2,1)" })?.finished.then(() => onda.remove()).catch(() => {}) ?? setTimeout(() => onda.remove(), 50);
    let migliore = -1, dist = 36;
    d.zone.forEach((z, k) => { const m = Math.hypot(z.x - q.x, z.y - q.y); if (m < dist) { dist = m; migliore = k; } });
    if (migliore >= 0) scegli(migliore); else { S.tocco(); vibra(4); aiuto.textContent = "Tocca uno dei punti segnati nel disegno"; }
  });
  bersagli.forEach((g, k) => g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); scegli(k); } }));
  const aiuto = guida("Tocca il punto giusto nel disegno (con la tastiera: Tab e Invio)");
  p.append(pal, aiuto);
  return { esito(ok, k) {
    const z = d.zone[d.giusta];
    segni.append(segno(true, z.x, z.y, 13));
    // l'etichetta della giusta: su due righe e dentro il disegno (C10)
    const parole = d.opzioni[d.giusta].split(" "), righe = [""];
    for (const w of parole) { const u = righe.length - 1; if ((righe[u] + " " + w).trim().length <= 18 || !righe[u]) righe[u] = (righe[u] + " " + w).trim(); else righe.push(w); }
    const x = Math.min(250, Math.max(70, z.x)), y = z.y > 60 ? z.y - 24 - (righe.length - 1) * 15 : z.y + 34;
    segni.append(s("text", { class: "scritta etichetta-punto", x, y, "text-anchor": "middle" }, ...righe.slice(0, 3).map((t, j) => s("tspan", { x, dy: j ? 15 : 0 }, t))));
    if (!ok && k != null) { const m = d.zone[k]; segni.append(segno(false, m.x, m.y, 11)); }
    bersagli.forEach((g, j) => { g.classList.add(j === d.giusta ? "giusto" : "spento"); g.setAttribute("aria-disabled", "true"); });
    aiuto.textContent = ok ? "Preso." : `Il punto giusto: ${d.opzioni[d.giusta]}`;
  }, sfida() { bersagli.forEach(g => g.setAttribute("aria-disabled", "true")); } };
}

// ---------- il cursore: porti il valore col dito, scatta a ogni passo (con il suono e la vibrazione) ----------
function cursore(p, h, d, ctx) {
  const c = d.cursore, passi = Math.round((c.max - c.min) / c.passo);
  const aPasso = v => Math.min(c.max, Math.max(c.min, c.min + Math.round((v - c.min) / c.passo) * c.passo));
  const nota = typeof c.giusta === "number" ? c.giusta : null;
  // si parte sempre a metà (la partenza non deve suggerire la metà giusta); se la giusta è proprio lì, un quarto più in là
  let v = aPasso((c.min + c.max) / 2); if (nota != null && Math.abs(v - nota) <= (c.tolleranza || 0) + c.passo) v = aPasso(c.min + (c.max - c.min) * 0.25);
  let fatto = false, ultimo = v, rettangolo = null;
  const valore = el("div", { class: "valore", "aria-hidden": "true" });
  const pieno = el("div", { class: "pieno" }), pomo = el("div", { class: "pomo" }), guidaPomo = el("div", { class: "segno-giusto", hidden: true });
  const pista = el("div", { class: "pista" }, pieno, guidaPomo, pomo, ...[0, 0.25, 0.5, 0.75, 1].map(f => el("i", { class: "tacchetta", style: `left:${f * 100}%` })));
  const slider = el("div", { class: "cursore", role: "slider", tabindex: "0", "aria-label": c.etichetta || "Valore", "aria-valuemin": c.min, "aria-valuemax": c.max },
    valore, pista, el("div", { class: "estremi", "aria-hidden": "true" }, el("span", {}, formatta(c.min, c)), el("span", {}, formatta(c.max, c))));
  const chk = controlla("Conferma"); chk.disabled = false;
  const posa = (nuovo, anim) => {
    v = aPasso(nuovo); const f = (v - c.min) / (c.max - c.min);
    pomo.style.left = pieno.style.width = ""; pomo.style.transform = `translateX(calc(${f} * var(--largo) - 50%))`; pieno.style.transform = `scaleX(${f})`;
    pomo.classList.toggle("anim", !!anim); pieno.classList.toggle("anim", !!anim);
    valore.textContent = formatta(v, c); slider.setAttribute("aria-valuenow", v); slider.setAttribute("aria-valuetext", formatta(v, c));
    if (v !== ultimo) { ultimo = v; S.scatto(); vibra(3); anima(valore, [{ transform: "scale(1.08)" }, { transform: "none" }], { molla: "secca" }); }
  };
  const daX = x => { const r = rettangolo || pista.getBoundingClientRect(); return c.min + Math.min(1, Math.max(0, (x - r.left) / r.width)) * (c.max - c.min); };
  let giu = false;
  slider.addEventListener("pointerdown", e => { if (fatto) return; giu = true; rettangolo = pista.getBoundingClientRect(); try { slider.setPointerCapture(e.pointerId); } catch {} pomo.classList.add("preso"); posa(daX(e.clientX), true); });
  slider.addEventListener("pointermove", e => { if (giu && !fatto) posa(daX(e.clientX), false); });
  const lascia = () => { giu = false; rettangolo = null; pomo.classList.remove("preso"); };
  slider.addEventListener("pointerup", lascia); slider.addEventListener("pointercancel", lascia);
  slider.addEventListener("keydown", e => {
    if (fatto) return; const grande = Math.max(1, Math.round(passi / 10)) * c.passo;
    const m = { ArrowRight: c.passo, ArrowUp: c.passo, ArrowLeft: -c.passo, ArrowDown: -c.passo, PageUp: grande, PageDown: -grande }[e.key];
    if (m) { e.preventDefault(); posa(v + m, true); } else if (e.key === "Home") { e.preventDefault(); posa(c.min, true); } else if (e.key === "End") { e.preventDefault(); posa(c.max, true); } else if (e.key === "Enter") chk.click();
  });
  chk.addEventListener("click", () => { if (fatto) return; fatto = true; ctx.rispondi(v, pomo); });
  const scena = el("div", { class: "palco grande scena-cursore" }, slider);
  p.append(scena, guida("Trascina il cerchio giallo, poi conferma (con la tastiera: frecce e Invio)"), el("div", { class: "piede-domanda" }, chk));
  const largo = () => scena.style.setProperty("--largo", pista.getBoundingClientRect().width + "px");
  requestAnimationFrame(() => { largo(); posa(v, false); });
  const oss = typeof ResizeObserver !== "undefined" ? new ResizeObserver(largo) : null; oss?.observe(pista);
  return { esito(ok) {
    chk.hidden = true; slider.setAttribute("aria-disabled", "true"); pomo.classList.add(ok ? "ok" : "ko");
    const f = (c.giusta - c.min) / (c.max - c.min); guidaPomo.hidden = false; guidaPomo.style.left = `${f * 100}%`; guidaPomo.textContent = formatta(c.giusta, c);
    anima(guidaPomo, [{ transform: "translate(-50%,8px) scale(.6)", opacity: 0 }, { transform: "translate(-50%,0) scale(1)", opacity: 1 }], { molla: "elastica", riempi: "forwards" });
  }, sfida() { chk.hidden = true; slider.setAttribute("aria-disabled", "true"); }, via: () => oss?.disconnect() };
}

// ---------- trascina la curva (Brilliant): la linea si sposta col dito e scatta a molla dove la lasci ----------
function curva(p, h, d, ctx) {
  const c = d.curva || { pendenza: "scende", nome: "D" }, versi = d.opzioni;
  const oriz = versi.some(x => x === "sinistra" || x === "destra"), vert = versi.some(x => x === "su" || x === "giù");
  const linea = { scende: "M74 46 L262 160", sale: "M74 160 L262 46", piatta: "M52 104 L292 104" }[c.pendenza] || "M74 46 L262 160";
  const meta = c.pendenza === "piatta" ? { x: 172, y: 104 } : { x: 168, y: 103 };
  const fine = c.pendenza === "sale" ? { x: 268, y: 42 } : c.pendenza === "piatta" ? { x: 294, y: 96 } : { x: 268, y: 172 };
  const svg = s("svg", { viewBox: "0 0 320 210", class: "disegno", role: "img", "aria-label": `Grafico: la curva ${c.nome}` },
    s("defs", {}, s("clipPath", { id: "dentro-" + d.id }, s("rect", { x: 32, y: 6, width: 286, height: 176 }))),
    s("path", { class: "linea", d: "M32 10 V182 H310", fill: "none", "stroke-width": 2 }),
    c.asse_y && c.asse_y !== c.nome ? s("text", { class: "scritta piccola", x: 38, y: 20 }, c.asse_y) : null,
    c.nome.length > 3 ? s("text", { class: "scritta legenda", x: 312, y: 22, "text-anchor": "end" }, s("tspan", { class: "accento-testo" }, "— "), c.nome) : null, c.asse_x ? s("text", { class: "scritta piccola", x: 306, y: 200, "text-anchor": "end" }, c.asse_x) : null,
    s("g", { "clip-path": `url(#dentro-${d.id})` },
      s("path", { class: "tenue", d: linea, fill: "none", "stroke-width": 3, "stroke-dasharray": "6 7" }),
      s("g", { class: "fantasma", hidden: "" }, s("path", { d: linea, fill: "none" })),
      s("g", { class: "curva-viva" }, s("path", { class: "accento", d: linea, fill: "none", "stroke-width": 6, "stroke-linecap": "round" }), c.nome.length <= 3 ? s("text", { class: "scritta", x: fine.x + 8, y: fine.y + 6, "font-size": 15, "font-weight": 800 }, c.nome) : null,
        s("circle", { class: "alone-pomo", cx: meta.x, cy: meta.y, r: 22 }), s("circle", { class: "pomo-curva", cx: meta.x, cy: meta.y, r: 11 }))));
  const viva = svg.querySelector(".curva-viva"), fantasma = svg.querySelector(".fantasma");
  const scena = el("div", { class: "palco grande scena-curva", tabindex: "0", role: "group", "aria-label": `Curva ${c.nome}: trascinala, oppure usa le frecce o i bottoni qui sotto` }, svg,
    el("div", { class: "mano", "aria-hidden": "true" }, oriz ? "← trascina →" : "↑ trascina ↓"));
  const mano = scena.querySelector(".mano");
  const alt = el("div", { class: "doppio direzioni" }, ...versi.map((v, k) => el("button", { class: "alt", type: "button", "data-k": k }, v === "sinistra" || v === "su" ? `${freccia(v)} ${v === "su" ? "In su" : "A sinistra"}` : `${v === "giù" ? "In giù" : "A destra"} ${freccia(v)}`)));
  let fatto = false, x0 = null, y0 = null, dx = 0, dy = 0, k0 = 1;
  const OFF = 56, metti = (x, y, anim) => { viva.style.transition = anim ? "transform var(--molla-elastica-ms,600ms) var(--molla-elastica,var(--molla))" : "none"; viva.style.transform = `translate(${x}px,${y}px)`; };
  const vettore = v => ({ sinistra: [-OFF, 0], destra: [OFF, 0], su: [0, -OFF], "giù": [0, OFF] })[v];
  const decidi = k => { if (fatto) return; fatto = true; mano.remove(); const [x, y] = vettore(versi[k]); metti(x, y, true); S.aggancio(); vibra(10); ctx.rispondi(k, svg.querySelector(".pomo-curva")); };
  const scala = () => 320 / Math.max(1, svg.getBoundingClientRect().width);
  scena.addEventListener("pointerdown", e => { if (fatto || e.target.closest("button")) return; x0 = e.clientX; y0 = e.clientY; k0 = scala(); try { scena.setPointerCapture(e.pointerId); } catch {} mano.remove(); scena.classList.add("presa"); S.tocco(); });
  scena.addEventListener("pointermove", e => {
    if (x0 === null) return; const k = k0, elastico = t => Math.sign(t) * (Math.abs(t) < 70 ? Math.abs(t) : 70 + (Math.abs(t) - 70) * 0.25);
    dx = oriz ? elastico((e.clientX - x0) * k) : 0; dy = vert ? elastico((e.clientY - y0) * k) : 0; metti(dx, dy, false);
  });
  const lascia = () => {
    if (x0 === null) return; x0 = null; scena.classList.remove("presa");
    const verso = Math.abs(dx) >= Math.abs(dy) ? (dx > 22 ? "destra" : dx < -22 ? "sinistra" : null) : (dy > 22 ? "giù" : dy < -22 ? "su" : null);
    const k = versi.indexOf(verso);
    if (k >= 0) decidi(k); else { metti(0, 0, true); dx = dy = 0; }
  };
  scena.addEventListener("pointerup", lascia); scena.addEventListener("pointercancel", lascia);
  scena.addEventListener("keydown", e => { const v = { ArrowLeft: "sinistra", ArrowRight: "destra", ArrowUp: "su", ArrowDown: "giù" }[e.key]; const k = versi.indexOf(v); if (k >= 0) { e.preventDefault(); decidi(k); } });
  alt.querySelectorAll("button").forEach(b => b.addEventListener("click", () => decidi(Number(b.dataset.k))));
  p.append(scena, guida("Trascina la linea gialla dove va"), alt);
  return { esito(ok, k) {
    alt.querySelectorAll("button").forEach((b, j) => { b.classList.add(j === k ? (ok ? "ok" : "ko") : j === d.giusta ? "giusta" : "spento"); b.setAttribute("aria-disabled", "true"); });
    viva.classList.add(ok ? "ok" : "ko");
    if (!ok) { const [x, y] = vettore(versi[d.giusta]); fantasma.removeAttribute("hidden"); fantasma.style.transform = `translate(${x}px,${y}px)`; anima(fantasma, [{ opacity: 0 }, { opacity: 1 }], { ms: 400, easing: "ease-out" }); }
  }, sfida() { alt.querySelectorAll("button").forEach(b => b.setAttribute("aria-disabled", "true")); } };
}


// ---------- domanda aperta (3/12): scrivi come all'esame, poi tocchi i punti chiave che hai detto davvero ----------
function aperta(p, h, d, ctx) {
  h.textContent = d.testo;
  const area = el("textarea", { class: "aperta-scrivi", rows: 6, placeholder: "Scrivi la tua risposta, anche a punti. Puoi anche dirla a voce e poi premere qui sotto.", "aria-label": "La tua risposta" });
  const vedi = el("button", { class: "btn controlla aperta-vedi", type: "button" }, "Vedi i punti chiave"), piedeVedi = el("div", { class: "piede-domanda" }, vedi);
  const lista = el("div", { class: "aperta-punti", role: "group", "aria-label": "Punti chiave della risposta" });
  const fine = el("button", { class: "btn controlla", type: "button" }, "Ho detto 0 punti · Fatto"), piedeFine = el("div", { class: "piede-domanda", hidden: true }, fine);   // il «hidden» sul .btn non basta: il bottone ha il suo display
  const segnati = new Set(); let aperto = false, fatto = false;
  const conta = () => { fine.textContent = `Ho detto ${segnati.size} ${segnati.size === 1 ? "punto" : "punti"} su ${d.punti.length} · Fatto`; };
  const mostraPunti = () => {
    if (aperto) return; aperto = true; S.tocco();
    area.readOnly = true; area.classList.add("chiusa"); piedeVedi.hidden = true; piedeFine.hidden = false; conta();
    lista.append(el("p", { class: "aperta-titolo" }, "Tocca i punti che hai detto"));
    d.punti.forEach((t, k) => {
      const b = el("button", { class: "aperta-punto", type: "button", "aria-pressed": "false" }, el("span", { class: "spunta", "aria-hidden": "true" }), el("span", {}, t));
      b.addEventListener("click", () => { if (fatto) return; const on = !segnati.has(k); on ? segnati.add(k) : segnati.delete(k); b.classList.toggle("detto", on); b.setAttribute("aria-pressed", String(on)); on ? (S.aggancio(), vibra(6)) : S.tocco(); conta(); });
      lista.append(b);
    });
    anima(lista, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }]);
    lista.querySelector("button")?.focus({ preventScroll: true }); lista.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  vedi.addEventListener("click", mostraPunti);
  fine.addEventListener("click", () => { if (fatto || !aperto) return; fatto = true; ctx.rispondi([...segnati].sort((a, b) => a - b), fine); });
  p.append(area, piedeVedi, lista, piedeFine);
  if (!matchMedia("(pointer:coarse)").matches) setTimeout(() => area.focus({ preventScroll: true }), 450);   // sul telefono la tastiera non si apre da sola
  return { esito(ok) {
    [...lista.querySelectorAll(".aperta-punto")].forEach(b => { b.setAttribute("aria-disabled", "true"); if (!b.classList.contains("detto")) b.classList.add("mancato"); });
    piedeFine.hidden = true; lista.classList.add(ok ? "ok" : "ko");
  }, sfida() { piedeFine.hidden = true; } };
}

const TIPI_DISEGNO = { scelta, vf, completa, ordina, abbina, punto, cursore, curva, aperta };
export function disegnaDomanda(p, h, d, ctx) {
  const f = TIPI_DISEGNO[d.tipo] || scelta;
  // i disegni per scelta, vero/falso e completa: sopra le risposte, mai sopra la domanda
  if (d.disegno && ["scelta", "vf", "completa"].includes(d.tipo) && !ctx.senzaDisegno) { const pal = palco(d.disegno); if (pal) p.append(pal); }
  return f(p, h, d, ctx);
}
export { scuoti, centro };
