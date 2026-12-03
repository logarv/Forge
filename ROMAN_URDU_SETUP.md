# FORGE 2.2.1 — Roman Urdu setup guide

## Sab se pehle ye samjhein

Aapki 3 must-have cheezein — Android home-screen widget, waqt ke mutabiq launcher icon change, aur app band hone par sound notifications — **sirf Vercel website se nahi ban sakti**. Is liye is project mein do versions hain:

1. **Vercel web/PWA:** laptop aur mobile browser par complete app interface.
2. **Native Android APK:** bilkul wahi interface, lekin Android ke asli widget, dynamic app icons aur background reminders ke saath.

Android phone par aapko full features ke liye APK install karni hogi. Vercel link web version hai.

## A. Vercel par web version

App ka naam FORGE hai aur tagline “Keep your word. Keep your streak.” hai. Purani storage key aur Android internal application ID preserve rakhe gaye hain. Naya adult male guide six gestures ke saath app, widget aur Android launcher states mein use hota hai.

1. ZIP extract karein.
2. GitHub Desktop install/open karein.
3. Apni nayi `Forge` GitHub repository clone karein.
4. Is ZIP ko extract karein. GitHub Desktop mein apni `Forge` repository ka local folder kholein. Extracted project ke andar ki tamam files aur folders apni repository ke `FORGE_Complete_Download` folder mein copy karein, agar aap Vercel mein Root Directory `FORGE_Complete_Download` rakh rahe hain. Extra `FORGE_Complete_Download/FORGE_Complete_Download` nested folder na banayein. Agar project files repository root par rakhte hain to Vercel Root Directory `./` set karein.
5. GitHub Desktop → Commit to main → Push origin.
6. Vercel auto-deploy karega. Build command `npm run build`, output folder `dist`, install command `npm install` rakhein. Root Directory wahi rakhein jahan `package.json` aur `vercel.json` directly maujood hon (current repository layout mein `FORGE_Complete_Download`).

Agar browser upload use karte hain to har folder ke andar ki files usi folder path mein create/upload karni hongi. GitHub Desktop is kaam ko zyada aasaan banata hai kyunke folders automatically preserve ho jate hain.

## B. Android APK banayein

Aapke Windows computer par:

1. Android Studio install karein.
2. Android Studio ke SDK Manager se Android SDK Platform 36 aur Build Tools 36 install karein.
3. ZIP extract kar ke project folder ke andar `BUILD_ANDROID_APK.bat` par double-click karein.
4. Pehli baar Gradle internet se download hoga; is wajah se pehli build mein internet hona zaroori hai.
5. Build successful hone par isi folder mein `FORGE_2.2.1_DEBUG.apk` banegi.
6. APK apne Android phone mein bhejein aur install karein.

Agar `.bat` se error aaye, project ke root folder mein terminal khol kar `npm run build` chalayein. Phir Android Studio → Open → project ka `android` folder select karein → Gradle Sync → Build → Build Bundle(s) / APK(s) → Build APK(s).

## C. Phone par asli widget aur reminders enable karein

1. APK open karein.
2. Settings page mein “Enable Android reminders” press karein.
3. Notifications permission allow karein.
4. Android agar “Alarms & reminders” settings khole to FORGE ke liye allow karein.
5. Phone battery settings mein FORGE ko restricted/sleeping list se hata dein, agar aapke phone mein yeh option maujood ho.
6. Home screen par blank area ko long-press karein → Widgets → FORGE → wide widget drag kar dein.

Widget current/next goal dikhata hai aur countdown Android ke native Chronometer se chalta rehta hai. Goal ke start, halfway, urgent 10-minute point aur end par native scheduler widget ko refresh karta hai.

## D. App ke andar ka system

- Har goal ki apni streak hai.
- Har session ki apni combined streak hai. Session streak tabhi barhti hai jab us din session ke tamam scheduled goals time par complete hon.
- Kisi goal ko miss karne se us goal ki streak zero hoti hai aur us session ki combined streak zero hoti hai. Doosre sessions aur doosre goals ke purane records nahi mit'te.
- Naya goal add karne se purani history reset nahi hoti. Agar aaj us goal ka time pehle hi nikal chuka ho to uska pehla valid din kal rakha jata hai.
- Same/overlap time windows ek timeline block mein merge hoti hain; har goal ka `Done` button aur streak alag rehti hai.
- Har on-time goal completion world mein ek permanent piece add karta hai.
- Jab session target (15, 30, ya custom consecutive scheduled days) complete hota hai to permanent landmark unlock hota hai. Session complete hota hai; “Start a new chapter” se woh routine fresh streak ke saath dobara chal sakti hai.
- Miss hone par earned trees/bricks/roads/landmarks delete nahi hote. Pehle se earned world rewards aur history delete nahi hoti.
- No coins, XP, streak-freeze, money penalty ya ads.

## E. Zaroori limitations (chhupayi nahi ja rahi)

- Vercel PWA khud native Android widget ya launcher icon replace nahi kar sakti; APK ke native Android project se yeh features milte hain.
- Android 12+ mein exact alarms ki access fresh install par aksar user ko manually allow karni hoti hai. Access na ho to reminders late ho sakte hain.
- Android notification permission off, DND/silent channel, force-stop ya manufacturer battery restrictions notifications ko rok sakti hain.
- Android launcher icon cache kar sakta hai; mood icon native switch hota hai, lekin launcher update show karne mein thora waqt le sakta hai.
- Data is version mein device-local hai. Phone change karne se pehle Settings → Export backup karein. Cross-device cloud sync is build ka hissa nahi.

## F. Backup

Settings → Export backup se JSON file save karein. Restore ke liye Settings → Import backup. Import existing device data ko replace karta hai; pehle backup rakhna behtar hai.
