// La battaglia col boss (marchio: «L'esamone è il boss finale»). Il boss è il segno del marchio, non una mascotte:
// la tessera nera con la «e» gialla (l'icona) e la sua barra della vita a 5 tacche. Ogni giusta è un colpo che vola e lo ferisce,
// ogni sbagliata il boss attacca e ti rompe uno scudo. Livello nuovo, ultima vita, entrata e KO sono momenti a tutto schermo.
import { el, annuncia } from "../ui.js";
import { S, vibra } from "./suoni.js";
import { anima, MENO } from "./molle.js";
import { s } from "./scene.js";
import { volto } from "./volto.js";
import { conta, esamoneDi } from "../parole.js";

// la faccia è l'esamone vivo (volto.js): la tessera del marchio con gli occhi nella «e»
const faccia = (classe = "") => { const v = volto(); const f = el("div", { class: "boss-faccia " + classe, "aria-hidden": "true" }, v); f.volto = v;
  if (/furia/.test(classe)) v.fa("furia"); if (/rotta/.test(classe)) { v.fa("ko"); v.crepa(4); } return f; };
const scudoSvg = () => s("svg", { viewBox: "0 0 24 28", class: "scudo" }, s("path", { d: "M12 1.5 L22 5 V13 C22 20 17.5 24.5 12 26.5 C6.5 24.5 2 20 2 13 V5 Z" }), s("path", { class: "riflesso", d: "M7 8 V13 C7 16.5 9 19 12 20.5", fill: "none" }));

export function creaBoss({ nome = "", scudiMax = 3 } = {}) {
  const tacche = Array.from({ length: 5 }, () => el("i", {}, el("b")));
  const barra = el("div", { class: "barra-vita", role: "img", "aria-label": "L'esamone ha 5 vite su 5" }, ...tacche);
  const viso = faccia();
  const arena = el("div", { class: "arena" }, viso, el("div", { class: "boss-vita" }, el("span", { class: "boss-nome" }, nome || "L'esamone"), barra));
  const scudi = Array.from({ length: scudiMax }, () => el("span", { class: "scudo-box" }, scudoSvg()));
  const scudiEl = el("div", { class: "scudi", role: "img", "aria-label": `${scudiMax} scudi su ${scudiMax}` }, ...scudi);
  let vita = 1, interi = scudiMax, crepe = 0;

  const vive = () => Math.ceil(vita * 5 - 1e-9);
  function mostraVita(anim = true) {
    tacche.forEach((t, i) => {
      const f = Math.max(0, Math.min(1, vita * 5 - i));
      t.firstChild.style.transform = `scaleX(${f})`; t.firstChild.classList.toggle("anim", anim);
      t.classList.toggle("persa", f <= 0.001); t.classList.toggle("ultima", vive() === 1 && i === 0);
    });
    barra.setAttribute("aria-label", vita <= 0 ? "L'esamone è battuto" : `L'esamone ha ${vive()} ${vive() === 1 ? "vita" : "vite"} su 5`);
    const nuove = 5 - vive();
    if (crepe < Math.min(4, nuove)) { crepe = Math.min(4, nuove); viso.volto.crepa(crepe); }
    viso.classList.toggle("furia", vive() === 1 && vita > 0); viso.volto.classList.toggle("furia", vive() === 1 && vita > 0);
    if (vita <= 0) viso.volto.fa("ko");
  }
  // la tacca che sta per perdere vita (quella più a destra con qualcosa dentro)
  const bersaglio = () => tacche[Math.max(0, Math.min(4, vive() - 1))];

  return {
    arena, scudiEl, viso,
    get vita() { return vita; }, get scudi() { return interi; },
    // un colpo: il proiettile vola dall'origine al boss, poi la tacca si svuota a molla
    async colpisci(nuovaVita, origine, fx) {
      const t = bersaglio(), a = origine?.getBoundingClientRect?.(), b = t.getBoundingClientRect();
      if (a && !MENO()) {
        const pr = el("span", { class: "proiettile", "aria-hidden": "true" }); document.body.append(pr);
        const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2, cx = (x0 + x1) / 2 + (x0 < x1 ? -60 : 60), cy = Math.min(y0, y1) - 40;
        const punti = Array.from({ length: 13 }, (_, k) => { const u = k / 12, x = (1 - u) ** 2 * x0 + 2 * (1 - u) * u * cx + u * u * x1, y = (1 - u) ** 2 * y0 + 2 * (1 - u) * u * cy + u * u * y1; return { transform: `translate(${x - 9}px,${y - 9}px) scale(${1 - u * 0.45})` }; });
        await pr.animate(punti, { duration: 380, easing: "cubic-bezier(.5,0,.75,0)" }).finished.catch(() => {});
        pr.remove();
      }
      vita = Math.max(0, nuovaVita); mostraVita(); S.colpo(); vibra(18);
      anima(viso, [{ transform: "none" }, { transform: "translate(5px,-3px) rotate(7deg) scale(.92)" }, { transform: "translate(-4px,2px) rotate(-5deg)" }, { transform: "none" }], { ms: 420, easing: "ease-out" });
      viso.classList.remove("lampo"); void viso.offsetWidth; viso.classList.add("lampo");
      if (a) viso.volto.guarda(a.left + a.width / 2, a.top + a.height / 2); viso.volto.fa("colpito", 520);   // trema e strizza gli occhi
      t.classList.remove("colpita"); void t.offsetWidth; t.classList.add("colpita");
      fx?.(b.left + b.width / 2, b.top + b.height / 2);
    },
    // sbagliata: il boss attacca, uno scudo si rompe (se ne restano)
    attacca(tela) {
      viso.volto.fa("ride", 900); viso.volto.guarda(innerWidth / 2, innerHeight);   // ride di te (mai dello studente: del colpo mancato)
      anima(viso, [{ transform: "none" }, { transform: "translateY(10px) scale(1.18)" }, { transform: "none" }], { molla: "elastica" });
      if (tela && !MENO()) anima(tela, [{ transform: "none" }, { transform: "translate(-6px,2px)" }, { transform: "translate(5px,-2px)" }, { transform: "translate(-3px,0)" }, { transform: "none" }], { ms: 360, easing: "ease-out" });
      if (interi > 0) {
        const sc = scudi[--interi]; sc.classList.add("rotto"); S.scudo(); vibra([30, 40, 30]);
        anima(sc, [{ transform: "none" }, { transform: "translateY(-5px) rotate(-14deg) scale(1.3)" }, { transform: "translateX(3px) rotate(8deg)" }, { transform: "none" }], { ms: 520, easing: "ease-out" });
      } else { S.ride(); vibra([20, 30, 20, 30, 20]); }
      scudiEl.setAttribute("aria-label", `${conta(interi, "scudo")} su ${scudi.length}`);
      return interi;
    },
    ripara() {
      if (interi >= scudi.length) return false;
      const sc = scudi[interi++]; sc.getAnimations?.().forEach(a => a.cancel()); sc.classList.remove("rotto"); S.scudoTorna();
      anima(sc, [{ transform: "scale(.2)", opacity: 0 }, { transform: "none", opacity: 1 }], { molla: "elastica" });
      scudiEl.setAttribute("aria-label", `${interi} ${interi === 1 ? "scudo" : "scudi"} su ${scudi.length}`); return true;
    },
    imposta(v) { vita = v; mostraVita(false); },
    mostraVita
  };
}

