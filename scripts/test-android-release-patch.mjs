import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const dir = await mkdtemp(join(tmpdir(), 'chatmalik-gradle-test-'));
try {
  const gradlePath = join(dir, 'build.gradle');
  const keystorePath = join(dir, 'test-upload-key.jks');
  await writeFile(keystorePath, 'test-only-keystore-placeholder');
  const fakeGradle = [
    "plugins { id 'com.android.application' }",
    "android {",
    "    namespace 'com.wowmarket.chatmalik'",
    "    compileSdk rootProject.ext.compileSdkVersion",
    "    defaultConfig {",
    "        applicationId 'com.wowmarket.chatmalik'",
    "        minSdkVersion 23",
    "        targetSdkVersion rootProject.ext.targetSdkVersion",
    "        versionCode 1",
    '        versionName "1.0"',
    "    }",
    "    buildTypes {",
    "        release {",
    "            minifyEnabled false",
    "        }",
    "    }",
    "}",
  ].join("\n");
  await writeFile(gradlePath, fakeGradle);
  const scriptPath = fileURLToPath(new URL('./patch-android-release.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [scriptPath], {
    encoding: 'utf8',
    env: {
      ...process.env,
      ANDROID_GRADLE_FILE: gradlePath,
      ANDROID_UPLOAD_KEYSTORE: keystorePath,
      ANDROID_UPLOAD_STORE_PASSWORD: 'test-only',
      ANDROID_UPLOAD_KEY_ALIAS: 'test-alias',
      ANDROID_UPLOAD_KEY_PASSWORD: 'test-only',
      ANDROID_VERSION_NAME: '1.2.3',
      ANDROID_VERSION_CODE: '7',
    },
  });
  if (result.status !== 0) throw new Error(result.stderr || result.stdout || 'Gradle patcher failed.');
  const output = await readFile(gradlePath, 'utf8');
  for (const [label, pattern] of [
    ['compile SDK 36', /compileSdk(?:Version)?\s+36/],
    ['target SDK 36', /targetSdkVersion\s+36/],
    ['version code', /versionCode\s+7/],
    ['version name', /versionName\s+"1\.2\.3"/],
    ['release signing config', /signingConfigs\s*\{[\s\S]*?release\s*\{[\s\S]*?ANDROID_UPLOAD_KEYSTORE/],
    ['release build signed with upload key', /buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?signingConfig\s+signingConfigs\.release/],
  ]) {
    if (!pattern.test(output)) throw new Error('Missing expected Gradle setting: ' + label);
  }
  console.log('Android release patch test passed: API 36, versioning and upload-key signing.');
} finally {
  await rm(dir, { recursive: true, force: true });
}
