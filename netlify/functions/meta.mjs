import { json, getMeta, publicMeta } from "../lib/common.mjs";

export default async (req) => {
  const id = new URL(req.url).searchParams.get("id");
  const meta = await getMeta(id);
  if (!meta || meta.status !== "ready") return json({ error: "Not found" }, 404);
  return json(publicMeta(meta));
};

export const config = { path: "/api/meta" };
