// Every page loads this script from the site root, so shared files resolve from here.
const siteRoot = document.currentScript.src;

try {
  if (localStorage.getItem("portfolio-theme") === "day") {
    document.documentElement.dataset.theme = "day";
  }
} catch (error) {
  // The theme still works when browser storage is unavailable.
}

const pictureWidths = {
  day: [1280, 1793],
  portrait: [840, 1254],
  "portrait-sunglasses": [840, 1254],
  "portrait-monochrome": [840, 1254],
};

// Point an <img> inside a <picture> at one of the pictures in images/.
function showPicture(image, name) {
  const files = type => pictureWidths[name]
    .map(width => `${new URL(`images/${name}-${width}.${type}`, siteRoot).href} ${width}w`).join(", ");
  image.parentElement.querySelector("source").srcset = files("avif");
  image.srcset = files("webp");
}

// On slow or metered connections, fetch extra pictures only when they are asked for.
function savesData() {
  const connection = navigator.connection;
  return !!connection && (connection.saveData || /2g|3g/.test(connection.effectiveType));
}

function afterLoad(task) {
  if (document.readyState === "complete") setTimeout(task, 200);
  else window.addEventListener("load", () => setTimeout(task, 200), { once: true });
}

// Let supporting browsers fetch a page as soon as the visitor points at its link.
if (HTMLScriptElement.supports?.("speculationrules")) {
  const rules = document.createElement("script");
  rules.type = "speculationrules";
  rules.textContent = JSON.stringify({
    prefetch: [{ where: { href_matches: "/*" }, eagerness: "moderate" }],
  });
  document.head.append(rules);
}

