(() => {
  "use strict";

  const letter = document.getElementById("letter");
  const moon = document.getElementById("moon");
  const closeNote = document.getElementById("close-note");
  closeNote.hidden = false;

  function labelMoon() {
    moon.setAttribute("aria-label", letter.open ? "بستن پیام برای فرشته" : "ماه رو لمس کن؛ نمایش پیام برای فرشته");
  }

  function returnToSky() {
    letter.open = false;
    moon.focus({preventScroll: true});
    moon.scrollIntoView({block: "nearest"});
  }

  labelMoon();
  letter.addEventListener("toggle", labelMoon);
  closeNote.addEventListener("click", returnToSky);
  letter.addEventListener("keydown", event => {
    if (event.key === "Escape" && letter.open) {
      event.preventDefault();
      returnToSky();
    }
  });
})();
