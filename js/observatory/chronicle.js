(() => {
  "use strict";

  const app = window.MoonLetter;
  const dialog = document.getElementById("observatory");
  if (!dialog || !app?.time || app.lunarNights?.length !== 200 || !app.createLunarLight || !app.createNightScale) return;

  const byId = name => document.getElementById("obs-" + name);
  const {meetingTime, dayMs, formatDigits} = app.time;
  const {lunarNights} = app;
  const lastNight = lunarNights.length;
  const range = byId("range");
  const prev = byId("prev");
  const next = byId("next");
  const play = byId("play");
  const playLabel = byId("play-label");
  const close = byId("close");
  const status = byId("status");
  const nightPanel = document.getElementById("night-panel");
  const views = byId("views");
  const readout = {
    night: byId("night"), date: byId("date"), phase: byId("phase"),
    illumination: byId("illumination"), distance: byId("distance")
  };
  const light = app.createLunarLight(byId("globe"), byId("light"));
  const markCurve = app.createNightScale(byId("curve"), lunarNights);
  const jumps = [...dialog.querySelectorAll("[data-night]")];
  const openers = document.querySelectorAll("[data-open-observatory]");
  const number = new Intl.NumberFormat("fa-IR", {maximumFractionDigits: 1});
  const calendar = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Tehran"
  });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const nativeDialog = typeof dialog.showModal === "function";
  let selected = lastNight;
  let timeout = null;
  let opener = null;
  let backdropStart = false;
  const skyTab = document.getElementById("sky-tab");
  const skyPanel = document.getElementById("sky-panel");
  const planetarium = app.createPlanetarium?.(night => { selected = night; });

  function phaseName(elongation, illuminated) {
    if (illuminated < 1) return "نزدیکِ ماه نو";
    if (illuminated > 99) return "نزدیکِ ماه کامل";
    if (Math.abs(elongation - 90) <= 6) return "تربیع اول";
    if (Math.abs(elongation - 270) <= 6) return "تربیع آخر";
    if (elongation < 90) return "هلال افزاینده";
    if (elongation < 180) return "ماه کوژِ افزاینده";
    return elongation < 270 ? "ماه کوژِ کاهنده" : "هلال کاهنده";
  }

  function dateLabel(date) {
    const parts = Object.fromEntries(calendar.formatToParts(date).map(part => [part.type, part.value]));
    return [parts.weekday, parts.day, parts.month, parts.year].join(" ");
  }

  function showNight(night) {
    const integer = Math.round(Number(night));
    if (!Number.isFinite(integer)) return;
    selected = Math.max(1, Math.min(lastNight, integer));
    const [elongation, illumination, , distance, angle] = lunarNights[selected - 1];
    const instant = new Date(meetingTime + selected * dayMs);
    const label = "شب " + formatDigits(selected);
    const date = dateLabel(instant);
    const phase = phaseName(elongation, illumination);
    readout.night.textContent = label;
    readout.date.textContent = date;
    readout.date.dateTime = instant.toISOString();
    readout.phase.textContent = phase;
    readout.illumination.textContent = number.format(illumination) + "٪";
    readout.distance.textContent = number.format(Math.round(distance / 100) * 100) + " کیلومتر";
    range.value = String(selected);
    range.setAttribute("aria-valuetext", label + "، " + date + "، " + phase);
    prev.disabled = selected === 1;
    next.disabled = selected === lastNight;
    for (const jump of jumps) {
      if (Number(jump.dataset.night) === selected) jump.setAttribute("aria-current", "step");
      else jump.removeAttribute("aria-current");
    }
    markCurve(selected);
    light.render(illumination, angle);
  }

  function syncPlay(playing) {
    play.setAttribute("aria-pressed", String(playing));
    playLabel.textContent = playing ? "مکث" : "مرور شب‌ها";
  }
  function stop() {
    window.clearTimeout(timeout);
    timeout = null;
    syncPlay(false);
  }
  function tick() {
    if (document.hidden || !dialog.hasAttribute("open") || nightPanel.hidden || selected === lastNight) {
      stop();
      return;
    }
    showNight(selected + 1);
    if (selected === lastNight) {
      stop();
      if (status) status.textContent = "به شب دویستم رسیدی.";
    } else {
      timeout = window.setTimeout(tick, reducedMotion.matches ? 1000 : 530);
    }
  }
  play.addEventListener("click", () => {
    if (timeout !== null) {
      stop();
    } else {
      if (selected === lastNight) showNight(1);
      if (status) status.textContent = "";
      syncPlay(true);
      timeout = window.setTimeout(tick, reducedMotion.matches ? 1000 : 530);
    }
  });

  function choose(night, announce = true) {
    stop();
    showNight(night);
    if (status && announce) status.textContent = range.getAttribute("aria-valuetext");
  }
  range.min = "1";
  range.max = String(lastNight);
  range.step = "1";
  range.addEventListener("input", () => choose(range.value, false));
  prev.addEventListener("click", () => choose(selected - 1));
  next.addEventListener("click", () => choose(selected + 1));
  for (const jump of jumps) jump.addEventListener("click", () => choose(jump.dataset.night));

  if (app.atlasReady || planetarium) {
    skyTab.hidden = !planetarium;
    document.getElementById("surface-tab").hidden = !app.atlasReady;
    const tabs = [...views.querySelectorAll('[role="tab"]')].filter(tab => !tab.hidden);
    function switchView(tab) {
      if (tab.getAttribute("aria-selected") === "true") return;
      stop();
      light.suspend();
      planetarium?.leave();
      for (const item of tabs) {
        item.tabIndex = item === tab ? 0 : -1;
        item.setAttribute("aria-selected", String(item === tab));
        document.getElementById(item.getAttribute("aria-controls")).hidden = item !== tab;
      }
      dialog.scrollTop = 0;
      status.textContent = "";
      refreshView();
    }
    for (const tab of tabs) {
      tab.addEventListener("click", () => switchView(tab));
      tab.addEventListener("keydown", event => {
        let target;
        if (event.key === "Home") target = tabs[0];
        else if (event.key === "End") target = tabs[tabs.length - 1];
        else if (event.key === "ArrowLeft") target = tabs[(tabs.indexOf(tab) + 1) % tabs.length];
        else if (event.key === "ArrowRight") target = tabs[(tabs.indexOf(tab) + tabs.length - 1) % tabs.length];
        else return;
        event.preventDefault();
        switchView(target);
        target.focus({preventScroll: true});
      });
    }
    views.hidden = false;
    views.parentElement.classList.add("has-atlas");
  }

  function refreshView() {
    if (!dialog.hasAttribute("open") || document.hidden) return;
    if (!nightPanel.hidden) showNight(selected);
    if (!skyPanel.hidden) planetarium?.enter(selected);
  }
  function afterClose() {
    if (dialog.hasAttribute("open") || !opener) return;
    stop();
    light.suspend();
    planetarium?.leave();
    document.documentElement.classList.remove("obs-open");
    if (status) status.textContent = "";
    const target = opener;
    opener = null;
    if (target.isConnected) target.focus({preventScroll: true});
  }
  function dismiss() {
    if (nativeDialog) dialog.close();
    else dialog.removeAttribute("open");
    afterClose();
  }
  function open(event) {
    if (dialog.hasAttribute("open")) return;
    opener = event.currentTarget;
    if (nativeDialog) dialog.showModal();
    else {
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      dialog.setAttribute("open", "");
    }
    document.documentElement.classList.add("obs-open");
    refreshView();
    dialog.scrollTop = 0;
    close.focus({preventScroll: true});
  }
  close.addEventListener("click", dismiss);
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    dismiss();
  });
  dialog.addEventListener("close", afterClose);
  function outside(event) {
    if (event.target !== dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom;
  }
  dialog.addEventListener("pointerdown", event => { backdropStart = outside(event); });
  dialog.addEventListener("click", event => {
    if (backdropStart && outside(event)) dismiss();
    backdropStart = false;
  });
  dialog.addEventListener("keydown", event => {
    if (!nativeDialog && event.key === "Escape") {
      event.preventDefault();
      dismiss();
      return;
    }
    if (!nativeDialog && event.key === "Tab") {
      const controls = [...dialog.querySelectorAll("button:not([disabled]), select, input, a[href], summary, [tabindex]")]
        .filter(control => control.tabIndex >= 0 && control.getClientRects().length);
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stop();
      light.suspend();
      planetarium?.leave();
    } else refreshView();
  });
  window.addEventListener("pagehide", () => { stop(); light.suspend(); planetarium?.leave(); });
  window.addEventListener("pageshow", refreshView);
  syncPlay(false);
  for (const trigger of openers) {
    trigger.addEventListener("click", open);
    trigger.hidden = false;
  }
})();
