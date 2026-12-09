# English guide — Iran Basketball Pro

## 1) Install on a phone
1. Copy `iran-basketball-pro-1.0.0-release.apk` to the phone.
2. Allow "install unknown apps" for your file manager when asked.
3. Open the app — it runs in landscape. Android 7.0+ is required.
4. **If it hangs on the loading screen or shows an error:** take a screenshot (it prints the error text, WebView version and screen size) and send it. The game has not yet been tested on a physical phone.

## 2) Upload to Cafe Bazaar and Myket
1. Create a new app in each store's developer panel and upload the APK (folder `APK`).
2. Copy the texts from `Store/cafebazaar` and `Store/myket` (Persian and English): name, short description, full description, "what's new".
3. Upload the 512×512 icon from `Store/images/icon-512.png` and the 1600×900 images from `Screenshots/fa` (and `en`) — 6–9 images from number 04 onward are recommended. Banner: `Store/images/banner-en-1600x900.png`.
4. Paste the reviewer note from `reviewer-note-en.md` (or `-fa.md`) into the message-to-reviewer field.
5. Choose the age rating yourself and submit.
6. Note: Cafe Bazaar may take up to 3 working days after each submission (Thursday and Friday are not working days) and sends messages to the developer's registration e-mail. I do not know the exact character limits of the forms — check them while pasting.

## 3) Rebuild the APK
```bash
cd Source
npm ci
npm run build
node scripts/build-apk.mjs
```
- Needs Node 18+ and JDK 11+. The tools (apktool, uber-apk-signer) are downloaded from GitHub and verified by SHA-256.
- The key is read from `../Keystore/keystore.properties` by default (or the `ANDROID_KEYSTORE_*` environment variables).
- For an update, bump the version in `package.json` (versionCode is automatic = major×10000 + minor×100 + patch).
- To also get the v1 signature, `apksigner` (Android build-tools or Ubuntu's apksigner package) is needed; otherwise the APK has v2+v3 only.

## 4) Signing key (very important)
- The key is in `Keystore/`; its password is only in `KEYSTORE_INFO.txt`. Never put it on GitHub, in chats or anywhere public.
- The same key must sign every future update. If you lose it you cannot update the app. Keep at least two offline backups.
- **Honest note:** this key was created inside a cloud sandbox. If you want one that has only ever existed on your own computer, delete the `Keystore` folder before the first release, run `node scripts/make-keystore.mjs`, and rebuild the APK.

## 5) Publishing on GitHub
1. Put the `Source` folder (without `Keystore`) into a new repository; `.gitignore` ignores keys.
2. Settings → Secrets → Actions: create `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` (encode the key with `base64 -w0 iran-basketball-pro-release.jks`).
3. Run the `Android release` workflow or push a `v1.0.0` tag. **The workflow has not been executed here**; if it fails, send me the log.

## 6) Limitations
2.5D presentation (not real 3D); fictional clubs and players; no online mode, server, anti-cheat or voice commentary; traveling, double-dribble and 3-second rules are not implemented; the AAB is only produced by the workflow; the game has not been run on a physical Android phone or emulator. Full list in `README.md`.
