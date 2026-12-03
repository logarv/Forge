# FORGE 2.2.1 — Vercel setup

1. Extract the complete source ZIP.
2. In GitHub, place the project files together inside the repository root, or inside one project folder such as `FORGE_Complete_Download`. Do not create a duplicate nested `FORGE_Complete_Download/FORGE_Complete_Download` folder.
3. In Vercel, import the GitHub repository.
4. Set Framework Preset to Other, Build Command to `npm run build`, Output Directory to `dist`, and Install Command to `npm install`.
5. Set Root Directory to the folder that directly contains `package.json` and `vercel.json`: use `./` if those files are at repository root, or `FORGE_Complete_Download` if they are inside that folder.
6. Deploy. The same web interface is also copied into the Android WebView bundle when `npm run build` runs.

The Vercel web/PWA version supports the same goal/session/streak/calendar/world interface. A real home-screen widget, Android launcher-icon switching and reliable background AlarmManager scheduling require installing the native Android APK. Browser reminders are best-effort while the web app is open.
