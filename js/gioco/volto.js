// L'esamone che vive (ricollaudo 9/11, blocco B1): la tessera del marchio con la «e» gialla, che ha due occhi nella fessura della «e».
// Respira, sbatte le palpebre, guarda dove rispondi, trema quando lo colpisci, ride quando sbagli, si arrabbia all'ultima vita, va KO.
// Tutto SVG e CSS coi token del marchio (classi in stile.css): niente file, niente mascotte infantile, la forma è quella dell'icona.
import { s } from "./scene.js";

const E = "M97.85,64.5 L98.7,61.35 L99.33,58.14 L99.76,54.9 L99.97,51.65 L99.97,48.38 L99.76,45.12 L99.34,41.88 L98.7,38.68 L97.86,35.53 L96.81,32.43 L95.57,29.41 L94.12,26.48 L92.49,23.65 L90.68,20.93 L88.7,18.34 L86.55,15.88 L84.25,13.57 L81.79,11.41 L79.21,9.42 L76.5,7.6 L73.67,5.96 L70.75,4.51 L67.73,3.25 L64.64,2.19 L61.49,1.34 L58.29,0.69 L55.05,0.26 L51.8,0.03 L48.53,0.02 L45.27,0.22 L42.03,0.64 L38.83,1.26 L35.67,2.1 L32.57,3.14 L29.55,4.37 L26.61,5.81 L23.78,7.43 L21.06,9.23 L18.46,11.21 L15.99,13.35 L13.67,15.65 L11.51,18.09 L9.51,20.67 L7.68,23.38 L6.03,26.2 L4.57,29.12 L3.3,32.13 L2.24,35.21 L1.37,38.36 L0.72,41.56 L0.27,44.8 L0.04,48.06 L0.02,51.32 L0.21,54.58 L0.62,57.82 L1.23,61.03 L2.06,64.19 L3.08,67.29 L4.31,70.31 L5.74,73.25 L7.35,76.09 L9.14,78.82 L11.11,81.43 L13.25,83.9 L15.54,86.23 L17.98,88.4 L20.55,90.41 L23.25,92.24 L26.07,93.9 L28.98,95.37 L31.99,96.64 L35.07,97.72 L38.22,98.59 L41.42,99.26 L44.65,99.71 L47.91,99.96 L51.17,99.99 L54.43,99.8 L57.67,99.41 L60.88,98.8 L64.05,97.99 L67.15,96.97 L70.18,95.75 L73.12,94.33 L75.97,92.73 L78.7,90.94 L81.31,88.98 L83.79,86.86 L86.12,84.57 L88.3,82.14 L69.15,66.07 L68,67.35 L66.76,68.55 L65.44,69.66 L64.05,70.68 L62.6,71.6 L61.08,72.41 L59.51,73.12 L57.89,73.72 L56.24,74.21 L54.56,74.58 L52.85,74.84 L51.14,74.97 L49.41,74.99 L47.69,74.89 L45.98,74.68 L44.29,74.34 L42.63,73.89 L41,73.33 L39.42,72.65 L37.88,71.87 L36.41,70.98 L34.99,70 L33.65,68.91 L32.39,67.74 L31.21,66.49 L30.12,65.15 L29.12,63.75 L28.22,62.28 L27.43,60.75 L26.74,59.17 L26.17,57.55 L25.7,55.89 L25.36,54.2 L25.12,52.49 L25.01,50.77 L25.02,49.05 L25.14,47.33 L25.39,45.62 L25.75,43.94 L26.22,42.28 L26.81,40.66 L27.51,39.09 L28.31,37.57 L29.22,36.1 L30.23,34.7 L31.33,33.38 L32.52,32.13 L33.79,30.97 L35.14,29.9 L36.56,28.92 L38.04,28.05 L39.58,27.27 L41.17,26.61 L42.8,26.06 L44.47,25.62 L46.16,25.3 L47.87,25.09 L49.59,25 L51.32,25.03 L53.03,25.18 L54.73,25.45 L56.41,25.84 L58.06,26.34 L59.67,26.95 L61.24,27.67 L62.75,28.5 L64.2,29.42 L65.58,30.45 L66.89,31.57 L68.12,32.78 L69.27,34.07 L70.32,35.43 L71.27,36.87 L72.13,38.36 L72.88,39.91 L73.52,41.51 L74.04,43.15 L74.46,44.83 L74.76,46.52 L74.94,48.24 L75,49.96 L74.94,51.68 L74.77,53.39 L74.48,55.09 L74.07,56.77 L73.54,58.41 L72.91,60.01 L72.16,61.56 L71.32,63.06 L70.37,64.5 Z";   // la «e» dell'icona (marchio/kit/sorgenti/icona.svg), in unità 0–100
const CREPE = ["M150 120 L240 300 L200 410", "M860 150 L760 330 L820 470", "M110 640 L300 590 L400 700", "M900 690 L720 650 L640 880"];

