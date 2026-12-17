// Generates and configures the Android project. Safe to re-run.
//   1. writes capacitor.config.json from app.config.json (or APP_URL / APP_ID / APP_NAME env vars)
//   2. creates android/ if missing, copies the bell sound and notification icon
//   3. adds permissions for notifications and exact prayer alarms
//   4. adds optional release signing (used when KEYSTORE_PATH is set)
//   5. generates icons and splash screens, then syncs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
process.chdir(root);
const run = (cmd) => { console.log(`> ${cmd}`); execSync(cmd, { stdio: 'inherit' }); };

const base = JSON.parse(fs.readFileSync('app.config.json', 'utf8'));
const cfg = {
  appId: process.env.APP_ID || base.appId,
  appName: process.env.APP_NAME || base.appName,
  url: (process.env.APP_URL || base.url).replace(/\/$/, ''),
  themeColor: base.themeColor,
};
if (!/^https:\/\//.test(cfg.url)) throw new Error('App URL must start with https://');

// Alarm sound: a song in alarm-song/ if present, otherwise the church bell.
const song = fs.readdirSync('alarm-song').find((f) => /\.(mp3|ogg|m4a|wav)$/i.test(f));
const alarmSrc = song ? path.join('alarm-song', song) : path.join('sounds', 'bell.wav');
const alarmFile = `prayer_alarm${path.extname(alarmSrc).toLowerCase()}`;
// The web app reads this tag from the user agent to know it runs inside the app, and which alarm sound
// is built in (Android keeps a channel's sound forever, so a new sound needs a new channel).
const alarmTag = crypto.createHash('sha1').update(fs.readFileSync(alarmSrc)).digest('hex').slice(0, 8);
// Firebase (parish notifications while the app is closed): mobile/google-services.json or the GOOGLE_SERVICES_JSON env var.
const gsJson = process.env.GOOGLE_SERVICES_JSON || (fs.existsSync('google-services.json') ? fs.readFileSync('google-services.json', 'utf8') : '');
let fcm = false;
if (gsJson.trim()) {
  const gs = JSON.parse(gsJson);
  const pkg = gs.client?.map((c) => c.client_info?.android_client_info?.package_name) || [];
  if (!pkg.includes(cfg.appId)) throw new Error(`google-services.json is for ${pkg.join(', ')}, but this app id is ${cfg.appId}. Add an Android app with id ${cfg.appId} in Firebase.`);
  fcm = true;
}
console.log(`Firebase notifications: ${fcm ? 'ON' : 'off (no google-services.json)'}`);
console.log(`Alarm sound: ${alarmSrc} (${alarmTag})`);

fs.writeFileSync('capacitor.config.json', JSON.stringify({
  appId: cfg.appId,
  appName: cfg.appName,
  webDir: 'www',
  appendUserAgent: `ParishConnectApp/1 alarm/${alarmTag}${fcm ? ' fcm/1' : ''}`,
  server: { url: cfg.url, errorPath: 'error.html', androidScheme: 'https' },
  android: { backgroundColor: cfg.themeColor },
  plugins: {
    LocalNotifications: { smallIcon: 'ic_stat_cross', iconColor: cfg.themeColor, sound: alarmFile },
    PushNotifications: { presentationOptions: ['badge', 'sound', 'alert'] },
    SplashScreen: { backgroundColor: cfg.themeColor },
  },
}, null, 2));
console.log(`App: ${cfg.appName} (${cfg.appId}) -> ${cfg.url}`);

if (!fs.existsSync('android')) run('npx cap add android');

if (fcm) fs.writeFileSync('android/app/google-services.json', gsJson);
else if (fs.existsSync('android/app/google-services.json')) fs.unlinkSync('android/app/google-services.json');

const res = 'android/app/src/main/res';
fs.mkdirSync(path.join(res, 'drawable'), { recursive: true });
for (const f of fs.readdirSync('res/drawable')) fs.copyFileSync(path.join('res/drawable', f), path.join(res, 'drawable', f));
const raw = path.join(res, 'raw');
fs.mkdirSync(raw, { recursive: true });
for (const f of fs.readdirSync(raw)) if (f.startsWith('prayer_alarm') || f.startsWith('prayer_bell')) fs.unlinkSync(path.join(raw, f));
fs.copyFileSync(alarmSrc, path.join(raw, alarmFile));

const manifestPath = 'android/app/src/main/AndroidManifest.xml';
let manifest = fs.readFileSync(manifestPath, 'utf8');
const perms = ['POST_NOTIFICATIONS', 'SCHEDULE_EXACT_ALARM', 'RECEIVE_BOOT_COMPLETED', 'WAKE_LOCK', 'VIBRATE', 'RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS'];
for (const p of perms) {
  const line = `<uses-permission android:name="android.permission.${p}" />`;
  if (!manifest.includes(`android.permission.${p}"`)) manifest = manifest.replace('</manifest>', `    ${line}\n</manifest>`);
}
fs.writeFileSync(manifestPath, manifest);

const gradlePath = 'android/app/build.gradle';
let gradle = fs.readFileSync(gradlePath, 'utf8');
// Version: APP_VERSION (e.g. 1.0.3) and APP_VERSION_CODE (a number that must grow with every release).
if (process.env.APP_VERSION) gradle = gradle.replace(/versionName "[^"]*"/, `versionName "${process.env.APP_VERSION}"`);
if (process.env.APP_VERSION_CODE) gradle = gradle.replace(/versionCode \d+/, `versionCode ${Number(process.env.APP_VERSION_CODE)}`);
if (!gradle.includes('PARISH_SIGNING')) {
  gradle += `
// PARISH_SIGNING: sign release builds when a keystore is provided (see README-ANDROID.md)
android {
    signingConfigs {
        release {
            if (System.getenv('KEYSTORE_PATH')) {
                storeFile file(System.getenv('KEYSTORE_PATH'))
                storePassword System.getenv('KEYSTORE_PASSWORD')
                keyAlias System.getenv('KEY_ALIAS')
                keyPassword System.getenv('KEY_PASSWORD')
            }
        }
    }
    buildTypes {
        release {
            if (System.getenv('KEYSTORE_PATH')) signingConfig signingConfigs.release
        }
    }
}
`;
}
fs.writeFileSync(gradlePath, gradle);

run(`npx capacitor-assets generate --android --iconBackgroundColor "${cfg.themeColor}" --splashBackgroundColor "${cfg.themeColor}"`);
run('npx cap sync android');
console.log('\nAndroid project ready. Build with: cd android && ./gradlew assembleRelease (or assembleDebug)');