// ---------- i momenti a tutto schermo (tocca per andare avanti; con «meno movimento» una scheda calma) ----------
function momento(tela, classe, contenuto, ms) {
  return new Promise(fatto => {
    const velo = el("div", { class: "momento " + classe, role: "dialog", "aria-modal": "true", tabindex: "-1" }, ...contenuto, el("span", { class: "tocca-avanti" }, "Tocca per continuare"));
    tela.append(velo); velo.focus({ preventScroll: true });
    let via = false; const chiudi = () => { if (via) return; via = true; velo.classList.add("esce"); setTimeout(() => { velo.remove(); fatto(); }, MENO() ? 0 : 260); };
    velo.addEventListener("click", chiudi); velo.addEventListener("keydown", e => { if (["Enter", " ", "Escape"].includes(e.key)) { e.preventDefault(); chiudi(); } });
    setTimeout(chiudi, MENO() ? Math.max(ms, 2200) : ms);
  });
}
const barraGrande = (vive, totale = 5) => el("div", { class: "barra-vita grande", "aria-hidden": "true" }, ...Array.from({ length: totale }, (_, i) => el("i", { class: i < vive ? "" : "persa" }, el("b"))));

export async function entrata(tela, { materia, domande, rapida = false }) {
  const f = faccia("enorme"), barra = barraGrande(0);
  const p = momento(tela, "entrata", [el("span", { class: "occhiello" }, "Il boss di questo quiz"), f, el("h2", {}, esamoneDi(materia)), barra,
    el("p", {}, `${conta(domande, "domanda")} · 5 vite · 3 scudi`), el("p", { class: "slogan" }, el("span", { class: "ev" }, "Batti l'esamone."))], rapida ? 1300 : 2600);
  annuncia(`Il boss: ${esamoneDi(materia)}. ${conta(domande, "domanda")}, 5 vite. Batti l'esamone.`);
  if (!MENO()) {
    S.entrata();
    anima(f, [{ transform: "translateY(-120px) scale(.4) rotate(-14deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { molla: "elastica", ritardo: 80, riempi: "backwards" });
    // si guarda intorno, poi fissa te
    [[-400, 0, 700], [innerWidth + 400, 0, 1150], [innerWidth / 2, innerHeight, 1600]].forEach(([x, y, t]) => setTimeout(() => f.volto.guarda(x, y), t));
    setTimeout(() => f.volto.fa("ride", 700), 1900);
    [...barra.children].forEach((t, k) => setTimeout(() => { t.classList.add("piena"); S.tacca(k); }, (rapida ? 250 : 650) + k * (rapida ? 70 : 140)));
  } else [...barra.children].forEach(t => t.classList.add("piena"));
  return p;
}
export function livelloNuovo(tela, { nome, idx, totale, vive }) {
  S.livello(idx); vibra([20, 40, 20, 40, 60]);
  annuncia(`Livello nuovo: ${nome}. ${idx + 1} di ${totale}.`);
  const titolo = el("h2", { class: "nome-livello" }, el("span", { class: "ev" }, nome));
  const frasi = [["L'esamone comincia a sudare.", "Primo colpo serio."], ["Adesso ti prende sul serio.", "L'esamone ha smesso di ridere."], ["L'esamone cerca una via d'uscita.", "Si vede la fine."]][Math.min(2, Math.max(0, idx - 1))];
  const f = faccia("media"); f.volto.fa(idx >= 3 ? "paura" : "colpito", 1200);
  const p = momento(tela, "livello", [el("div", { class: "raggi", "aria-hidden": "true" }), f, el("span", { class: "occhiello" }, `Livello ${idx + 1} di ${totale}`), titolo, barraGrande(vive), el("p", {}, `${frasi[Math.floor(Math.random() * frasi.length)]} ${vive === 1 ? "Gli resta una vita sola." : `Gli restano ${conta(vive, "vita")}.`}`)], 1800);
  anima(titolo, [{ transform: "scale(.6) translateY(20px)", opacity: 0 }, { transform: "none", opacity: 1 }], { molla: "elastica", riempi: "backwards" });
  return p;
}
export function ultimaVita(tela) {
  S.ultima(); vibra([60, 40, 60]);
  annuncia("L'esamone è all'ultima vita.");
  return momento(tela, "ultima", [faccia("enorme furia"), el("h2", {}, "Ultima vita."), el("p", {}, "L'esamone è all'angolo. Adesso le domande più dure.")], 1600);
}
export function ko(tela, { nome, materia }) {
  S.ko(); vibra([30, 50, 30, 50, 120]);
  annuncia(`${nome}. ${esamoneDi(materia)} è battuto.`);
  const f = faccia("enorme rotta");
  const p = momento(tela, "ko", [el("div", { class: "raggi", "aria-hidden": "true" }), f, el("span", { class: "occhiello" }, "Battuto"), el("h2", { class: "nome-livello" }, el("span", { class: "ev" }, nome)), el("p", {}, `${esamoneDi(materia)} è battuto.`)], 2200);
  if (!MENO()) [...f.querySelectorAll(".crepe path")].forEach(c => c.classList.add("vista"));
  return p;
}

// la «bolla»: l'esamone grande per un attimo, con la sua faccia (non blocca il gioco). Le frasi prendono in giro lui, mai te.
export function bolla(tela, stato, testo = "", ms = 1100) {
  if (MENO()) { if (testo) annuncia(testo); return; }
  tela.querySelector(".bolla-boss")?.remove();
  const f = faccia(), b = el("div", { class: "bolla-boss" + (testo ? "" : " senza-testo"), "aria-hidden": "true" }, f, testo ? el("b", {}, testo) : null);
  tela.append(b); f.volto.fa(stato, ms);
  anima(b, [{ transform: "translateX(-50%) translateY(-30px) scale(.5)", opacity: 0 }, { transform: "translateX(-50%)", opacity: 1 }], { molla: "elastica", riempi: "backwards" });
  setTimeout(() => { anima(b, [{ opacity: 1, transform: "translateX(-50%)" }, { opacity: 0, transform: "translateX(-50%) translateY(-20px) scale(.8)" }], { ms: 220, easing: "ease-in", riempi: "forwards" }); setTimeout(() => b.remove(), 240); }, ms);
}
// ×10 di fila: un momento tutto giallo, il più grande dopo il KO
export function leggenda(tela, k) {
  S.leggenda(); vibra([20, 30, 20, 30, 20, 30, 80]); annuncia(`${k} di fila. Leggendario.`);
  const f = faccia("enorme"); f.volto.fa("paura");
  return momento(tela, "leggenda", [el("div", { class: "raggi", "aria-hidden": "true" }), f, el("span", { class: "occhiello" }, `${k} di fila`), el("h2", { class: "nome-livello" }, "Leggendario."), el("p", {}, "L'esamone non sa più dove guardare.")], 1500);
}
