// Le regole delle risposte, in UN posto solo: le usa il server (punteggio, sfide, controlli) e il telefono (gioco, risultato).
// Niente DOM (un solo import, parole.js, anche lui puro): funziona uguale in Node, nel Worker e nel browser.
// Formato delle risposte (quello che il telefono manda al server):
//   scelta, vf, punto, curva, completa con 1 spazio → un numero intero (l'indice dell'opzione)
//   completa con 2–3 spazi → [indice della tessera per ogni spazio]
//   ordina → [indici delle opzioni nell'ordine messo dallo studente]   (giusto = 0,1,2,…: le opzioni sono salvate in ordine)
//   abbina → [per ogni voce a sinistra, l'indice della coppia a destra] (giusto = 0,1,2,…)
//   cursore → un numero tra min e max                                  (giusto se dista al massimo «tolleranza»)
import { unita as unitaDi } from "./parole.js";

export const TIPI = ["scelta", "vf", "completa", "ordina", "abbina", "punto", "cursore", "curva", "aperta"];
// «aperta» (3/12, quiz di Edo): scrivi la risposta, poi tocchi i punti chiave che hai detto → [indici dei punti detti]; giusta dal 60% dei punti
export const SOGLIA_APERTA = 0.6;
export const puntiServono = d => Math.max(1, Math.ceil((d.punti?.length || 1) * SOGLIA_APERTA));
export const DA_TOCCARE = ["ordina", "abbina", "punto", "cursore", "curva"];
export const DIREZIONI = ["sinistra", "destra", "su", "giù"];
export const SPAZIO = /_{3,}/g;
export const buchi = testo => (String(testo ?? "").match(SPAZIO) || []).length;
// gli spazi che contano davvero: più di uno solo se «giuste» c'è ed è giusto (le «completa» vecchie ne hanno uno solo che conta)
export const spaziDi = d => { if (Number.isInteger(d?.spazi) && d.spazi >= 1 && d.spazi <= 3) return d.spazi; const b = buchi(d?.testo); return b > 1 && Array.isArray(d.giuste) && d.giuste.length === b ? b : 1; };

const intero = (r, n) => Number.isInteger(r) && r >= 0 && r < n;
const permutazione = (r, n) => Array.isArray(r) && r.length === n && r.every(x => intero(x, n)) && new Set(r).size === n;
const identita = r => r.every((x, i) => x === i);

// la risposta ha la forma giusta per questa domanda? (se no, non conta: né giusta né sbagliata)
export function valida(d, r) {
  if (!d || typeof d !== "object") return false;
  const n = Array.isArray(d.opzioni) ? d.opzioni.length : 0;
  switch (d.tipo) {
    case "scelta": case "vf": case "punto": case "curva": return intero(r, n);
    case "completa": {
      const b = spaziDi(d);
      if (b === 1) return intero(r, n) || (Array.isArray(r) && r.length === 1 && intero(r[0], n));
      return Array.isArray(r) && r.length === b && r.every(x => intero(x, n));
    }
    case "ordina": return permutazione(r, n);
    case "abbina": return permutazione(r, n) && Array.isArray(d.coppie) && d.coppie.length === n;
    case "aperta": { const m = Array.isArray(d.punti) ? d.punti.length : 0; return m > 0 && Array.isArray(r) && r.every(x => intero(x, m)) && new Set(r).size === r.length; }
    case "cursore": { const c = d.cursore; return !!c && typeof r === "number" && Number.isFinite(r) && r >= c.min - 1e-9 && r <= c.max + 1e-9; }
    default: return false;
  }
}

// true / false, oppure null se la risposta non è valida
export function corretta(d, r) {
  if (!valida(d, r)) return null;
  switch (d.tipo) {
    case "completa": {
      const b = spaziDi(d);
      if (b === 1) return (Array.isArray(r) ? r[0] : r) === d.giusta;
      return r.every((x, i) => x === d.giuste[i] || d.opzioni[x] === d.opzioni[d.giuste[i]]);
    }
    case "ordina": case "abbina": return identita(r);
    case "aperta": return r.length >= puntiServono(d);
    case "cursore": return Math.abs(r - d.cursore.giusta) <= (d.cursore.tolleranza || 0) + 1e-9;
    default: return r === d.giusta;
  }
}

