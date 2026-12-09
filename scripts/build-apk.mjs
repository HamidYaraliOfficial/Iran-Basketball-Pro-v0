// Offline APK build (no Android SDK / Gradle / Google Maven needed):
//   web bundle -> apktool template (decoded WebView shell) -> apktool b (bundled aapt2) -> uber-apk-signer (v1+v2+v3, zipalign)
// Requires Node 18+, JDK 11+. Tools are downloaded from GitHub Releases and pinned by SHA-256.
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const TOOLS = [
  { file: 'apktool_2.11.1.jar', url: 'https://github.com/iBotPeaches/Apktool/releases/download/v2.11.1/apktool_2.11.1.jar', sha: '56d59c524fc764263ba8d345754d8daf55b1887818b15cd3b594f555d249e2db' },
  { file: 'uber-apk-signer-1.3.0.jar', url: 'https://github.com/patrickfav/uber-apk-signer/releases/download/v1.3.0/uber-apk-signer-1.3.0.jar', sha: 'e1299fd6fcf4da527dd53735b56127e8ea922a321128123b9c32d619bba1d835' },
];
const sha256 = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });
const [maj, min, pat] = pkg.version.split('.').map(Number);
const versionCode = maj * 10000 + min * 100 + pat;

async function ensureTools() {
  fs.mkdirSync(path.join(root, 'tools'), { recursive: true });
  for (const t of TOOLS) {
    const f = path.join(root, 'tools', t.file);
    if (!fs.existsSync(f) || sha256(f) !== t.sha) {
      console.log('downloading ' + t.file);
      const res = await fetch(t.url); if (!res.ok) throw new Error('download failed: ' + t.url);
      fs.writeFileSync(f, Buffer.from(await res.arrayBuffer()));
    }
    if (sha256(f) !== t.sha) throw new Error('SHA-256 mismatch for ' + t.file + ' — refusing to use it');
  }
}
function readKeystore() {
  const p = process.env.KEYSTORE_PROPERTIES || path.join(root, '..', 'Keystore', 'keystore.properties');
  let props = {};
  if (process.env.ANDROID_KEYSTORE_FILE) props = { storeFile: process.env.ANDROID_KEYSTORE_FILE, storePassword: process.env.ANDROID_KEYSTORE_PASSWORD, keyAlias: process.env.ANDROID_KEY_ALIAS, keyPassword: process.env.ANDROID_KEY_PASSWORD };
  else if (fs.existsSync(p)) for (const l of fs.readFileSync(p, 'utf8').split(/\r?\n/)) { const m = /^([^=#]+)=(.*)$/.exec(l); if (m) props[m[1].trim()] = m[2]; }
  else throw new Error('No release keystore found. Run: node scripts/make-keystore.mjs  (or set ANDROID_KEYSTORE_* env vars). Refusing to build with a debug key.');
  for (const k of ['storeFile', 'storePassword', 'keyAlias', 'keyPassword']) if (!props[k]) throw new Error('keystore property missing: ' + k);
  if (!process.env.ANDROID_KEYSTORE_FILE) props.storeFile = path.resolve(path.dirname(p), props.storeFile);
  if (/debug/i.test(path.basename(props.storeFile)) || /androiddebugkey/i.test(props.keyAlias)) throw new Error('Debug keystore rejected.');
  return props;
}
function certInfo(ks) {
  const out = execFileSync('keytool', ['-list', '-v', '-keystore', ks.storeFile, '-storepass', ks.storePassword, '-alias', ks.keyAlias]).toString();
  if (/Android Debug/i.test(out)) throw new Error('Keystore certificate is the Android Debug certificate — rejected.');
  return { sha256: /SHA256:\s*([0-9A-F:]+)/i.exec(out)[1], owner: /Owner:\s*(.*)/.exec(out)[1] };
}

await ensureTools();
if (!process.argv.includes('--skip-web')) run('node', [path.join(root, 'scripts/build.mjs')]);
const ks = readKeystore(); const cert = certInfo(ks);
const B = path.join(root, 'build'); fs.rmSync(B, { recursive: true, force: true }); fs.mkdirSync(B, { recursive: true });
const src = path.join(B, 'apk-src');
fs.cpSync(path.join(root, 'android', 'apktool-template'), src, { recursive: true });
fs.cpSync(path.join(root, 'www'), path.join(src, 'assets', 'www'), { recursive: true });
fs.rmSync(path.join(src, 'assets', 'www', 'LICENSE-fonts.txt'), { force: true });
fs.copyFileSync(path.join(root, 'src', 'fonts', 'OFL.txt'), path.join(src, 'assets', 'www', 'fonts', 'OFL.txt'));
let yml = fs.readFileSync(path.join(src, 'apktool.yml'), 'utf8');
yml = yml.replace(/versionCode: .*/, 'versionCode: ' + versionCode).replace(/versionName: .*/, 'versionName: ' + pkg.version).replace(/targetSdkVersion: .*/, 'targetSdkVersion: 34');
fs.writeFileSync(path.join(src, 'apktool.yml'), yml);
const unsigned = path.join(B, 'unsigned.apk');
run('java', ['-jar', path.join(root, 'tools', TOOLS[0].file), 'b', '--use-aapt2', '-o', unsigned, src]);
const signedDir = path.join(B, 'signed');
run('java', ['-jar', path.join(root, 'tools', TOOLS[1].file), '-a', unsigned, '--ks', ks.storeFile, '--ksAlias', ks.keyAlias, '--ksPass', ks.storePassword, '--ksKeyPass', ks.keyPassword, '--out', signedDir, '--allowResign', '--verifySha256', cert.sha256.replace(/:/g, '').toLowerCase()]);
const signed = fs.readdirSync(signedDir).find((f) => f.endsWith('.apk') && !f.includes('unsigned-debug'));
const outDir = path.join(root, 'dist'); fs.mkdirSync(outDir, { recursive: true });
const final = path.join(outDir, 'iran-basketball-pro-' + pkg.version + '-release.apk');
fs.copyFileSync(path.join(signedDir, signed), final);
const apksigner = ['/usr/lib/android-sdk/build-tools/debian/apksigner', 'apksigner'].find((p) => spawnSync(p, ['--version']).status === 0);
// uber-apk-signer signs v2+v3 for minSdk >= 24. Re-sign the (already zip-aligned) file with the same key so that v1 (JAR) is present too.
if (apksigner) {
  const tmp = final + '.tmp.apk';
  run(apksigner, ['sign', '--ks', ks.storeFile, '--ks-key-alias', ks.keyAlias, '--ks-pass', 'env:KS_PASS', '--key-pass', 'env:KEY_PASS', '--v1-signing-enabled', 'true', '--v2-signing-enabled', 'true', '--v3-signing-enabled', 'true', '--min-sdk-version', '23', '--out', tmp, final], { env: { ...process.env, KS_PASS: ks.storePassword, KEY_PASS: ks.keyPassword } });
  fs.renameSync(tmp, final); fs.rmSync(final + '.tmp.apk.idsig', { force: true }); fs.rmSync(final + '.idsig', { force: true });
} else console.warn('apksigner not found: APK keeps v2+v3 signatures only (v1 missing). Install Android build-tools to add v1.');
fs.writeFileSync(final + '.sha256', sha256(final) + '  ' + path.basename(final) + '\n');

// ---- verification
let report = 'APK: ' + path.basename(final) + '\nversionName: ' + pkg.version + '\nversionCode: ' + versionCode + '\nSHA-256 (file): ' + sha256(final) + '\nExpected signer SHA-256: ' + cert.sha256 + '\nOwner: ' + cert.owner + '\n';
if (apksigner) {
  const v = spawnSync(apksigner, ['verify', '--verbose', '--print-certs', '--min-sdk-version', '23', '-Werr', final]).stdout.toString();
  report += '\n' + v;
  if (/Android Debug/i.test(v)) throw new Error('APK is signed with the Android Debug certificate!');
  if (!/Verified using v2 scheme \(APK Signature Scheme v2\): true/.test(v)) throw new Error('APK is not v2-signed!');
  if (!/Verified using v3 scheme \(APK Signature Scheme v3\): true/.test(v)) throw new Error('APK is not v3-signed!');
  if (!/Verified using v1 scheme \(JAR signing\): true/.test(v)) throw new Error('APK is not v1-signed!');
  if (/Debug/i.test(v.split('\n').filter((l) => /DN:/.test(l)).join(''))) throw new Error('debug certificate DN');
} else console.warn('apksigner not found: could not run the extra verification step');
fs.writeFileSync(final.replace(/\.apk$/, '.CERTIFICATE.txt'), report);
console.log('\n' + report + '\nOK -> ' + final);
