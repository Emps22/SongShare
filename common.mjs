import { getStore } from "@netlify/blobs";

// Netlify Functions cap request/response bodies at ~6 MB, so songs are
// stored and served in 3 MB pieces and stitched back together in the browser.
export const CHUNK_SIZE = 3 * 1024 * 1024;

export const store = () => getStore({ name: "songs", consistency: "strong" });

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });

export const env = (k, d) => {
  try { return Netlify.env.get(k) ?? d; } catch { return process.env[k] ?? d; }
};

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
export const randomId = (len = 10) => {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
};

export const validId = (id) => typeof id === "string" && /^[A-Za-z0-9]{6,40}$/.test(id);

export const getMeta = async (id) =>
  validId(id) ? store().get(`meta/${id}`, { type: "json" }) : null;

export const publicMeta = ({ key, ...rest }) => rest;
