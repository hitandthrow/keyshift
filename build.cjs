// All browser resources, including font data, are embedded at build time.
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { buildSync } = require('esbuild');
const read = (path) => fs.readFileSync(path, 'utf8');
const base64 = (path) => fs.readFileSync(path).toString('base64');
const digest = (data, encoding) => createHash('sha256').update(data).digest(encoding);

const { outputFiles } = buildSync({
  entryPoints: ['src/app.js'],
  bundle: true,
  write: false,
  platform: 'browser',
  target: 'es2020',
  minify: true,
  legalComments: 'none',
});
const script = outputFiles[0].text.trim().replace(/<\/script/gi, '<\\/script');
const notices = [
  'jsqr/LICENSE',
  'qrcode/license',
  'dijkstrajs/LICENSE.md',
  'fflate/LICENSE',
  'lucide-static/LICENSE',
  '@fontsource-variable/inter/LICENSE',
]
  .map((file) => file + '\n' + read('node_modules/' + file))
  .join('\n\n');
const credits = read('LICENSE') + '\nThird-party notices\n' + notices;
const font = base64('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2');
function svgIcon(_, id) {
  return read('node_modules/lucide-static/icons/' + id + '.svg')
    .replace(/<!--[\s\S]*?-->/, '')
    .replace('<svg', '<svg aria-hidden="true"')
    .trim();
}
const html = read('src/layout.html')
  .replace(/\[([a-z0-9-]+)\]/g, svgIcon)
  .replace('__CSS__', () => read('src/style.css'))
  .replace('__FONT__', font)
  .replace('__MARK__', () => read('src/mark.svg'))
  .replace('__ICON__', base64('src/mark.svg'))
  .replace('__ART__', () => read('src/art.svg'))
  .replace('__HASH__', digest(script, 'base64'))
  .replace('__JS__', () => script)
  .replace('</body>', () => '<!--\n' + credits.replace(/--/g, '- -') + '\n-->\n</body>');
if (/__(CSS|FONT|JS|HASH|ART|ICON|MARK)__/.test(html)) throw Error('Incomplete template');
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/Keyshift.html', html);
const checksum = digest(html, 'hex') + '  Keyshift.html\n';
fs.writeFileSync('dist/SHA256SUMS.txt', checksum);
console.log(checksum);
