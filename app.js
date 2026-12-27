// Installazione sul telefono: istruzioni per l'icona nella Home e gioco disponibile senza rete.
(function () {
  const app = matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true;
  const iphone = !/Android/.test(navigator.userAgent) && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
  const telefono = iphone || /Android/.test(navigator.userAgent);
  const sicuro = location.protocol === "https:" || location.hostname === "localhost";
  let invito = null, riquadro = null;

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
    riquadro.innerHTML = "<div class=dentro><img src=icona-192.png alt=''><div><h1>Metti il gioco nella schermata Home</h1><ol>" + passi.map((p) => "<li>" + p + "</li>").join("") + "</ol>" +
      (sicuro ? "" : "<p>Da questo indirizzo funziona solo con il Mac acceso e sulla stessa Wi-Fi.</p>") +
      "<button class=installa hidden>Installa</button><button class=gioca>Gioca qui</button></div></div>";
    document.body.appendChild(riquadro);
    riquadro.querySelector(".gioca").onclick = () => { riquadro.remove(); riquadro = null; document.getElementById("canvas").focus(); };
    riquadro.querySelector(".installa").onclick = async () => { invito.prompt(); await invito.userChoice; };
    if (invito) mostraInstalla();
  }

  function avviso(testo) {
    const d = document.createElement("div");
    d.id = "avviso"; d.textContent = testo; document.body.appendChild(d);
    setTimeout(() => d.remove(), 3500);
  }

  // il primo avviso arriva quando la copia sul telefono è completa, i successivi quando c'è una versione nuova
  if (sicuro && navigator.serviceWorker) {
    const prima = !navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => avviso(prima ? "Pronto: ora funziona anche senza rete" : "Nuova versione pronta: chiudi e riapri"));
  }

  async function senzaRete() {
    if (sicuro && navigator.serviceWorker) await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
  }

  addEventListener("DOMContentLoaded", () => {
    if (telefono && !app) istruzioni();
    // si copia il gioco sul telefono solo quando è partito, per non rallentare la prima apertura
    const t = setInterval(() => { if (!document.getElementById("status")) { clearInterval(t); senzaRete().catch(console.warn); } }, 1000);
  });
})();