document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const themeToggle = document.querySelector(".theme-toggle");
  const themeIcon = themeToggle.querySelector(".theme-icon");
  const hero = document.querySelector(".hero");
  const skyToggle = hero.querySelector(".sky-toggle");
  const sunset = hero.querySelector(".sunset");
  const sunsetCover = sunset.querySelector(".sunset-cover");
  const sunsetGlow = sunset.querySelector(".sunset-glow");
  const settingSun = sunset.querySelector(".setting-sun");
  const stars = hero.querySelector(".stars");
  const scenes = {
    day: { image: hero.querySelector(".scene--day"), x: 0.84, y: 0.211 },
    night: { image: hero.querySelector(".scene--night"), x: 0.834, y: 0.201 },
  };
  const wordmark = hero.querySelector(".wordmark");

  // Match the scale and crop applied by object-fit: cover.
  function sceneFrame(image) {
    if (!image.naturalWidth || !image.naturalHeight) return null;

    const width = image.clientWidth;
    const height = image.clientHeight;
    const cover = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const renderedWidth = image.naturalWidth * cover;
    const renderedHeight = image.naturalHeight * cover;
    // Sun and cover sizes were measured on the full-size day picture.
    const scale = renderedWidth / 1793;
    const [offsetX, offsetY] = getComputedStyle(image).objectPosition
      .split(" ").map(value => parseFloat(value) / 100);

    return {
      scale,
      width: renderedWidth,
      height: renderedHeight,
      left: (width - renderedWidth) * offsetX,
      top: (height - renderedHeight) * offsetY,
    };
  }

  function placeSkyToggle() {
    const { image, x, y } = scenes[root.dataset.theme];
    const frame = sceneFrame(image);
    if (!frame) {
      skyToggle.hidden = true;
      return;
    }

    const { width: renderedWidth, height: renderedHeight, left, top } = frame;
    skyToggle.style.left = left + x * renderedWidth + "px";
    skyToggle.style.top = top + y * renderedHeight + "px";

    if (root.dataset.theme === "night") {
      Object.assign(stars.style, {
        width: renderedWidth + "px",
        height: renderedHeight + "px",
        left: left + "px",
        top: top + "px",
      });
      stars.classList.add("is-aligned");
    }
    skyToggle.hidden = false;
  }

  let dayRequested = false;
  function loadDayScene() {
    if (dayRequested) return;
    dayRequested = true;
    showPicture(scenes.day.image, "day");
    showPicture(sunsetCover, "day");
  }

  function renderTheme(theme) {
    const isDay = theme === "day";
    if (isDay) loadDayScene();
    root.dataset.theme = theme;
    const action = isDay ? "Switch to night theme" : "Switch to day theme";
    themeToggle.setAttribute("aria-label", action);
    themeToggle.title = action;
    skyToggle.setAttribute("aria-label", action);
    skyToggle.title = action;
    themeIcon.textContent = isDay ? "☀" : "☾";
    themeColor.content = isDay ? "#f5f1e9" : "#081427";
    placeSkyToggle();
  }

  function fitWordmark() {
    const fontSize = parseFloat(getComputedStyle(wordmark).fontSize);
    const textWidth = wordmark.getBoundingClientRect().width;
    const targetWidth = hero.clientWidth * (wordmark.classList.contains("wordmark--frosted") ? 0.86 : 0.9);
    const maxFontSize = hero.clientHeight * 0.58;
    wordmark.style.fontSize = Math.min(fontSize * targetWidth / textWidth, maxFontSize) + "px";
  }

  fitWordmark();
  new ResizeObserver(() => {
    fitWordmark();
    placeSkyToggle();
    if (socialsPanel) alignSocialCutouts();
    if (arduinoTileMark) alignWordmarkCutout("--arduino-cutout", arduinoTileMark);
    if (!sunset.hidden) {
      const frame = sceneFrame(scenes.day.image);
      if (frame) positionSunset(frame);
    }
  }).observe(hero);
  Object.values(scenes).forEach(({ image }) => image.addEventListener("load", placeSkyToggle));

  const socialsPanel = document.querySelector(".socials-panel");
  const socialIcons = ["github", "instagram", "linkedin"].map(name => ({
    name,
    link: socialsPanel?.querySelector(".social-link--" + name),
  }));

  function alignWordmarkCutout(prefix, element, title = wordmark.getBoundingClientRect()) {
    const icon = element.getBoundingClientRect();
    wordmark.style.setProperty(prefix + "-x", icon.left + icon.width / 2 - title.left + "px");
    wordmark.style.setProperty(prefix + "-y", icon.top + icon.height / 2 - title.top + "px");
    wordmark.style.setProperty(prefix + "-radius", icon.width * 0.62 + "px");
  }

  function alignSocialCutouts() {
    const title = wordmark.getBoundingClientRect();
    const navbar = hero.querySelector(".nav").getBoundingClientRect();

    for (const { name, link } of socialIcons) {
      const size = link.offsetHeight;
      const desiredTop = title.top + title.height * (matchMedia("(max-width: 620px)").matches ? 0.64 : name === "github" ? 0.11 : 0.79);
      const minimumTop = navbar.bottom + size / 2 + 6;
      const maximumTop = hero.clientHeight - size / 2 - 58;
      link.style.top = Math.min(maximumTop, Math.max(minimumTop, desiredTop)) + "px";

      alignWordmarkCutout("--social-" + name, link, title);
    }
  }

  if (socialsPanel) alignSocialCutouts();


  const arduinoTileMark = document.querySelector('[data-project="hardware-iot-project"] .project-mark');
  if (arduinoTileMark) {
    alignWordmarkCutout("--arduino-cutout", arduinoTileMark);
    arduinoTileMark.closest(".projects-scene").addEventListener("animationend", event => {
      if (event.animationName === "scene-enter") alignWordmarkCutout("--arduino-cutout", arduinoTileMark);
    });
  }

  const projectSelection = document.querySelector(".projects-selection");
  if (projectSelection) {
    const content = projectSelection.querySelector(".project-detail-copy");
    const buttons = [...document.querySelectorAll("[data-project]")];
    const close = projectSelection.querySelector(".project-close");
    let selected;

    function clearProject() {
      projectSelection.hidden = true;
      delete document.body.dataset.projectTone;
      selected?.setAttribute("aria-pressed", "false");
      selected?.focus();
      selected = undefined;
    }

    buttons.forEach(button => {
      button.addEventListener("click", () => {
        if (selected === button) {
          clearProject();
          return;
        }
        selected?.setAttribute("aria-pressed", "false");
        selected = button;
        content.replaceChildren(document.getElementById(button.dataset.project).content.cloneNode(true));
        projectSelection.hidden = false;
        document.body.dataset.projectTone = button.dataset.project;
        button.setAttribute("aria-pressed", "true");
      });
    });
    close.addEventListener("click", clearProject);
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && selected) clearProject();
    });
  }

  const musicPlayer = document.querySelector(".music-player");
  if (musicPlayer) {
    const label = musicPlayer.querySelector(".music-label");
    const song = new Audio(new URL("beat.mp3", siteRoot).href);
    song.preload = "none";
    song.loop = true;
    song.volume = 0.6;
    let pointerStart;
    let skipPointerClick = false;

    function renderMusic() {
      const playing = !song.paused;
      const action = playing ? "Pause music" : "Play music";
      musicPlayer.setAttribute("aria-pressed", String(playing));
      musicPlayer.setAttribute("aria-label", action);
      musicPlayer.title = action + ". Drag sideways to adjust volume.";
      label.textContent = playing ? "Playing" : song.error ? "Music unavailable" : "Music";
    }

    function setVolume(value) {
      song.volume = Math.max(.05, Math.min(1, value));
    }

    async function toggleMusic() {
      if (!song.paused) {
        song.pause();
        return;
      }
      try {
        await song.play();
      } catch (error) {
        // Pausing before the song has loaded also rejects play().
        if (error.name === "AbortError") return;
        song.pause();
        renderMusic();
      }
    }

    song.addEventListener("play", renderMusic);
    song.addEventListener("pause", renderMusic);
    renderMusic();

    musicPlayer.addEventListener("click", () => {
      if (skipPointerClick) {
        skipPointerClick = false;
        return;
      }
      void toggleMusic();
    });
    musicPlayer.addEventListener("pointerdown", event => {
      skipPointerClick = false;
      pointerStart = { x: event.clientX, y: event.clientY, volume: song.volume };
      musicPlayer.setPointerCapture(event.pointerId);
    });
    musicPlayer.addEventListener("pointermove", event => {
      if (!pointerStart) return;
      const dx = event.clientX - pointerStart.x;
      const dy = event.clientY - pointerStart.y;
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        setVolume(pointerStart.volume + dx / 140);
        skipPointerClick = true;
      }
    });
    musicPlayer.addEventListener("pointerup", () => { pointerStart = undefined; });
    musicPlayer.addEventListener("pointercancel", () => { pointerStart = undefined; skipPointerClick = false; });
    musicPlayer.addEventListener("keydown", event => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      setVolume(song.volume + (event.key === "ArrowRight" ? .08 : -.08));
    });
    window.addEventListener("pagehide", () => song.pause());
  }

  const mobileMenu = document.querySelector(".mobile-menu");
  if (mobileMenu) {
    const nav = mobileMenu.closest("nav");
    const openMenu = open => {
      nav.toggleAttribute("data-menu-open", open);
      mobileMenu.setAttribute("aria-expanded", String(open));
      mobileMenu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    };

    nav.setAttribute("data-menu-ready", "");
    mobileMenu.addEventListener("click", () => openMenu(!nav.hasAttribute("data-menu-open")));
    document.addEventListener("click", event => {
      if (!nav.contains(event.target)) openMenu(false);
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && nav.hasAttribute("data-menu-open")) {
        openMenu(false);
        mobileMenu.focus();
      }
    });
    matchMedia("(max-width: 620px)").addEventListener("change", () => openMenu(false));
  }

  const emailButton = document.querySelector("[data-email]");
  if (emailButton) {
    const status = document.querySelector(".copy-status");
    emailButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(emailButton.dataset.email);
        status.textContent = "Email copied";
      } catch {
        status.textContent = "Copy unavailable. Open your email app below.";
      }
    });
  }

  const portraitStage = hero.querySelector(".portrait-stage");
  const portraitNames = ["portrait", "portrait-sunglasses", "portrait-monochrome"];
  let initialLook = 0;
  try {
    const saved = Number(localStorage.getItem("portfolio-portrait"));
    if (Number.isInteger(saved) && portraitNames[saved]) initialLook = saved;
  } catch {
    // Browser storage can be unavailable in private or local-file contexts.
  }

  function styleWordmarkForLook(lookIndex) {
    const sunglasses = lookIndex === 1;
    const monochrome = lookIndex === 2;
    if (wordmark.classList.contains("wordmark--frosted") === sunglasses &&
        wordmark.classList.contains("wordmark--monochrome") === monochrome) return;
    wordmark.classList.toggle("wordmark--frosted", sunglasses);
    wordmark.classList.toggle("wordmark--monochrome", monochrome);
    fitWordmark();
    if (socialsPanel) alignSocialCutouts();
    if (arduinoTileMark) alignWordmarkCutout("--arduino-cutout", arduinoTileMark);
  }

  if (!portraitStage && initialLook) {
    const sectionPortrait = hero.querySelector(".portrait");
    if (sectionPortrait) showPicture(sectionPortrait, portraitNames[initialLook]);
    styleWordmarkForLook(initialLook);
  }

  if (portraitStage) {
    const portrait = portraitStage.querySelector(".portrait");
    const trigger = portraitStage.querySelector(".portrait-trigger");
    const arrows = portraitStage.querySelector(".portrait-arrows");
    const hintLinks = [...arrows.querySelectorAll("a")];

    function setHintLinksEnabled(enabled) {
      arrows.setAttribute("aria-hidden", String(!enabled));
      hintLinks.forEach(link => { link.tabIndex = enabled ? 0 : -1; });
    }
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let portraitMotion = null;
    let titleMotion = null;
    const revealDuration = 770;
    const holdDuration = 2300;
    let exitTimer;
    let holdUntil = 0;

    function showPortraitHints() {
      clearTimeout(exitTimer);
      if (!portraitStage.classList.contains("is-hinting")) {
        const animationTime = reduceMotion.matches ? 0 : revealDuration;
        holdUntil = performance.now() + animationTime + holdDuration;
        portraitStage.classList.add("is-hinting");
        setHintLinksEnabled(true);
      }
    }

    function hidePortraitHints() {
      portraitStage.classList.remove("is-hinting");
      setHintLinksEnabled(false);
    }

    function holdsPortraitHints() {
      return trigger.matches(":focus-visible") ||
        (matchMedia("(hover: hover)").matches && trigger.matches(":hover")) ||
        arrows.matches(":hover, :focus-within");
    }

    function dismissAfterExit() {
      clearTimeout(exitTimer);
      exitTimer = setTimeout(() => {
        if (!holdsPortraitHints()) hidePortraitHints();
      }, Math.max(220, holdUntil - performance.now()));
    }

    trigger.addEventListener("pointerenter", event => {
      if (event.pointerType !== "touch") showPortraitHints();
    });
    trigger.addEventListener("pointerleave", event => {
      if (event.pointerType !== "touch") dismissAfterExit();
    });
    trigger.addEventListener("focus", () => {
      if (trigger.matches(":focus-visible")) showPortraitHints();
    });
    trigger.addEventListener("blur", dismissAfterExit);
    arrows.addEventListener("pointerenter", () => clearTimeout(exitTimer));
    arrows.addEventListener("pointerleave", dismissAfterExit);
    arrows.addEventListener("focusout", dismissAfterExit);


    let swapTimer;

    trigger.addEventListener("click", () => {
      showPortraitHints();
      dismissAfterExit();
      void playPortraitMotion();
    });

    // Decoded copies stay referenced here so the browser does not decode them mid-animation.
    const readyPortraits = new Map();
    function readyPortrait(index) {
      if (!readyPortraits.has(index)) {
        const image = portrait.parentElement.cloneNode(true).querySelector("img");
        showPicture(image, portraitNames[index]);
        readyPortraits.set(index, image);
      }
      return readyPortraits.get(index).decode().catch(() => {});
    }

    let shownLook = 0;
    function applyPortrait() {
      if (shownLook !== look) showPicture(portrait, portraitNames[look]);
      shownLook = look;
      styleWordmarkForLook(look);
    }

    async function playPortraitMotion() {
      clearTimeout(swapTimer);
      if (shownLook !== look) {
        // Keep the current portrait on screen until the next one has arrived.
        const wanted = look;
        await readyPortrait(wanted);
        if (look !== wanted) return;
        clearTimeout(swapTimer);
      }
      portraitMotion?.cancel();
      titleMotion?.cancel();
      if (reduceMotion.matches) {
        applyPortrait();
        return;
      }
      if (shownLook !== look) {
        const swapAt = 190;
        titleMotion = wordmark.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 98, fill: "forwards" });
        swapTimer = setTimeout(() => {
          titleMotion.cancel();
          applyPortrait();
          playWordmarkMotion();
          titleMotion.currentTime = swapAt;
        }, swapAt);
      } else {
        playWordmarkMotion();
      }

      portraitMotion = portrait.animate([
        { opacity: 1, scale: 1, offset: 0 },
        { opacity: 0.35, scale: 0.99, offset: 0.39 },
        { opacity: 0.78, scale: 1.004, offset: 0.66 },
        { opacity: 1, scale: 1, offset: 1 },
      ], { duration: 490, easing: "ease-in-out" });
    }

    function playWordmarkMotion() {
      const rest = getComputedStyle(wordmark).transform;
      const tilt = rest + " skewX(-5deg)";
      const full = "inset(-12% -3% -12% -3%)";
      const hidden = "inset(-12% 100% -12% -3%)";

      const titleBox = wordmark.getBoundingClientRect();
      const text = wordmark.firstChild;
      const range = document.createRange();
      range.setStart(text, 0);

      const revealFrames = Array.from({ length: text.length }, (_, index) => {
        range.setEnd(text, index + 1);
        const finished = index + 1 === text.length;
        const remaining = (titleBox.right - range.getBoundingClientRect().right) / titleBox.width * 100;

        return {
          opacity: 1,
          clipPath: finished ? full : `inset(-12% ${remaining}% -12% -3%)`,
          transform: tilt,
          offset: 0.29 + 0.56 * (index + 1) / text.length,
          easing: finished ? "ease-out" : "steps(1, end)",
        };
      });

      titleMotion = wordmark.animate([
        { opacity: 1, clipPath: full, transform: rest, offset: 0 },
        { opacity: 0, clipPath: full, transform: rest, offset: 0.15 },
        { opacity: 1, clipPath: hidden, transform: tilt, offset: 0.29, easing: "steps(1, end)" },
        ...revealFrames,
        { opacity: 1, clipPath: full, transform: rest, offset: 1 },
      ], { duration: 655 });
    }

    const dial = hero.querySelector(".portrait-dial");
    const lookButtons = [...dial.querySelectorAll(".portrait-dial-item")];
    const lookLabel = dial.querySelector(".portrait-dial-label");
    let look = 0;
    let wheelDistance = 0;
    let lastWheel = -Infinity;
    let lastTurn = -Infinity;
    let touchStartY = null;

    function changeLook(index, animated = true) {
      const count = lookButtons.length;
      if (index < 0 || index >= count || index === look) return;
      look = index;
      dial.dataset.edge = String(look === 0 || look === count - 1);
      for (const [position, button] of lookButtons.entries()) {
        button.dataset.slot = String(position - look);
        button.setAttribute("aria-pressed", String(position === look));
      }
      const current = lookButtons[look];
      lookLabel.textContent = current.getAttribute("aria-label");
      if (animated) {
        try { localStorage.setItem("portfolio-portrait", String(look)); } catch {}
        void playPortraitMotion();
      } else {
        applyPortrait();
      }
    }

    if (initialLook) changeLook(initialLook, false);
    // Fetch and decode the other portraits once the page has settled, so switching is instant.
    afterLoad(() => { if (!savesData()) portraitNames.forEach((_, index) => void readyPortrait(index)); });
    lookButtons.forEach((button, index) => {
      button.addEventListener("pointerenter", () => void readyPortrait(index));
      button.addEventListener("click", () => changeLook(index));
    });
    dial.addEventListener("keydown", event => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      changeLook(look + (event.key === "ArrowDown" ? 1 : -1));
      lookButtons[look].focus();
    });

    hero.addEventListener("wheel", event => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const now = performance.now();
      if (now - lastWheel > 180) wheelDistance = 0;
      lastWheel = now;
      if (now - lastTurn < 480) return;
      const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? hero.clientHeight : 1;
      wheelDistance += event.deltaY * units;
      if (Math.abs(wheelDistance) < 38) return;
      changeLook(look + Math.sign(wheelDistance));
      lastTurn = now;
      wheelDistance = 0;
    }, { passive: false });

    dial.addEventListener("touchstart", event => {
      touchStartY = event.touches[0].clientY;
    }, { passive: true });
    dial.addEventListener("touchend", event => {
      if (touchStartY === null) return;
      const distance = touchStartY - event.changedTouches[0].clientY;
      touchStartY = null;
      if (Math.abs(distance) < 28) return;
      if (event.cancelable) event.preventDefault();
      changeLook(look + Math.sign(distance));
    }, { passive: false });
    dial.addEventListener("touchcancel", () => { touchStartY = null; });
  }

  renderTheme(root.dataset.theme);
  themeToggle.hidden = false;
  function positionSunset(frame) {
    const { x, y } = scenes.day;
    const sunX = frame.left + x * frame.width;
    const sunY = frame.top + y * frame.height;
    const horizon = Math.min(frame.top + 0.61 * frame.height, hero.clientHeight * 0.82);
    const coverShift = 96 * frame.scale;
    const positions = {
      "--sun-x": sunX,
      "--sun-y": sunY,
      "--horizon-y": horizon,
      "--sun-travel": Math.max(40, horizon - sunY),
      "--sun-size": 50 * frame.scale,
      "--cover-radius": 74 * frame.scale,
      "--cover-shift": coverShift,
      "--cover-x": sunX + coverShift,
    };

    for (const [property, value] of Object.entries(positions)) {
      sunset.style.setProperty(property, value + "px");
    }
  }

  function startSunset(frame) {
    positionSunset(frame);
    sunset.hidden = false;
    const options = { duration: 1900, fill: "both" };
    const daylight = [
      { opacity: 1, filter: "brightness(1) saturate(1)", offset: 0 },
      { opacity: 1, filter: "brightness(.73) saturate(.88) sepia(.33)", offset: 0.39 },
      { opacity: 0.93, filter: "brightness(.62) saturate(.85) sepia(.36)", offset: 0.55 },
      { opacity: 0, filter: "brightness(.4) saturate(.7) sepia(.3)", offset: 0.71 },
      { opacity: 0, filter: "brightness(.4) saturate(.7) sepia(.3)", offset: 1 },
    ];

    return [
      scenes.day.image.animate(daylight, options),
      sunsetCover.animate(daylight, options),
      scenes.night.image.animate([
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: 0.68 },
        { opacity: 1, offset: 1 },
      ], options),
      sunsetGlow.animate([
        { opacity: 0, offset: 0 },
        { opacity: 0.57, offset: 0.4 },
        { opacity: 0.36, offset: 0.69 },
        { opacity: 0, offset: 1 },
      ], options),
      settingSun.animate([
        { transform: "translate(-50%, -50%) translateY(0)", opacity: 1, offset: 0 },
        { transform: "translate(-50%, -50%) translateY(calc(var(--sun-travel) * .28))", opacity: 1, offset: 0.36 },
        { transform: "translate(-50%, -50%) translateY(var(--sun-travel)) scale(.85)", opacity: 0, offset: 0.73 },
        { transform: "translate(-50%, -50%) translateY(var(--sun-travel)) scale(.85)", opacity: 0, offset: 1 },
      ], options),
    ];
  }

  async function switchTheme() {
    if (!sunset.hidden) return;

    const theme = root.dataset.theme === "day" ? "night" : "day";
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = theme === "night" && !reduceMotion && sunsetCover.naturalWidth
      ? sceneFrame(scenes.day.image)
      : null;
    const animations = frame ? startSunset(frame) : [];
    if (animations.length) {
      await animations[0].finished.catch(() => {});
    }
    renderTheme(theme);
    sunset.hidden = true;
    animations.forEach(animation => animation.cancel());
    try {
      localStorage.setItem("portfolio-theme", theme);
    } catch (error) {
      // Keep the selected theme for the current page when storage is blocked.
    }
  }

  for (const toggle of [themeToggle, skyToggle]) {
    toggle.addEventListener("pointerenter", loadDayScene);
    toggle.addEventListener("focus", loadDayScene);
    toggle.addEventListener("click", switchTheme);
  }
  afterLoad(() => { if (!savesData()) loadDayScene(); });
});
