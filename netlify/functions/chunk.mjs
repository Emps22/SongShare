import { store, json, getMeta } from "../lib/common.mjs";

export default async (req) => {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const i = Number(url.searchParams.get("i"));
  const meta = await getMeta(id);
  if (!meta) return json({ error: "Not found" }, 404);
  if (!Number.isInteger(i) || i < 0 || i >= meta.chunks) return json({ error: "Bad chunk index" }, 400);

  if (req.method === "PUT") {
    if (req.headers.get("x-upload-key") !== meta.key) return json({ error: "Forbidden" }, 403);
    if (meta.status !== "uploading") return json({ error: "Upload already finished" }, 409);
    const buf = await req.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > meta.chunkSize) return json({ error: "Bad chunk size" }, 400);
    await store().set(`chunk/${id}/${i}`, buf);
    return json({ ok: true });
  }

  if (req.method === "GET") {
    if (meta.status !== "ready") return json({ error: "Not ready" }, 404);
    const buf = await store().get(`chunk/${id}/${i}`, { type: "arrayBuffer" });
    if (!buf) return json({ error: "Missing chunk" }, 404);
    return new Response(buf, {
      headers: {
        "content-type": "application/octet-stream",
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  }

  return json({ error: "Method not allowed" }, 405);
};

export const config = { path: "/api/chunk" };
