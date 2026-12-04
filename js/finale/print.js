(() => {
  "use strict";
  const app=window.MoonLetter;
  app.createFinalPrint = function () {
    const grid=app.finalPrintGrid;
    const artwork=document.getElementById("print-art");
    const ring=document.getElementById("print-ring");
    const range=document.getElementById("print-night");
    const caption=document.getElementById("print-reading");
    const tip=document.getElementById("print-tooltip");
    const save=document.getElementById("print-download");
    const image=document.getElementById("print-image");
    const embedded=image.getAttribute("src").startsWith("data:image/png;base64,");
    let downloadUrl=null;
    let hideTimer=null;
    const numbers=app.time.formatDigits;
    const calendar=new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      calendar:"persian",timeZone:"Asia/Tehran",day:"numeric",month:"long",year:"numeric"
    });
    if (embedded) save.href=image.src;
    function prepareDownload() {
      if (!embedded || downloadUrl || typeof URL.createObjectURL!=="function") return;
      try {
        const content=atob(image.src.slice(image.src.indexOf(",")+1));
        const bytes=new Uint8Array(content.length);
        for (let i=0;i<bytes.length;i++) bytes[i]=content.charCodeAt(i);
        downloadUrl=URL.createObjectURL(new Blob([bytes],{type:"image/png"}));
        save.href=downloadUrl;
      } catch {
        save.href=image.src;
      }
    }
    window.addEventListener("pagehide",()=>{
      if (!downloadUrl) return;
      URL.revokeObjectURL(downloadUrl); downloadUrl=null; save.href=image.src;
    });
    window.addEventListener("pageshow",()=>{
      if (!document.getElementById("print-panel").hidden) prepareDownload();
    });
    function hideTip() {
      window.clearTimeout(hideTimer);
      tip.hidden=true;
    }
    function select(night,showTip=false) {
      hideTip();
      const p=grid.centre(night);
      ring.style.left=(100*p.x/grid.width)+"%";
      ring.style.top=(100*p.y/grid.height)+"%";
      range.value=night;
      const when=app.time.meetingTime+night*app.time.dayMs;
      const date=calendar.format(when);
      const light=numbers(Math.round(app.lunarNights[night-1][1]))+"٪";
      const title="شب "+numbers(night);
      document.getElementById("print-current").textContent=title;
      caption.textContent=date+"، روشنایی ماه "+light;
      range.setAttribute("aria-valuetext",title+"، "+caption.textContent);
      if (showTip) {
        tip.textContent=title+" · "+date;
        tip.style.left=(100*p.x/grid.width)+"%";
        tip.style.top=(100*p.y/grid.height)+"%";
        tip.hidden=false;
        const half=tip.offsetWidth/2+5, full=artwork.clientWidth;
        tip.style.left=Math.max(half,Math.min(full-half,full*p.x/grid.width))+"px";
        hideTimer=window.setTimeout(hideTip,3500);
      }
    }
    artwork.addEventListener("click", event=>{
      const rect=artwork.getBoundingClientRect();
      const night=grid.nightAt((event.clientX-rect.left)*grid.width/rect.width,(event.clientY-rect.top)*grid.height/rect.height);
      if (night!==null) select(night,true);
      else hideTip();
    });
    range.addEventListener("input",()=>select(Number(range.value)));
    window.addEventListener("resize",hideTip,{passive:true});
    select(200);
    return {hideTip,prepareDownload};
  };
})();
