(() => {
  "use strict";

  window.MoonLetter.createMapLens = function (region, announce) {
    const plane = region.querySelector(".atlas-plane");
    const images = [...plane.querySelectorAll("[data-region]")];
    const scale = document.getElementById("atlas-scale");
    const help = document.getElementById("atlas-pan-help");
    const minus = document.getElementById("atlas-out");
    const plus = document.getElementById("atlas-in");
    const readout = document.getElementById("atlas-magnification");
    const levels = [1, 1.5, 2];
    const number = new Intl.NumberFormat("fa-IR", {maximumFractionDigits: 1});
    let index = 0;
    let panX = 0;
    let panY = 0;
    let drag = null;
    let place = null;

    // Translations are fractions of the frame, so resizing keeps the same terrain in view.
    function move(x, y) {
      const zoom = levels[index];
      const limit = (zoom - 1) / 2;
      panX = Math.max(-limit, Math.min(limit, x));
      panY = Math.max(-limit, Math.min(limit, y));
      plane.style.transform = "translate(" + (panX * 100) + "%, " + (panY * 100) + "%) scale(" + zoom + ")";
    }
    function finishDrag(event) {
      if (!drag || (event && event.pointerId !== drag.id)) return;
      const id = drag.id;
      drag = null;
      region.classList.remove("is-dragging");
      if (region.hasPointerCapture(id)) region.releasePointerCapture(id);
    }
    function setZoom(next, notify) {
      finishDrag();
      const previous = levels[index];
      index = next;
      const zoom = levels[index];
      move(panX * zoom / previous, panY * zoom / previous);
      region.classList.toggle("can-pan", index > 0);
      region.tabIndex = index > 0 ? 0 : -1;
      help.hidden = index === 0;
      if (index > 0) region.setAttribute("aria-describedby", help.id);
      else region.removeAttribute("aria-describedby");
      minus.disabled = index === 0;
      plus.disabled = index === levels.length - 1;
      readout.textContent = number.format(zoom) + "×";
      if (place) scale.textContent = number.format(Math.round(place.spanKm / (4 * zoom))) + " کیلومتر";
      if (notify) {
        if (plus.disabled) region.focus({preventScroll: true});
        if (minus.disabled) plus.focus({preventScroll: true});
        announce("بزرگ‌نمایی " + number.format(zoom) + " برابر");
      }
    }
    minus.addEventListener("click", () => setZoom(Math.max(0, index - 1), true));
    plus.addEventListener("click", () => setZoom(Math.min(levels.length - 1, index + 1), true));

    region.addEventListener("pointerdown", event => {
      if (!index || !event.isPrimary || event.button !== 0 || drag) return;
      const rect = region.getBoundingClientRect();
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY, panX, panY, width: rect.width, height: rect.height};
      region.setPointerCapture(event.pointerId);
      region.classList.add("is-dragging");
    });
    region.addEventListener("pointermove", event => {
      if (!drag || event.pointerId !== drag.id) return;
      move(drag.panX + (event.clientX - drag.x) / drag.width, drag.panY + (event.clientY - drag.y) / drag.height);
    });
    for (const end of ["pointerup", "pointercancel", "lostpointercapture"]) region.addEventListener(end, finishDrag);
    const arrows = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
    region.addEventListener("keydown", event => {
      const step = arrows[event.key];
      if (!index || !Array.isArray(step) || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      move(panX + step[0] * .1, panY + step[1] * .1);
    });

    return function setPlace(nextPlace) {
      place = nextPlace;
      for (const image of images) image.hidden = image.dataset.region !== place?.id;
      region.setAttribute("aria-label", place ? "نمای نزدیک " + place.title : "تصویر نزدیک سطح ماه");
      panX = panY = 0;
      setZoom(0, false);
    };
  };
})();
