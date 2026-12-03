// Molle vere (DESIGN.md, punto 2): si simula una molla e la si scrive come curva CSS linear(), così l'animazione
// gira sul compositore (60 fps) e si può interrompere. Se il browser non conosce linear() resta la curva del marchio.
export const MENO = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const cache = new Map();
// rigidezza, smorzamento, massa → { curva, ms }
export function molla(rigida = 260, smorza = 20, massa = 1) {
  const k = `${rigida}/${smorza}/${massa}`;
  if (cache.has(k)) return cache.get(k);
  let x = 0, v = 0; const dt = 1 / 240, punti = [0]; let t = 0, fermo = 0;
  while (t < 3) {
    const a = (-rigida * (x - 1) - smorza * v) / massa; v += a * dt; x += v * dt; t += dt;
    if (Math.round(t * 240) % 8 === 0) punti.push(x);
    if (Math.abs(x - 1) < 0.001 && Math.abs(v) < 0.01) { if (++fermo > 12) break; } else fermo = 0;
  }
  punti.push(1);
  const r = { curva: `linear(${punti.map(p => +p.toFixed(4)).join(",")})`, ms: Math.round(t * 1000) };
  cache.set(k, r); return r;
}
const SI = typeof CSS !== "undefined" && CSS.supports?.("transition-timing-function", "linear(0, 1)");
export const MOLLE = { viva: molla(320, 18), morbida: molla(170, 19), secca: molla(520, 30), elastica: molla(260, 11) };
// le molle diventano variabili CSS (--molla-viva…) usate dallo stile; senza linear() si usa --molla del marchio
export function preparaMolle() {
  if (!SI) return;
  const r = document.documentElement.style;
  for (const [n, m] of Object.entries(MOLLE)) { r.setProperty(`--molla-${n}`, m.curva); r.setProperty(`--molla-${n}-ms`, m.ms + "ms"); }
}
// anima(el, fotogrammi, { molla: "viva", ms }) → Animation (o niente con «meno movimento»)
export function anima(el, fotogrammi, { molla: nome = "viva", ms, ritardo = 0, riempi = "none", easing } = {}) {
  if (!el?.animate) return null;
  if (MENO()) { const ultimo = Array.isArray(fotogrammi) ? fotogrammi.at(-1) : null; if (ultimo && riempi !== "none") Object.assign(el.style, ultimo); return null; }
  const m = MOLLE[nome] || MOLLE.viva;
  return el.animate(fotogrammi, { duration: ms ?? (SI ? m.ms : 600), delay: ritardo, fill: riempi, easing: easing || (SI ? m.curva : "cubic-bezier(.34,1.56,.64,1)") });
}
// FLIP: un elemento passa da dove era a dove è adesso, con la molla
export function flip(el, prima, opz = {}) {
  const dopo = el.getBoundingClientRect();
  const dx = prima.left - dopo.left, dy = prima.top - dopo.top, sx = prima.width / Math.max(1, dopo.width), sy = prima.height / Math.max(1, dopo.height);
  if (!dx && !dy && sx === 1 && sy === 1) return null;
  return anima(el, [{ transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, transformOrigin: "top left" }, { transform: "none", transformOrigin: "top left" }], opz);
}
export const scuoti = (el, forza = 7) => anima(el, [{ transform: "none" }, { transform: `translateX(${-forza}px)` }, { transform: `translateX(${forza}px)` }, { transform: `translateX(${-forza / 2}px)` }, { transform: "none" }], { ms: 380, easing: "ease-out" });
