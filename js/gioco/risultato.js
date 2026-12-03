// R22 · Il risultato come Spotify Wrapped: storie a tutto schermo che scorrono da sole (tocca o frecce per andare avanti).
// 1 il voto in trentesimi (numeri vivi) · 2 cosa sai · 3 cosa ti manca · 4 la card da condividere (immagine fatta nel telefono).
import { el, annuncia } from "../ui.js";
import { MENO, anima } from "./molle.js";
import { S } from "./suoni.js";
import { conta, esamoneDi } from "../parole.js";

export const votoDi = pct => pct >= 95 ? { testo: "30 e lode", numero: 30, lode: true } : { testo: `${Math.round((pct * 30) / 100)}/30`, numero: Math.round((pct * 30) / 100), lode: false };
const contaSu = (nodo, fino, ms = 1100) => {
  if (MENO()) { nodo.textContent = fino; return; }
  const t0 = performance.now(), passo = t => { const u = Math.min(1, (t - t0) / ms), e = 1 - (1 - u) ** 3; nodo.textContent = Math.round(fino * e); if (u < 1) requestAnimationFrame(passo); else S.tocco(); };
  requestAnimationFrame(passo);
};
const barra = (vive, classe = "") => el("div", { class: "barra-vita sul-nero " + classe, role: "img", "aria-label": vive ? `All'esamone restano ${vive} ${vive === 1 ? "vita" : "vite"} su 5` : "L'esamone è battuto" }, ...Array.from({ length: 5 }, (_, i) => el("i", { class: i < vive ? "" : "persa" }, el("b"))));

// la card 1080×1350, disegnata sul canvas coi colori dei token (niente colori scritti a mano)
export async function card({ voto, livello, materia, vive, giuste, totale }) {
  const st = getComputedStyle(document.documentElement), col = n => st.getPropertyValue(n).trim();
  const [nero, giallo, bianco, grigio] = ["--e-inchiostro", "--e-giallo", "--e-bianco", "--e-grigio-notte"].map(col);
  try { await Promise.all(["800", "600"].map(p => document.fonts?.load(`${p} 60px Archivo`))); } catch {}
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const x = c.getContext("2d");
  x.fillStyle = nero; x.fillRect(0, 0, 1080, 1350);
  const logo = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "./marchio/logo-negativo.svg"; });
  if (logo) x.drawImage(logo, 90, 96, 360, 360 * (logo.height / logo.width || 0.23));
  x.fillStyle = giallo; x.font = "600 40px Archivo, sans-serif"; x.fillText((materia || "Il mio esame").toUpperCase().slice(0, 34), 90, 340);
  x.fillStyle = bianco; x.font = "800 230px Archivo, sans-serif";
  const v = voto.lode ? "30" : String(voto.numero); x.fillText(v, 80, 640);
  const w = x.measureText(v).width; x.font = "800 110px Archivo, sans-serif"; x.fillStyle = grigio; x.fillText(voto.lode ? "e lode" : "/30", 100 + w, 640);
  // il livello con la parola evidenziata in giallo (una sola, regola del marchio)
  x.font = "800 84px Archivo, sans-serif"; const lw = x.measureText(livello).width;
  x.fillStyle = giallo; x.fillRect(80, 700, lw + 36, 104); x.fillStyle = nero; x.fillText(livello, 98, 782);
  // la barra della vita dell'esamone
  for (let i = 0; i < 5; i++) { const bx = 90 + i * 132; x.strokeStyle = giallo; x.lineWidth = 8; x.beginPath(); x.roundRect?.(bx, 880, 112, 46, 12) ?? x.rect(bx, 880, 112, 46); x.stroke(); if (i < vive) { x.fillStyle = giallo; x.fill(); } }
  x.fillStyle = bianco; x.font = "600 46px Archivo, sans-serif"; x.fillText(vive ? `All'esamone ${vive === 1 ? "resta" : "restano"} ${conta(vive, "vita")}.` : "L'esamone è battuto.", 90, 1010);
  x.fillStyle = grigio; x.font = "400 40px Archivo, sans-serif"; x.fillText(`${conta(giuste, "giusta")} su ${totale}`, 90, 1070);
  x.fillStyle = giallo; x.font = "800 72px Archivo, sans-serif"; x.fillText("Mi batti?", 90, 1230);
  x.fillStyle = bianco; x.font = "400 38px Archivo, sans-serif"; x.fillText("Sfidami su Esamone.", 90, 1290);
  return new Promise(ok => c.toBlob(b => ok({ blob: b, url: b ? URL.createObjectURL(b) : c.toDataURL("image/png") }), "image/png"));
}

