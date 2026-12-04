(() => {
  "use strict";
  const app = window.MoonLetter;
  const rad = Math.PI / 180;
  const halfPi = Math.PI / 2;
  const flattening = 1 / 298.257223563;
  const e2 = flattening * (2 - flattening);
  const clamp = value => Math.max(-1, Math.min(1, value));

  function equatorial(ra, dec) {
    const r = ra * rad, d = dec * rad, c = Math.cos(d);
    return [c * Math.cos(r), c * Math.sin(r), Math.sin(d)];
  }
  const stars = app.skyStars.map(([id, ra, dec, mag, color]) => ({id, mag, color, v: equatorial(ra, dec)}));
  const byId = new Map(stars.map(star => [star.id, star]));
  const band = app.galacticBand.map(([ra, dec]) => equatorial(ra, dec));

  function frame(night, step, city) {
    const row = app.skyEphemeris[night - 1];
    const theta = (row[0] + city.lon + step * 3.75 * 1.00273790935) * rad;
    const lat = city.lat * rad;
    const ct = Math.cos(theta), st = Math.sin(theta), cp = Math.cos(lat), sp = Math.sin(lat);
    const curvature = 6378.137 / Math.sqrt(1 - e2 * sp * sp);
    return {
      ct, st, cp, sp, row, step,
      site: [(curvature + city.height) * cp * ct, (curvature + city.height) * cp * st,
        ((1 - e2) * curvature + city.height) * sp]
    };
  }
  function project(e, n, u) {
    const h = Math.hypot(e, n);
    const alt = Math.atan2(u, h);
    const radius = 1 - alt / halfPi;
    const scale = h > 1e-12 ? radius / h : 0;
    return {alt: alt / rad, az: (Math.atan2(e, n) / rad + 360) % 360, x: -e * scale, y: -n * scale, e, n, u};
  }
  function horizontal(v, f) {
    const meridian = f.ct * v[0] + f.st * v[1];
    return project(f.ct * v[1] - f.st * v[0], f.cp * v[2] - f.sp * meridian, f.cp * meridian + f.sp * v[2]);
  }
  // Quadratic interpolation of Cartesian samples avoids angular wrap at 0h right ascension.
  function solarSystem(f, isMoon) {
    const t = f.step / 24;
    const w0 = (t - 1) * (t - 2) / 2, w1 = t * (2 - t), w2 = t * (t - 1) / 2;
    const offset = isMoon ? 1 : 4;
    const v = [0, 1, 2].map(j => {
      const i = offset + j;
      return f.row[i] * w0 + f.row[i + 6] * w1 + f.row[i + 12] * w2 - (isMoon ? f.site[j] : 0);
    });
    const norm = Math.hypot(...v);
    return horizontal(v.map(value => value / norm), f);
  }
  function target(f, id) { return id === "moon" ? solarSystem(f, true) : horizontal(byId.get(Number(id)).v, f); }
  function scene(night, step, city) {
    const f = frame(night, step, city), moon = solarSystem(f, true), sun = solarSystem(f, false);
    const dot = clamp(moon.e * sun.e + moon.n * sun.n + moon.u * sun.u);
    const towardSun = project(moon.e + .002 * (sun.e - dot * moon.e),
      moon.n + .002 * (sun.n - dot * moon.n), moon.u + .002 * (sun.u - dot * moon.u));
    const points = stars.map(s => Object.assign(horizontal(s.v, f), {id: s.id, mag: s.mag, color: s.color}));
    return {moon, sun, points, index: new Map(points.map(p => [p.id, p])), band: band.map(p => horizontal(p, f)),
      lit: (1 - dot) / 2, limb: Math.atan2(towardSun.y - moon.y, towardSun.x - moon.x)};
  }
  app.skyCoordinates = {frame, target, scene};
})();
