(() => {
  "use strict";

  const letter = document.getElementById("letter");
  const figure = document.getElementById("constellation-inscription");
  const replay = document.getElementById("replay-inscription");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function draw() {
    figure.classList.remove("is-drawing");
    if (!letter.open || motion.matches) return;
    // Commit the resting frame so a replay can restart even mid-stroke.
    figure.getBoundingClientRect();
    figure.classList.add("is-drawing");
  }

  function updateMotion() {
    if (motion.matches && document.activeElement === replay) {
      document.getElementById("moon").focus({preventScroll: true});
    }
    replay.hidden = motion.matches;
    draw();
  }

  replay.addEventListener("click", draw);
  letter.addEventListener("toggle", draw);
  motion.addEventListener("change", updateMotion);
  updateMotion();
})();