export function risultato(radice, r, { titolo, materia, maxCombo = 0, onRipassa, onSfida, onRifai, onEsci }) {
  const battuto = r.livello.idx === r.livelli.length - 1, vive = battuto ? 0 : Math.max(1, Math.ceil(Math.max(0, 1 - r.pct / 95) * 5 - 1e-9));   // stessa formula del gioco
  // N8: «Tutto» e «Sei pronto» solo con zero sbagliate; un argomento «lo sai» solo al 100%, gli altri sono da ripassare
  const voto = votoDi(r.pct), sai = r.argomenti.filter(a => a.pct === 100).sort((a, b) => b.totale - a.totale), manca = r.argomenti.filter(a => a.pct < 100);
  const per18 = !voto.lode && voto.numero < 18 ? Math.max(1, Math.ceil((0.6 * r.totale) - r.giuste)) : 0;
  const numero = el("span", { class: "voto-numero" }, "0");
  const storie = [
    el("section", { class: "storia storia-voto" }, el("small", {}, materia || titolo || "Il tuo esame"),
      el("div", { class: "voto", "aria-label": `Voto: ${voto.testo}` }, numero, el("span", { class: "voto-su" }, voto.lode ? "e lode" : "/30")),
      el("div", { class: "grande livello-nome" }, el("span", { class: "ev" }, voto.lode ? "Esamone battuto" : r.livello.nome)), barra(vive, "media"),
      el("p", {}, battuto ? `${esamoneDi(materia)} è battuto.` : per18 ? `${conta(r.giuste, "giusta")} su ${r.totale}. Per il 18 ti mancano ${conta(per18, "giusta")}.` : `${conta(r.giuste, "giusta")} su ${r.totale}. All'esamone ${vive === 1 ? "resta" : "restano"} ${conta(vive, "vita")}.`)),
    el("section", { class: "storia" }, el("small", {}, "Cosa sai"),
      el("div", { class: "grande", style: "font-size:44px" }, sai.length ? (sai.length === r.argomenti.length ? "Tutto." : `${conta(sai.length, "argomento")} su ${r.argomenti.length}`) : "Si parte da qui."),
      el("ul", { class: "elenco-sai" }, ...(sai.length ? sai : []).map(a => el("li", {}, el("span", { class: "spunta-sai", "aria-hidden": "true" }, "✓"), el("span", {}, a.nome), el("b", {}, `${a.pct}%`)))),
      sai.length ? null : el("p", {}, "Nessun argomento senza errori, per ora. Il ripasso serve proprio a questo."),
      maxCombo >= 3 ? el("p", {}, `Serie migliore: ${maxCombo} di fila.`) : null),
    // «quasi» (dal 60%) e «da rifare» (sotto il 60%) non sono la stessa cosa: si dice quale dei due
    el("section", { class: "storia" }, el("small", {}, !manca.length ? "Niente da ripassare" : manca[0].pct >= 60 ? "Ci sei quasi" : "Da rifare"),
      el("div", { class: "grande", style: "font-size:40px" }, manca.length ? manca[0].nome : "Sei pronto."),
      manca.length ? el("p", {}, manca[0].pct >= 60 ? `Al ${manca[0].pct}%: un ripasso veloce e ci sei.` : `Al ${manca[0].pct}%: qui conviene rifare le domande con calma.`) : null,
      el("div", { style: "margin-top:18px" }, ...r.argomenti.map(a => [el("div", { class: "riga-arg" }, el("span", {}, a.nome), el("span", {}, a.pct === 100 ? "100%" : `${a.pct}% · ${a.pct >= 60 ? "quasi" : "da rifare"}`)), el("div", { class: "barretta" }, el("i", { class: a.pct < 60 ? "debole" : "", "data-w": a.pct }))]).flat()),
      r.sbagliate.length ? el("p", {}, `${r.sbagliate.length} ${r.sbagliate.length === 1 ? "domanda torna" : "domande tornano"} nel ripasso di domani.`) : null),
    el("section", { class: "storia" }, el("small", {}, "La tua card"),
      el("div", { class: "card-anteprima" }, el("img", { alt: `La tua card: ${voto.testo}, ${r.livello.nome}`, width: 1080, height: 1350 })),
      el("div", { class: "azioni" },
        onSfida ? el("button", { class: "btn", type: "button", "data-azione": "sfida" }, "Sfida un amico") : null,
        r.sbagliate.length ? el("button", { class: onSfida ? "btn chiaro" : "btn", type: "button", "data-azione": "ripassa" }, r.sbagliate.length === 1 ? "Ripassa la sbagliata" : `Ripassa le ${conta(r.sbagliate.length, "sbagliata")}`) : null,
        el("div", { class: "riga2" }, el("button", { class: "btn chiaro", type: "button", "data-azione": "salva" }, "Salva l'immagine"), el("button", { class: "btn chiaro", type: "button", "data-azione": "rifai" }, "Rifai il quiz")),
        el("button", { class: "btn chiaro", type: "button", "data-azione": "esci" }, "Torna ai miei quiz")))
  ];
  const trattini = el("div", { class: "trattini", "aria-hidden": "true" }, ...storie.map(() => el("i", {}, el("b"))));
  const chiudiBtn = el("button", { class: "tondo chiudi-storie", type: "button", "aria-label": "Chiudi il risultato", "data-azione": "esci" }, "✕");
  const st = el("div", { class: "storie", tabindex: "-1", role: "dialog", "aria-label": "Il tuo risultato. Tocca o usa le frecce per andare avanti." }, el("div", { class: "storie-dentro" }, trattini, chiudiBtn, ...storie));
  radice.replaceChildren(st);
  // la card si prepara subito (serve per condividere)
  let immagine = null;
  const pronta = card({ voto, livello: voto.lode ? "Esamone battuto" : r.livello.nome, materia: materia || titolo, vive, giuste: r.giuste, totale: r.totale }).then(c => { immagine = c; const img = st.querySelector(".card-anteprima img"); img.src = c.url; return c; }).catch(() => null);
  let k = 0, t;
  const vai = m => {
    clearTimeout(t); const prima = k; k = Math.max(0, Math.min(storie.length - 1, m));
    storie.forEach((s, j) => { s.classList.toggle("qui", j === k); s.setAttribute("aria-hidden", String(j !== k)); s.inert = j !== k; });
    [...trattini.children].forEach((b, j) => { const x = b.firstChild; x.style.transition = "none"; x.style.transform = `scaleX(${j < k ? 1 : 0})`; if (j === k) { void x.offsetWidth; x.style.transition = MENO() ? "none" : "transform 5s linear"; x.style.transform = "scaleX(1)"; } });
    storie[k].querySelectorAll(".barretta i").forEach(x => setTimeout(() => (x.style.transform = `scaleX(${x.dataset.w / 100})`), 60));
    storie[k].querySelectorAll(".elenco-sai li").forEach((li, j) => anima(li, [{ transform: "translateY(14px)", opacity: 0 }, { transform: "none", opacity: 1 }], { molla: "viva", ritardo: 120 + j * 90, riempi: "backwards" }));
    if (k === 0 && (prima !== 0 || !numero.dataset.fatto)) { numero.dataset.fatto = "1"; contaSu(numero, voto.numero); }
    if (k !== prima || m === 0) annuncia(storie[k].innerText.replace(/\s+/g, " ").slice(0, 200));
    if (k < storie.length - 1 && !MENO()) t = setTimeout(() => vai(k + 1), 5000);
    else if (k === storie.length - 1) storie[k].querySelector(".azioni .btn")?.focus({ preventScroll: true });
  };
  const salva = async () => { const c = immagine || (await pronta); if (!c) return; const a = el("a", { href: c.url, download: "esamone-voto.png" }); document.body.append(a); a.click(); a.remove(); };
  const azioni = { ripassa: onRipassa, sfida: b => onSfida?.(b, { immagine: immagine?.blob }), rifai: onRifai, esci: onEsci, salva };
  st.addEventListener("click", e => { const b = e.target.closest("[data-azione]"); if (b) { clearTimeout(t); return azioni[b.dataset.azione]?.(b); } if (e.target.closest(".storia-voto .voto") || !e.target.closest(".storie-dentro")) return; e.detail && e.clientX < innerWidth * 0.28 ? vai(k - 1) : vai(k + 1); });
  st.addEventListener("keydown", e => { if (e.target.closest("[data-azione]")) return; if (["ArrowRight", " ", "Enter"].includes(e.key)) { e.preventDefault(); vai(k + 1); } else if (e.key === "ArrowLeft") { e.preventDefault(); vai(k - 1); } else if (e.key === "Escape") onEsci?.(); });
  st.focus({ preventScroll: true }); vai(0);
  return { vai, chiudi: () => clearTimeout(t) };
}
