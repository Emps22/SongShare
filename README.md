# Song Share 🎵

Upload a Suno MP3/WAV → get a link like `https://your-site.netlify.app/s/Ab3dE9xYzQ`.
Anyone with the link can play or download the song in their browser. Pasting the link on LinkedIn shows a preview card with the song title.

## Deploy (pick one)

### Option A: GitHub + Netlify (easiest to keep updated)
1. Create a new GitHub repo and upload everything in this folder.
2. In Netlify: **Add new site → Import an existing project →** pick the repo.
3. Leave the build settings as they are (Netlify reads `netlify.toml`) and click **Deploy**.

### Option B: Netlify CLI
```bash
npm install
npx netlify-cli login
npx netlify-cli deploy --prod
```

> ⚠️ Dragging the folder onto Netlify Drop **won't work**, because Drop doesn't deploy the server functions.

## Strongly recommended: set an upload password
Otherwise anyone who finds your site can upload files to it.
Netlify → **Site configuration → Environment variables → Add**:

| Key | Value |
|---|---|
| `UPLOAD_PASSWORD` | anything you like |
| `MAX_MB` *(optional)* | max file size in MB (default 200) |

Redeploy after adding them. Only you type the password; people listening never need it.

## How it works
Netlify Functions can only send about 6 MB per request, so the browser splits the song into 3 MB pieces, uploads them to **Netlify Blobs** (free storage built into Netlify), and the share page downloads the pieces and puts them back together.

- `public/index.html`: upload page
- `netlify/functions/share.mjs`: the `/s/:id` listening page, with LinkedIn/OG preview tags
- `netlify/functions/init|chunk|complete|meta.mjs`: upload/download API

## Deleting a song
Netlify → your site → **Blobs** → `songs` store → delete `meta/<id>` and the `chunk/<id>/…` entries.
