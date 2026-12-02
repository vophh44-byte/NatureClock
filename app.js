(() => {
  const $ = (id) => document.getElementById(id);
  const setup = $("setup"), theatre = $("theatre"), form = $("video-form");
  const urlInput = $("youtube-url"), error = $("error"), clock = $("clock");
  const playerError = $("player-error");
  const STORAGE_KEY = "natureclock-settings";
  let player = null, apiReady = !!(window.YT && window.YT.Player), pendingVideo = null, format = "24";

  const defaults = {
    position: "pos-center", format: "24", size: 64, colour: "#ffffff",
    showDate: true, showSeconds: true
  };
  function readSettings() {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") }; }
    catch (_) { return { ...defaults }; }
  }
  function saveSettings() {
    const settings = {
      position: $("position").value, format: $("format").value,
      size: Number($("size").value), colour: $("colour").value,
      showDate: $("show-date").checked, showSeconds: $("show-seconds").checked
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
    $("show-date").checked = s.showDate !== false;
    $("show-seconds").checked = s.showSeconds !== false;
    format = $("format").value;
    clock.className = "clock " + $("position").value;
    clock.style.setProperty("--clock-size", $("size").value + "px");
    clock.style.color = $("colour").value;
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
  function start(raw) {
    const id = videoId(raw);
    if (!id || !/^[\w-]{11}$/.test(id)) {
      error.textContent = "That link doesn't look like a valid YouTube video. Please check it and try again.";
      return;
    }
    error.textContent = "";
    playerError.classList.add("hidden");
    try { localStorage.setItem("natureclock-video", raw.trim()); } catch (_) {}
    pendingVideo = id;
    setup.classList.add("hidden");
    theatre.classList.remove("hidden");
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
      playerVars: { autoplay: 1, controls: 0, rel: 0, modestbranding: 1, iv_load_policy: 3, playsinline: 1, disablekb: 1, fs: 0 },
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
  }
  function closeSettings() { $("settings").classList.add("hidden"); }
  form.addEventListener("submit", e => { e.preventDefault(); start(urlInput.value); });
  $("settings-toggle").addEventListener("click", () => $("settings").classList.toggle("hidden"));
  $("close-settings").addEventListener("click", closeSettings);
  $("position").addEventListener("change", e => { clock.className = "clock " + e.target.value; saveSettings(); });
  $("format").addEventListener("change", e => { format = e.target.value; tick(); saveSettings(); });
  $("size").addEventListener("input", e => { clock.style.setProperty("--clock-size", e.target.value + "px"); saveSettings(); });
  $("colour").addEventListener("input", e => { clock.style.color = e.target.value; saveSettings(); });
  $("show-date").addEventListener("change", e => { $("date").hidden = !e.target.checked; saveSettings(); });
  $("show-seconds").addEventListener("change", () => { tick(); saveSettings(); });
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