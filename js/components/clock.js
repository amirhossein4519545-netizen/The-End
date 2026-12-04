(() => {
  "use strict";

  const {elapsedParts, formatDigits} = window.MoonLetter.time;
  const milestoneDay = 200;
  const milestoneTitle = document.getElementById("milestone-title");
  const readings = ["days", "hours", "minutes", "seconds"].map(key => ({
    key,
    element: document.getElementById(key)
  }));
  let nextTick;

  function refresh() {
    window.clearTimeout(nextTick);
    if (document.hidden) return;

    const now = Date.now();
    const parts = elapsedParts(now);
    for (const {key, element} of readings) {
      const text = formatDigits(parts[key], 2);
      if (element.textContent !== text) element.textContent = text;
    }

    const atMilestone = parts.days === milestoneDay;
    const heading = atMilestone ? "امروز، روز دویستم" : "روز دویستم";
    if (milestoneTitle.textContent !== heading) milestoneTitle.textContent = heading;
    document.body.classList.toggle("on-milestone", atMilestone);

    // Resynchronize with wall-clock time after backgrounding or resuming a saved page.
    nextTick = window.setTimeout(refresh, 1000 - (now % 1000));
  }

  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
  window.addEventListener("pagehide", () => window.clearTimeout(nextTick));
  refresh();
})();
