# Parish Connect: Android app

The Android app is a thin shell around the website (default `https://catholic.jobtins.com`).
Everything members see comes from the server, so most changes need **no new app build**.
Rebuild only to change the app name or icon, the alarm sound, or the website address.

What the app adds on top of the website:
- **Prayer alarms.** They ring at the times members set under *Me → Prayer reminders*, even when the app is closed. Tapping one opens the prayer, plays the parish song, then reads the prayer aloud.
- **Pray without data.** Prayers are saved on the phone, including *Me → Save prayers for offline*.
- An app icon, a splash screen and full-screen use.

## 1. One-time: create your signing key (on your VPS)

Android only installs an update over the old app if both builds are signed with the **same key**.
Make the key once and keep it safe. If you lose it, every member has to uninstall and reinstall.

```bash
mkdir -p ~/parish-key && cd ~/parish-key
openssl req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -days 10950 -nodes -subj "/CN=Parish Connect"
openssl pkcs12 -export -in cert.pem -inkey key.pem -name parishconnect -out release.p12 \
  -keypbe AES-256-CBC -certpbe AES-256-CBC -macalg sha256
#   ^ it asks for a password twice: choose a strong one and write it down
rm key.pem cert.pem
base64 -w0 release.p12; echo
```

Copy the long line that `base64` prints. Then in GitHub, open the repo → **Settings → Secrets and variables → Actions → New repository secret** and add three secrets:

| Name | Value |
|---|---|
| `KEYSTORE_BASE64` | the long line from `base64` |
| `KEYSTORE_PASSWORD` | the password you chose |
| `KEY_ALIAS` | `parishconnect` |

Back up `~/parish-key/release.p12` and its password somewhere safe, for example on a flash drive. Never commit it to Git.

## Optional: phone notifications for parish news (Firebase)
1. Go to console.firebase.google.com and create a free project.
2. Add an **Android app** with package name `com.jobtins.parishconnect`, then download `google-services.json`.
3. In GitHub, add a secret named `GOOGLE_SERVICES_JSON` and paste the whole file's contents into it.
4. In Firebase, go to Project settings → Service accounts → **Generate new private key**. Paste that file's contents into the app under **Platform → Notifications**.
5. Rebuild the app (step 2 below).

Without Firebase, the app still shows news in its bell, but the phone won't ring for news while the app is closed. Prayer alarms always work, because they don't depend on Firebase.

## 2. Build the app

1. In GitHub, open the repo → **Actions → Build Android app → Run workflow**.
2. Enter the website address and a version, for example `1.0.0`. Use a higher version each time you rebuild.
3. When the run finishes (about 6 to 10 minutes), open it and download the file under **Artifacts**. Unzip it to get `parish-connect-1.0.0.apk`.

Without the signing secrets, the build still works, but it makes a **test APK** (`…-test.apk`) that can't be updated in place.

## 3. Publish it to members

Sign in as platform owner → **Android app** → upload the APK, then add the version and "what's new" notes.
Members download it from **/download**, which is linked from their *Me* page.

## Optional: your own alarm sound

By default the alarm rings a church bell. To use a short hymn instead, put one audio file (mp3, ogg, m4a or wav, about 30 to 60 seconds) in `mobile/alarm-song/`, commit it, and rebuild. Use a recording you have the right to use.
Separately, each parish's own song, set in *Admin → Parish settings*, plays when the member taps the alarm. That song doesn't need a rebuild.

## Optional: change the name, icon or website
- The name, app id and website are in `mobile/app.config.json`. Don't change `appId` after members have installed the app, because Android would treat it as a different app.
- The icons are in `mobile/assets/` (`icon-only.png`, `icon-foreground.png`, `icon-background.png`, `splash.png`).

## Building on your own computer (optional)
You need Node 22, JDK 21 and Android Studio. Then run:
```bash
cd mobile && npm ci && npm run setup:android
cd android && ./gradlew assembleDebug
```
