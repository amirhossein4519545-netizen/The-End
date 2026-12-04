(() => {
  "use strict";

  // The texture stays in its <img>. The untainted canvas contains only a shadow.
  const svgNS = "http://www.w3.org/2000/svg";
  const maxSide = 512;
  const lightTable = Float32Array.from({length: 1025}, (_, i) => (i / 1024) ** 0.62);

  function buildDisk(context, side) {
    const normals = new Float32Array(side * side);
    const axis = new Float32Array(side);
    const rows = new Uint16Array(side * 2);
    const buffer = context.createImageData(side, side);
    for (let i = 0; i < side; i++) axis[i] = (2 * i + 1) / side - 1;

    for (let y = 0; y < side; y++) {
      const radial = 1 - axis[y] * axis[y];
      const extent = Math.sqrt(radial) * side / 2;
      const begin = Math.ceil(side / 2 - extent - 0.5);
      const end = Math.min(side, Math.floor(side / 2 + extent - 0.5) + 1);
      rows[y * 2] = begin;
      rows[y * 2 + 1] = end;
      for (let x = begin; x < end; x++) {
        const i = y * side + x;
        normals[i] = Math.sqrt(Math.max(0, radial - axis[x] * axis[x]));
        buffer.data[i * 4] = 5;
        buffer.data[i * 4 + 1] = 11;
        buffer.data[i * 4 + 2] = 22;
      }
    }
    return {side, axis, rows, normals, buffer};
  }

  function shadeDisk(disk, fraction, angle) {
    const zLight = 2 * fraction - 1;
    const lateral = Math.sqrt(Math.max(0, 1 - zLight * zLight));
    const xLight = lateral * Math.cos(angle);
    const yLight = lateral * Math.sin(angle);
    const earthshine = 0.045 + 0.07 * (1 - fraction);
    const cast = disk.buffer.data;
    for (let y = 0; y < disk.side; y++) {
      const rowLight = -disk.axis[y] * yLight;
      const end = disk.rows[2 * y + 1];
      for (let x = disk.rows[2 * y]; x < end; x++) {
        const i = y * disk.side + x;
        const normalZ = disk.normals[i];
        const direct = Math.max(0, disk.axis[x] * xLight + rowLight + normalZ * zLight);
        // A scattering term preserves the pebbled lunar albedo near a full Moon.
        const intensity = 0.72 * (2 * direct / (direct + normalZ + 0.0001)) + 0.28 * direct;
        const reflected = lightTable[Math.min(1024, Math.round(1024 * intensity))];
        cast[i * 4 + 3] = Math.round(255 * (1 - earthshine) * (1 - reflected));
      }
    }
  }

  // An analytic SVG terminator also works in browsers without a 2-D context.
  function makeFallback(globe) {
    const svg = document.createElementNS(svgNS, "svg");
    const shadow = document.createElementNS(svgNS, "path");
    svg.setAttribute("viewBox", "-1 -1 2 2");
    svg.setAttribute("aria-hidden", "true");
    svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";
    shadow.setAttribute("fill", "#050b16");
    svg.append(shadow);
    globe.append(svg);
    return (fraction, angle) => {
      const z = 2 * fraction - 1;
      const points = ["M0 -1"];
      for (let step = 1; step <= 40; step++) {
        const a = Math.PI * step / 40;
        points.push("L" + (-z * Math.sin(a)).toFixed(4) + " " + (-Math.cos(a)).toFixed(4));
      }
      shadow.setAttribute("d", points.join("") + "A1 1 0 0 1 0 -1Z");
      shadow.setAttribute("transform", "rotate(" + (-angle) + ")");
      shadow.setAttribute("opacity", (0.885 + 0.07 * fraction).toFixed(3));
    };
  }

  function createLunarLight(globe, canvas) {
    let context = null;
    try { context = canvas.getContext("2d"); } catch { /* Use the SVG terminator. */ }
    let fallback;
    let disk;
    let pending = 0;
    let active = false;
    let hasPainted = false;
    let percent = 0;
    let degrees = 0;
    let previousKey = "";
    globe.style.visibility = "hidden";

    function paint() {
      pending = 0;
      if (!active) return;
      const cssSize = globe.getBoundingClientRect().width;
      if (!cssSize) return;
      const resolution = cssSize * Math.min(2, window.devicePixelRatio || 1);
      const side = Math.min(maxSide, Math.max(64, 16 * Math.ceil(resolution / 16)));
      const key = [side, percent, degrees].join("/");
      if (key === previousKey) return;
      const fraction = Math.min(1, Math.max(0, percent / 100));
      if (context) {
        try {
          if (!disk || disk.side !== side) {
            canvas.width = side;
            canvas.height = side;
            disk = buildDisk(context, side);
          }
          shadeDisk(disk, fraction, degrees * Math.PI / 180);
          context.putImageData(disk.buffer, 0, 0);
        } catch {
          context = null;
          canvas.hidden = true;
        }
      }
      if (!context) {
        fallback ??= makeFallback(globe);
        fallback(fraction, degrees);
      }
      previousKey = key;
      globe.style.visibility = "";
      hasPainted = true;
    }

    function schedule() {
      if (active && !pending) pending = window.requestAnimationFrame(paint);
    }
    if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(globe);
    else window.addEventListener("resize", schedule, {passive: true});

    return {
      render(illumination, angle) {
        active = true;
        percent = illumination;
        degrees = angle;
        if (!hasPainted) paint();
        else schedule();
      },
      suspend() {
        active = false;
        window.cancelAnimationFrame(pending);
        pending = 0;
      }
    };
  }

  window.MoonLetter = window.MoonLetter || {};
  window.MoonLetter.createLunarLight = createLunarLight;
})();
