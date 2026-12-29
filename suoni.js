// Gli effetti sonori del gioco nel browser (vedi scripts/suoni.gd): un file solo, suoni.wav, e per ognuno da dove comincia e quanto dura.
// Come per la musica, i telefoni li fanno sentire solo dopo il primo tocco.
window.suoni = (function () {
  const dove = {"salto": [0.0, 0.15], "atterra": [0.21, 0.09], "fendente": [0.36, 0.13], "calcio": [0.5499, 0.26], "rotola": [0.8699, 0.34], "lancio": [1.2699, 0.16], "rimbalzo": [1.4899, 0.12], "colpo": [1.6699, 0.16], "colpo_forte": [1.8899, 0.26], "schianto": [2.2099, 0.5], "ahi": [2.7699, 0.24], "parato": [3.0699, 0.3], "sonaglio": [3.4299, 0.47], "scudo": [3.9599, 0.465], "cura": [4.4849, 0.47], "cibo": [5.0149, 0.49], "moneta": [5.5649, 0.3], "stella": [5.9249, 0.44], "peto": [6.4249, 0.52], "vomito": [7.0049, 0.58], "lama": [7.6449, 0.18], "giro": [7.8849, 0.34], "brugola": [8.2848, 0.2], "fiamma": [8.5448, 1.05], "avviso": [9.6548, 0.1849], "ko": [9.8997, 0.26], "cassa": [10.2197, 0.22], "porta": [10.4997, 0.32], "saracinesca": [10.8796, 0.63], "vittoria": [11.5696, 0.93], "boss_botta": [12.5596, 0.3], "tonfo": [12.9196, 0.6], "furia": [13.5796, 0.75], "boss_ko": [14.3896, 1.6499], "verso_infermiera": [16.0995, 0.58], "verso_scarafaggio": [16.7395, 0.56], "verso_porcino": [17.3595, 0.8], "verso_capo": [18.2195, 0.66], "verso_batterio": [18.9395, 0.62], "tuono": [19.6195, 1.6], "auto_salto": [21.2795, 0.24], "auto_volo": [21.5795, 0.6], "auto_terra": [22.2395, 0.25], "auto_urto": [22.5494, 0.41], "turbo": [23.0194, 0.7], "tic": [23.7794, 0.05], "conferma": [23.8893, 0.215], "conto": [24.1643, 0.16], "sparo": [24.3843, 0.55], "pompa": [24.9943, 0.54]};
  const Contesto = window.AudioContext || window.webkitAudioContext;
  let c, uscita, tutti, si = true, fatti = 0;
  try { si = localStorage.getItem("suoni") !== "spenti"; } catch {}
  const file = fetch("suoni.wav").then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(() => null);

  function apri() {
    if (!Contesto) return;
    if (!c) {
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {} // si sentono anche col telefono in silenzioso, come la musica
      c = new Contesto();
      uscita = c.createDynamicsCompressor(); // tanti colpi insieme non gracchiano
      uscita.threshold.value = -10; uscita.ratio.value = 6; uscita.attack.value = 0.002; uscita.release.value = 0.12;
      uscita.connect(c.destination);
      file.then((b) => { if (b) c.decodeAudioData(b, (x) => { tutti = x; }, () => {}); });
    }
    if (c.state !== "running") c.resume().catch(() => {});
  }
  for (const n of ["touchend", "mousedown", "keydown"]) addEventListener(n, apri, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (c && !document.hidden) apri(); });

  return {
    attiva(v) { si = v; try { localStorage.setItem("suoni", v ? "accesi" : "spenti"); } catch {} },
    fai(n, volume, tono) {
      if (!c) apri();
      if (!si || !tutti || !dove[n] || c.state !== "running") return;
      const s = c.createBufferSource(), g = c.createGain();
      s.buffer = tutti; s.playbackRate.value = tono; g.gain.value = volume;
      s.connect(g); g.connect(uscita); s.start(0, dove[n][0], dove[n][1]); fatti++;
    },
    stato: () => (c ? c.state : "chiuso") + " " + (tutti ? tutti.duration.toFixed(1) : "vuoto") + " " + fatti,
  };
})();
