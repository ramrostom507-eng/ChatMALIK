import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const iconUrl = new URL('../ios/App/App/Assets.xcassets/AppIcon.appiconset/', import.meta.url);
await mkdir(iconUrl, { recursive: true });
const svg = await readFile(new URL('../icons/icon.svg', import.meta.url));
const png = await sharp(svg)
  .resize(1024, 1024, { fit: 'contain' })
  .flatten({ background: '#061A35' })
  .png()
  .toBuffer();
await writeFile(new URL('AppIcon-1024.png', iconUrl), png);
const contents = {
  images: [
    {
      filename: 'AppIcon-1024.png',
      idiom: 'universal',
      platform: 'ios',
      size: '1024x1024'
    }
  ],
  info: { author: 'xcode', version: 1 }
};
await writeFile(new URL('Contents.json', iconUrl), JSON.stringify(contents, null, 2) + '\n');
console.log('Generated the 1024px ChatMALIK iOS app icon from the approved SVG brand asset.');
