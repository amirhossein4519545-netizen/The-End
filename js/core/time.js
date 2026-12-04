(() => {
  "use strict";

  // The original gift's timer counts completed 24-hour periods from this instant.
  const meetingTime = Date.parse("2026-05-18T14:30:00Z");
  const dayMs = 24 * 60 * 60 * 1000;
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";

  function elapsedParts(now) {
    const seconds = Math.max(0, Math.floor((now - meetingTime) / 1000));
    return {
      days: Math.floor(seconds / 86400),
      hours: Math.floor(seconds / 3600) % 24,
      minutes: Math.floor(seconds / 60) % 60,
      seconds: seconds % 60
    };
  }

  function formatDigits(number, minDigits = 1) {
    return String(number).padStart(minDigits, "0").replace(/\d/g, digit => persianDigits[Number(digit)]);
  }

  window.MoonLetter = window.MoonLetter || {};
  window.MoonLetter.time = {meetingTime, dayMs, elapsedParts, formatDigits};
})();
