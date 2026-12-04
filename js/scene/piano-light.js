(() => {
  "use strict";

  const score = window.MoonLetter?.pianoDynamics;
  const piano = document.getElementById("piano");
  const sky = document.querySelector(".night");
  const halo = sky?.querySelector(".lunar-stage .halo");
  const glints = sky?.querySelector(".glints");
  if (!score || !piano || !halo || !glints) return;

  const dialogs = [...document.querySelectorAll("#observatory, #finale")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let skyInView = true;
  let timeout;

  function stopLighting() {
    window.clearTimeout(timeout);
    if (!sky.hasAttribute("data-piano-light")) return;
    sky.removeAttribute("data-piano-light");
    halo.style.removeProperty("--piano-glow");
    glints.style.removeProperty("--piano-glint");
  }

  function lightCurrentNotes() {
    window.clearTimeout(timeout);
    if (piano.paused || piano.ended || piano.seeking || piano.muted || piano.volume === 0 ||
        piano.readyState < 3 || reducedMotion.matches || document.hidden ||
        !skyInView || dialogs.some(dialog => dialog.open)) {
      stopLighting();
      return;
    }

    const position = piano.currentTime * score.samplesPerSecond;
    const frame = Math.floor(position + 0.000001);
    const index = Math.min(frame, score.body.length - 1);
    const body = score.body[index] / 100 * piano.volume;
    const treble = score.treble[index] / 100 * piano.volume;
    halo.style.setProperty("--piano-glow", (body * 0.64).toFixed(3));
    glints.style.setProperty("--piano-glint", (0.46 + treble * 0.39).toFixed(3));
    sky.setAttribute("data-piano-light", "");

    // Read the media clock again at the next sample, including after the loop restarts.
    const nextSampleMs = (frame + 1 - position) * 1000 / score.samplesPerSecond;
    const delay = nextSampleMs / Math.max(0.1, Math.abs(piano.playbackRate));
    timeout = window.setTimeout(lightCurrentNotes, Math.max(20, delay));
  }

  for (const event of ["playing", "seeked", "ratechange", "volumechange"]) {
    piano.addEventListener(event, lightCurrentNotes);
  }
  for (const event of ["pause", "ended", "waiting", "seeking", "emptied", "error"]) {
    piano.addEventListener(event, stopLighting);
  }
  document.addEventListener("visibilitychange", lightCurrentNotes);
  window.addEventListener("pagehide", stopLighting);
  window.addEventListener("pageshow", lightCurrentNotes);
  if (reducedMotion.addEventListener) reducedMotion.addEventListener("change", lightCurrentNotes);
  else reducedMotion.addListener(lightCurrentNotes);

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      skyInView = entry.isIntersecting;
      lightCurrentNotes();
    });
    observer.observe(sky);
  }
  for (const dialog of dialogs) {
    new MutationObserver(lightCurrentNotes).observe(dialog, {
      attributes: true, attributeFilter: ["open"]
    });
  }
})();
