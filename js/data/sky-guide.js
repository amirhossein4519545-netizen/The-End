(() => {
  "use strict";
  window.MoonLetter.skyGuide = {
    // Reference city centres. Latitude and east longitude in degrees, height in km.
    cities: [
      {id: "tehran", name: "تهران", lat: 35.69, lon: 51.39, height: 1.15},
      {id: "ahvaz", name: "اهواز", lat: 31.32, lon: 48.67, height: .02},
      {id: "tabriz", name: "تبریز", lat: 38.08, lon: 46.29, height: 1.41},
      {id: "shiraz", name: "شیراز", lat: 29.59, lon: 52.58, height: 1.50},
      {id: "mashhad", name: "مشهد", lat: 36.30, lon: 59.60, height: .98}
    ],
    // Keys other than "moon" are Harvard Revised (Bright Star Catalogue) identifiers.
    objects: [
      ["moon", "ماه", "Moon"], [424, "ستاره‌ی قطبی", "Polaris"],
      [2491, "شباهنگ", "Sirius"], [7001, "نسرِ واقع", "Vega"],
      [7557, "نسرِ طایر", "Altair"], [7924, "دِنِب", "Deneb"],
      [1708, "عیّوق", "Capella"], [2061, "ابط‌الجوزا", "Betelgeuse"],
      [1713, "رِجل‌الجبار", "Rigel"], [1457, "دَبَران", "Aldebaran"],
      [5340, "سِماکِ رامح", "Arcturus"], [6134, "قلب‌العقرب", "Antares"],
      [8728, "فم‌الحوت", "Fomalhaut"]
    ],
    patterns: [
      {name: "ذات‌الکرسی", anchor: 264, lines: [[21,168,264,403,542]]},
      {name: "هفت‌اورنگ", anchor: 4660, lines: [[4301,4295,4554,4660,4301],[4660,4905,5054,5191]]},
      {name: "شکارچی", anchor: 1903, lines: [[1790,2061,1948,2004,1713,1852,1790],[1852,1903,1948]]},
      {name: "قو", anchor: 7796, lines: [[7924,7796,7417],[7528,7796,7949]]},
      {name: "شیر", anchor: 4057, lines: [[3873,3905,4031,4057,3975,3982,4359,4534,4357,4057],[4357,4359]]},
      {name: "عقرب", anchor: 6241, lines: [[5984,5953,5944],[5953,6084,6134,6165,6241,6247,6271,6380,6553,6615,6580,6527,6508]]}
    ]
  };
})();
