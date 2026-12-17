import { build } from 'esbuild';
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const out = 'outputs';
await mkdir(out, { recursive: true });
const portraits = await Promise.all(
  ['maya-cross', 'julian-voss', 'priya-nair', 'theo-grant'].map(
    async (name) => {
      const bytes = await sharp('public/judges/' + name + '-sprite.png')
        .resize(1260)
        .webp({ quality: 82 })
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
      'process.env.NODE_ENV': '"production"',
    },
    target: 'es2022',
    charset: 'utf8',
  }),
  readFile('portable/arena.css', 'utf8'),
  Promise.all(
    [
      'LICENSE',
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
if (bytes > 1536 * 1024) throw Error('Exceeds BringMy package limit');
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
