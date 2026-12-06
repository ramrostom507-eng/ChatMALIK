import { readFile, writeFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const gradlePath = process.env.ANDROID_GRADLE_FILE || fileURLToPath(new URL('../android/app/build.gradle', import.meta.url));
const keystorePath = process.env.ANDROID_UPLOAD_KEYSTORE;
const storePassword = process.env.ANDROID_UPLOAD_STORE_PASSWORD;
const keyAlias = process.env.ANDROID_UPLOAD_KEY_ALIAS;
const keyPassword = process.env.ANDROID_UPLOAD_KEY_PASSWORD;
if (!keystorePath || !storePassword || !keyAlias || !keyPassword) {
  throw new Error('Android release signing secrets are incomplete. Configure all four ANDROID_UPLOAD_* GitHub secrets.');
}
await stat(keystorePath);

const versionCode = Number(process.env.ANDROID_VERSION_CODE || '1');
const versionName = String(process.env.ANDROID_VERSION_NAME || '1.0.0').trim();
if (!Number.isSafeInteger(versionCode) || versionCode < 1 || versionCode > 2100000000) {
  throw new Error('ANDROID_VERSION_CODE must be an integer from 1 to 2100000000.');
}
if (!/^[0-9A-Za-z][0-9A-Za-z.+_-]{0,49}$/.test(versionName)) {
  throw new Error('ANDROID_VERSION_NAME contains unsupported characters.');
}

let gradle = await readFile(gradlePath, 'utf8');
function findBlock(source, openingPattern) {
  const match = openingPattern.exec(source);
  if (!match) throw new Error('Could not locate Android Gradle block for ' + openingPattern + '. Source preview: ' + source.slice(0, 500));
  const open = source.indexOf('{', match.index);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}' && --depth === 0) return { matchStart: match.index, start: open, end: i };
  }
  throw new Error('Unclosed Android Gradle block.');
}

const androidBlock = findBlock(gradle, /\bandroid\s*\{/);
let android = gradle.slice(androidBlock.start + 1, androidBlock.end);
android = android.replace(/^\s*compileSdkVersion\s+[^;\n]+/m, 'compileSdkVersion 36')
  .replace(/^\s*compileSdk\s+[^;\n]+/m, 'compileSdk 36');
const defaultBlock = findBlock(android, /\bdefaultConfig\s*\{/);
let defaults = android.slice(defaultBlock.start + 1, defaultBlock.end);
if (/^\s*targetSdkVersion\s+[^;\n]+/m.test(defaults)) defaults = defaults.replace(/^\s*targetSdkVersion\s+[^;\n]+/m, '        targetSdkVersion 36');
else if (/^\s*targetSdk\s+[^;\n]+/m.test(defaults)) defaults = defaults.replace(/^\s*targetSdk\s+[^;\n]+/m, '        targetSdk 36');
else defaults += '\n        targetSdkVersion 36\n';
defaults = defaults.replace(/^\s*versionCode\s+\d+/m, '        versionCode ' + versionCode);
if (/^\s*versionName\s+["'][^"']*["']/m.test(defaults)) defaults = defaults.replace(/^\s*versionName\s+["'][^"']*["']/m, '        versionName "' + versionName + '"');
else defaults += '\n        versionName "' + versionName + '"\n';
android = android.slice(0, defaultBlock.start + 1) + defaults + android.slice(defaultBlock.end);

const releaseSigning = `
        release {
            storeFile file(System.getenv("ANDROID_UPLOAD_KEYSTORE"))
            storePassword System.getenv("ANDROID_UPLOAD_STORE_PASSWORD")
            keyAlias System.getenv("ANDROID_UPLOAD_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_UPLOAD_KEY_PASSWORD")
        }
    `;
const signingConfigsBlock = /\bsigningConfigs\s*\{/;
if (!signingConfigsBlock.test(android)) {
  const buildTypes = findBlock(android, /\bbuildTypes\s*\{/);
  android = android.slice(0, buildTypes.matchStart) + '\n    signingConfigs {\n' + releaseSigning + '\n    }\n' + android.slice(buildTypes.matchStart);
} else {
  const signingBlock = findBlock(android, signingConfigsBlock);
  let configs = android.slice(signingBlock.start + 1, signingBlock.end);
  if (!/\brelease\s*\{/.test(configs)) configs += '\n' + releaseSigning;
  android = android.slice(0, signingBlock.start + 1) + configs + android.slice(signingBlock.end);
}
const buildTypesBlock = findBlock(android, /\bbuildTypes\s*\{/);
let buildTypes = android.slice(buildTypesBlock.start + 1, buildTypesBlock.end);
const releaseBlock = findBlock(buildTypes, /\brelease\s*\{/);
let release = buildTypes.slice(releaseBlock.start + 1, releaseBlock.end);
release = release.replace(/^\s*signingConfig\s+[^;\n]+;?\s*$/gm, '');
release = '\n            signingConfig signingConfigs.release\n' + release;
buildTypes = buildTypes.slice(0, releaseBlock.start + 1) + release + buildTypes.slice(releaseBlock.end);
android = android.slice(0, buildTypesBlock.start + 1) + buildTypes + android.slice(buildTypesBlock.end);
gradle = gradle.slice(0, androidBlock.start + 1) + android + gradle.slice(androidBlock.end);

await writeFile(gradlePath, gradle);
console.log('Configured signed ChatMALIK Android release: versionCode=' + versionCode + ', versionName=' + versionName + ', targetSdk=36.');