// la risposta giusta, nel formato delle risposte
export function giustaDi(d) {
  const n = d.opzioni?.length || 0;
  switch (d.tipo) {
    case "completa": return spaziDi(d) > 1 ? d.giuste.slice() : d.giusta;
    case "ordina": case "abbina": return Array.from({ length: n }, (_, i) => i);
    case "cursore": return d.cursore.giusta;
    default: return d.giusta;
  }
}
// una risposta sicuramente sbagliata (serve alle prove e al «ripasso» delle sbagliate)
export function sbagliataDi(d) {
  const n = d.opzioni?.length || 0, g = giustaDi(d);
  switch (d.tipo) {
    case "completa": if (Array.isArray(g)) { const r = g.slice(); r[0] = d.opzioni.findIndex((t, i) => !g.includes(i) && t !== d.opzioni[g[0]]); return r; } return (g + 1) % n;   // una tessera non usata (nel telefono una tessera va in un solo spazio)
    case "ordina": return g.slice().reverse();
    case "abbina": return g.map(i => (i + 1) % n);
    case "cursore": { const c = d.cursore; return Math.abs(c.max - c.giusta) > Math.abs(c.giusta - c.min) ? c.max : c.min; }
    default: return (g + 1) % n;
  }
}

const numero = (v, c = {}) => {
  const decimali = String(c.passo ?? 1).includes(".") ? String(c.passo).split(".")[1].length : 0;
  const t = Number(v).toLocaleString("it-IT", { minimumFractionDigits: decimali, maximumFractionDigits: decimali, useGrouping: Math.abs(v) >= 10000 });
  return c.unita ? `${t} ${unitaDi(Number(v), c.unita)}`.replace(/ %$/, "%") : t;
};
export const formatta = numero;
const riempi = (testo, parole) => { let k = 0; return String(testo).replace(SPAZIO, () => parole[k++] ?? "…"); };

// la risposta giusta detta a parole (foglio dell'esito, flashcard, «da ripassare» delle sfide)
export function testoGiusta(d) {
  switch (d.tipo) {
    case "completa": { const g = giustaDi(d); return riempi(d.testo, (Array.isArray(g) ? g : [g]).map(i => d.opzioni[i])); }
    case "ordina": return d.opzioni.map((t, i) => `${i + 1}. ${t}`).join("  ");
    case "abbina": return d.opzioni.map((t, i) => `${t} → ${d.coppie[i]}`).join(" · ");
    case "aperta": return (d.punti || []).map(t => "• " + t).join("\n");
    case "cursore": return numero(d.cursore.giusta, d.cursore);
    case "curva": return `a ${d.opzioni[d.giusta]}`.replace("a su", "in su").replace("a giù", "in giù");
    default: return d.opzioni?.[d.giusta] ?? "";
  }
}
// la parola breve per l'esito: «La giusta è: …»
export function brevGiusta(d) {
  if (d.tipo === "completa") { const g = giustaDi(d); return (Array.isArray(g) ? g : [g]).map(i => d.opzioni[i]).join(", "); }
  if (d.tipo === "ordina") return "l'ordine qui sotto";
  if (d.tipo === "aperta") return "i punti chiave qui sopra";
  if (d.tipo === "abbina") return "le coppie qui sotto";
  return testoGiusta(d);
}

// ---------- sfide (R41): il round non contiene mai la risposta giusta ----------
// ordina e abbina sono salvati in ordine giusto: per la sfida si rimescolano con un seme fisso (codice + domanda),
// così il server sa rimettere a posto la risposta senza salvare niente.
function seme(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function casuale(s) { let a = seme(s); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function permuta(s, n) {
  const p = Array.from({ length: n }, (_, i) => i), r = casuale(s);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  if (n > 1 && identita(p)) [p[0], p[1]] = [p[1], p[0]];   // mai già in ordine
  return p;   // p[k] = indice vero dell'elemento mostrato al posto k
}
export function perSfida(d, chiave) {
  const x = { id: d.id, tipo: d.tipo, argomento: d.argomento, testo: d.testo, opzioni: d.opzioni, disegno: d.disegno };
  if (d.tipo === "ordina") { const p = permuta(chiave + ":" + d.id, d.opzioni.length); x.opzioni = p.map(i => d.opzioni[i]); }
  if (d.tipo === "abbina") { const p = permuta(chiave + ":" + d.id, d.coppie.length); x.coppie = p.map(i => d.coppie[i]); }
  if (d.tipo === "punto") x.zone = d.zone;
  if (d.tipo === "completa") x.spazi = spaziDi(d);   // quanti spazi riempire (non dice quali tessere)
  if (d.tipo === "curva") x.curva = d.curva;
  if (d.tipo === "cursore") { const { giusta, tolleranza, ...resto } = d.cursore; x.cursore = resto; }
  return x;
}
export function daSfida(d, r, chiave) {
  if ((d.tipo === "ordina" || d.tipo === "abbina") && Array.isArray(r)) {
    const p = permuta(chiave + ":" + d.id, d.opzioni.length);
    if (!r.every(j => intero(j, p.length))) return null;
    return r.map(j => p[j]);   // ordina: posto → voce vera; abbina: voce di sinistra → coppia vera
  }
  return r;
}
