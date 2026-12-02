# UGC Studio

Make realistic AI "UGC" product videos: product → AI creator photo → 8-second talking video.

- Creator photos: Nano Banana Pro (≈18 kie.ai credits each)
- Talking videos: Google Veo 3.1 with voice (Fast is the default; Best quality costs more)
- Your kie.ai key stays on the server; the app is password protected.

## Deploy on Railway

1. In Railway: **New Project → Deploy from GitHub repo →** pick `tobyallerton/index.html`.
2. Open the service → **Settings → Root Directory** → set it to `ugc-studio`.
3. **Variables** → add:
   - `KIE_API_KEY` = your key from kie.ai (API Key page)
   - `APP_PASSWORD` = any password you choose (you'll type this to log in)
4. **Settings → Networking → Generate Domain**. Open that link and log in.

No build step or database is needed. Generated files are stored on kie.ai temporarily, so download the videos you want to keep.

## Run locally

```bash
KIE_API_KEY=your_key APP_PASSWORD=pick_one node server.js
```

Then open http://localhost:3000.

## Tweaking the prompts

The prompt templates are `imagePrompt()` and `videoPrompt()` in `public/index.html`.
You can also edit the exact prompt for a single run under **Edit the exact prompts** in the app.
