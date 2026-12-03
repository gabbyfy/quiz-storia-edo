// Suoni progettati, sintetizzati con Web Audio (nessun file, nessuna licenza). Stessa azione = stesso suono (DESIGN.md, punto 6).
// Si spengono con un tocco (si ricorda nel telefono). La vibrazione è a parte e non fa rumore.
const CHIAVE = "esamone-suoni";
let ac = null, uscita = null, rumore = null;
export const suoniAccesi = () => { try { return localStorage.getItem(CHIAVE) !== "0"; } catch { return true; } };
export function accendiSuoni(si) { try { localStorage.setItem(CHIAVE, si ? "1" : "0"); } catch {} if (!si && ac) ac.suspend?.().catch(() => {}); else ac?.resume?.().catch(() => {}); }

function contesto() {
  if (!suoniAccesi()) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
      uscita = ac.createGain(); uscita.gain.value = 0.7; uscita.connect(comp).connect(ac.destination);
      rumore = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
      const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === "suspended") ac.resume().catch(() => {});
    return ac;
  } catch { return null; }
}
// una nota: frequenza (anche che scivola), forma, inviluppo
function nota(f, t0, d, { tipo = "sine", v = 0.12, a = 0.008, fine = null } = {}) {
  const c = contesto(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (fine) o.frequency.exponentialRampToValueAtTime(fine, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(uscita); o.start(t); o.stop(t + d + 0.03);
}
function soffio(t0, d, { v = 0.08, f = 1800, q = 1.2, tipo = "bandpass" } = {}) {
  const c = contesto(); if (!c) return;
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + t0;
  s.buffer = rumore; fl.type = tipo; fl.frequency.value = f; fl.Q.value = q;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl).connect(g).connect(uscita); s.start(t); s.stop(t + d + 0.02);
}

export const S = {
  tocco: () => nota(1250, 0, 0.035, { tipo: "triangle", v: 0.05, a: 0.002 }),
  aggancio: () => { nota(620, 0, 0.09, { v: 0.09, fine: 940 }); soffio(0, 0.03, { v: 0.03, f: 3000 }); },
  scatto: () => nota(2100, 0, 0.018, { tipo: "sine", v: 0.025, a: 0.001 }),
  giusto: () => { nota(784, 0, 0.16, { v: 0.11 }); nota(1175, 0.06, 0.24, { v: 0.1 }); },
  colpo: () => { nota(150, 0, 0.18, { v: 0.22, fine: 55, a: 0.003 }); soffio(0, 0.09, { v: 0.09, f: 1400, q: 0.8 }); nota(2600, 0.01, 0.07, { v: 0.03, tipo: "triangle" }); },
  combo: n => [784, 988, 1175, 1568, 1976].slice(0, Math.min(5, 1 + Math.floor(n / 2))).forEach((f, k) => nota(f, k * 0.055, 0.2, { v: 0.09 })),
  sbagliato: () => { nota(220, 0, 0.2, { tipo: "triangle", v: 0.1 }); nota(165, 0.09, 0.26, { tipo: "triangle", v: 0.08 }); },
  scudo: () => { soffio(0, 0.16, { v: 0.12, f: 4200, q: 0.7, tipo: "highpass" }); nota(2300, 0, 0.22, { v: 0.04, fine: 1500 }); },
  scudoTorna: () => { nota(660, 0, 0.3, { v: 0.07, fine: 1320 }); nota(1320, 0.12, 0.3, { v: 0.05 }); },
  ride: () => [330, 294, 330, 262].forEach((f, k) => nota(f, k * 0.09, 0.12, { tipo: "square", v: 0.025 })),
  livello: (liv = 1) => { const su = 2 ** ((Math.max(1, liv) - 1) * 2 / 12);   // ogni livello un tono più su: il crescendo si sente
    [523, 659, 784, 1047, 1319].forEach((f, k) => nota(f * su, k * 0.07, 0.42, { v: 0.09 })); soffio(0.3, 0.6, { v: 0.03, f: 6000, q: 0.5, tipo: "highpass" }); },
  ultima: () => { nota(98, 0, 0.6, { tipo: "sawtooth", v: 0.035, a: 0.08 }); nota(147, 0.15, 0.5, { tipo: "sawtooth", v: 0.03, a: 0.08 }); },
  ko: () => { nota(120, 0, 0.5, { v: 0.25, fine: 40 }); soffio(0, 0.4, { v: 0.12, f: 900, q: 0.6 }); [523, 659, 784, 1047, 1319, 1568].forEach((f, k) => nota(f, 0.25 + k * 0.08, 0.5, { v: 0.09 })); },
  // 10 di fila: diverso dal KO (niente colpo basso): una scala che sale veloce e un luccichio
  leggenda: () => { [784, 988, 1175, 1397, 1568, 1976, 2349].forEach((f, k) => nota(f, k * 0.045, 0.22, { v: 0.08, tipo: "triangle" })); soffio(0.3, 0.7, { v: 0.04, f: 7000, q: 0.4, tipo: "highpass" }); nota(1568, 0.36, 0.6, { v: 0.06 }); },
  tacca: k => nota(440 + k * 110, 0, 0.07, { tipo: "square", v: 0.03, a: 0.002 }),
  entrata: () => { nota(73, 0, 1.1, { tipo: "sawtooth", v: 0.04, a: 0.3 }); nota(110, 0.05, 1, { v: 0.05, a: 0.3 }); },
  fine: () => [523, 659, 784, 1047, 1319].forEach((f, k) => nota(f, k * 0.09, 0.35, { v: 0.1 }))
};
export const vibra = p => { try { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; navigator.vibrate?.(p); } catch {} };
