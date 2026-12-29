// Installazione sul telefono: istruzioni per l'icona nella Home e gioco disponibile senza rete.
(function () {
  const app = matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true;
  const iphone = !/Android/.test(navigator.userAgent) && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
  const telefono = iphone || /Android/.test(navigator.userAgent);
  const sicuro = location.protocol === "https:" || location.hostname === "localhost";
  let invito = null, riquadro = null;

  // Su iPhone tutti i controller hanno i tasti nell'ordine standard, ma a volte Safari dimentica di dirlo e il gioco non li riconosce
  // (bugs.webkit.org 216191, capita chiudendo e riaprendo l'app col controller acceso).
  const ordine = window.Gamepad && Object.getOwnPropertyDescriptor(Gamepad.prototype, "mapping");
  if (iphone && ordine?.get) Object.defineProperty(Gamepad.prototype, "mapping", { configurable: true, get() { return ordine.get.call(this) || "standard"; } });

  // Se il browser vede il controller ma non ha avvisato il gioco, lo si avvisa da qui.
  const noti = new Set();
  addEventListener("gamepadconnected", (e) => noti.add(e.gamepad?.index));
  addEventListener("gamepaddisconnected", (e) => noti.delete(e.gamepad?.index));
  setInterval(() => {
    for (const p of navigator.getGamepads?.() ?? []) {
      if (!p?.connected || noti.has(p.index)) continue;
      const e = new Event("gamepadconnected"); e.gamepad = p; dispatchEvent(e);
    }
  }, 1000);

  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); invito = e; if (riquadro) mostraInstalla(); });

  function mostraInstalla() {
    riquadro.querySelector("ol").hidden = true;
    riquadro.querySelector(".installa").hidden = false;
  }

  function istruzioni() {
    const passi = iphone
      ? ["Tocca <b>Condividi</b> <svg viewBox='0 0 24 24'><path d='M12 15V3m0 0L8 7m4-4 4 4M7 10H5v11h14V10h-2'/></svg> (se non lo vedi, prima tocca <b>•••</b>)", "Scegli <b>Aggiungi alla schermata Home</b>", "Tocca <b>Aggiungi</b> e apri il gioco dalla sua icona"]
      : ["Apri il menu <b>⋮</b> del browser", "Scegli <b>Aggiungi a schermata Home</b> o <b>Installa app</b>", "Apri il gioco dalla sua icona"];
    riquadro = document.createElement("div");
    riquadro.id = "metti";
    riquadro.innerHTML = "<div class=dentro><img src=icona-192.png?v=abcf7305 alt=''><div><h1>Metti il gioco nella schermata Home</h1><ol>" + passi.map((p) => "<li>" + p + "</li>").join("") + "</ol>" +
      (sicuro ? "" : "<p>Da questo indirizzo funziona solo con il Mac acceso e sulla stessa Wi-Fi.</p>") +
      "<button class=installa hidden>Installa</button><button class=gioca>Gioca qui</button></div></div>";
    document.body.appendChild(riquadro);
    riquadro.querySelector(".gioca").onclick = () => { riquadro.remove(); riquadro = null; document.getElementById("canvas").focus(); };
    riquadro.querySelector(".installa").onclick = async () => { invito.prompt(); await invito.userChoice; };
    if (invito) mostraInstalla();
  }

// quanto spazio si prendono tacca, angoli e barra in basso: lo legge il gioco (scripts/schermo.gd)
  window.bordi = () => {
    const d = document.createElement("div");
    d.style.cssText = "position:fixed;visibility:hidden;padding:0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
    document.body.appendChild(d);
    const s = getComputedStyle(d), n = [s.paddingLeft, s.paddingRight, s.paddingBottom].map(parseFloat);
    d.remove();
    return [...n, innerWidth, innerHeight].join(" ");
  };

  // Durante il caricamento: un tocco basta a far partire la musica. A gioco pronto se ne va con la barra (poi c'è la schermata del menu).
  function invitaAlTocco() {
    const d = document.createElement("div");
    d.id = "tocca"; d.textContent = telefono ? "Tocca lo schermo: parte la musica" : "Fai clic: parte la musica"; d.hidden = true;
    document.getElementById("status").appendChild(d);
    const t = setInterval(() => { d.hidden = !musica.bloccata(); if (!d.isConnected) clearInterval(t); }, 100);
  }

  // con un'azione l'avviso resta finché non lo si tocca
  function avviso(testo, azione) {
    document.getElementById("avviso")?.remove();
    const d = document.createElement(azione ? "button" : "div");
    d.id = "avviso"; d.textContent = testo; document.body.appendChild(d);
    if (azione) d.onclick = azione; else setTimeout(() => d.remove(), 3500);
  }

  // Versione nuova: nel menu il gioco riparte da solo, a metà livello si aspetta un tocco o il ritorno al menu.
  let nuova = false;
  const nelMenu = () => window.menuAperto !== false; // lo dice il gioco, vedi menu.gd
  function aggiorna() {
    nuova = true;
    if (nelMenu()) return location.reload();
    avviso("Nuova versione: tocca qui per aggiornare", () => location.reload());
  }

  if (sicuro && navigator.serviceWorker) {
    let prima = !navigator.serviceWorker.controller; // la prima copia sul telefono non è un aggiornamento
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (prima) { prima = false; avviso("Pronto: ora funziona anche senza rete"); } else aggiorna();
    });
    navigator.serviceWorker.addEventListener("message", (e) => { if (e.data === "ti aggiorni?") e.ports[0].postMessage("si"); }); // vedi sw.js
    navigator.serviceWorker.startMessages();
    setInterval(() => { if (nuova && nelMenu()) location.reload(); }, 1000);
  }

  async function senzaRete() {
    if (!sicuro || !navigator.serviceWorker) return;
    const r = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
    const cerca = () => r.update().catch(() => {});
    r.addEventListener("updatefound", () => { if (navigator.serviceWorker.controller && nelMenu()) avviso("Scarico la nuova versione..."); });
    // su iPhone l'app resta aperta anche quando si torna alla Home: si cerca a ogni ritorno
    document.addEventListener("visibilitychange", () => { if (!document.hidden) cerca(); });
    cerca();
  }

  // col controller non si tocca lo schermo e il telefono si spegnerebbe da solo
  let sveglio = null;
  async function tieniSveglio() {
    const pad = navigator.getGamepads ? [...navigator.getGamepads()].some((p) => p && p.connected) : false;
    if (!pad || document.hidden || !navigator.wakeLock || (sveglio && !sveglio.released)) return;
    try { sveglio = await navigator.wakeLock.request("screen"); } catch {}
  }
  addEventListener("gamepadconnected", tieniSveglio);
  addEventListener("gamepaddisconnected", () => { sveglio?.release(); sveglio = null; });
  document.addEventListener("visibilitychange", tieniSveglio);
  addEventListener("touchend", tieniSveglio);

  addEventListener("DOMContentLoaded", () => {
    if (telefono && !app) istruzioni();
    invitaAlTocco();
    // la prima volta si copia il gioco solo quando è partito, per non rallentarlo; poi si cerca subito una versione nuova
    if (navigator.serviceWorker?.controller) return void senzaRete().catch(console.warn);
    const t = setInterval(() => { if (!document.getElementById("status")) { clearInterval(t); senzaRete().catch(console.warn); } }, 1000);
  });
})();
