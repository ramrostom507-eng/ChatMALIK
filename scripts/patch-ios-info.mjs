import { readFile, writeFile } from 'node:fs/promises';

const plistUrl = new URL('../ios/App/App/Info.plist', import.meta.url);
let plist = await readFile(plistUrl, 'utf8');
const descriptions = [
  ['NSCameraUsageDescription', 'ChatMALIK uses the camera only when you choose to take a photo to attach to a conversation.'],
  ['NSMicrophoneUsageDescription', 'ChatMALIK uses the microphone only when you choose voice input or voice chat.'],
  ['NSSpeechRecognitionUsageDescription', 'ChatMALIK uses speech recognition only when you choose voice input.'],
  ['NSPhotoLibraryUsageDescription', 'ChatMALIK accesses photos only when you choose an image to attach to a conversation.'],
];
for (const [key, value] of descriptions) {
  if (plist.includes('<key>' + key + '</key>')) continue;
  const entry = '    <key>' + key + '</key>\n    <string>' + value + '</string>\n';
  const rootClosing = plist.lastIndexOf('</dict>');
  if (rootClosing < 0) throw new Error('The root Info.plist dictionary is not closed.');
  plist = plist.slice(0, rootClosing) + entry + plist.slice(rootClosing);
}
await writeFile(plistUrl, plist);
console.log('Added explicit privacy descriptions for optional camera, microphone, speech and photo-library access.');
