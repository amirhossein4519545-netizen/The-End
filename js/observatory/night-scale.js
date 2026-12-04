(() => {
  "use strict";

  const svgNS = "http://www.w3.org/2000/svg";
  function element(tag, attributes) {
    const node = document.createElementNS(svgNS, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
  }

  function createNightScale(svg, nights) {
    const width = 400;
    const xAt = index => index / (nights.length - 1) * width;
    const yAt = index => 43 - 0.36 * nights[index][1];
    const curve = nights.map((_, i) => (i ? "L" : "M") + xAt(i).toFixed(2) + " " + yAt(i).toFixed(2)).join(" ");
    const defs = element("defs", {});
    const wash = element("linearGradient", {id: "obs-chart-wash", x1: "0%", y1: "0%", x2: "0%", y2: "100%"});
    wash.append(element("stop", {offset: "0%", "stop-color": "#c8d8f1", "stop-opacity": ".26"}));
    wash.append(element("stop", {offset: "100%", "stop-color": "#819dc6", "stop-opacity": ".015"}));
    defs.append(wash);
    const grid = element("path", {d: "M0 25H400 M0 43H400", fill: "none", stroke: "#7e91ac", "stroke-opacity": ".3", "stroke-dasharray": "1 5"});
    const fill = element("path", {d: curve + "L400 49H0Z", fill: "url(#obs-chart-wash)"});
    const line = element("path", {d: curve, fill: "none", stroke: "#adbfd8", "stroke-width": "1.35", "vector-effect": "non-scaling-stroke"});
    const marker = element("line", {y1: "1", y2: "49", stroke: "#dfc99e", "stroke-width": "1", "stroke-dasharray": "2 2", "vector-effect": "non-scaling-stroke"});
    const point = element("circle", {r: "2.8", fill: "#ffedc8", stroke: "#252b36", "stroke-width": "1"});
    svg.replaceChildren(defs, grid, fill, line, marker, point);

    return function select(night) {
      const x = xAt(night - 1);
      marker.setAttribute("x1", x);
      marker.setAttribute("x2", x);
      point.setAttribute("cx", x);
      point.setAttribute("cy", yAt(night - 1));
    };
  }

  window.MoonLetter = window.MoonLetter || {};
  window.MoonLetter.createNightScale = createNightScale;
})();
