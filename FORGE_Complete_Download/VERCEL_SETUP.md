# FORGE web/PWA — Vercel setup

1. Extract this ZIP.
2. Put the extracted files at the root of a GitHub repository (do not put an extra `FORGE_VERCEL_WEB` folder inside the repository).
3. Import the repository in Vercel.
4. Set Framework Preset to Other, Root Directory to `./`, Build Command to `npm run build`, Output Directory to `dist`, Install Command to `npm install`.
5. Deploy. The web version works in a browser and can be installed as a PWA.

Important: the web/PWA package does not contain native Android widget, native launcher-alias switching or Android AlarmManager code. Use the complete `FORGE_FINAL_SOURCE.zip` for those Android features.
