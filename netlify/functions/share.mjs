import { getMeta } from "../lib/common.mjs";

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const mb = (n) => (n / 1024 / 1024).toFixed(1) + " MB";

export default async (req, context) => {
  const id = context.params?.id;
  const meta = await getMeta(id);
  const origin = new URL(req.url).origin;

  if (!meta || meta.status !== "ready") {
    return new Response(page("Song not found", `<h1>Song not found</h1><p class="muted">This link may be wrong or the upload never finished.</p><a class="btn" href="/">Share a song</a>`, origin, ""), {
      status: 404, headers: { "content-type": "text/html; charset=utf-8" },
    });
  }

  const title = esc(meta.title);
  const body = `
    <div class="disc" id="disc"><div class="hole"></div></div>
    <h1>${title}</h1>
    <p class="muted">${esc(meta.fileName)} · ${mb(meta.size)}</p>
    <div id="status" class="muted">Loading song… <span id="pct">0%</span></div>
    <div class="bar"><div id="fill"></div></div>
    <audio id="player" controls hidden></audio>
    <div class="row">
      <a id="dl" class="btn" hidden>Download</a>
      <button id="copy" class="btn ghost">Copy link</button>
    </div>
    <p class="foot"><a href="/">Share your own song →</a></p>
    <script>
      const meta = ${JSON.stringify({ id: meta.id, chunks: meta.chunks, type: meta.type, fileName: meta.fileName })};
      const $ = (id) => document.getElementById(id);
      $("copy").onclick = async () => { await navigator.clipboard.writeText(location.href); $("copy").textContent = "Copied!"; setTimeout(()=>$("copy").textContent="Copy link",1500); };
      async function getChunk(i, tries = 4) {
        for (let t = 0; t < tries; t++) {
          try { const r = await fetch("/api/chunk?id=" + meta.id + "&i=" + i); if (r.ok) return await r.arrayBuffer(); } catch {}
          await new Promise(r => setTimeout(r, 800 * (t + 1)));
        }
        throw new Error("chunk " + i);
      }
      (async () => {
        try {
          const parts = new Array(meta.chunks); let done = 0; let next = 0;
          const worker = async () => { while (next < meta.chunks) { const i = next++; parts[i] = await getChunk(i); done++; const p = Math.round(done / meta.chunks * 100); $("pct").textContent = p + "%"; $("fill").style.width = p + "%"; } };
          await Promise.all(Array.from({ length: Math.min(4, meta.chunks) }, worker));
          const url = URL.createObjectURL(new Blob(parts, { type: meta.type || "audio/mpeg" }));
          $("player").src = url; $("player").hidden = false;
          $("dl").href = url; $("dl").download = meta.fileName; $("dl").hidden = false;
          $("status").hidden = true; document.querySelector(".bar").hidden = true;
          $("player").onplay = () => $("disc").classList.add("spin");
          $("player").onpause = () => $("disc").classList.remove("spin");
        } catch (e) { $("status").textContent = "Couldn't load the song. Refresh to try again."; }
      })();
    </script>`;

  return new Response(page(meta.title, body, origin, `${origin}/s/${meta.id}`), {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
  });
};

function page(rawTitle, body, origin, url) {
  const t = esc(rawTitle);
  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t} 🎵</title>
<meta name="description" content="Listen to “${t}”: play it in your browser or download it.">
<meta property="og:type" content="music.song">
<meta property="og:title" content="🎵 ${t}">
<meta property="og:description" content="Tap to listen or download, no app needed.">
${url ? `<meta property="og:url" content="${url}">` : ""}
<meta property="og:image" content="${origin}/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/style.css">
</head><body><main class="card center">${body}</main></body></html>`;
}

export const config = { path: "/s/:id" };
