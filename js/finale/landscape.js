(() => {
  "use strict";

  // Canvas units are CSS pixels. The browser and the printed plate use the same scene.
  const app = window.MoonLetter;
  const tau = 2 * Math.PI;
  const saturate = n => Math.max(0, Math.min(1, n));
  function smooth(n) { n = saturate(n); return n * n * (3 - 2 * n); }
  function seed(initial) {
    let n = initial;
    return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
  }
  const random = seed(200);
  const stars = Array.from({length: 250}, () => ({
    x: random(), y: random(), r: .30 + random() ** 3 * 1.05, alpha: .2 + random() * .54
  }));
  const reflections = Array.from({length: 680}, () => ({
    depth: random() ** 1.45, lateral: (random() + random() + random() - 1.5),
    length: random(), phase: random() * tau, strength: random(), speed: .35 + random() * .8
  }));
  const wavelets = Array.from({length: 420}, () => ({
    x: random(), y: random() ** 1.35, length: random(), shade: random()
  }));

  function horizon(height, width) { return height * (width < height ? .598 : .62); }

  function drawBase(ctx, w, h, sky) {
    const shore = horizon(h, w);
    const unit = Math.max(.68, Math.min(w, h) / 760);
    const sourceHeight = sky.height * .895;
    const cover = Math.max(w / sky.width, shore / sourceHeight);
    const cropW = w / cover, cropH = shore / cover;
    const source = [(sky.width - cropW) * .53, sourceHeight - cropH, cropW, cropH];
    ctx.fillStyle = "#071126"; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(sky, ...source, 0, 0, w, shore + 1);
    ctx.save();
    ctx.translate(0, shore * 1.79); ctx.scale(1, -.79);
    ctx.drawImage(sky, ...source, 0, 0, w, shore + 1);
    ctx.restore();
    const water = ctx.createLinearGradient(0, shore, 0, h);
    water.addColorStop(0, "rgba(12,29,53,.59)");
    water.addColorStop(.24, "rgba(10,26,47,.80)");
    water.addColorStop(1, "rgba(3,12,25,.96)");
    ctx.fillStyle = water; ctx.fillRect(0, shore, w, h - shore);
    const haze = ctx.createLinearGradient(0, shore - .09*h, 0, shore + .045*h);
    haze.addColorStop(0, "rgba(120,156,182,0)");
    haze.addColorStop(.68, "rgba(126,161,190,.09)"); haze.addColorStop(1, "rgba(118,152,183,0)");
    ctx.fillStyle = haze; ctx.fillRect(0, shore - .09*h, w, .136*h);

    for (const s of stars) {
      const fade = saturate((.83 - s.y) / .24);
      if (!fade) continue;
      ctx.fillStyle = "rgba(217,230,246," + (s.alpha * fade).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(s.x*w, s.y*shore, s.r*unit, 0, tau); ctx.fill();
    }
    const depth = h - shore;
    for (const wave of wavelets) {
      const y = shore + depth*wave.y;
      const length = (.003 + wave.length*.061) * w * (.20 + wave.y);
      ctx.fillStyle = wave.shade > .48 ? "rgba(155,182,207,.070)" : "rgba(0,6,18,.21)";
      ctx.fillRect(wave.x*w, y, length, Math.max(.38, (.33 + wave.y*.85)*unit));
    }
  }

  function draw(ctx, w, h, moon, progress, seconds, ripples) {
    const shore = horizon(h, w);
    const unit = Math.min(w, h);
    const travel = smooth(progress / .86);
    const portrait = h > w;
    const x = w * ((portrait ? .51 : .46) + travel * (portrait ? .065 : .105));
    const y = h * (.215 + travel * (portrait ? .095 : .072));
    const r = unit * (.33 + travel * ((portrait ? .128 : .101) - .33));
    const halo = ctx.createRadialGradient(x, y, r*.75, x, y, r*2.7);
    halo.addColorStop(0, "rgba(195,215,242,.12)");
    halo.addColorStop(.23, "rgba(176,202,240,.105)");
    halo.addColorStop(.56, "rgba(132,166,224,.042)");
    halo.addColorStop(1, "rgba(118,144,200,0)");
    ctx.fillStyle = halo; ctx.fillRect(x-2.7*r, y-2.7*r, 5.4*r, 5.4*r);
    ctx.drawImage(moon, x-r, y-r, 2*r, 2*r);

    // Individual wave facets widen towards the viewer. The bright path stays under the Moon.
    const bottom = h - shore;
    ctx.save(); ctx.beginPath(); ctx.rect(0,shore,w,bottom); ctx.clip();
    for (const [level, width, reach, opacity] of [[.03,.024,.20,.14],[.24,.044,.39,.073],[.69,.081,.57,.047]]) {
      ctx.save(); ctx.translate(x,shore+bottom*level); ctx.scale(w*width,bottom*reach);
      const glow=ctx.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0,"rgba(196,216,239,"+opacity+")");
      glow.addColorStop(1,"rgba(150,185,223,0)");
      ctx.fillStyle=glow; ctx.fillRect(-1,-1,2,2); ctx.restore();
    }
    ctx.restore();
    const u = Math.max(.64, unit/720);
    for (const f of reflections) {
      const z = f.depth;
      const phase = f.phase + seconds*f.speed;
      const spread = (.009 + z*.108) * w * (1.13 - .13*travel);
      const cx = x + (f.lateral + .08*Math.sin(phase))*spread;
      const cy = shore + (.006 + z*.994)*bottom;
      const len = w*(.0012 + f.length*.011 + z*(.003 + .018*f.length));
      const alpha = (.09 + .65*f.strength) * Math.exp(-1.85*f.lateral*f.lateral)
        * (.65 + .35*Math.sin(phase)) * (1 - .5*z);
      ctx.fillStyle = "rgba(212,224,234," + alpha.toFixed(3) + ")";
      ctx.fillRect(cx-len/2, cy, len, Math.max(.45, (.5 + z*.87)*u));
    }
    const passing = (progress - .70) / .105;
    if (passing > 0 && passing < 1) {
      const sx = w*(.18 + .19*passing), sy = h*(.13 + .088*passing);
      const tail = ctx.createLinearGradient(sx-.044*w, sy-.02*h, sx, sy);
      tail.addColorStop(0,"rgba(230,235,247,0)"); tail.addColorStop(1,"rgba(225,234,248,.79)");
      ctx.save(); ctx.globalAlpha=Math.sin(Math.PI*passing);
      ctx.strokeStyle=tail; ctx.lineWidth=Math.max(.65,u);
      ctx.beginPath(); ctx.moveTo(sx-.044*w,sy-.02*h); ctx.lineTo(sx,sy); ctx.stroke(); ctx.restore();
    }
    for (const ripple of ripples) {
      const t = ripple.age / 2.45;
      for (let k=0; k<3; k++) {
        const s=t-k*.1;
        if (s<=0 || s>=1) continue;
        ctx.strokeStyle="rgba(200,225,249," + ((1-s)**1.7 * .50).toFixed(3) + ")";
        const rx=(.009+.128*s)*unit, ry=rx*(.13 + .09*ripple.y);
        ctx.lineWidth=Math.max(.65, (1.3-.45*s)*u);
        ctx.beginPath(); ctx.ellipse(ripple.x*w,ripple.y*h,rx,ry,0,0,tau); ctx.stroke();
      }
    }
  }
  app.finalLandscape = {drawBase, draw, horizon};
})();
