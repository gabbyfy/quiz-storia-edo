// Singolare e plurale in UN posto solo (collaudo 9/11, C05): «1 sbagliata», «2 sbagliate», «1 volta». Niente import, niente DOM:
// lo usano il telefono e il server (anche le email).
const PLURALI = { sbagliata: "sbagliate", giusta: "giuste", vita: "vite", volta: "volte", domanda: "domande", pagina: "pagine", foto: "foto", quiz: "quiz",
  giorno: "giorni", scudo: "scudi", parte: "parti", argomento: "argomenti", errore: "errori", minuto: "minuti", mese: "mesi", anno: "anni", ora: "ore",
  secondo: "secondi", settimana: "settimane", rigenerazione: "rigenerazioni", segnalazione: "segnalazioni", email: "email", tessera: "tessere" };
const SINGOLARI = Object.fromEntries(Object.entries(PLURALI).map(([s, p]) => [p, s]));
export const plurale = (n, uno, molti = PLURALI[uno] ?? uno) => (Math.abs(n) === 1 ? uno : molti);
export const conta = (n, uno, molti) => `${n} ${plurale(n, uno, molti)}`;
// un'unità di misura scritta al plurale («volte», «anni») torna al singolare con 1
export const unita = (n, u) => (Math.abs(n) === 1 && SINGOLARI[u] ? SINGOLARI[u] : u);
// il messaggio della sfida (C18): «Ho fatto 7 su 10 a Biologia. Mi batti?»
export const fraseSfida = s => s?.punteggio_autore != null ? `Ho fatto ${s.punteggio_autore} su ${s.totale}${s.materia ? ` a ${s.materia}` : ""}. Mi batti?` : `Ti sfido${s?.materia ? ` a ${s.materia}` : " su un quiz"}. Mi batti?`;
// «L'esamone di Microeconomia», «L'esamone della cellula» (preposizione articolata se la materia comincia con l'articolo)
const ARTICOLATE = { il: "del", lo: "dello", la: "della", "l'": "dell'", i: "dei", gli: "degli", le: "delle" };
export function esamoneDi(m) {
  m = String(m ?? "").trim(); if (!m) return "L'esamone";
  const a = m.match(/^(il|lo|la|i|gli|le)\s+|^(l')\s*/i);
  if (!a) return `L'esamone di ${m}`;
  const art = (a[1] || a[2]).toLowerCase(), resto = m.slice(a[0].length);
  return `L'esamone ${ARTICOLATE[art]}${art === "l'" ? "" : " "}${resto}`;
}
