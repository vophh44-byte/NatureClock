# NatureClock

A standalone fullscreen YouTube ambience player with a real-time floating clock.

## Run locally
Open `index.html` through a local static server (for example, VS Code Live Server). Paste a YouTube video URL and press Play.

## Features
- YouTube URL support for watch, youtu.be, shorts, live and embed links
- Fullscreen player with a transparent clock overlay
- Live local time and date
- 12/24-hour time, position, size, colour, date and seconds controls
- Remembers the last video URL in this browser
- No app-added advertising, analytics, account system or database

## Publish with GitHub Pages
The app is published from the repository root using the included GitHub Actions workflow in `.github/workflows/pages.yml`.

## YouTube notes
This app uses YouTube's official IFrame Player API and privacy-enhanced embed host. It cannot remove or guarantee the absence of YouTube ads. Some videos disable embedding, require age/sign-in checks, or restrict playback. Autoplay may also be blocked by the browser until the user interacts with the page.
