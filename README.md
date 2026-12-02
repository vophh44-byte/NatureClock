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
- Nature scene discovery shortcuts for forests, oceans, waterfalls, rain, mountains and wildlife
- In-browser generated rain, ocean and wind soundscapes with volume control
- Advanced clock timezone, font, glow and opacity settings
- Automatic, day and night interface themes
- Focus countdown presets (25, 45 and 60 minutes)
- Optional local weather via browser geolocation and Open-Meteo (only after the user requests it)
- Custom image background selection (kept locally in the current browser session)
- No app-added advertising, analytics, account system or database
- Direct video URLs play without YouTube advertising; YouTube embeds remain subject to YouTube ads

## Optional Chrome ad-helper extension
An optional best-effort Chrome extension is included in [browser-extension](browser-extension/README.md). It blocks some common ad requests, hides common ad overlays, and clicks Skip when YouTube exposes that control. It is not a guaranteed blocker: YouTube can serve ads through the same infrastructure as video, and blocking that infrastructure can break playback. See the extension README for installation steps.

## NatureClock feature notes

Open the ✦ Nature features button while the player is running. Nature video library shortcuts open YouTube searches so you can choose a video and paste its link into the player. Soundscapes are synthesized locally by the browser. Weather asks for location permission only after you press its button. Custom background images are not uploaded and last for the current browser session.

## Publish with GitHub Pages
The app is published from the repository root using the included GitHub Actions workflow in `.github/workflows/pages.yml`.

## YouTube notes
This app uses YouTube's official IFrame Player API and privacy-enhanced embed host. It cannot remove or guarantee the absence of YouTube ads. For the most dependable ad-free viewing path, use a direct media URL from a source you trust; direct playback does not embed YouTube. Some videos disable embedding, require age/sign-in checks, or restrict playback. Autoplay may also be blocked by the browser until the user interacts with the page.
