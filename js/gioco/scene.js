// Le scene disegnate dal codice (SVG) sul palco nero del marchio: solo classi di ruolo (linea, accento, secondo, tenue, riempi,
// scritta), il colore lo mettono i token in stile.css. Anche i disegni vecchi con colori scritti a mano si «marchiano» qui.
import { el } from "../ui.js";
const NS = "http://www.w3.org/2000/svg";
export function s(tag, attrs = {}, ...figli) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) e.setAttribute(k, v);
  for (const f of figli.flat()) if (f != null) e.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return e;
}
const RUOLI = ["linea", "accento", "secondo", "tenue", "riempi", "scritta"];
// colori scritti a mano (disegni vecchi o del regista) → ruoli del marchio: niente blu, niente rosso
export function marchia(svg) {
  let accento = null;
  const ruolo = (v, riempi) => {
    const m = /^#([0-9a-f]{6})$/i.exec(String(v).trim()); if (!m) return null;
    const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
    if (sat < 0.25) return riempi ? "tenue" : "linea";
    if (riempi) return "riempi";
    if (!accento || accento === m[1].toLowerCase()) { accento = m[1].toLowerCase(); return "accento"; }
    return "secondo";
  };
  for (const e of svg.querySelectorAll("*")) {
    const cl = e.getAttribute("class") || "";
    if (e.tagName.toLowerCase() === "text" || e.tagName.toLowerCase() === "tspan") { e.removeAttribute("fill"); if (!/scritta/.test(cl)) e.setAttribute("class", (cl + " scritta").trim()); continue; }
    if (RUOLI.some(x => cl.split(/\s+/).includes(x))) { e.removeAttribute("stroke"); if (!/riempi/.test(cl) && e.getAttribute("fill") !== "none") e.removeAttribute("fill"); continue; }
    const st = e.getAttribute("stroke"), fi = e.getAttribute("fill");
    const r1 = st && st !== "none" ? ruolo(st, false) : null, r2 = fi && fi !== "none" && !/^url/.test(fi) ? ruolo(fi, true) : null;
    if (r1) { e.removeAttribute("stroke"); e.setAttribute("class", (cl + " " + r1).trim()); }
    else if (r2) { e.removeAttribute("fill"); e.setAttribute("class", (cl + " " + r2).trim()); }
  }
  return svg;
}
// il palco: il disegno del regista (già pulito dal server) dentro una scheda nera
export function palco(disegno, { classe = "" } = {}) {
  const p = el("div", { class: "palco " + classe, "aria-hidden": "true" });
  if (disegno) {
    p.innerHTML = disegno;   // S01: SVG già pulito dal server (src/svg.js), l'unico HTML che entra
    const svg = p.firstElementChild;
    if (svg?.tagName.toLowerCase() !== "svg") { p.replaceChildren(); return null; }
    svg.classList.add("disegno"); marchia(svg);
  }
  return p;
}
// coordinate del tocco → coordinate del disegno (viewBox)
export function inSvg(svg, x, y) {
  const m = svg.getScreenCTM?.(); if (!m) return { x: 0, y: 0 };
  const p = new DOMPoint(x, y).matrixTransform(m.inverse()); return { x: p.x, y: p.y };
}
export const freccia = verso => ({ sinistra: "←", destra: "→", su: "↑", "giù": "↓" })[verso] || "";
// il segno di spunta / croce disegnato (non un carattere): stessa forma ovunque
export const segno = (ok, x, y, r = 12) => s("g", { class: "segno-svg " + (ok ? "ok" : "ko"), transform: `translate(${x} ${y})` },
  s("circle", { r }), s("path", { d: ok ? `M${-r * .45} 0 L${-r * .1} ${r * .38} L${r * .5} ${-r * .38}` : `M${-r * .38} ${-r * .38} L${r * .38} ${r * .38} M${r * .38} ${-r * .38} L${-r * .38} ${r * .38}`, fill: "none" }));
