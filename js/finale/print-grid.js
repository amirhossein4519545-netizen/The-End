(() => {
  "use strict";
  // Coordinates use the original PNG. The print and its interactive overlay share these centres.
  const width=1200, height=1800, columns=20, rows=10;
  const right=1065, top=1176, dx=49, dy=48;
  function centre(night) {
    const index=night-1;
    return {x:right-(index%columns)*dx, y:top+Math.floor(index/columns)*dy};
  }
  function nightAt(x,y) {
    const c=Math.round((right-x)/dx), r=Math.round((y-top)/dy);
    if (c<0 || c>=columns || r<0 || r>=rows) return null;
    return r*columns+c+1;
  }
  window.MoonLetter.finalPrintGrid = {width,height,columns,rows,centre,nightAt};
})();
