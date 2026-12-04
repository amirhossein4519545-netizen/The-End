(() => {
  "use strict";
  const app = window.MoonLetter;
  const byId = id => document.getElementById(id);
  const dialog=byId("finale"), entry=byId("final-open"), stage=byId("final-stage"), card=byId("print-panel");
  const play=byId("final-play"), skip=byId("final-skip"), water=byId("final-water");
  const quiet=byId("final-quiet"), tools=byId("final-tools"), seePrint=byId("final-card-open");
  const progress=byId("final-progress"), quote=byId("final-quote"), title=byId("final-title");
  const page=document.querySelector(".page");
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  let opened=false, native=false, priorInert=false, manager;
  function focus(element) { element.focus({preventScroll:true}); }
  function update(state) {
    const p=state.progress;
    progress.value=p;
    progress.hidden=state.finished;
    play.hidden=!state.moving;
    skip.hidden=state.finished;
    water.hidden=!state.moving;
    const label=state.finished ? "تماشای دوباره" : state.playing ? "مکث" : "ادامه‌ی تماشا";
    if (play.textContent!==label) play.textContent=label;
    const opacity=Math.min(1,Math.max(0,(p-.16)/.14),Math.max(0,(.72-p)/.17));
    quote.style.opacity=opacity.toFixed(3);
    // Keep keyboard focus usable when the control just used disappears.
    if (opened && !stage.hidden && (document.activeElement===skip && skip.hidden ||
        document.activeElement===play && play.hidden || document.activeElement===water && water.hidden)) focus(seePrint);
  }
  manager=app.createFinalSequence(byId("final-canvas"),byId("final-sky-source"),
    document.querySelector(".moon-image"),motion,update);
  const print=app.createFinalPrint();

  function setQuiet(on) {
    dialog.classList.toggle("is-quiet",on);
    tools.hidden=!on;
    focus(on ? tools : quiet);
  }
  function showCard() {
    print.prepareDownload();
    manager.shown(false);
    card.hidden=false; stage.hidden=true; card.scrollTop=0;
    dialog.setAttribute("aria-labelledby","print-title");
    focus(byId("print-title"));
  }
  function leaveCard() {
    print.hideTip();
    stage.hidden=false; card.hidden=true;
    dialog.setAttribute("aria-labelledby","final-title");
    manager.shown(true); focus(seePrint);
  }
  function afterClose() {
    if (!opened || dialog.hasAttribute("open")) return;
    opened=false; manager.shown(false); print.hideTip();
    document.documentElement.classList.remove("final-lock");
    if (!native) page.inert=priorInert;
    focus(entry);
  }
  function dismiss() {
    if (native) dialog.close();
    else dialog.removeAttribute("open");
    afterClose();
  }
  function back() {
    if (!card.hidden) leaveCard();
    else if (!tools.hidden) setQuiet(false);
    else dismiss();
  }
  function open() {
    if (opened) return;
    dialog.classList.remove("is-quiet"); tools.hidden=true;
    card.hidden=true; stage.hidden=false;
    dialog.setAttribute("aria-labelledby","final-title");
    native=typeof dialog.showModal==="function";
    if (native) {
      try { dialog.showModal(); } catch { native=false; }
    }
    if (!native) {
      priorInert=Boolean(page.inert); page.inert=true;
      dialog.setAttribute("role","dialog");dialog.setAttribute("open","");
    }
    opened=true; document.documentElement.classList.add("final-lock");
    manager.shown(true); manager.start(); focus(title);
  }
  entry.addEventListener("click",open);
  byId("final-close").addEventListener("click",dismiss);
  seePrint.addEventListener("click",showCard);
  byId("print-back").addEventListener("click",leaveCard);
  play.addEventListener("click",()=>manager.toggle());
  skip.addEventListener("click",()=>manager.still());
  quiet.addEventListener("click",()=>setQuiet(true));
  tools.addEventListener("click",()=>setQuiet(false));
  water.addEventListener("click",event=>{
    const rect=stage.getBoundingClientRect();
    const x=event.detail ? (event.clientX-rect.left)/rect.width : .58;
    const y=event.detail ? (event.clientY-rect.top)/rect.height : .76;
    manager.touch(x,y);
  });
  dialog.addEventListener("cancel",event=>{event.preventDefault();back();});
  dialog.addEventListener("close",afterClose);
  dialog.addEventListener("keydown",event=>{
    if (event.key==="Escape") { event.preventDefault(); event.stopPropagation(); back(); return; }
    if (native || event.key!=="Tab") return;
    const controls=[...dialog.querySelectorAll("button:not(:disabled),a[href],input")]
      .filter(el=>el.getClientRects().length);
    const first=controls[0],last=controls[controls.length-1];
    if (event.shiftKey && (document.activeElement===first || document.activeElement.tabIndex<0)) {
      event.preventDefault(); focus(last);
    } else if (!event.shiftKey && document.activeElement===last) {
      event.preventDefault(); focus(first);
    }
  });
  entry.hidden=false;
})();
