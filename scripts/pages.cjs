// Build a static GitHub Pages site from the checked-in release. The downloadable
// version and its Content Security Policy remain byte-for-byte unchanged.
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const sha256 = (value, format) => createHash('sha256').update(value).digest(format);
const source = fs.readFileSync('dist/Keyshift.html', 'utf8');
const checksum = fs.readFileSync('dist/SHA256SUMS.txt', 'utf8').split(/\s/)[0];
if (sha256(source, 'hex') !== checksum) throw Error('Release checksum mismatch');
const url = 'https://hitandthrow.github.io/keyshift/';
const repo = 'https://github.com/hitandthrow/keyshift';
const version = require('../package.json').version;
const title = 'Google Authenticator Exporter for QR Codes and JSON | Keyshift';
const description =
  'Convert Google Authenticator v1 and v2 migration QR codes or URLs into individual QR codes, a ZIP or JSON. Process accounts locally or download the offline tool.';
const image = url + 'keyshift-preview.png';
const alt = 'Keyshift Google Authenticator Exporter for v1 and v2 QR codes';
const schema = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Keyshift',
  alternateName: 'Keyshift Google Authenticator Exporter',
  url,
  description,
  image,
  operatingSystem: 'Any',
  applicationCategory: 'UtilitiesApplication',
  browserRequirements: 'JavaScript enabled',
  isAccessibleForFree: true,
  softwareVersion: version,
  inLanguage: 'en',
  downloadUrl: repo + '/raw/refs/tags/v' + version + '/dist/Keyshift.html',
  license: repo + '/blob/main/LICENSE',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  featureList: [
    'Google Authenticator v1 and v2 migration',
    'TOTP and HOTP',
    'Individual QR codes',
    'JSON and ZIP export',
  ],
});
const head = `<title>${title}</title>
    <meta name="description" content="${description}">
    <link rel="canonical" href="${url}">
    <meta name="robots" content="index,follow,max-image-preview:large">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Keyshift">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${image}">
    <meta property="og:image:alt" content="${alt}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">
    <meta name="twitter:image" content="${image}">
    <meta name="twitter:image:alt" content="${alt}">
    <script type="application/ld+json">${schema}</script>
    <style>
      .resources { margin: 22px auto 0; max-width: 620px; color: var(--muted); }
      .resources details { border-bottom: 1px solid var(--line); }
      .resources summary { width: 100%; justify-content: space-between; padding: 14px 2px; color: var(--text); font-weight: 560; }
      .resources summary::after { content: "+"; font-size: 20px; line-height: 1; font-weight: 400; }
      .resources details[open] summary::after { content: "−"; }
      .resources ol, .resources p { margin: 0 0 16px; line-height: 1.65; }
      .resources a { color: var(--accent); text-underline-offset: 3px; }
      .resources footer { text-align: center; padding: 24px 0 0; font-size: 13px; }
      .resources footer a { display: inline-block; margin: 0 10px 10px; }
      .resources footer p { font-size: 12px; }
      @media(max-width:560px){.resources{padding:0 6px} .intro h1{font-size:clamp(27px,8vw,36px)}}
    </style>`;
const help = `<section class="resources" aria-label="Google Authenticator export help">
        <details>
          <summary>Where do I find my Google Authenticator export QR code?</summary>
          <ol>
            <li>In Google Authenticator, open the menu and select <b>Transfer codes</b> → <b>Export codes</b>.</li>
            <li>Unlock your device if prompted. Choose your accounts and tap <b>Next</b>.</li>
            <li>Use Keyshift’s camera on a second device to scan each QR code. If the export has several parts, choose <b>Add more</b> until all parts are present.</li>
          </ol>
        </details>
        <details>
          <summary>How do I split one transfer QR into individual QR codes?</summary>
          <p>Import the transfer QR, then select the QR icon beside an account. Scan that code with your new authenticator. To save all the individual PNGs together, choose <b>Export → Download QR codes</b>. Check that each new login works before removing the old account.</p>
        </details>
        <details>
          <summary>Which migration URLs and JSON formats does Keyshift support?</summary>
          <p>Keyshift reads Google Authenticator v1 and v2 <code>otpauth-migration://</code> links, one per line in <b>Paste URL</b>. It supports TOTP and HOTP. JSON downloads contain an array of accounts with Base32 and Base64 setup keys. Check your destination app’s import format before using JSON.</p>
        </details>
        <details>
          <summary>Can I use Keyshift offline?</summary>
          <p>Yes. Try the demo with sample accounts first. For real transfers, <a href="${repo}/releases/latest" rel="noreferrer">download and verify Keyshift.html</a>, disconnect from the internet and open it in your browser. The QR reader and export tools are included.</p>
          <p>Keyshift processes imports in your browser. QR images, migration URLs and exported files contain private setup keys. Keep them in encrypted storage. Clearing the page does not delete downloads or clear the clipboard.</p>
        </details>
        <footer>
          <a href="${repo}/releases/latest" rel="noreferrer">Get the offline version</a>
          <a href="${repo}" rel="noreferrer">View source on GitHub</a>
          <p>Keyshift is an independent project and is not affiliated with Google.</p>
        </footer>
      </section>`;
function replaceOnce(html, pattern, replacement) {
  const result = html.replace(pattern, () => replacement);
  if (result === html) throw Error('Release layout changed. Check ' + pattern);
  return result;
}
let html = replaceOnce(source, /<title>[^<]+<\/title>/, head);
html = replaceOnce(
  html,
  '<h1>Authenticator Exporter</h1>',
  '<h1>Google Authenticator Exporter</h1>',
);
html = replaceOnce(
  html,
  'Convert your Google Authenticator export into JSON or individual QR codes.',
  'Convert v1 and v2 migration QR codes or URLs to JSON or individual QR codes.',
);
html = replaceOnce(html, /<details class="help">[\s\S]*?<\/details>/, help);
html = replaceOnce(html, 'Offline mode', 'Local processing');
html = replaceOnce(
  html,
  '<section id="results" hidden>',
  '<section id="results" data-nosnippet hidden>',
);
const appScript = html.match(/<script>([\s\S]+?)<\/script>/)[1];
if (!html.includes("script-src 'sha256-" + sha256(appScript, 'base64') + "'"))
  throw Error('Script integrity check failed');
fs.mkdirSync('site', { recursive: true });
fs.writeFileSync('site/index.html', html);
fs.writeFileSync('site/.nojekyll', '');
fs.copyFileSync('docs/images/keyshift-preview.png', 'site/keyshift-preview.png');
fs.writeFileSync(
  'site/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${url}</loc></url>
</urlset>
`,
);
