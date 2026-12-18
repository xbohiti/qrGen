# Simple qrGen

A tiny QR code generator for Windows, made by [RMU Nexus](https://rmunexus.xyz).

> "No tracking or data harvesting, just generate your codes and go!"

Paste a link, generate a QR code, and save it wherever you like.

## Download

Grab the latest installer from the [Releases page](https://github.com/xbohiti/qrGen/releases):

- **Simple-qrGen-Setup-x.y.z.exe** - Windows installer (x64)

The installer is not code-signed yet, so Windows SmartScreen may warn the
first time: choose **More info → Run anyway**.

## Updates

Installed copies update themselves: the app checks the Releases page when it
starts, downloads a newer version in the background, and offers to restart
when it's ready. You can also come back to the
[Releases page](https://github.com/xbohiti/qrGen/releases) and install the
latest version manually whenever you prefer.

## Features

- Paste a link (or any text) and generate a QR code
- **Save to Desktop** in one click, or **Save as...** to choose any folder and file name
- Quick link to the [RMU Nexus Hub](https://rmunexus.xyz) in the footer
- Small, fast, and local: QR codes are generated on your machine

## Privacy

Your links and QR codes never leave your computer - there is no analytics, no
telemetry, and no account. The only network request the app ever makes is the
update check against GitHub Releases (which sends no personal data); you can
also use the app fully offline and simply ignore updates.

## Development

```powershell
npm install
npm start          # run the app
npm run smoke      # end-to-end self-test
npm run dist       # build the Windows installer into dist/
```

Built with Electron, `qrcode`, `electron-updater` and `electron-builder`.

## Releasing a new version

1. Bump the version in `package.json` (for example `1.1.0` → `1.1.1`)
2. Commit, then tag and push:

   ```powershell
   git tag v1.1.1
   git push origin main --tags
   ```

3. The [Release workflow](.github/workflows/release.yml) builds the installer on
   GitHub and uploads it (plus the update metadata) as a **draft release**.
4. Review the draft on the Releases page and hit **Publish release**.

Everyone on an older version gets the update automatically the next time they
open the app.

You can also build and publish from your machine with
`$env:GH_TOKEN='<token>'; npm run release`.

## License

[MIT](LICENSE) © RMU Nexus
