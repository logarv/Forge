import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webRequired = [
  'web/index.html','web/app.js','web/styles.css','web/manifest.webmanifest','web/sw.js',
  'web/assets/icons/launcher-wake.png','web/assets/icons/launcher-action.png','web/assets/icons/launcher-study.png',
  'web/assets/icons/launcher-urgent.png','web/assets/icons/launcher-celebrate.png','web/assets/icons/launcher-recover.png'
];
const nativeRequired = [
  'android/app/src/main/AndroidManifest.xml','android/app/src/main/res/xml/kai_widget_info.xml',
  'android/app/src/main/res/layout/kai_widget.xml','android/app/src/main/java/com/kaiignis/app/MainActivity.java',
  'android/app/src/main/java/com/kaiignis/app/ForgeBridge.java','android/app/src/main/java/com/kaiignis/app/WidgetProvider.java',
  'android/app/src/main/java/com/kaiignis/app/WidgetUpdater.java','android/app/src/main/java/com/kaiignis/app/GoalScheduler.java',
  'android/app/src/main/java/com/kaiignis/app/AlarmReceiver.java','android/app/src/main/java/com/kaiignis/app/BootReceiver.java',
  'android/app/src/main/java/com/kaiignis/app/IconController.java','android/app/src/main/java/com/kaiignis/app/NotificationHelper.java',
  'android/app/src/main/java/com/kaiignis/app/AppData.java',
  'android/app/src/main/res/raw/kai_start.wav','android/app/src/main/res/raw/kai_mid.wav','android/app/src/main/res/raw/kai_urgent.wav',
  'android/app/src/main/res/drawable-nodpi/launcher_wake.png','android/app/src/main/res/drawable-nodpi/launcher_action.png',
  'android/app/src/main/res/drawable-nodpi/launcher_study.png','android/app/src/main/res/drawable-nodpi/launcher_urgent.png',
  'android/app/src/main/res/drawable-nodpi/launcher_celebrate.png','android/app/src/main/res/drawable-nodpi/launcher_recover.png'
];
const required = [...webRequired, ...(fs.existsSync(path.join(ROOT,'android')) ? nativeRequired : [])];
const missing = required.filter(p => !fs.existsSync(path.join(ROOT, p)));
if (missing.length) { console.error('Missing required files:', missing.join(', ')); process.exit(1); }
const appSource = fs.readFileSync(path.join(ROOT, 'web/app.js'), 'utf8');
if (appSource.includes("$$('.goal-editor','#goalEditors')")) {
  console.error('Regression: goal editor query must use an Element root, not a selector string.');
  process.exit(1);
}
if (!appSource.includes("const goalHost=form.querySelector('#goalEditors')")) {
  console.error('Regression: session save must resolve the goal editor host from the form.');
  process.exit(1);
}
if (!appSource.includes("Native?'ANDROID APP':'WEB APP'")) {
  console.error('Regression: platform label must show WEB APP or ANDROID APP.');
  process.exit(1);
}
const syntax = spawnSync(process.execPath, ['--check', path.join(ROOT, 'web/app.js')], { encoding: 'utf8' });
if (syntax.status !== 0) { console.error(syntax.stderr || syntax.stdout); process.exit(syntax.status || 1); }
for (const [file, parser] of [['package.json', JSON.parse], ['vercel.json', JSON.parse], ['web/manifest.webmanifest', JSON.parse]]) {
  try { parser(fs.readFileSync(path.join(ROOT, file), 'utf8')); }
  catch (error) { console.error(`${file} is invalid: ${error.message}`); process.exit(1); }
}
console.log(`Checks passed: ${webRequired.length} web/branding files${fs.existsSync(path.join(ROOT,'android')) ? ` and ${nativeRequired.length} native Android files` : ''} exist; JavaScript syntax and JSON configs are valid.`);
