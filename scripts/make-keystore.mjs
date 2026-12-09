// Creates a fresh, app-specific release key (JKS, RSA 4096, ~33 years). NEVER commit the output.
// Usage: node scripts/make-keystore.mjs [outDir]   (default: ../Keystore, outside the repository)
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2] || path.join(root, '..', 'Keystore'));
const jks = path.join(out, 'iran-basketball-pro-release.jks');
if (fs.existsSync(jks)) { console.error('Keystore already exists: ' + jks + '\nRefusing to overwrite — losing/overwriting the key means you can never update the app.'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const pass = crypto.randomBytes(24).toString('base64url');
const alias = 'iranbasketballpro';
const dname = 'CN=Hamid Yarali, OU=Iran Basketball Pro, O=Hamid Yarali';
execFileSync('keytool', ['-genkeypair', '-keystore', jks, '-storetype', 'JKS', '-alias', alias, '-keyalg', 'RSA', '-keysize', '4096', '-validity', '12000', '-dname', dname, '-storepass', pass, '-keypass', pass], { stdio: 'pipe' });
const list = execFileSync('keytool', ['-list', '-v', '-keystore', jks, '-storepass', pass, '-alias', alias]).toString();
const sha256 = /SHA256:\s*([0-9A-F:]+)/i.exec(list)[1];
const valid = /Valid from:.*$/m.exec(list)[0];
fs.writeFileSync(path.join(out, 'keystore.properties'), 'storeFile=' + jks + '\nstorePassword=' + pass + '\nkeyAlias=' + alias + '\nkeyPassword=' + pass + '\n');
fs.writeFileSync(path.join(out, 'KEYSTORE_INFO.txt'),
`!!! CONFIDENTIAL — DO NOT SHARE, DO NOT COMMIT TO GITHUB !!!
فایل محرمانه — این کلید را جایی منتشر نکنید و روی گیت‌هاب نگذارید.

This is the release signing key of "Iran Basketball Pro" (com.hamidyarali.iranbasketballpro).
Every future update MUST be signed with this same key. If you lose it, you can no longer update the app
on Cafe Bazaar / Myket / any store. Keep at least two offline backups.
اگر این کلید گم شود دیگر نمی‌توانید آپدیت منتشر کنید. دست‌کم دو نسخهٔ پشتیبان نگه دارید.

File      : ${path.basename(jks)}
Type      : JKS, RSA 4096-bit, SHA256withRSA
Alias     : ${alias}
Password  : ${pass}      (store password = key password)
Owner     : ${dname}
${valid}
SHA-256   : ${sha256}

Created inside a cloud sandbox by the assistant. If you prefer a key that has only ever existed on your own
computer, delete this one BEFORE the first store release and run:  node scripts/make-keystore.mjs
(then rebuild the APK with: node scripts/build-apk.mjs).
`);
console.log('Keystore created in ' + out + '\nSHA-256: ' + sha256);
