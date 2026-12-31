# Contributing to Keyshift

Keep the downloadable app usable from a single local HTML file. Avoid remote assets, analytics, runtime requests and persistent account storage.

1. Fork the repository and create a branch for one change.
2. Run `npm ci`, `npm test` and `npm run build` with Node.js 20 or newer.
3. Add synthetic test cases for changes to the migration format. Never use actual account exports.
4. Run the checks below and describe the browsers and devices tested in your pull request.

## Offline smoke test

- Disconnect from the internet and open `dist/Keyshift.html` directly. Check for page errors and unexpected network requests.
- Try the demo in light and dark mode and at a narrow viewport. Check keyboard navigation and dialog dismissal.
- With synthetic inputs, check both export versions, duplicate handling and the warning for a missing batch.
- Check that invalid input produces a readable error and does not print the input to the console.
- Export demo JSON, a single PNG and the QR ZIP. Verify the contents with sample data.
- Check clearing, reloading and camera shutdown. Do not attach real QR screenshots.

Only update the two tracked files in `dist/` when preparing a release. Keep local dependencies out of commits. See [SECURITY.md](SECURITY.md) to report security-sensitive problems privately.

## Publish the hosted demo

After verifying the release in `dist/`, run `node scripts/pages.cjs` from the repository root. Inspect the generated `site/index.html` with sample accounts. Publish only the contents of `site/` (including `.nojekyll`) to the root of the `gh-pages` branch. The script checks the release checksum and the browser script hash. The single-file release stays unchanged.
