# NatureClock

A standalone fullscreen nature video player with a real-time floating clock.

## Run locally
Open `index.html` through a local static server (for example, VS Code Live Server). Paste a YouTube URL or a direct MP4/WebM/OGV/HLS media URL and press Play.

## Features
- YouTube URL support for watch, youtu.be, shorts, live and embed links
- Direct MP4, WebM and OGV video URL support
- Native HLS (.m3u8) playback on browsers that support it
- Fullscreen player with a transparent clock overlay
- Live local time and date
- 12/24-hour time, position, size, colour, date and seconds controls
- Remembers the last video URL in this browser
- No app-added advertising, analytics, account system or database
- Direct video URLs play without YouTube advertising; YouTube embeds remain subject to YouTube ads

## Publish with GitHub Pages
The app is published from the repository root using the included GitHub Actions workflow in `.github/workflows/pages.yml`.

## YouTube notes
This app uses YouTube's official IFrame Player API and privacy-enhanced embed host. It cannot remove or guarantee the absence of YouTube ads. For an ad-free viewing path, use a direct media URL from a source you trust; direct playback does not embed YouTube. Some videos disable embedding, require age/sign-in checks, or restrict playback. Autoplay may also be blocked by the browser until the user interacts with the page.
