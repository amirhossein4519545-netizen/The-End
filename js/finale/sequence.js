(() => {
  "use strict";
  const app = window.MoonLetter;
  const duration = 12500;
  const frameInterval = 1000 / 28;
  app.createFinalSequence = function (canvas, sky, moon, motion, update) {
    const landscape = app.finalLandscape;
    const background = document.createElement("canvas");
    let ink, backgroundInk;
    try { ink=canvas.getContext("2d"); backgroundInk=background.getContext("2d"); } catch { /* Still artwork is in CSS. */ }
    let usable = Boolean(ink && backgroundInk);
    let active=false, running=false, elapsed=0, previous=null, frame=0, repaint=true;
    let size=null, ripples=[];
    const supported = () => usable && !motion.matches;
    const imagesReady = () => sky.complete && moon.complete && sky.naturalWidth && moon.naturalWidth;
    function inform() {
      update({progress:elapsed/duration, playing:running, finished:elapsed>=duration, moving:supported()});
    }
    function request() {
      if (active && !document.hidden && !frame && usable && imagesReady()) frame=requestAnimationFrame(tick);
    }
    function stopFrame() {
      cancelAnimationFrame(frame); frame=0; previous=null;
    }
    function paint() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(window.devicePixelRatio || 1, 1.65, 1820/w, 1820/h);
      const pw=Math.max(1,Math.round(w*scale)), ph=Math.max(1,Math.round(h*scale));
      if (!size || size.w!==w || size.h!==h || size.pw!==pw || size.ph!==ph) {
        size={w,h,pw,ph};
        background.width=canvas.width=pw; background.height=canvas.height=ph;
        backgroundInk.setTransform(pw/w,0,0,ph/h,0,0);
        landscape.drawBase(backgroundInk,w,h,sky);
      }
      ink.setTransform(1,0,0,1,0,0); ink.drawImage(background,0,0);
      ink.setTransform(pw/w,0,0,ph/h,0,0);
      landscape.draw(ink,w,h,moon,elapsed/duration,elapsed/1000,ripples);
      canvas.style.opacity="1";
    }
    function still() {
      elapsed=duration; running=false; ripples=[]; repaint=true;
      stopFrame(); inform(); request();
    }
    function failed() {
      usable=false; canvas.style.opacity="0"; still();
    }
    function tick(now) {
      frame=0;
      if (!active || document.hidden) { previous=null; return; }
      const delta=previous===null ? 0 : now-previous;
      if (previous!==null && delta<frameInterval && !repaint) { request(); return; }
      previous=now;
      if (running) {
        elapsed=Math.min(duration,elapsed+delta);
        if (elapsed===duration) running=false;
        inform();
      }
      for (const ring of ripples) ring.age+=delta/1000;
      ripples=ripples.filter(ring=>ring.age<2.45);
      try { paint(); } catch { failed(); return; }
      repaint=false;
      if (running || ripples.length) request();
      else previous=null;
    }
    function refresh() { repaint=true; request(); }
    function shown(value) {
      active=value;
      stopFrame();
      if (active) refresh();
    }
    function start() {
      stopFrame(); ripples=[];
      if (!supported()) { still(); return; }
      elapsed=0; running=true; repaint=true; inform(); request();
    }
    function toggle() {
      if (!supported()) return;
      if (elapsed>=duration) { start(); return; }
      running=!running;
      previous=null;
      if (!running && !ripples.length) stopFrame();
      inform(); refresh();
    }
    function touch(x,y) {
      if (!active || !supported() || !size || y<landscape.horizon(size.h,size.w)/size.h) return;
      if (ripples.length===3) ripples.shift();
      ripples.push({x,y,age:0}); refresh();
    }
    for (const asset of [sky,moon]) {
      asset.addEventListener("load",refresh);
      asset.addEventListener("error",failed);
      if (asset.complete && !asset.naturalWidth) usable=false;
    }
    if ("ResizeObserver" in window) new ResizeObserver(refresh).observe(canvas);
    else window.addEventListener("resize",refresh,{passive:true});
    document.addEventListener("visibilitychange",()=>{ stopFrame(); if (!document.hidden) refresh(); });
    window.addEventListener("pagehide",stopFrame);
    window.addEventListener("pageshow",refresh);
    const adapt = () => { if (!supported()) still(); else { inform(); refresh(); } };
    if (motion.addEventListener) motion.addEventListener("change",adapt);
    else motion.addListener(adapt);
    return {start, toggle, still, shown, touch};
  };
})();
