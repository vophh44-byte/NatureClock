(() => {
  const $ = (id) => document.getElementById(id);
  const panel = $("extras"), wrap = $("player-wrap"), clock = $("clock");
  if (!panel || !wrap || !clock) return;
  const STORE = "natureclock-extra-settings";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE) || "{}"); } catch (_) {}
  const persist = () => { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (_) {} };
  const set = (key, value) => { saved[key] = value; persist(); };
  $("extras-toggle").addEventListener("click", () => { panel.classList.toggle("hidden"); $("settings").classList.add("hidden"); });
  $("close-extras").addEventListener("click", () => panel.classList.add("hidden"));
  document.querySelectorAll("[data-search]").forEach(button => button.addEventListener("click", () => {
    const query = encodeURIComponent(button.dataset.search);
    window.open("https://www.youtube.com/results?search_query=" + query, "_blank", "noopener");
  }));

  // Advanced clock: timezone, typeface, glow and transparency.
  const tz = $("clock-timezone"), font = $("clock-font"), glow = $("clock-glow"), opacity = $("clock-opacity");
  tz.value = saved.timezone || "local"; font.value = saved.font || "system";
  glow.value = saved.glow ?? 22; opacity.value = saved.opacity ?? 100;
  function applyClockStyle() {
    const fonts = {system:'Inter,ui-sans-serif,system-ui,sans-serif',serif:'Georgia,"Times New Roman",serif',mono:'ui-monospace,SFMono-Regular,Consolas,monospace'};
    clock.style.fontFamily = fonts[font.value] || fonts.system;
    clock.style.opacity = Number(opacity.value) / 100;
    const blur = Number(glow.value);
    clock.style.textShadow = "0 2px " + blur + "px #000b,0 1px 5px #000";
  }
  function advancedTick() {
    const zone = tz.value === "local" ? undefined : tz.value;
    const opts = {hour:"2-digit",minute:"2-digit",hour12:document.getElementById("format").value === "12"};
    if (document.getElementById("show-seconds").checked) opts.second = "2-digit";
    if (zone) opts.timeZone = zone;
    try {
      $("time").textContent = new Intl.DateTimeFormat(undefined, opts).format(new Date());
      const dateOpts = {weekday:"long",month:"long",day:"numeric"};
      if (zone) dateOpts.timeZone = zone;
      $("date").textContent = new Intl.DateTimeFormat(undefined,dateOpts).format(new Date()).toUpperCase();
    } catch (_) {}
  }
  [tz,font,glow,opacity].forEach(el => el.addEventListener("input", () => {
    set(({ "clock-timezone":"timezone","clock-font":"font","clock-glow":"glow","clock-opacity":"opacity" })[el.id], el.value);
    applyClockStyle(); advancedTick();
  }));
  window.NatureClockAdvancedTick = advancedTick;
  tz.value = saved.timezone || "local"; applyClockStyle(); advancedTick();

  // Day/night appearance, automatic by local time.
  const theme = $("theme-mode"); theme.value = saved.theme || "auto";
  function applyTheme() {
    const hour = new Date().getHours();
    const mode = theme.value === "auto" ? (hour >= 7 && hour < 19 ? "day" : "night") : theme.value;
    document.body.dataset.theme = mode;
  }
  theme.addEventListener("change", () => { set("theme", theme.value); applyTheme(); });
  applyTheme(); setInterval(applyTheme, 60000);

  // Local soundscapes are synthesized in-browser; no audio files are uploaded.
  let audio = null, noise = null, filter = null, gain = null, lfo = null, lfoGain = null, soundOn = false;
  const soundToggle = $("sound-toggle"), volume = $("sound-volume"), soundType = $("soundscape");
  function stopSound() {
    if (audio) { try { audio.close(); } catch (_) {} }
    audio = noise = filter = gain = lfo = lfoGain = null; soundOn = false;
    soundToggle.textContent = "Play sound"; $("sound-status").textContent = "Sound is off.";
  }
  async function startSound() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { $("sound-status").textContent = "This browser does not support generated sound."; return; }
    stopSound(); audio = new AC(); await audio.resume();
    const length = audio.sampleRate * 3, buffer = audio.createBuffer(1,length,audio.sampleRate), data = buffer.getChannelData(0);
    for (let i=0;i<length;i++) data[i] = Math.random()*2-1;
    noise = audio.createBufferSource(); noise.buffer = buffer; noise.loop = true;
    filter = audio.createBiquadFilter(); gain = audio.createGain();
    const kind = soundType.value;
    filter.type = kind === "rain" ? "highpass" : kind === "ocean" ? "lowpass" : "bandpass";
    filter.frequency.value = kind === "rain" ? 900 : kind === "ocean" ? 360 : 240;
    filter.Q.value = kind === "wind" ? 0.45 : 0.7;
    gain.gain.value = Number(volume.value)/100 * 0.22;
    noise.connect(filter); filter.connect(gain); gain.connect(audio.destination); noise.start();
    if (kind === "ocean") {
      lfo = audio.createOscillator(); lfoGain = audio.createGain();
      lfo.frequency.value = 0.12; lfoGain.gain.value = 0.09;
      lfo.connect(lfoGain); lfoGain.connect(gain.gain); lfo.start();
    }
    soundOn = true; soundToggle.textContent = "Stop sound";
    $("sound-status").textContent = kind.charAt(0).toUpperCase()+kind.slice(1)+" ambience is playing.";
  }
  soundToggle.addEventListener("click", () => soundOn ? stopSound() : startSound().catch(() => { $("sound-status").textContent = "Tap play again to allow audio in your browser."; }));
  soundType.addEventListener("change", () => { if (soundOn) startSound(); });
  volume.addEventListener("input", () => { if (gain && audio) gain.gain.setTargetAtTime(Number(volume.value)/100*0.22,audio.currentTime,0.08); });

  // Pomodoro-style focus timer.
  let duration = 25*60, remaining = duration, running = false, timer = null;
  const display = $("focus-display"), startButton = $("focus-start");
  function drawFocus() { display.textContent = String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0"); }
  function stopFocus() { running = false; if (timer) clearInterval(timer); timer = null; startButton.textContent = "Start"; }
  function setFocusMinutes(mins) { stopFocus(); duration = mins*60; remaining = duration; drawFocus(); $("focus-status").textContent = mins+" minute focus session ready."; }
  document.querySelectorAll("[data-minutes]").forEach(b => b.addEventListener("click", () => setFocusMinutes(Number(b.dataset.minutes))));
  startButton.addEventListener("click", () => {
    if (running) { stopFocus(); $("focus-status").textContent = "Focus paused."; return; }
    if (remaining <= 0) remaining = duration;
    running = true; startButton.textContent = "Pause"; $("focus-status").textContent = "Focus session in progress.";
    timer = setInterval(() => { remaining--; drawFocus(); if (remaining <= 0) { stopFocus(); $("focus-status").textContent = "Session complete. Well done!"; try { if ("Notification" in window && Notification.permission === "granted") new Notification("NatureClock",{body:"Your focus session is complete."}); } catch (_) {} } },1000);
  });
  $("focus-reset").addEventListener("click", () => { stopFocus(); remaining = duration; drawFocus(); $("focus-status").textContent = "Timer reset."; });
  drawFocus();

  // Optional local weather. The browser only shares location after the user presses the button.
  const weatherButton = $("weather-load"), weatherBox = $("weather-result");
  const weatherNames = {0:"Clear sky",1:"Mainly clear",2:"Partly cloudy",3:"Overcast",45:"Fog",48:"Rime fog",51:"Light drizzle",53:"Drizzle",55:"Dense drizzle",61:"Light rain",63:"Rain",65:"Heavy rain",71:"Light snow",73:"Snow",75:"Heavy snow",80:"Rain showers",81:"Rain showers",82:"Heavy showers",95:"Thunderstorm",96:"Thunderstorm with hail",99:"Thunderstorm with hail"};
  weatherButton.addEventListener("click", () => {
    if (!navigator.geolocation) { weatherBox.textContent = "Location is not available in this browser."; return; }
    weatherBox.textContent = "Requesting your location…";
    navigator.geolocation.getCurrentPosition(async pos => {
      try {
        const {latitude,longitude} = pos.coords;
        const url = "https://api.open-meteo.com/v1/forecast?latitude="+latitude+"&longitude="+longitude+"&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto";
        const response = await fetch(url); if (!response.ok) throw new Error("Weather service unavailable");
        const data = await response.json(), c = data.current;
        weatherBox.innerHTML = "<strong>"+Math.round(c.temperature_2m)+"°C · "+(weatherNames[c.weather_code] || "Current conditions")+"</strong><br>Feels like "+Math.round(c.apparent_temperature)+"°C · Humidity "+c.relative_humidity_2m+"%<br>Wind "+Math.round(c.wind_speed_10m)+" km/h";
      } catch (_) { weatherBox.textContent = "Weather could not be loaded. Please try again."; }
    }, err => { weatherBox.textContent = err.code === 1 ? "Location permission was not granted." : "Could not determine your location. Please try again."; }, {enableHighAccuracy:false,timeout:12000,maximumAge:600000});
  });

  // A custom image is kept only as an object URL in this browser tab.
  let backgroundUrl = null;
  $("custom-background").addEventListener("change", e => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    if (!file.type.startsWith("image/")) { $("weather-result").textContent = "Please choose an image file."; return; }
    if (backgroundUrl) URL.revokeObjectURL(backgroundUrl);
    backgroundUrl = URL.createObjectURL(file);
    wrap.style.backgroundImage = "linear-gradient(#0002,#0002),url("+JSON.stringify(backgroundUrl)+")";
    wrap.style.backgroundSize = "cover"; wrap.style.backgroundPosition = "center";
  });
  $("clear-background").addEventListener("click", () => {
    if (backgroundUrl) URL.revokeObjectURL(backgroundUrl);
    backgroundUrl = null; wrap.style.backgroundImage = ""; $("custom-background").value = "";
  });
  $("exit").addEventListener("click", stopSound);
  window.addEventListener("pagehide", () => { stopFocus(); stopSound(); if (backgroundUrl) URL.revokeObjectURL(backgroundUrl); });
})();