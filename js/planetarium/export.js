(() => {
  "use strict";
  const app = window.MoonLetter;
  app.saveSkyImage = function (model, link) {
    const canvas = document.createElement("canvas");
    canvas.width = 1200; canvas.height = 1440;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.fillStyle = "#0b1829"; ctx.fillRect(0,0,1200,1440);
    ctx.textAlign = "center"; ctx.direction = "rtl";
    ctx.fillStyle = "#f4e3bf"; ctx.font = "58px Amiri, Georgia, serif";
    ctx.fillText(model.title,600,92);
    ctx.fillStyle = "#ced9e4"; ctx.font = "27px Vazirmatn, Tahoma, sans-serif";
    ctx.fillText(model.date + "  ·  ساعت " + model.time,600,150);
    ctx.save(); ctx.translate(70,200);
    app.drawSkyChart(ctx,1060,model.scene,model.target,model.lines); ctx.restore();
    ctx.fillStyle = "#ead6b2"; ctx.font = "29px Vazirmatn, Tahoma, sans-serif";
    ctx.fillText(model.object + "  ·  " + model.position,600,1335);
    ctx.fillStyle = "#bccbda"; ctx.font = "23px Vazirmatn, Tahoma, sans-serif";
    ctx.fillText("رصدخانه‌ی ۲۰۰ شب  ·  شب " + app.time.formatDigits(model.night) + "  ·  به وقت ایران",600,1390);
    link.download = "fereshteh-sky-" + model.city.id + "-n" + model.night + "-" + model.clockFile + ".png";
    link.href = canvas.toDataURL("image/png");
    link.hidden = false;
    link.click();
  };
})();
