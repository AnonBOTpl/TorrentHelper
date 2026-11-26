<p align="center">
    <img alt="TorrentHelper icon" src="./icon.png" width="128" />
</p>

# TorrentHelper

[![GitHub last commit](https://img.shields.io/github/last-commit/AnonBOTpl/TorrentHelper)](https://github.com/AnonBOTpl/TorrentHelper/commits/main/)
[![GitHub License](https://img.shields.io/github/license/AnonBOTpl/TorrentHelper)](https://github.com/AnonBOTpl/TorrentHelper/blob/main/LICENSE)
[![GitHub Downloads (all assets, all releases)](https://img.shields.io/github/downloads/AnonBOTpl/TorrentHelper/total)](https://github.com/AnonBOTpl/TorrentHelper/releases)

A Windows desktop application that converts Magnet links and BTIH Info Hashes into `.torrent` files, lets you inspect torrent contents before saving, and provides a ready-to-use `magnet:` fallback when metadata cannot be fetched.

## Features

- **Flexible Input**: Accepts full magnet URIs as well as raw hexadecimal (40-char) or Base32 (32-char) BTIH Info Hashes, with one-click clipboard paste.
- **Metadata & File Preview**: Fetches torrent metadata from the BitTorrent network and displays total size, file count, tracker count, info hash, and a scrollable preview of up to 50 files before saving.
- **Native Save Dialog**: Choose the exact save location via the native Windows file picker (`Save as...`) instead of auto-downloading.
- **Smart Magnet Fallback**: If peers do not return `.torrent` metadata, generates a fallback `magnet:` link enriched with public trackers.
- **Open in Torrent Client**: Launch converted or fallback torrents directly in your default torrent application (`magnet:` URI handler).
- **Localized Interface**: Polish (`pl`), English (`en`), Simplified Chinese (`zh-CN`), Traditional Chinese (`zh-TW`), and Japanese (`ja`) with automatic system language detection.
- **Theme Support**: Light and dark themes following system preferences by default.
- **Lightweight Desktop Installer**: Packages only the static frontend and `magnet2torrent-js` runtime into a compact Windows installer (`TorrentHelper-Setup.exe`).

## Tech Stack

- **Desktop Runtime**: [Deno 2.9 (`deno desktop`)](https://deno.com/) with Windows WebView2
- **Frontend**: [Next.js 16](https://nextjs.org/) (static export) + React 19 + TypeScript
- **Styling & UI**: [Tailwind CSS 4](https://tailwindcss.com/), [Shadcn/UI](https://ui.shadcn.com/), [Lucide React](https://lucide.dev/)
- **Core Logic**: [magnet2torrent-js](https://github.com/Tsuk1ko/magnet2torrent-js)
- **Windows Packaging**: [rcedit](https://github.com/electron/rcedit) & [Inno Setup](https://jrsoftware.org/isinfo.php)

## Getting Started (Building from Source)

### Prerequisites

- Windows 10 / 11
- [Deno 2.9+](https://deno.com/) installed on your machine
- `winget` (built into Windows 10/11, used automatically by the build script if Inno Setup is not yet installed)

### Installation & Build

1. Clone the repository:

   ```bash
   git clone https://github.com/AnonBOTpl/TorrentHelper.git
   cd TorrentHelper
   ```

2. Build the portable app and Windows installer (`dist/TorrentHelper-Setup.exe`):

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\build-installer.ps1
   ```

   The script automatically installs dependencies if needed, exports the static frontend, bundles the slim Deno desktop runtime, embeds `icon.ico`, and compiles `dist\TorrentHelper-Setup.exe`.

3. *(Optional)* Clean generated build artifacts and `node_modules`:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\clean.ps1
   ```

## Usage

1. Paste a valid `magnet:` link or BTIH Info Hash into the input field (or click the clipboard paste icon).
2. Click **Convert** (**Konwertuj**).
3. Inspect the torrent name, size, info hash, and file list on the right panel.
4. Click **Save .torrent** (**Zapisz .torrent**) to pick a destination folder, or **Open in torrent client** (**Otwórz w kliencie torrent**) to start downloading right away.
5. If `.torrent` metadata is unavailable, use the generated fallback `magnet:` link directly.

## Credits

- Based on [Magnet2Torrent-web](https://github.com/ZhanZiyuan/Magnet2Torrent-web) by ZhanZiyuan (GPL-3.0).
- Core metadata conversion powered by [magnet2torrent-js](https://github.com/Tsuk1ko/magnet2torrent-js).

## License

This project is licensed under the GPLv3 License — see the [LICENSE](./LICENSE) file for details.