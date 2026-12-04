(() => {
  "use strict";
  const app = window.MoonLetter;
  const tau = 2 * Math.PI;
  const names = new Map(app.skyGuide.objects.map(([id, name]) => [String(id), name]));
  const orderedStars = app.skyGuide.objects.filter(([id]) => id !== "moon");

  function starTint(color) {
    if (color == null) return "#e8edf5";
    if (color < .1) return "#c7ddff";
    if (color < .5) return "#e4eaff";
    if (color < 1) return "#f5ead7";
    return color < 1.5 ? "#efd2b2" : "#efb890";
  }
  function dot(ctx, x, y, r, color) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, tau);
    ctx.fillStyle = color; ctx.fill();
  }
  function moonGlyph(ctx, x, y, r, lit, limb) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(limb);
    dot(ctx, 0, 0, r, "#2a3848");
    ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI/2, Math.PI/2);
    for (let i=0; i<=28; i++) {
      const a = Math.PI/2 - Math.PI*i/28;
      ctx.lineTo((1-2*lit)*r*Math.cos(a), r*Math.sin(a));
    }
    ctx.closePath(); ctx.fillStyle = "#f4e3bf"; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, r, 0, tau);
    ctx.lineWidth = r*.1; ctx.strokeStyle = "#dbc9a6"; ctx.stroke(); ctx.restore();
  }

  function draw(ctx, side, sky, target, showLines) {
    const c = side / 2, radius = side * .399;
    const s = Math.max(.8, side / 460);
    const X = p => c + p.x * radius, Y = p => c + p.y * radius;
    const day = Math.max(0, Math.min(1, (sky.sun.alt + 18) / 22));
    const hits = [];
    ctx.save();
    const outer = ctx.createLinearGradient(0,0,side,side);
    outer.addColorStop(0,"#102236"); outer.addColorStop(.54,"#0a1626"); outer.addColorStop(1,"#122235");
    ctx.fillStyle = outer; ctx.fillRect(0,0,side,side);
    ctx.save();
    ctx.beginPath(); ctx.arc(c,c,radius,0,tau); ctx.clip();
    const skyColor = ctx.createRadialGradient(c,c,radius*.14,c,c,radius);
    skyColor.addColorStop(0,day>.4 ? "#1b3754" : "#081329");
    skyColor.addColorStop(1,day>.4 ? "#31536b" : "#1a2e45");
    ctx.fillStyle=skyColor; ctx.fillRect(0,0,side,side);

    function segment(a,b) {
      if (a && b && (a.alt>=0 || b.alt>=0)) { ctx.moveTo(X(a),Y(a)); ctx.lineTo(X(b),Y(b)); }
    }
    ctx.lineCap="round";
    for (const [width,alpha] of [[.22,.04],[.14,.045],[.073,.04]]) {
      ctx.beginPath();
      sky.band.forEach((v,i,seq)=>segment(v,seq[(i+1)%seq.length]));
      ctx.strokeStyle = "rgba(161,187,220," + alpha*(1-.5*day) + ")";
      ctx.lineWidth=radius*width; ctx.stroke();
    }
    ctx.lineWidth=.72*s; ctx.strokeStyle="#a5bdd034"; ctx.setLineDash([2*s,4*s]);
    for (const ring of [1/3,2/3]) { ctx.beginPath(); ctx.arc(c,c,radius*ring,0,tau); ctx.stroke(); }
    ctx.setLineDash([]); ctx.strokeStyle="#a5bdd020";
    ctx.beginPath(); ctx.moveTo(c,c-radius); ctx.lineTo(c,c+radius); ctx.moveTo(c-radius,c); ctx.lineTo(c+radius,c); ctx.stroke();
    if (showLines) {
      ctx.beginPath();
      for (const pattern of app.skyGuide.patterns) for (const path of pattern.lines) {
        for (let i=1;i<path.length;i++) segment(sky.index.get(path[i-1]),sky.index.get(path[i]));
      }
      ctx.strokeStyle="#a5c9e78f"; ctx.lineWidth=.87*s; ctx.stroke();
    }
    for (const p of sky.points) {
      if (p.alt<0) continue;
      const bright = Math.max(0, (4.7 - p.mag) / 5.2);
      const r = (.52 + 1.94 * bright * bright) * s;
      if (p.mag < 1.4) {
        ctx.globalAlpha=.13; dot(ctx,X(p),Y(p),r*2.35,starTint(p.color));
      }
      ctx.globalAlpha=Math.min(1,.51+bright*.78) * (1-day*.28);
      dot(ctx,X(p),Y(p),r,starTint(p.color));
    }
    ctx.globalAlpha=1;
    for (const [id] of orderedStars) {
      const p=sky.index.get(id);
      if (p.alt>=0) hits.push({id:String(id),x:X(p),y:Y(p)});
    }
    if (sky.moon.alt>=0) {
      const x=X(sky.moon), y=Y(sky.moon);
      moonGlyph(ctx,x,y,4.7*s,sky.lit,sky.limb);
      hits.unshift({id:"moon",x,y});
    }
    const chosen=target==="moon" ? sky.moon : sky.index.get(Number(target));
    if (chosen && chosen.alt>=0) {
      ctx.lineWidth=1.15*s; ctx.strokeStyle="#ffdda0"; ctx.setLineDash([4*s,2.4*s]);
      ctx.beginPath(); ctx.arc(X(chosen),Y(chosen),8.8*s,0,tau); ctx.stroke(); ctx.setLineDash([]);
    }
    const occupied=[];
    function label(text,p,primary) {
      if (!p || p.alt<1) return;
      const fontSize=(primary?12.4:10.7)*s;
      ctx.font=fontSize+"px Vazirmatn, Tahoma, sans-serif"; ctx.direction="rtl"; ctx.textAlign="center"; ctx.textBaseline="middle";
      const w=ctx.measureText(text).width+8*s, h=fontSize+5*s;
      for (const [dx,dy] of [[0,-1],[0,1],[1,0],[-1,0]]) {
        const x=X(p)+dx*(w/2+9*s),y=Y(p)+dy*(h/2+8*s);
        const box={left:x-w/2,right:x+w/2,top:y-h/2,bottom:y+h/2};
        const cornerR=Math.hypot(Math.abs(x-c)+w/2,Math.abs(y-c)+h/2);
        if (cornerR>radius-2*s || occupied.some(b=>box.left<b.right && box.right>b.left && box.top<b.bottom && box.bottom>b.top)) continue;
        if (primary) { ctx.fillStyle="#172335e8"; ctx.fillRect(box.left,box.top,w,h); }
        ctx.fillStyle=primary?"#ffe5ac":"#c7d7e5";
        ctx.fillText(text,x,y+.55*s); occupied.push(box); return;
      }
    }
    label(names.get(target),chosen,true);
    if (showLines) for (const group of app.skyGuide.patterns) label(group.name,sky.index.get(group.anchor),false);
    ctx.restore();

    ctx.lineWidth=s; ctx.strokeStyle="#b9c9d88a"; ctx.beginPath(); ctx.arc(c,c,radius,0,tau); ctx.stroke();
    for (let degrees=0; degrees<360; degrees+=5) {
      const a=(degrees-90)*Math.PI/180, major=degrees%30===0;
      const start=radius+2*s, end=start+(major?5:2)*s;
      ctx.beginPath(); ctx.moveTo(c+start*Math.cos(a),c+start*Math.sin(a)); ctx.lineTo(c+end*Math.cos(a),c+end*Math.sin(a));
      ctx.strokeStyle=major?"#d4bd94":"#8ca1b46e"; ctx.lineWidth=(major?1.1:.7)*s; ctx.stroke();
    }
    ctx.font=12.4*s+"px Vazirmatn, Tahoma, sans-serif"; ctx.direction="rtl"; ctx.textBaseline="middle";
    ctx.textAlign="center"; ctx.fillStyle="#efdab0";
    ctx.fillText("شمال",c,c-radius-19*s); ctx.fillText("جنوب",c,c+radius+19*s);
    ctx.textAlign="right"; ctx.fillText("شرق",c-radius-8*s,c);
    ctx.textAlign="left"; ctx.fillText("غرب",c+radius+8*s,c);
    ctx.restore();
    return hits;
  }
  app.drawSkyChart=draw;
})();
