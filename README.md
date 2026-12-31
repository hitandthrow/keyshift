<div align="center">
  <img src="src/mark.svg" width="56" height="56" alt="">
  <h1>Keyshift</h1>
  <p><strong>Move your Google Authenticator accounts with one offline HTML file.</strong></p>
  <p>Supports both <strong>v1 and v2</strong> Google Authenticator migration exports.</p>
  <p>
    <a href="https://hitandthrow.github.io/keyshift/"><strong>Live Demo</strong></a> &nbsp; · &nbsp;
    <a href="https://github.com/hitandthrow/keyshift/raw/refs/tags/v1.0.0/dist/Keyshift.html"><strong>Download Keyshift.html</strong></a> &nbsp; · &nbsp;
    <a href="https://github.com/hitandthrow/keyshift/releases/latest">Release notes &amp; checksum</a> &nbsp; · &nbsp;
    <a href="SECURITY.md">Security</a> &nbsp; · &nbsp;
    <a href="LICENSE">MIT license</a>
  </p>
</div>

Keyshift turns a Google Authenticator transfer QR into a separate QR code for each account. You can scan those codes with another authenticator, download them together as a ZIP, or save the account details as JSON.

Open the [live demo](https://hitandthrow.github.io/keyshift/) and select **Try demo** to explore the workflow with sample accounts.

**For real accounts**, download and [verify the HTML file](#verify-the-download), then open it offline on a trusted device. The QR reader, icons, fonts and export tools are bundled in the file.

![Keyshift on desktop with QR image, camera and migration URL inputs](docs/images/desktop.png)

> [!CAUTION]
> **Treat every export like a password.** Migration links, QR images, JSON and ZIP files contain the secrets needed to generate verification codes. Downloads are unencrypted. Keep them in encrypted storage and never paste real exports into an issue or chat.

## Move your accounts

1. **Open Keyshift.** Download [Keyshift.html](https://github.com/hitandthrow/keyshift/raw/refs/tags/v1.0.0/dist/Keyshift.html) on a trusted device. You can [verify the download](#verify-the-download) and disconnect from the internet before opening it.
2. **Start an export.** In Google Authenticator, open the menu and choose **Transfer codes → Export codes**. Unlock your device if prompted, select the accounts and tap **Next**.
3. **Read the codes.** Use **Camera** to scan a code directly from the other screen. You can also drop images into **QR image** or enter one migration link per line in **Paste URL**.
4. **Check the list.** If the export has several parts, use **Add more** until the missing-code warning disappears. Keyshift skips identical entries. Remove any accounts you want to exclude.
5. **Transfer and verify.** Select the QR icon next to an account to scan it with your new app, or choose **Export** for a file. Verify that the new app works before removing your old setup.
6. **Finish.** Select **Clear all** and close the tab. Clear any copied keys and remove unwanted files from your device and any synced folders.

## Mobile preview

<p align="center">
  <img src="docs/images/mobile-dark.png" width="31%" alt="Import a QR image in dark mode">
  <img src="docs/images/mobile-accounts.png" width="31%" alt="Review three sample accounts">
  <img src="docs/images/mobile-export.png" width="31%" alt="Choose JSON or ZIP after reviewing the privacy warning">
</p>

## Formats and limits

| Input or output | What to expect |
| --- | --- |
| Export QR or URL | Google Authenticator migration payloads v1 and v2, including multi-part batches. Ordinary single-account setup URLs are output only. |
| Images | PNG, JPEG or WebP. One visible QR per image, up to 15 MB each and 100 images at a time. |
| QR codes | One standard `otpauth://` QR per account, displayed on screen or saved as PNG. Bulk export puts the PNGs in a ZIP. |
| JSON | An array of accounts. `secret` is Base64 and `totpSecret` is Base32. Check the destination app’s import format before using it. |
| Account types | TOTP uses a 30-second period. HOTP preserves the counter as a decimal string. The destination app must support the account’s algorithm and digit count. |

### Troubleshooting

- **Camera unavailable?** Some browsers restrict camera access for local files. Try the image or URL input instead. Open the file in a browser that runs JavaScript, outside of a file preview.
- **QR unreadable?** Crop to one sharp code with a clear border. Avoid glare, angled photos and screenshots containing several codes.
- **Missing a batch?** Scan each of the remaining codes from the same export. A partial download only includes the accounts currently listed.

## Privacy

Keyshift keeps imported accounts in page memory. It does not store them in local storage or IndexedDB. A Content Security Policy blocks network connections and allows only the bundled script by hash. Revealed keys hide after 30 seconds. The camera stops after a successful scan or when the page is hidden.

Your browser, extensions, clipboard history and operating system are outside Keyshift’s control. See [Security and responsible reporting](SECURITY.md) for the limits of this model.

## Verify the download

Save [SHA256SUMS.txt](https://github.com/hitandthrow/keyshift/raw/refs/tags/v1.0.0/dist/SHA256SUMS.txt) and [Keyshift.html](https://github.com/hitandthrow/keyshift/raw/refs/tags/v1.0.0/dist/Keyshift.html) from the [same release](https://github.com/hitandthrow/keyshift/releases/latest) in one folder. Run the appropriate command there.

| System | Command |
| --- | --- |
| Linux | `sha256sum -c SHA256SUMS.txt` |
| macOS | `shasum -a 256 -c SHA256SUMS.txt` |
| Windows PowerShell | `Get-FileHash .\Keyshift.html -Algorithm SHA256` |

On Windows, compare the printed hash with the value in the checksum file. A match checks the downloaded bytes against the published build. It does not independently establish who published the file.

## Build from source

Node.js 20 or newer and npm are needed only for development. Check out a release tag to build that version.

```sh
git clone https://github.com/hitandthrow/keyshift.git
cd keyshift
npm ci
npm test
npm run build
```

Open `dist/Keyshift.html`. The build also writes `dist/SHA256SUMS.txt`. The [converter](src/converter.js), [browser interface](src/app.js) and [build script](build.cjs) are separate so you can review the source before running the app.

See [Contributing](CONTRIBUTING.md) for the offline test checklist and [Changelog](CHANGELOG.md) for version history.

## Credits and license

Inspired by [krissrex/google-authenticator-exporter](https://github.com/krissrex/google-authenticator-exporter). Keyshift is an independent project and is not affiliated with Google.

Keyshift is released under the [MIT License](LICENSE). The HTML file embeds notices for [jsQR](https://github.com/cozmo/jsQR), [node-qrcode](https://github.com/soldair/node-qrcode), [DijkstraJS](https://github.com/tcort/dijkstrajs), [fflate](https://github.com/101arrowz/fflate), [Lucide](https://lucide.dev/) and [Inter](https://rsms.me/inter/). Each dependency retains its own license.