export function volto({ classe = "", etichetta = "" } = {}) {
  const occhio = (x) => s("g", { class: "occhio", transform: `translate(${x} 33.5)` },
    s("ellipse", { class: "sclera", rx: 5.4, ry: 5.8 }), s("circle", { class: "pupilla", r: 2.7, cy: 0.6 }),
    s("path", { class: "palpebra-rabbia", d: x < 50 ? "M-7 -7 L7 -1.5 L7 -8 L-7 -8 Z" : "M7 -7 L-7 -1.5 L-7 -8 L7 -8 Z" }),
    s("path", { class: "occhio-x", d: "M-4 -4 L4 4 M4 -4 L-4 4" }), s("path", { class: "occhio-ride", d: "M-4.5 2 Q0 -4 4.5 2" }));
  const svg = s("svg", { class: "volto " + classe, viewBox: "0 0 1024 1024", role: etichetta ? "img" : null, "aria-label": etichetta || null, "aria-hidden": etichetta ? null : "true" },
    s("rect", { class: "volto-tessera", width: 1024, height: 1024, rx: 230 }),
    s("g", { class: "volto-corpo" },
      s("g", { transform: "translate(232 238) scale(5.6)" },
        s("path", { class: "volto-e", d: E }), s("rect", { class: "volto-e", x: 24, y: 41.5, width: 73.85, height: 23 }),
        s("g", { class: "occhi" }, occhio(42), occhio(59)),
        // la bocca sulla barra della «e»: cambia con l'espressione (si legge anche a 64 px)
        s("g", { class: "bocca" },
          s("path", { class: "b-neutra", d: "M43 53 L61 53" }), s("ellipse", { class: "b-o", cx: 52, cy: 53, rx: 4.2, ry: 5.2 }),
          s("path", { class: "b-ride", d: "M39 49.5 Q52 63 65 49.5 Z" }), s("path", { class: "b-furia", d: "M39 55.5 L43.5 50.5 L48 55.5 L52.5 50.5 L57 55.5 L61.5 50.5 L66 55.5" }),
          s("path", { class: "b-ko", d: "M40 54 Q44 50 48 54 T56 54 T64 54" }), s("path", { class: "b-paura", d: "M42 56 Q52 47 62 56" })))),
    s("g", { class: "crepe" }, ...CREPE.map(d => s("path", { d, pathLength: 1 }))));   // N9: lunghezza 1 per tutte, nessun puntino che spunta
  const pupille = [...svg.querySelectorAll(".pupilla")];
  let tempo = 0;
  // guarda verso un punto dello schermo (le pupille si spostano al massimo di 2 unità)
  svg.guarda = (x, y) => {
    const r = svg.getBoundingClientRect(); if (!r.width) return;
    const dx = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / 260)), dy = Math.max(-1, Math.min(1, (y - (r.top + r.height / 2)) / 260));
    pupille.forEach(p => p.setAttribute("transform", `translate(${(dx * 2).toFixed(2)} ${(dy * 2).toFixed(2)})`));
  };
  // un'espressione per un attimo (colpito, ride) o fissa (furia, ko)
  svg.fa = (stato, ms = 0) => {
    if (!ms) { svg.classList.add(stato); return; }
    clearTimeout(tempo); svg.classList.remove("colpito", "ride", "paura", "gonfio", "noia"); void svg.getBBox?.(); svg.classList.add(stato);
    tempo = setTimeout(() => svg.classList.remove(stato), ms);
  };
  svg.crepa = n => [...svg.querySelectorAll(".crepe path")].forEach((p, k) => p.classList.toggle("vista", k < n));
  return svg;
}
