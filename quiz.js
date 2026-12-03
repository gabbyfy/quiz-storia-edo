// I due quiz di Edo (Storia economica): 1° e 2° parziale tenuti separati, ognuno con crocette e domande aperte.
import { ARG_A, CROCETTE_A, APERTE_A } from "./domande-p1a.js";
import { ARG_B, CROCETTE_B, APERTE_B } from "./domande-p1b.js";
import { ARG_C, CROCETTE_C, APERTE_C } from "./domande-p1c.js";
import { ARG_D, CROCETTE_D, APERTE_D } from "./domande-p1d.js";
import { ARG_E, CROCETTE_E, APERTE_E } from "./domande-p2a.js";
import { ARG_F, CROCETTE_F, APERTE_F } from "./domande-p2b.js";
import { ARG_G, CROCETTE_G, APERTE_G } from "./domande-p2c.js";
import { ARG_H, CROCETTE_H, APERTE_H } from "./domande-p2d.js";

const LIVELLI = ["Matricola", "Primo appello", "Laureando", "Quasi pronto", "30 e lode"];
// ogni domanda prende un id unico nel suo parziale (da «base»), tipo e giusta
function monta(base, crocette, aperte) {
  let id = base;
  const c = crocette.map(d => ({ id: id++, tipo: "scelta", giusta: 0, ...d }));
  const a = aperte.map(d => ({ id: id++, tipo: "aperta", opzioni: [], giusta: -1, animazione: "traccia", ...d }));
  return c.concat(a);
}

// 1° parziale: i 19 blocchi degli appunti diventano 10 capitoli, in ordine di tempo
const CAPITOLI_P1 = [
  ["Concetti chiave", [ARG_A[0], ARG_A[1]]],
  ["Medioevo: la prima logistica", [ARG_A[2]]],
  ["Crisi del '300 ed esplorazioni", [ARG_A[3], ARG_A[4]]],
  ["'500 e '600: prezzi e mercantilismo", [ARG_A[5], ARG_B[0]]],
  ["Compagnie, banche, borse e bolle", [ARG_B[1], ARG_B[2]]],
  ["Rivoluzione industriale", [ARG_B[3]]],
  ["Napoleone e lungo '800", [ARG_B[4], ARG_B[5]]],
  ["Grande Depressione e imperi", [ARG_C[0], ARG_C[1]]],
  ["Guerre, crisi del '29 e New Deal", [ARG_C[2], ARG_C[3]]],
  ["Dal dopoguerra alla crisi del 2008", ARG_D]
];
// 2° parziale: i 17 blocchi diventano 8 capitoli
const CAPITOLI_P2 = [
  ["Unità d'Italia e Destra storica", [ARG_E[0], ARG_E[1]]],
  ["Sinistra e crisi di fine '800", [ARG_E[2], ARG_E[3]]],
  ["Giolitti e Grande Guerra", [ARG_F[0], ARG_F[1]]],
  ["Dopoguerra e fascismo", [ARG_F[2], ARG_F[3], ARG_G[0]]],
  ["Crisi del '29, IMI e IRI", [ARG_G[1]]],
  ["Autarchia, guerra e ricostruzione", [ARG_G[2]]],
  ["Miracolo economico e anni '70", [ARG_G[3], ARG_G[4]]],
  ["Dagli anni '80 al 2008", ARG_H]
];
const capitolo = (capitoli, d) => ({ ...d, argomento: capitoli.find(([, blocchi]) => blocchi.includes(d.argomento))?.[0] ?? d.argomento });

export const PARZIALI = [
  { chiave: "p1", nome: "1° parziale", sotto: "Dal Medioevo alla crisi del 2008",
    quiz: { titolo: "Storia economica · 1° parziale", materia: "Storia economica", famiglia: "borsa", livelli: LIVELLI,
      argomenti: CAPITOLI_P1.map(([nome]) => nome),
      domande: monta(1, [...CROCETTE_A, ...CROCETTE_B, ...CROCETTE_C, ...CROCETTE_D], [...APERTE_A, ...APERTE_B, ...APERTE_C, ...APERTE_D]).map(d => capitolo(CAPITOLI_P1, d)) } },
  { chiave: "p2", nome: "2° parziale", sotto: "Istituzioni e sviluppo nella storia d'Italia",
    quiz: { titolo: "Storia economica · 2° parziale", materia: "Storia economica", famiglia: "borsa", livelli: LIVELLI,
      argomenti: CAPITOLI_P2.map(([nome]) => nome),
      domande: monta(1001, [...CROCETTE_E, ...CROCETTE_F, ...CROCETTE_G, ...CROCETTE_H], [...APERTE_E, ...APERTE_F, ...APERTE_G, ...APERTE_H]).map(d => capitolo(CAPITOLI_P2, d)) } }
];
