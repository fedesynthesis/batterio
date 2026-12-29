// Tiene il gioco sul telefono: dopo la prima apertura parte anche senza rete.
// FILE lo scrive strumenti/prepara_app.py: a ogni versione si riscaricano solo i file cambiati.
const FILE = {
 "app.css": "e860e68e474ade1533ea",
 "app.js": "390a84e8a3f193320151",
 "battaglia.m4a": "253006322ff7408ddf54",
 "gioco.mp3": "b4e52cdd1cedebe73260",
 "icona-192.png": "abcf7305428be78a3913",
 "icona-512.png": "10828d9701e00ba35f17",
 "icona-tonda.png": "8ffd9493003393d81b00",
 "index.apple-touch-icon.png": "7233c4dfacb57637e741",
 "index.audio.position.worklet.js": "be33985bc7160d6bf964",
 "index.audio.worklet.js": "5b476a9c9ce642c0ee42",
 "index.html": "2548e571d92ec01c7039",
 "index.icon.png": "508a8287ee77e2b944dc",
 "index.js": "33c94cb3175f3333b82e",
 "index.pck": "2924e36e65e377fab167",
 "index.png": "4101368320ce728c540d",
 "index.wasm": "fc74679e3b97f7687894",
 "lido.m4a": "8253b559fcaa71f2f4df",
 "manifest.json": "c72bfcab8d970d2a38f6",
 "menu.mp3": "229bcb275b426d501c78",
 "montagna.m4a": "e4e3d0db9e676aa5f43a",
 "musica.js": "2e49be060b72e6c24b06",
 "officina.mp3": "78bfae71b5cd9e94783e",
 "ospedale.mp3": "0945ae8a65430e22f233",
 "strada.mp3": "62f8a11e4cff6ce1b8a3",
 "suoni.js": "a79ef1a58ce212f085e3",
 "suoni.wav": "fd9cfc98f2b617853c2a"
};
const CACHE = "gabri";
const base = new URL("./", self.location).href;
const chiave = (n) => base + n + "?impronta=" + FILE[n];

async function scarica(n) {
  const r = await fetch(base + n, { cache: "no-cache" });
  if (!r.ok) throw new Error(n + " " + r.status);
  const dati = await r.arrayBuffer();
  const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", dati))].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (!h.startsWith(FILE[n])) throw new Error(n + ": versione non ancora pronta");
  return new Response(dati, { headers: { "Content-Type": r.headers.get("Content-Type") || "application/octet-stream" } });
}

self.addEventListener("install", (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  for (const n of Object.keys(FILE)) if (!(await c.match(chiave(n)))) await c.put(chiave(n), await scarica(n));
  await self.skipWaiting();
})()));

self.addEventListener("activate", (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE), buone = new Set(Object.keys(FILE).map(chiave));
  for (const r of await c.keys()) if (!buone.has(r.url)) await c.delete(r);
  await self.clients.claim();
  svegliaLeVecchie(); // senza aspettarla: la pagina si ricarica solo ad attivazione finita
})()));

// Le prime versioni non si aggiornavano da sole: se una pagina aperta non risponde è una di quelle, e la si ricarica da qui.
async function svegliaLeVecchie() {
  for (const p of await self.clients.matchAll({ type: "window" })) {
    const risponde = await new Promise((si) => {
      const c = new MessageChannel(); c.port1.onmessage = () => si(true); setTimeout(() => si(false), 1500);
      p.postMessage("ti aggiorni?", [c.port2]);
    });
    if (!risponde) p.navigate(p.url).catch(() => {});
  }
}

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || !u.href.startsWith(base)) return;
  const n = u.pathname.slice(new URL(base).pathname.length) || "index.html";
  if (!(n in FILE)) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(chiave(n))).then((r) => r || fetch(e.request)));
});
