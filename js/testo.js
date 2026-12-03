// Testo letto dai PDF: niente import, niente DOM (lo provano anche le prove in Node).
// C14 · il testo del PDF va a capo dove andava a capo la pagina: si ricuce in frasi (sillabazione, a capo dentro la frase, legature «fi», «fl»)
export function ricuci(t) {
  return String(t).replace(/\r/g, "").replace(/[ \t]+\n/g, "\n")
    .replace(/(\p{Ll})-\n(\p{Ll})/gu, "$1$2")                       // «accele-\nrazione» → «accelerazione»
    .replace(/\b(f[fil]|ff[il]) (?=\p{Ll})/gu, "$1")                 // «fi nché» → «finché» (legature lette come parola a parte)
    .replace(/([^\n.!?:;])\n(?=[\p{Ll}(«"])/gu, "$1 ")           // a capo in mezzo alla frase → spazio
    .replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ").trim();
}
