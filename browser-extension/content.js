(() => {
  "use strict";

  const style = document.createElement("style");
  style.textContent = [
    "ytd-display-ad-renderer, ytd-promoted-sparkles-web-renderer, ytd-companion-slot-renderer, #masthead-ad, .ytp-ad-overlay-container, .ytp-ad-player-overlay, .video-ads { display: none !important; }"
  ].join("\n");
  (document.head || document.documentElement).appendChild(style);

  // Skip an ad only when YouTube itself exposes an enabled skip control.
  const trySkip = () => {
    const selectors = [
      ".ytp-ad-skip-button",
      ".ytp-ad-skip-button-modern",
      "button.ytp-skip-ad-button"
    ];
    for (const selector of selectors) {
      const button = document.querySelector(selector);
      if (button && !button.disabled) {
        button.click();
        return;
      }
    }
  };

  const observer = new MutationObserver(trySkip);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  trySkip();
})();
