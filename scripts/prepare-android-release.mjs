import { readFile, writeFile } from 'node:fs/promises';

const gradlePath = 'android/app/build.gradle';
let gradle = await readFile(gradlePath, 'utf8');
const runNumber = Number(process.env.GITHUB_RUN_NUMBER || 2);
if (!Number.isInteger(runNumber) || runNumber < 1) throw new Error('A valid Android version code is required.');
const versionCode = Math.max(2, runNumber);
const versionName = '1.0.' + runNumber;

if (!/versionCode\\s+\\d+/.test(gradle)) throw new Error('Could not find Android versionCode in generated Gradle file.');
if (!/versionName\\s+["'][^"']+["']/.test(gradle)) throw new Error('Could not find Android versionName in generated Gradle file.');
gradle = gradle.replace(/versionCode\\s+\\d+/, 'versionCode ' + versionCode);
gradle = gradle.replace(/versionName\\s+["'][^"']+["']/, 'versionName "' + versionName + '"');

if (!gradle.includes('signingConfigs {')) {
  const signing = `signingConfigs {
        release {
            storeFile file("nova-release.keystore")
            storePassword System.getenv("NOVA_ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("NOVA_ANDROID_KEY_ALIAS")
            keyPassword System.getenv("NOVA_ANDROID_KEY_PASSWORD")
        }
    }
    `;
  gradle = gradle.replace(/buildTypes\\s*\\{/, signing + 'buildTypes {');
}
if (!/buildTypes\\s*\\{\\s*release\\s*\\{\\s*signingConfig\\s+signingConfigs\\.release/.test(gradle)) {
  gradle = gradle.replace(/(buildTypes\\s*\\{\\s*release\\s*\\{)/, '$1\\n            signingConfig signingConfigs.release');
}
await writeFile(gradlePath, gradle);
console.log('Configured stable NOVA signing; application version ' + versionName + ' (' + versionCode + ').');
