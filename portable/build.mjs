import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const out = 'outputs';
await mkdir(out, { recursive: true });
// Keep both full recordings inside the offline sandbox. Pin the Ogg serial
// so a repeat build on the same toolchain produces the same trusted digest.
function recording(name) {
  const data = execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-i',
      'public/audio/' + name + '.mp3',
      '-vn',
      '-map_metadata',
      '-1',
      '-ac',
      '1',
      '-ar',
      '24000',
      '-c:a',
      'libopus',
      '-b:a',
      '12000',
      '-vbr',
      'constrained',
      '-frame_duration',
      '60',
      '-fflags',
      '+bitexact',
      '-flags:a',
      '+bitexact',
      '-serial_offset',
      '1',
      '-f',
      'ogg',
      'pipe:1',
    ],
    { maxBuffer: 2000000 },
  );
  return data.toString('base64');
}
const tracks = {
  cinematic: recording('elevenlabs-cinematic'),
  game: recording('red-button-countdown'),
};
const [arena, mic] = await Promise.all(
  ['room', 'microphone'].map(async (key, i) => {
    const data = await sharp('public/arena-' + key + '-v2.png')
      .resize(i ? 190 : 1440)
      .webp({ quality: 73 })
      .toBuffer();
    return 'data:image/webp;base64,' + data.toString('base64');
  }),
);
const portraits = await Promise.all(
  ['maya-cross', 'julian-voss', 'priya-nair', 'theo-grant'].map(
    async (name) => {
      const bytes = await sharp('public/judges/' + name + '-sprite.png')
        .resize(924)
        .webp({ quality: 74 })
        .toBuffer();
      return 'data:image/webp;base64,' + bytes.toString('base64');
    },
  ),
);
const [js, css, license] = await Promise.all([
  build({
    entryPoints: ['portable/main.tsx'],
    bundle: true,
    write: false,
    minify: true,
    legalComments: 'inline',
    define: {
      PORTRAITS: JSON.stringify(portraits),
      REACTIONS: JSON.stringify(
        'data:image/webp;base64,' +
          (
            await sharp('public/judges/judge-reactions-sprite.png')
              .resize(740)
              .webp({ quality: 65 })
              .toBuffer()
          ).toString('base64'),
      ),
      TRACKS: JSON.stringify(tracks),
      STAGE: JSON.stringify({ arena, mic }),
      'process.env.NODE_ENV': '"production"',
    },
    target: 'es2022',
    charset: 'utf8',
  }),
  Promise.all(
    ['arena', 'stage'].map((name) =>
      readFile('portable/' + name + '.css', 'utf8'),
    ),
  ).then((parts) => parts.join('\n')),
  Promise.all(
    [
      'LICENSE',
      'AUDIO_ASSET_NOTICE.md',
      ...['react', 'react-dom', 'scheduler', 'lucide-react'].map(
        (name) => 'node_modules/' + name + '/LICENSE',
      ),
    ].map(async (path) => path + '\n' + (await readFile(path, 'utf8'))),
  ).then((parts) => parts.join('\n\n')),
]);
const html = (
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' +
  '<title>Pitch the AI</title><style>' +
  css +
  '</style></head><body><div id="root"></div><!--' +
  license +
  '--><script>' +
  js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') +
  '</script></body></html>'
).replaceAll('\r\n', '\n');
const manifest = {
  schema: 1,
  kind: 'game',
  name: 'Pitch the AI',
  category: 'Games',
  color: 'sunset',
  description:
    'Pitch your idea to four judges. Rehearse on your own or invite your WebMCP agent to run the panel.',
  html,
};
const bytes = Buffer.byteLength(JSON.stringify(html));
if (bytes > 1536 * 1024) throw Error('Exceeds BringMy package limit: ' + bytes);
await Promise.all([
  writeFile(out + '/Pitch-the-AI.html', html),
  writeFile(
    out + '/Pitch-the-AI.bringmy.json',
    JSON.stringify({ format: 'bringmy.app/1', manifest }, null, 2),
  ),
]);
console.log(
  bytes,
  'encoded bytes. SHA-256',
  createHash('sha256').update(html).digest('hex'),
);
