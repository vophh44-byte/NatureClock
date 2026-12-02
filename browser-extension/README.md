# NatureClock YouTube Ad Helper (Chrome)

This optional Manifest V3 extension applies a small set of network rules against common third-party ad domains and YouTube ad endpoints. It also hides common ad overlays and clicks YouTube's skip button when YouTube makes one available.

## Install in Chrome

1. Download this repository (Code → Download ZIP) and extract it.
2. Open `chrome://extensions`.
3. Turn on **Developer mode**.
4. Choose **Load unpacked**.
5. Select the `browser-extension` folder from the extracted repository.
6. Reload any open YouTube/NatureClock tabs.

## Important limitation

This is **best-effort**, not a guaranteed YouTube ad blocker. YouTube can deliver in-stream ads through the same infrastructure used for video, change its endpoints, or detect blocking. The extension deliberately does not block `googlevideo.com`, because doing so can stop normal videos from playing. It cannot remove unskippable ads reliably.

For the most dependable ad-free NatureClock playback, use a direct MP4 or WebM video URL rather than a YouTube link. The extension is optional and does not change the NatureClock website itself.
