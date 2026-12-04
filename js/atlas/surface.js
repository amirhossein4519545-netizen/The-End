(() => {
  "use strict";

  const app = window.MoonLetter;
  const places = app?.atlasPlaces;
  const byId = id => document.getElementById("atlas-" + id);
  const region = byId("region");
  if (!region || !app?.createMapLens || !places?.length) return;
  const overview = byId("overview");
  const picks = byId("picks");
  const markers = byId("markers");
  const heading = byId("heading");
  const latin = byId("latin");
  const story = byId("story");
  const meta = byId("meta");
  const tools = byId("tools");
  const back = byId("back");
  const status = byId("status");
  const overviewTitle = heading.textContent;
  const overviewStory = story.textContent;
  const number = new Intl.NumberFormat("fa-IR", {maximumFractionDigits: 2});
  const rad = Math.PI / 180;
  const pins = new Map();
  const choices = new Map();
  const setLensPlace = app.createMapLens(region, message => { status.textContent = message; });
  let selected = null;

  function coordinate(value, positive, negative) {
    return number.format(Math.abs(value)) + "° " + (value < 0 ? negative : positive);
  }
  function select(place, fromPin) {
    if (selected === place) return;
    const oldPlace = selected;
    selected = place;
    setLensPlace(place);
    overview.hidden = Boolean(place);
    region.hidden = tools.hidden = meta.hidden = latin.hidden = !place;
    for (const [id, choice] of choices) choice.setAttribute("aria-pressed", String(id === place?.id));
    heading.textContent = place?.title ?? overviewTitle;
    story.textContent = place?.story ?? overviewStory;
    if (place) {
      latin.textContent = place.latin;
      byId("diameter").textContent = number.format(Math.round(place.diameter)) + " کیلومتر";
      byId("location").textContent = coordinate(place.latitude, "شمالی", "جنوبی") + "، " + coordinate(place.longitude, "شرقی", "غربی");
      if (fromPin || window.matchMedia("(max-width: 700px)").matches) {
        back.focus({preventScroll: true});
        region.closest("dialog").scrollTop = 0;
      }
      status.textContent = "نمای نزدیک " + place.title;
    } else {
      pins.get(oldPlace.id).focus({preventScroll: true});
      region.closest("dialog").scrollTop = 0;
      status.textContent = "نمای کل ماه";
    }
  }

  for (const place of places) {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "atlas-pin";
    pin.dataset.side = place.longitude > 0 ? "east" : "west";
    pin.setAttribute("aria-label", "نشان " + place.name);
    // A north-up orthographic projection of the near side, centered at (0°, 0°).
    pin.style.left = (50 + 50 * Math.cos(place.latitude * rad) * Math.sin(place.longitude * rad)) + "%";
    pin.style.top = (50 - 50 * Math.sin(place.latitude * rad)) + "%";
    const label = document.createElement("span");
    label.className = "atlas-pin-label";
    label.textContent = place.name;
    pin.append(label);
    pin.addEventListener("click", () => select(place, true));
    markers.append(pin);
    pins.set(place.id, pin);

    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "atlas-choice";
    choice.textContent = place.name;
    choice.setAttribute("aria-pressed", "false");
    choice.addEventListener("click", () => select(place, false));
    picks.append(choice);
    choices.set(place.id, choice);
  }
  back.addEventListener("click", () => select(null, false));
  app.atlasReady = true;
})();
