# Security and responsible reporting

Keyshift handles secrets that generate two-factor authentication codes. Use it only for accounts you own or are authorized to manage.

## Before you import

- Get the HTML file from this repository’s [releases](https://github.com/hitandthrow/keyshift/releases) or build it from reviewed source. Check the release checksum.
- Use a trusted browser and device. An untrusted extension or a compromised device can read sensitive data even offline.
- Prefer scanning directly from another screen to creating a photo in a synced camera roll.
- Keep recovery options available while moving accounts.

## Where data goes

The app processes images, video frames and migration links locally. It does not deliberately persist imported accounts in browser storage. The content security policy restricts scripts and blocks outbound connections. A modified copy of the HTML could also modify that policy.

Exports are **unencrypted**. Clearing Keyshift removes the current list from the interface. It cannot securely erase browser memory, screenshots, downloaded files, clipboard history or backups. If a key was exposed, replace the authenticator setup on the affected service and verify the new setup.

## Reporting a problem

For security issues, use **Report a vulnerability** in GitHub’s Security tab if available. Otherwise, open an issue titled **Private security contact requested** with only the affected version and a request for a private channel. Keep technical details private until the maintainer responds.

Never include real exports, account names, recovery codes, setup keys, screenshots of codes or migration links in reports. Provide reproduction steps using only synthetic data. Please test against the latest release when possible.
