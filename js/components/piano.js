(() => {
  "use strict";
  const piano = document.getElementById("piano");
  const toggles = [...document.querySelectorAll("[data-piano-toggle]")];
  const statuses = [...document.querySelectorAll("[data-piano-status]")];
  const playbackError = "پیانو پخش نشد. دوباره امتحان کن.";

  function message(text) { for (const status of statuses) status.textContent=text; }
  function sync() {
    for (const button of toggles) {
      button.setAttribute("aria-pressed", String(!piano.paused));
      button.querySelector("[data-piano-label]").textContent=piano.paused ? "پخش پیانو" : "توقف پیانو";
    }
  }
  async function toggle() {
    message("");
    if (!piano.paused) { piano.pause(); return; }
    try { if (piano.error) piano.load(); await piano.play(); }
    catch (error) { if (error.name!=="AbortError") message(playbackError); sync(); }
  }
  for (const button of toggles) { button.hidden=false; button.addEventListener("click",toggle); }
  sync();
  piano.addEventListener("play",sync);
  piano.addEventListener("pause",sync);
  piano.addEventListener("error",()=>{ piano.pause(); sync(); message(playbackError); });
  document.addEventListener("visibilitychange",()=>{ if (document.hidden) piano.pause(); });
  window.addEventListener("pagehide",()=>piano.pause());
})();
