(() => {
  const $ = (id) => document.getElementById(id);
  const setup = $("setup"), theatre = $("theatre"), form = $("video-form");
  const urlInput = $("youtube-url"), error = $("error"), clock = $("clock");
  const playerError = $("player-error"), directVideo = $("direct-video");
  const STORAGE_KEY = "natureclock-settings";
  let player = null, apiReady = !!(window.YT && window.YT.Player), pendingVideo = null, format = "24";

  const defaults = {
    position: "pos-center", format: "24", size: 64, colour: "#ffffff",
    showDate: true, showSeconds: true, font: "system", weight: "300", spacing: "normal", backdrop: "none", timeColour: "#ffffff", dateColour: "#dce8df", dateSize: 15, glow: 22, panelColour: "#101713", panelOpacity: 12, dragX: null, dragY: null
  };
  function readSettings() {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") }; }
    catch (_) { return { ...defaults }; }
  }
  function saveSettings() {
    const settings = {
      position: $("position").value, format: $("format").value,
      size: Number($("size").value), colour: $("time-colour").value, timeColour: $("time-colour").value, dateColour: $("date-colour").value,
      dateSize: Number($("date-size").value), glow: Number($("clock-glow-level").value), panelColour: $("panel-colour").value, panelOpacity: Number($("panel-opacity").value),
      showDate: $("show-date").checked, showSeconds: $("show-seconds").checked,
      font: $("clock-design-font").value, weight: $("clock-weight").value, spacing: $("clock-spacing").value, backdrop: $("clock-backdrop").value,
      dragX: clock.dataset.dragX === undefined ? null : Number(clock.dataset.dragX),
      dragY: clock.dataset.dragY === undefined ? null : Number(clock.dataset.dragY)
    };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (_) {}
  }
  function applySettings() {
    const s = readSettings();
    const positions = ["pos-center","pos-top-left","pos-top-right","pos-bottom-left","pos-bottom-right"];
    $("position").value = positions.includes(s.position) ? s.position : defaults.position;
    $("format").value = s.format === "12" ? "12" : "24";
    $("size").value = Math.max(28, Math.min(110, Number(s.size) || defaults.size));
    $("colour").value = /^#[0-9a-f]{6}$/i.test(s.colour) ? s.colour : defaults.colour;
    $("time-colour").value = /^#[0-9a-f]{6}$/i.test(s.timeColour || s.colour) ? (s.timeColour || s.colour) : "#ffffff";
    $("date-colour").value = /^#[0-9a-f]{6}$/i.test(s.dateColour) ? s.dateColour : defaults.dateColour;
    $("date-size").value = Math.max(9, Math.min(30, Number(s.dateSize) || 15));
    $("clock-glow-level").value = Math.max(0, Math.min(40, Number(s.glow ?? 22)));
    $("panel-colour").value = /^#[0-9a-f]{6}$/i.test(s.panelColour) ? s.panelColour : defaults.panelColour;
    $("panel-opacity").value = Math.max(0, Math.min(95, Number(s.panelOpacity ?? 12)));
    $("show-date").checked = s.showDate !== false;
    $("show-seconds").checked = s.showSeconds !== false;
    format = $("format").value;
    clock.className = "clock " + $("position").value;
    if (Number.isFinite(Number(s.dragX)) && Number.isFinite(Number(s.dragY)) && s.dragX !== null && s.dragY !== null) {
      clock.dataset.dragX = String(Math.max(0, Math.min(100, Number(s.dragX))));
      clock.dataset.dragY = String(Math.max(0, Math.min(100, Number(s.dragY))));
      clock.classList.add("custom-position");
      clock.style.left = clock.dataset.dragX + "%";
      clock.style.top = clock.dataset.dragY + "%";
      clock.style.right = "auto"; clock.style.bottom = "auto"; clock.style.transform = "none";
    }
    clock.style.setProperty("--clock-size", $("size").value + "px");
    clock.style.setProperty("--clock-date-size", $("date-size").value + "px");
    clock.style.setProperty("--clock-glow", $("clock-glow-level").value + "px");
    clock.style.setProperty("--clock-time-colour", $("time-colour").value);
    clock.style.setProperty("--clock-date-colour", $("date-colour").value);
    clock.style.setProperty("--clock-panel-colour", $("panel-colour").value);
    clock.style.setProperty("--clock-panel-opacity", String(Number($("panel-opacity").value) / 100));
    clock.style.color = $("time-colour").value;
    clock.dataset.font = s.font || "system"; clock.dataset.weight = s.weight || "300"; clock.dataset.spacing = s.spacing || "normal"; clock.dataset.backdrop = s.backdrop || "none";
    updateClockPanel();
    $("clock-design-font").value = clock.dataset.font; $("clock-weight").value = clock.dataset.weight; $("clock-spacing").value = clock.dataset.spacing; $("clock-backdrop").value = clock.dataset.backdrop;
    $("date").hidden = !$("show-date").checked;
    tick();
  }
  function videoId(value) {
    try {
      const u = new URL(value.trim());
      if (u.hostname === "youtu.be") return u.pathname.slice(1).split("/")[0];
      if (/(^|\.)youtube\.com$/.test(u.hostname) || /(^|\.)youtube-nocookie\.com$/.test(u.hostname)) {
        if (u.pathname === "/watch") return u.searchParams.get("v");
        const match = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/);
        return match ? match[1] : null;
      }
    } catch (_) {}
    return null;
  }
  function showPlayerError(message) {
    playerError.textContent = message;
    playerError.classList.remove("hidden");
  }
  function directVideoUrl(value) {
    try {
      const u = new URL(value.trim());
      if (u.protocol !== "https:" && u.protocol !== "http:") return null;
      return /\.(mp4|webm|og[gv]|m3u8)$/i.test(u.pathname) ? u : null;
    } catch (_) { return null; }
  }
  function startDirectVideo(url) {
    if (player && player.destroy) { player.destroy(); player = null; }
    pendingVideo = null;
    $("player").classList.add("hidden");
    directVideo.classList.remove("hidden");
    directVideo.pause();
    directVideo.removeAttribute("src");
    directVideo.load();
    const isHls = /\.m3u8$/i.test(url.pathname);
    if (isHls && !directVideo.canPlayType("application/vnd.apple.mpegurl")) {
      showPlayerError("This browser cannot play this HLS stream natively. Try a direct MP4 or WebM link, or open the stream in a browser with HLS support.");
      return;
    }
    directVideo.src = url.href;
    directVideo.load();
    const attempt = directVideo.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(() => showPlayerError("Playback was blocked or the video could not be loaded. Use the video controls to try again, and check that the link is publicly accessible."));
    }
  }
  function start(raw) {
    const id = videoId(raw);
    const directUrl = directVideoUrl(raw);
    const validYoutube = id && /^[\w-]{11}$/.test(id);
    if (!validYoutube && !directUrl) {
      error.textContent = "Use a valid YouTube link or a direct MP4, WebM, OGV or browser-supported HLS (.m3u8) video URL.";
      return;
    }
    error.textContent = "";
    playerError.classList.add("hidden");
    try { localStorage.setItem("natureclock-video", raw.trim()); } catch (_) {}
    setup.classList.add("hidden");
    theatre.classList.remove("hidden");
    if (directUrl) {
      startDirectVideo(directUrl);
      return;
    }
    directVideo.pause();
    directVideo.removeAttribute("src");
    directVideo.load();
    directVideo.classList.add("hidden");
    $("player").classList.remove("hidden");
    pendingVideo = id;
    loadApi();
    if (apiReady) createPlayer(id);
  }
  function loadApi() {
    if (window.YT && window.YT.Player) { apiReady = true; return; }
    if (document.getElementById("youtube-iframe-api")) return;
    const script = document.createElement("script");
    script.id = "youtube-iframe-api";
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => showPlayerError("YouTube's player could not be loaded. Check your connection, then try again.");
    document.head.appendChild(script);
  }
  window.onYouTubeIframeAPIReady = () => {
    apiReady = true;
    if (pendingVideo) createPlayer(pendingVideo);
  };
  function createPlayer(id) {
    pendingVideo = null;
    if (player && player.destroy) player.destroy();
    const oldPlayer = $("player");
    const freshPlayer = document.createElement("div");
    freshPlayer.id = "player";
    oldPlayer.replaceWith(freshPlayer);
    player = new YT.Player("player", {
      videoId: id,
      host: "https://www.youtube-nocookie.com",
      playerVars: { autoplay: 1, controls: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, playsinline: 1, disablekb: 0, fs: 0 },
      events: {
        onReady: (event) => { playerError.classList.add("hidden"); event.target.playVideo(); },
        onError: (event) => {
          const messages = {
            2: "The video link or video ID is invalid.",
            5: "This video cannot be played in the HTML5 player.",
            100: "This video was removed or is private.",
            101: "The owner of this video does not allow it to be embedded.",
            150: "The owner of this video does not allow it to be embedded."
          };
          showPlayerError(messages[event.data] || "YouTube could not play this video. It may be unavailable or restricted.");
        }
      }
    });
  }
  function tick() {
    const now = new Date();
    const options = {
      hour: "2-digit", minute: "2-digit",
      ...($("show-seconds").checked ? { second: "2-digit" } : {}),
      hour12: format === "12"
    };
    $("time").textContent = new Intl.DateTimeFormat(undefined, options).format(now);
    $("date").textContent = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(now).toUpperCase();
    if (typeof window.NatureClockAdvancedTick === "function") window.NatureClockAdvancedTick();
  }
  function closeSettings() { $("settings").classList.add("hidden"); }
  form.addEventListener("submit", e => { e.preventDefault(); start(urlInput.value); });
  directVideo.addEventListener("error", () => {
    if (!directVideo.classList.contains("hidden")) showPlayerError("This video link could not be played. Check that it is a direct, publicly accessible media URL and that its format is supported by your browser.");
  });
  $("settings-toggle").addEventListener("click", () => $("settings").classList.toggle("hidden"));
  $("close-settings").addEventListener("click", closeSettings);
  $("position").addEventListener("change", e => {
    delete clock.dataset.dragX; delete clock.dataset.dragY;
    clock.className = "clock " + e.target.value;
    ["left","top","right","bottom","transform"].forEach(prop => clock.style.removeProperty(prop));
    saveSettings();
  });
  $("format").addEventListener("change", e => { format = e.target.value; tick(); saveSettings(); });
  $("size").addEventListener("input", e => { clock.style.setProperty("--clock-size", e.target.value + "px"); saveSettings(); });
  $("colour").addEventListener("input", e => { $("time-colour").value = e.target.value; clock.style.color = e.target.value; clock.style.setProperty("--clock-time-colour", e.target.value); saveSettings(); });
  $("time-colour").addEventListener("input", e => { clock.style.color = e.target.value; clock.style.setProperty("--clock-time-colour", e.target.value); saveSettings(); });
  $("date-colour").addEventListener("input", e => { clock.style.setProperty("--clock-date-colour", e.target.value); saveSettings(); });
  $("date-size").addEventListener("input", e => { clock.style.setProperty("--clock-date-size", e.target.value + "px"); saveSettings(); });
  $("clock-glow-level").addEventListener("input", e => { clock.style.setProperty("--clock-glow", e.target.value + "px"); saveSettings(); });
  $("panel-colour").addEventListener("input", e => { clock.style.setProperty("--clock-panel-colour", e.target.value); updateClockPanel(); saveSettings(); });
  $("panel-opacity").addEventListener("input", e => { clock.style.setProperty("--clock-panel-opacity", String(Number(e.target.value) / 100)); updateClockPanel(); saveSettings(); });
  function updateClockPanel() {
    const mode = $("clock-backdrop").value, alpha = Number($("panel-opacity").value) / 100, hex = $("panel-colour").value;
    const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (mode === "glass" || mode === "dark") {
      clock.style.backgroundColor = "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
    } else {
      clock.style.backgroundColor = "";
    }
  }
  $("show-date").addEventListener("change", e => { $("date").hidden = !e.target.checked; saveSettings(); });
  $("show-seconds").addEventListener("change", () => { tick(); saveSettings(); });
  ["clock-design-font","clock-weight","clock-spacing","clock-backdrop"].forEach(id => {
    $(id).addEventListener("change", e => { clock.dataset[id === "clock-design-font" ? "font" : id === "clock-weight" ? "weight" : id === "clock-spacing" ? "spacing" : "backdrop"] = e.target.value; if (id === "clock-backdrop") updateClockPanel(); saveSettings(); });
  });
  function seekVideo(seconds) {
    if (player && typeof player.getCurrentTime === "function" && typeof player.seekTo === "function") {
      const current = Number(player.getCurrentTime()) || 0;
      const duration = Number(player.getDuration()) || Infinity;
      player.seekTo(Math.max(0, Math.min(duration, current + seconds)), true);
      return;
    }
    if (directVideo && directVideo.src && Number.isFinite(directVideo.duration)) {
      directVideo.currentTime = Math.max(0, Math.min(directVideo.duration, directVideo.currentTime + seconds));
    }
  }
  $("skip-back").addEventListener("click", () => seekVideo(-10));
  $("skip-forward").addEventListener("click", () => seekVideo(10));
  // Drag the floating clock anywhere in the video area with a mouse or touch.
  let dragState = null;
  clock.addEventListener("pointerdown", e => {
    if (e.button !== undefined && e.button !== 0) return;
    const bounds = $("player-wrap").getBoundingClientRect();
    const rect = clock.getBoundingClientRect();
    dragState = { offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top, bounds };
    clock.classList.add("is-dragging", "custom-position");
    clock.style.left = (rect.left - bounds.left) + "px";
    clock.style.top = (rect.top - bounds.top) + "px";
    clock.style.right = "auto"; clock.style.bottom = "auto"; clock.style.transform = "none";
    clock.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  clock.addEventListener("pointermove", e => {
    if (!dragState) return;
    const maxX = Math.max(0, dragState.bounds.width - clock.offsetWidth);
    const maxY = Math.max(0, dragState.bounds.height - clock.offsetHeight);
    const x = Math.max(0, Math.min(maxX, e.clientX - dragState.bounds.left - dragState.offsetX));
    const y = Math.max(0, Math.min(maxY, e.clientY - dragState.bounds.top - dragState.offsetY));
    clock.style.left = x + "px"; clock.style.top = y + "px";
  });
  function finishClockDrag() {
    if (!dragState) return;
    const bounds = $("player-wrap").getBoundingClientRect();
    const x = Math.max(0, Math.min(100, parseFloat(clock.style.left) / Math.max(1, bounds.width) * 100));
    const y = Math.max(0, Math.min(100, parseFloat(clock.style.top) / Math.max(1, bounds.height) * 100));
    clock.dataset.dragX = String(x); clock.dataset.dragY = String(y);
    clock.style.left = x + "%"; clock.style.top = y + "%";
    clock.classList.remove("is-dragging");
    dragState = null;
    saveSettings();
  }
  clock.addEventListener("pointerup", finishClockDrag);
  clock.addEventListener("pointercancel", finishClockDrag);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        const target = $("player-wrap");
        if (!target.requestFullscreen) throw new Error("Fullscreen is not supported by this browser.");
        await target.requestFullscreen();
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch (_) {
      showPlayerError("Fullscreen could not be opened. Your browser or device may not allow it here.");
    }
  }
  $("fullscreen-toggle").addEventListener("click", () => { void toggleFullscreen(); });
  document.addEventListener("fullscreenchange", () => {
    const active = !!document.fullscreenElement;
    $("fullscreen-toggle").setAttribute("aria-label", active ? "Exit fullscreen" : "Enter fullscreen");
    $("fullscreen-toggle").title = active ? "Exit fullscreen" : "Fullscreen";
  });
  $("exit").addEventListener("click", () => {
    if (player && player.pauseVideo) player.pauseVideo();
    directVideo.pause();
    theatre.classList.add("hidden");
    setup.classList.remove("hidden");
    closeSettings();
    if (document.fullscreenElement) document.exitFullscreen?.();
    urlInput.focus();
  });
  $("change-video").addEventListener("click", () => $("exit").click());
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeSettings();
    const target = e.target;
    const isEditing = target && (target.isContentEditable || /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(target.tagName));
    if (e.key.toLowerCase() === "f" && !isEditing && !theatre.classList.contains("hidden")) {
      e.preventDefault();
      $("fullscreen-toggle").click();
    }
  });
  try { const saved = localStorage.getItem("natureclock-video"); if (saved) urlInput.value = saved; } catch (_) {}
  applySettings();
  setInterval(tick, 250);
})();