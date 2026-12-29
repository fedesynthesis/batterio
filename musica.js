// La musica del gioco nel browser: la suona la pagina e non Godot (vedi scripts/musica.gd).
// Parte appena si apre l'app, già durante il caricamento. I telefoni non fanno suonare niente prima di un tocco:
// in quel caso parte al primo tocco, dovunque sia (scritta in app.js, schermata "Tocca per iniziare" in scripts/menu.gd).
window.musica = (function () {
  const fine = { menu: 120.4, gioco: 172.2, ospedale: 176.6, strada: 174.8, officina: 173.4, montagna: 177.4, lido: 172.8, battaglia: 169.2 }; // secondo in cui ricomincia, come BRANI in musica.gd
  const aac = { montagna: 1, lido: 1, battaglia: 1 }; // gli altri sono mp3
  const url = {}, inArrivo = {}, e = new Audio();
  let ora = "", si = true, libera = false;
  try { si = localStorage.getItem("musica") !== "spenta"; } catch {}
  e.loop = true; e.volume = 0.4;

  function via() {
    if (si && ora && url[ora] && !document.hidden) {
      if (e.dataset.brano !== ora) { e.dataset.brano = ora; e.src = url[ora]; }
      if (e.paused) e.play().catch(() => {});
    } else if (e.dataset.brano || !si) e.pause();
  }

  // Il permesso di suonare vale solo durante il tocco: se il brano non è ancora arrivato si fa suonare un silenzio, e poi il brano parte da solo.
  function silenzio() {
    const m = new Uint8Array(844).fill(128);
    m.set([82, 73, 70, 70, 68, 3, 0, 0, 87, 65, 86, 69, 102, 109, 116, 32, 16, 0, 0, 0, 1, 0, 1, 0, 64, 31, 0, 0, 64, 31, 0, 0, 1, 0, 8, 0, 100, 97, 116, 97, 32, 3, 0, 0]);
    return URL.createObjectURL(new Blob([m], { type: "audio/wav" }));
  }
  function tocco() {
    if (si && !libera) {
      libera = true;
      if (!url[ora]) { e.src = silenzio(); e.play().catch(() => {}); }
    }
    via();
  }

  function prendi(n) {
    if (inArrivo[n]) return;
    inArrivo[n] = true;
    fetch(n + (aac[n] ? ".m4a" : ".mp3")).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => {
      url[n] = URL.createObjectURL(new Blob([b], { type: aac[n] ? "audio/mp4" : "audio/mpeg" }));
      via();
    }).catch(() => { inArrivo[n] = false; setTimeout(() => { if (ora === n) prendi(n); }, 3000); });
  }

  e.addEventListener("timeupdate", () => { if (e.currentTime > fine[e.dataset.brano]) e.currentTime = 0; });
  e.addEventListener("playing", () => { libera = true; });
  for (const n of ["touchend", "mousedown", "keydown"]) addEventListener(n, tocco, { capture: true, passive: true });
  document.addEventListener("visibilitychange", via);

  const musica = {
    suona(n) { ora = n; if (url[n]) return via(); if (e.dataset.brano) e.pause(); prendi(n); },
    attiva(v) { si = v; try { localStorage.setItem("musica", v ? "accesa" : "spenta"); } catch {} via(); },
    bloccata: () => si && !libera,
    stato: () => ora + " " + (e.paused || !e.dataset.brano ? "ferma" : "suona") + " " + e.currentTime.toFixed(1),
  };
  musica.suona("menu");
  return musica;
})();
