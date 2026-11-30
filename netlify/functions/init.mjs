import { CHUNK_SIZE, store, json, env, randomId } from "../lib/common.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const password = env("UPLOAD_PASSWORD", "");
  if (password && req.headers.get("x-upload-password") !== password) {
    return json({ error: "Wrong upload password" }, 401);
  }

  const body = await req.json().catch(() => null);
  if (!body) return json({ error: "Bad request" }, 400);

  const size = Number(body.size);
  const fileName = String(body.fileName || "song.mp3").slice(0, 200);
  const title = String(body.title || fileName.replace(/\.[^.]+$/, "")).slice(0, 150);
  const type = String(body.type || "audio/mpeg");

  if (!/^audio\//.test(type) && !/\.(mp3|wav|m4a|flac|ogg)$/i.test(fileName)) {
    return json({ error: "Only audio files are allowed" }, 400);
  }
  const maxMb = Number(env("MAX_MB", "200"));
  if (!Number.isFinite(size) || size <= 0) return json({ error: "Empty file" }, 400);
  if (size > maxMb * 1024 * 1024) return json({ error: `File is over ${maxMb} MB` }, 413);

  const id = randomId(10);
  const key = randomId(32); // secret only the uploader gets, required to write chunks
  const meta = {
    id, key, title, fileName, type, size,
    chunks: Math.ceil(size / CHUNK_SIZE),
    chunkSize: CHUNK_SIZE,
    status: "uploading",
    created: new Date().toISOString(),
  };
  await store().setJSON(`meta/${id}`, meta);
  return json({ id, key, chunks: meta.chunks, chunkSize: CHUNK_SIZE });
};

export const config = { path: "/api/init" };
