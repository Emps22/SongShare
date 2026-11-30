import { store, json, getMeta } from "../lib/common.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const { id, key } = (await req.json().catch(() => ({}))) || {};
  const meta = await getMeta(id);
  if (!meta) return json({ error: "Not found" }, 404);
  if (key !== meta.key) return json({ error: "Forbidden" }, 403);

  const { blobs } = await store().list({ prefix: `chunk/${id}/` });
  if (blobs.length !== meta.chunks) {
    return json({ error: `Only ${blobs.length} of ${meta.chunks} pieces arrived. Try again.` }, 409);
  }
  meta.status = "ready";
  await store().setJSON(`meta/${id}`, meta);
  return json({ ok: true, url: `${new URL(req.url).origin}/s/${id}` });
};

export const config = { path: "/api/complete" };
