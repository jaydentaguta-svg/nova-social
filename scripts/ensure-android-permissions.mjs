import { readFile, writeFile } from 'node:fs/promises';

const manifestPath = 'android/app/src/main/AndroidManifest.xml';
let manifest = await readFile(manifestPath, 'utf8');
const permissions = [
  'android.permission.CAMERA',
  'android.permission.RECORD_AUDIO',
  'android.permission.MODIFY_AUDIO_SETTINGS',
  'android.permission.READ_CONTACTS',
];
for (const permission of permissions) {
  if (!manifest.includes(permission)) {
    manifest = manifest.replace(
      '<application',
      `<uses-permission android:name="${permission}" />\n    <application`
    );
  }
}
if (!manifest.includes('android.hardware.camera.any')) {
  manifest = manifest.replace(
    '<application',
    '<uses-feature android:name="android.hardware.camera.any" android:required="false" />\n    <application'
  );
}
await writeFile(manifestPath, manifest);
console.log('NOVA camera and microphone permissions added to AndroidManifest.xml');
