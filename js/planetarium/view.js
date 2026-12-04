(() => {
  "use strict";
  const app = window.MoonLetter;
  app.createPlanetarium = function (selectNight) {
    const el = key => document.getElementById("sky-" + key);
    const canvas = el("chart");
    if (!canvas || !app.skyCoordinates || !app.drawSkyChart) return null;
    let ctx;
    try { ctx = canvas.getContext("2d"); } catch { return null; }
    if (!ctx) return null;
    const guide = app.skyGuide, coords = app.skyCoordinates;
    const {meetingTime, dayMs, formatDigits} = app.time;
    const citySelect = el("city"), nightSelect = el("night"), objectSelect = el("object");
    const hour = el("hour"), lines = el("lines"), play = el("play"), jump = el("find");
    const save = el("save"), link = el("export-link"), status = el("status");
    const dateFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      weekday:"long", day:"numeric", month:"long", year:"numeric", timeZone:"Asia/Tehran"
    });
    const number = new Intl.NumberFormat("fa-IR", {maximumFractionDigits:0});
    const objectNames = new Map(guide.objects.map(([id, name, latin]) => [String(id), {name, latin}]));
    const directions = ["شمال","شمال‌شرق","شرق","جنوب‌شرق","جنوب","جنوب‌غرب","غرب","شمال‌غرب"];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let active = false, night = 200, step = 12, city = guide.cities[0], target = "moon";
    let timer = null, scheduled = 0, hits = [], bestStep = null, cacheKey = "", model = null;
    function option(select, value, label) { select.add(new Option(label,String(value))); }
    guide.cities.forEach(place=>option(citySelect,place.id,place.name));
    for (let i=1;i<=200;i++) option(nightSelect,i,"شب " + formatDigits(i));
    guide.objects.forEach(([id,name])=>option(objectSelect,id,name));

    function clock(slot) {
      const minutes = (18*60 + slot*15) % (24*60);
      return String(Math.floor(minutes/60)).padStart(2,"0") + ":" + String(minutes%60).padStart(2,"0");
    }
    function dateText(ms) {
      const p=Object.fromEntries(dateFormat.formatToParts(ms).map(part=>[part.type,part.value]));
      return [p.weekday,p.day,p.month,p.year].join(" ");
    }
    function bestVisibleStep() {
      const key=[night,city.id,target].join("-");
      if (key===cacheKey) return bestStep;
      let highest=0;
      cacheKey=key; bestStep=null;
      for (let i=0;i<=48;i++) {
        const altitude=coords.target(coords.frame(night,i,city),target).alt;
        if (altitude>highest) { highest=altitude; bestStep=i; }
      }
      return bestStep;
    }
    function paint() {
      scheduled=0;
      if (!active || !model) return;
      const side=canvas.getBoundingClientRect().width;
      if (side<8) return;
      const pixels=Math.max(1,Math.min(1600,Math.round(side*Math.min(window.devicePixelRatio || 1,3))));
      if (canvas.width!==pixels || canvas.height!==pixels) { canvas.width=pixels; canvas.height=pixels; }
      ctx.setTransform(pixels/side,0,0,pixels/side,0,0);
      hits=app.drawSkyChart(ctx,side,model.scene,target,lines.checked);
    }
    function schedulePaint() {
      if (active && !scheduled) scheduled=window.requestAnimationFrame(paint);
    }
    if ("ResizeObserver" in window) new ResizeObserver(schedulePaint).observe(canvas);
    else window.addEventListener("resize",schedulePaint,{passive:true});
    if (document.fonts) document.fonts.ready.then(schedulePaint);
    function render() {
      if (!active) return;
      const sky=coords.scene(night,step,city);
      const p=target==="moon" ? sky.moon : sky.index.get(Number(target));
      const obj=objectNames.get(target);
      const instant=meetingTime + night*dayMs + step*15*60000;
      const date=dateText(instant);
      const time=formatDigits(clock(step));
      const bearing=directions[Math.round(p.az/45)%8];
      const above=p.alt>=0;
      const visibility=above ? "بالای افق" : "زیر افق";
      const title="آسمان " + city.name;
      model={title, city, night, target, scene:sky, lines:lines.checked, time, date,
        object:obj.name, position:visibility + "، " + bearing, clockFile:clock(step).replace(":","")};
      el("title").textContent=title;
      el("date").textContent=date + (step>=24 ? " · بامداد بعد" : "");
      el("date").dateTime=new Date(instant).toISOString();
      el("time").textContent=time;
      el("light").textContent=sky.sun.alt>=0 ? "روشنایی روز" : sky.sun.alt>=-18 ? "گرگ‌ومیش" : "شب";
      nightSelect.value=String(night); objectSelect.value=target; hour.value=String(step);
      hour.setAttribute("aria-valuetext",time + "، " + date);
      el("object-name").textContent=obj.latin;
      el("object-status").textContent=obj.name + " " + visibility + "ه";
      el("alt").textContent=number.format(Math.abs(p.alt)) + "° " + (above ? "بالا" : "پایین");
      el("bearing").textContent=bearing + " · " + number.format(p.az%360) + "°";
      canvas.setAttribute("aria-label", title + "، " + date + "، ساعت " + time + "، " + obj.name + " " + visibility);
      const next=above ? null : bestVisibleStep();
      jump.hidden=next===null;
      if (next!==null) jump.textContent="ساعت " + formatDigits(clock(next)) + " پیداش کن";
      link.hidden=true; link.removeAttribute("href");
      schedulePaint();
    }
    function stop() {
      if (timer!==null) window.clearTimeout(timer);
      timer=null;
      play.setAttribute("aria-pressed","false");
      el("play-label").textContent="پخش حرکت آسمان";
      play.firstElementChild.textContent="▷";
    }
    function advance() {
      if (!active || document.hidden) { stop(); return; }
      step=Math.min(48,step+1); render();
      if (step===48) { stop(); return; }
      timer=window.setTimeout(advance,reduced.matches ? 1100 : 650);
    }
    play.addEventListener("click",()=>{
      if (timer!==null) { stop(); return; }
      if (step===48) { step=0; render(); }
      play.setAttribute("aria-pressed","true"); el("play-label").textContent="مکث";
      play.firstElementChild.textContent="Ⅱ";
      timer=window.setTimeout(advance,reduced.matches ? 1100 : 650);
    });
    hour.addEventListener("input",()=>{ stop(); step=Number(hour.value); render(); });
    citySelect.addEventListener("change",()=>{ stop(); city=guide.cities.find(p=>p.id===citySelect.value); render(); });
    nightSelect.addEventListener("change",()=>{ stop(); night=Number(nightSelect.value); selectNight(night); render(); });
    objectSelect.addEventListener("change",()=>{ stop(); target=objectSelect.value; render(); status.textContent=el("object-status").textContent; });
    lines.addEventListener("change",render);
    jump.addEventListener("click",()=>{
      const next=bestVisibleStep();
      if (next===null) return;
      stop(); step=next; render(); hour.focus({preventScroll:true});
      status.textContent=el("object-status").textContent + "، ساعت " + model.time;
    });
    function hitAt(event) {
      const rect=canvas.getBoundingClientRect();
      const x=event.clientX-rect.left, y=event.clientY-rect.top;
      let best=Math.min(22,Math.max(13,rect.width*.042)), id=null;
      for (const h of hits) {
        const distance=Math.hypot(x-h.x,y-h.y);
        if (distance<best) { best=distance; id=h.id; }
      }
      return id;
    }
    canvas.addEventListener("click",event=>{
      if (scheduled) { window.cancelAnimationFrame(scheduled); paint(); }
      const id=hitAt(event);
      if (!id) return;
      stop(); target=id; render(); status.textContent=el("object-status").textContent;
    });
    canvas.addEventListener("pointermove",e=>{ if (e.pointerType==="mouse") canvas.style.cursor=hitAt(e) ? "pointer" : ""; });
    save.addEventListener("click",()=>{
      stop();
      try { app.saveSkyImage(model,link); status.textContent="عکس نقشه آماده‌ست."; }
      catch { status.textContent="مرورگر نتونست عکس رو بسازه."; }
    });
    return {
      enter(selected) { active=true; night=selected; render(); },
      leave() { active=false; stop(); window.cancelAnimationFrame(scheduled); scheduled=0; }
    };
  };
})();
