// app.js — renders the /factory skill map from data.js (dark "mission control" theme).
// Draw order: canvas → bands/containers → edges (+flow particles) → label pills →
// nodes, so cards occlude the edges routed behind them. Hover lights up a node's
// neighborhood; click opens the right-hand detail panel.

const byId = Object.fromEntries(NODES.map(n => [n.id, n]));

const T = {
  canvasTop: "#101a2e", canvasBot: "#0a1220",
  card: "#111d33", cardHi: "#16233c",
  title: "#eaf0fc", sub: "#9db0cc", faint: "#8094b0",
  pillBg: "#0d1626", pillText: "#c6d3ea",
};

// layer color for a node (drives accents, hover glow, panel accent)
function layerColor(n) {
  switch (n.kind) {
    case "phase": case "loopchip": case "entry": return C.pipeline;
    case "gate": return C.gate;
    case "judge": return C.judge;
    case "humanchip": return C.human;
    case "cyl": case "surfacechip": return C.learn;
    case "badge": return C.skill;
    case "humanband": return n.color ? C[n.color] : C.human;
    default: return C[n.color] || C.neutral;
  }
}

// ---- adjacency (node id -> connected node ids + edge indexes) ----
const ADJ = {};
function link(a, b, ei) {
  (ADJ[a] = ADJ[a] || { nodes: new Set(), edges: new Set() }).nodes.add(b);
  ADJ[a].edges.add(ei);
}
EDGES.forEach((e, i) => { link(e.from, e.to, i); link(e.to, e.from, i); });
const ARTI_BASE = EDGES.length;
ARTIFACTS.forEach((a, i) => { link(a.from, a.to, ARTI_BASE + i); link(a.to, a.from, ARTI_BASE + i); });
[["stageLoop", ["sRetrieve","sGenerate","sVerify","sRecord"]],
 ["ladder", ["g1","g2","g3","g4","g5","g6","g7","g8"]],
 ["judges", ["j1","j2","j3","j4"]],
 ["surfaces", ["sfRules","sfTunables","sfRubrics","sfOther"]],
].forEach(([parent, kids]) => kids.forEach(k => {
  (ADJ[parent] = ADJ[parent] || { nodes: new Set(), edges: new Set() }).nodes.add(k);
  (ADJ[k] = ADJ[k] || { nodes: new Set(), edges: new Set() }).nodes.add(parent);
}));

// ---- svg scaffold ----
const svg = d3.select("#map").append("svg")
  .attr("viewBox", `0 0 ${W} ${H}`)
  .attr("preserveAspectRatio", "xMidYMin meet");

// ---- defs: gradients, patterns, filters ----
const defs = svg.append("defs");

const bg = defs.append("linearGradient").attr("id", "bgGrad")
  .attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 1);
bg.append("stop").attr("offset", "0%").attr("stop-color", T.canvasTop);
bg.append("stop").attr("offset", "100%").attr("stop-color", T.canvasBot);

const dots = defs.append("pattern").attr("id", "dots")
  .attr("width", 24).attr("height", 24).attr("patternUnits", "userSpaceOnUse");
dots.append("circle").attr("cx", 1.2).attr("cy", 1.2).attr("r", 1)
  .attr("fill", "#9db8e8").attr("opacity", 0.07);

const cardG = defs.append("linearGradient").attr("id", "cardGrad")
  .attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 1);
cardG.append("stop").attr("offset", "0%").attr("stop-color", T.cardHi);
cardG.append("stop").attr("offset", "100%").attr("stop-color", T.card);

const entryG = defs.append("linearGradient").attr("id", "entryGrad")
  .attr("x1", 0).attr("y1", 0).attr("x2", 1).attr("y2", 1);
entryG.append("stop").attr("offset", "0%").attr("stop-color", "#2563eb");
entryG.append("stop").attr("offset", "100%").attr("stop-color", "#7c3aed");

const cylG = defs.append("linearGradient").attr("id", "cylGrad")
  .attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 1);
cylG.append("stop").attr("offset", "0%").attr("stop-color", "#123330");
cylG.append("stop").attr("offset", "100%").attr("stop-color", "#0c1f26");

// per-layer accent gradients (top bars, badges)
const ACCENTS = {
  pipeline: ["#3b82f6", "#22d3ee"], gate: ["#059669", "#34d399"],
  judge: ["#7c3aed", "#c084fc"], human: ["#d97706", "#fbbf24"],
  learn: ["#0d9488", "#2dd4bf"], skill: ["#db2777", "#f472b6"],
  neutral: ["#475569", "#94a3b8"],
};
Object.entries(ACCENTS).forEach(([k, [a, b]]) => {
  const g = defs.append("linearGradient").attr("id", `acc-${k}`)
    .attr("x1", 0).attr("y1", 0).attr("x2", 1).attr("y2", 0);
  g.append("stop").attr("offset", "0%").attr("stop-color", a);
  g.append("stop").attr("offset", "100%").attr("stop-color", b);
});

// ambient glow blobs as radial gradients (a blur filter here is far too costly to rasterize)
function ambient(id, color, alpha) {
  const g = defs.append("radialGradient").attr("id", id);
  g.append("stop").attr("offset", "0%").attr("stop-color", color).attr("stop-opacity", alpha);
  g.append("stop").attr("offset", "55%").attr("stop-color", color).attr("stop-opacity", alpha * 0.45);
  g.append("stop").attr("offset", "100%").attr("stop-color", color).attr("stop-opacity", 0);
}
ambient("amb-blue", "#2f6bdb", 0.16);
ambient("amb-teal", "#14b8a6", 0.12);
ambient("amb-violet", "#7c3aed", 0.10);

// ---- canvas ----
const canvas = svg.append("g");
canvas.append("rect").attr("width", W).attr("height", H).attr("rx", 16).attr("fill", "url(#bgGrad)");
canvas.append("circle").attr("cx", 290).attr("cy", 60).attr("r", 480).attr("fill", "url(#amb-blue)");
canvas.append("circle").attr("cx", 980).attr("cy", 700).attr("r", 460).attr("fill", "url(#amb-teal)");
canvas.append("circle").attr("cx", 1520).attr("cy", 240).attr("r", 380).attr("fill", "url(#amb-violet)");
canvas.append("rect").attr("width", W).attr("height", H).attr("rx", 16).attr("fill", "url(#dots)");
canvas.append("text").attr("x", 26).attr("y", H - 18)
  .style("font-family", "'JetBrains Mono', monospace").style("font-size", "9px")
  .style("letter-spacing", "0.6px").style("fill", "#54647e")
  .text("current state of ~/.claude/skills/factory · 1,146 lines · 9 files · 2026-06");

const root = svg.append("g");
const zoom = d3.zoom().scaleExtent([0.45, 3.5])
  .on("zoom", ev => root.attr("transform", ev.transform));
svg.call(zoom).on("dblclick.zoom", null);
d3.select("#reset").on("click", () =>
  svg.transition().duration(350).call(zoom.transform, d3.zoomIdentity));

// arrow markers, one per edge type
const EDGE_STYLE = {
  flow:     { color: "#94a3b8", dash: null },
  flowd:    { color: C.pipeline, dash: "4 3" },
  gateflow: { color: C.gate,   dash: null },
  gated:    { color: C.gate,   dash: "4 3" },
  human:    { color: C.human,  dash: "3 3" },
  delegate: { color: C.skill,  dash: "4 3" },
  learn:    { color: C.learn,  dash: null },
  arti:     { color: "#94a3b8", dash: null },
};
Object.entries(EDGE_STYLE).forEach(([k, s]) => {
  defs.append("marker").attr("id", `arr-${k}`)
    .attr("viewBox", "0 0 10 10").attr("refX", 8.5).attr("refY", 5)
    .attr("markerWidth", 6.5).attr("markerHeight", 6.5).attr("orient", "auto-start-reverse")
    .append("path").attr("d", "M0,0L10,5L0,10z").attr("fill", s.color);
});

const layers = {
  bands:  root.append("g"),
  edges:  root.append("g"),
  labels: root.append("g"),
  nodes:  root.append("g"),
};

// ---- small helpers ----
function rr(g, x, y, w, h, r) {
  return g.append("rect").attr("x", x).attr("y", y).attr("width", w)
    .attr("height", h).attr("rx", r).attr("ry", r);
}
function lines(g, arr, x, y, lh, cls, anchor) {
  const t = g.append("text").attr("class", cls)
    .attr("text-anchor", anchor || "start");
  arr.forEach((s, i) => t.append("tspan").attr("x", x).attr("y", y + i * lh).text(s));
  return t;
}
const path = d3.line().curve(d3.curveBasis);
const MONO = "'JetBrains Mono', monospace";

function pill(g, cx, cy, textLines, borderColor, opts = {}) {
  const grp = g.append("g");
  const fs = opts.fs || 9.5, lh = fs + 2.5;
  const t = grp.append("text").attr("text-anchor", "middle")
    .style("font-size", fs + "px").style("font-weight", 600).style("fill", T.pillText);
  textLines.forEach((s, i) => t.append("tspan").attr("x", cx)
    .attr("y", cy - ((textLines.length - 1) * lh) / 2 + i * lh + fs * 0.36).text(s));
  const bb = t.node().getBBox();
  grp.insert("rect", "text")
    .attr("x", bb.x - 7).attr("y", bb.y - 3.5)
    .attr("width", bb.width + 14).attr("height", bb.height + 7)
    .attr("rx", (bb.height + 7) / 2)
    .attr("fill", T.pillBg).attr("fill-opacity", 0.96)
    .attr("stroke", borderColor).attr("stroke-opacity", 0.75).attr("stroke-width", 1);
  return grp;
}

// ---- bands + containers ----
const containers = NODES.filter(n => n.kind === "humanband" || n.kind === "container");
const containerSel = layers.bands.selectAll("g.container").data(containers).join("g")
  .attr("class", "node container").attr("data-id", n => n.id);
containerSel.each(function (n) {
  const g = d3.select(this);
  const col = layerColor(n);
  rr(g, n.x, n.y, n.w, n.h, 12)
    .attr("fill", col).attr("fill-opacity", 0.055)
    .attr("stroke", col).attr("stroke-opacity", 0.38).attr("stroke-width", 1.2);
  if (n.kind === "humanband") {
    lines(g, n.title.split("\n"), n.x + 14,
      n.y + (n.h - (n.title.split("\n").length - 1) * 11.5) / 2 + 3.2, 11.5, "", "start")
      .style("font-size", "9px").style("font-weight", 800)
      .style("letter-spacing", "2px").style("fill", col).style("opacity", 0.95);
  } else {
    const title = (n.inv ? n.inv + " " : "") + n.title;
    g.append("text").attr("x", n.x + 13).attr("y", n.y + 18.5)
      .style("font-size", "11px").style("font-weight", 700).style("fill", col).text(title);
    if (n.note) {
      const words = n.note.split(" "), maxc = Math.floor((n.w - 26) / 4.55), out = [[]];
      words.forEach(w => {
        const cur = out[out.length - 1];
        if ((cur.join(" ").length + w.length + 1) > maxc) out.push([w]); else cur.push(w);
      });
      lines(g, out.map(a => a.join(" ")), n.x + 13,
        n.y + n.h - 11 - (out.length - 1) * 11, 11, "")
        .style("font-size", "8.6px").style("fill", T.faint);
    }
  }
});

// ---- edges (each path gets an id so flow particles can ride it) ----
const edgeSel = layers.edges.selectAll("g.edge").data(EDGES).join("g")
  .attr("class", "edge").attr("data-i", (e, i) => i);
edgeSel.each(function (e, i) {
  const s = EDGE_STYLE[e.type];
  const p = d3.select(this).append("path")
    .attr("id", `epath-${i}`)
    .attr("d", e.pts.length === 2 ? `M${e.pts[0]}L${e.pts[1]}` : path(e.pts))
    .attr("fill", "none").attr("stroke", s.color)
    .attr("stroke-opacity", 0.8)
    .attr("stroke-width", e.type === "learn" ? 1.9 : 1.5)
    .attr("marker-end", `url(#arr-${e.type})`);
  if (s.dash) p.attr("stroke-dasharray", s.dash);
  if (e.both) p.attr("marker-start", `url(#arr-${e.type})`);
});

// artifact dip edges between consecutive phases (invariant ②)
const artiSel = layers.edges.selectAll("g.arti").data(ARTIFACTS).join("g")
  .attr("class", "edge arti").attr("data-i", (a, i) => ARTI_BASE + i);
artiSel.each(function (a, i) {
  const f = byId[a.from], t = byId[a.to];
  const cx = (f.x + f.w + t.x) / 2;
  d3.select(this).append("path")
    .attr("id", `epath-a${i}`)
    .attr("d", path([[f.x + f.w - 26, f.y + f.h], [cx, f.y + f.h + 26], [t.x + 26, t.y + t.h + 2]]))
    .attr("fill", "none").attr("stroke", "#94a3b8").attr("stroke-opacity", 0.8)
    .attr("stroke-width", 1.5).attr("marker-end", "url(#arr-arti)");
});

// ---- flow particles (SMIL animateMotion riding the edge paths) ----
const SVGNS = "http://www.w3.org/2000/svg";
function addParticles(group, pathId, color, count, speed) {
  const pEl = document.getElementById(pathId);
  if (!pEl) return;
  const len = pEl.getTotalLength();
  const dur = Math.max(2.2, len / speed);
  for (let k = 0; k < count; k++) {
    const c = document.createElementNS(SVGNS, "circle");
    c.setAttribute("r", "2.3");
    c.setAttribute("fill", color);
    c.style.filter = `drop-shadow(0 0 3.5px ${color})`;
    const am = document.createElementNS(SVGNS, "animateMotion");
    am.setAttribute("dur", dur.toFixed(2) + "s");
    am.setAttribute("repeatCount", "indefinite");
    am.setAttribute("begin", (-(k + 0.35 * (pathId.length % 3)) * dur / count).toFixed(2) + "s");
    const mp = document.createElementNS(SVGNS, "mpath");
    mp.setAttribute("href", "#" + pathId);
    am.appendChild(mp);
    c.appendChild(am);
    group.appendChild(c);
  }
}
EDGES.forEach((e, i) => {
  if (e.both) return; // bidirectional: particles would imply one direction
  const g = edgeSel.filter((d, j) => j === i).node();
  if (e.type === "learn") addParticles(g, `epath-${i}`, "#5eead4", e.pts.length > 4 ? 2 : 1, 46);
  else if (e.from === "conf") addParticles(g, `epath-${i}`, "#93c5fd", 1, 42);
  else if (e.from === "p8" && e.to === "ladder") addParticles(g, `epath-${i}`, "#6ee7b7", 1, 46);
});
artiSel.each(function (a, i) {
  addParticles(this, `epath-a${i}`, "#9ec1ff", 1, 34);
});

// ---- edge label pills ----
EDGES.forEach((e, i) => {
  if (!e.label) return;
  pill(layers.labels, e.at[0], e.at[1], e.label, EDGE_STYLE[e.type].color)
    .attr("class", "edgelabel").attr("data-i", i);
});
ARTIFACTS.forEach((a, i) => {
  const f = byId[a.from], t = byId[a.to];
  const cx = (f.x + f.w + t.x) / 2;
  pill(layers.labels, cx, f.y + f.h + 22, [a.label], "#64748b", { fs: 8.8 })
    .attr("class", "edgelabel").attr("data-i", ARTI_BASE + i);
});

// ---- nodes ----
const plain = NODES.filter(n => n.kind !== "humanband" && n.kind !== "container");
const nodeSel = layers.nodes.selectAll("g.n").data(plain).join("g")
  .attr("class", "node n").attr("data-id", n => n.id);

nodeSel.each(function (n) {
  const g = d3.select(this);
  if (n.kind === "entry") {
    rr(g, n.x - 1.5, n.y - 1.5, n.w + 3, n.h + 3, 12)
      .attr("fill", "none").attr("stroke", "#60a5fa").attr("stroke-opacity", 0.35);
    rr(g, n.x, n.y, n.w, n.h, 11).attr("fill", "url(#entryGrad)")
      .style("filter", "drop-shadow(0 4px 18px rgba(59,130,246,.45))");
    g.append("text").attr("x", n.x + n.w / 2).attr("y", n.y + 33).attr("text-anchor", "middle")
      .style("font-family", MONO).style("font-size", "16.5px").style("font-weight", 700)
      .style("fill", "#fff").text(n.title);
    lines(g, n.sub, n.x + n.w / 2, n.y + 53, 13, "", "middle")
      .style("font-size", "9.5px").style("fill", "#dbe4ff");

  } else if (n.kind === "phase") {
    rr(g, n.x, n.y, n.w, n.h, 10).attr("fill", "url(#cardGrad)")
      .attr("stroke", C.pipeline).attr("stroke-opacity", 0.42).attr("stroke-width", 1.2)
      .style("filter", "drop-shadow(0 3px 10px rgba(3,8,20,.5))");
    rr(g, n.x + 1, n.y, n.w - 2, 3.5, 1.75).attr("fill", "url(#acc-pipeline)");
    g.append("circle").attr("cx", n.x + 19).attr("cy", n.y + 22).attr("r", 9.5)
      .attr("fill", "rgba(96,165,250,.14)").attr("stroke", C.pipeline)
      .attr("stroke-opacity", 0.65).attr("stroke-width", 1);
    g.append("text").attr("x", n.x + 19).attr("y", n.y + 25.4).attr("text-anchor", "middle")
      .style("font-family", MONO).style("font-size", "8.2px").style("font-weight", 700)
      .style("fill", "#93c5fd").text(n.num);
    g.append("text").attr("x", n.x + 34).attr("y", n.y + 25.5)
      .style("font-size", "11px").style("font-weight", 700).style("fill", T.title)
      .text(n.title + (n.inv ? " " + n.inv : ""));
    lines(g, n.sub, n.x + 11, n.y + 46, 13, "")
      .style("font-size", "9.3px").style("fill", T.sub);
    (n.badges || []).forEach((b, i) => {
      const bw = 23, bx = n.x + n.w - 9 - bw * (i + 1) - 4 * i, by = n.y + n.h - 19;
      rr(g, bx, by, bw, 14, 7).attr("fill", "rgba(167,139,250,.13)")
        .attr("stroke", C[b.c]).attr("stroke-opacity", 0.75).attr("stroke-width", 0.9);
      g.append("text").attr("x", bx + bw / 2).attr("y", by + 10).attr("text-anchor", "middle")
        .style("font-family", MONO).style("font-size", "7.8px").style("font-weight", 700)
        .style("fill", "#c4b5fd").text(b.t);
    });

  } else if (n.kind === "gate") {
    rr(g, n.x, n.y, n.w, n.h, 8).attr("fill", "rgba(52,211,153,.08)")
      .attr("stroke", C.gate).attr("stroke-opacity", 0.65).attr("stroke-width", 1.2);
    g.append("text").attr("x", n.x + n.w / 2).attr("y", n.y + 18).attr("text-anchor", "middle")
      .style("font-family", MONO).style("font-size", "11px").style("font-weight", 700)
      .style("fill", "#6ee7b7").text(n.title);
    g.append("text").attr("x", n.x + n.w / 2).attr("y", n.y + 31).attr("text-anchor", "middle")
      .style("font-size", "7.6px").style("fill", "#a9d6c3").text(n.sub);
    (n.badges || []).forEach(b => {
      const bw = 21, bx = n.x + n.w / 2 - bw / 2, by = n.y + n.h - 9;
      rr(g, bx, by, bw, 13, 6.5).attr("fill", "url(#acc-judge)");
      g.append("text").attr("x", bx + bw / 2).attr("y", by + 9.6).attr("text-anchor", "middle")
        .style("font-family", MONO).style("font-size", "7.6px").style("font-weight", 700)
        .style("fill", "#0b0617").text(b.t);
    });

  } else if (n.kind === "judge") {
    rr(g, n.x, n.y, n.w, n.h, 8).attr("fill", "rgba(167,139,250,.08)")
      .attr("stroke", C.judge).attr("stroke-opacity", 0.6).attr("stroke-width", 1.1);
    g.append("text").attr("x", n.x + n.w / 2).attr("y", n.y + 15.5).attr("text-anchor", "middle")
      .style("font-size", "9.5px").style("font-weight", 700).style("fill", "#cdbcfd").text(n.title);
    g.append("text").attr("x", n.x + n.w / 2).attr("y", n.y + 28.5).attr("text-anchor", "middle")
      .style("font-size", "8px").style("fill", "#a8b3cf").text(n.sub);

  } else if (n.kind === "loopchip") {
    rr(g, n.x, n.y, n.w, n.h, 8).attr("fill", "rgba(96,165,250,.09)")
      .attr("stroke", C.pipeline).attr("stroke-opacity", 0.6).attr("stroke-width", 1.05);
    g.append("text").attr("x", n.x + n.w / 2).attr("y", n.y + 15.5).attr("text-anchor", "middle")
      .style("font-size", "9.6px").style("font-weight", 700).style("fill", "#a8ccfd").text(n.title);
    g.append("text").attr("x", n.x + n.w / 2).attr("y", n.y + 28.5).attr("text-anchor", "middle")
      .style("font-size", "7.4px").style("fill", "#94a9c8").text(n.sub);

  } else if (n.kind === "surfacechip") {
    rr(g, n.x, n.y, n.w, n.h, 8).attr("fill", "rgba(45,212,191,.07)")
      .attr("stroke", C.learn).attr("stroke-opacity", 0.6).attr("stroke-width", 1.1);
    g.append("text").attr("x", n.x + 11).attr("y", n.y + 16.5)
      .style("font-size", "9.8px").style("font-weight", 700).style("fill", "#7ce8d9").text(n.title);
    g.append("text").attr("x", n.x + 11).attr("y", n.y + 30)
      .style("font-size", "8.2px").style("fill", "#94abc6").text(n.sub);

  } else if (n.kind === "badge") {
    rr(g, n.x, n.y, n.w, n.h, 10).attr("fill", "rgba(244,114,182,.09)")
      .attr("stroke", C.skill).attr("stroke-opacity", 0.65).attr("stroke-width", 1.1);
    g.append("text").attr("x", n.x + n.w / 2).attr("y", n.y + 19.5).attr("text-anchor", "middle")
      .style("font-family", MONO).style("font-size", "9.6px").style("font-weight", 700)
      .style("fill", "#f9a8d4").text(n.title);
    g.append("text").attr("x", n.x + n.w / 2).attr("y", n.y + 34).attr("text-anchor", "middle")
      .style("font-size", "8px").style("fill", "#c98aa8").text(n.sub);

  } else if (n.kind === "humanchip") {
    rr(g, n.x, n.y, n.w, n.h, 15).attr("fill", "rgba(251,191,36,.09)")
      .attr("stroke", C.human).attr("stroke-opacity", 0.75).attr("stroke-width", 1.2);
    g.append("text").attr("x", n.x + 12).attr("y", n.y + n.h / 2 + 3.5)
      .style("font-size", "9.3px").style("font-weight", 700).style("fill", "#fcd34d")
      .text("👤 " + n.title);

  } else if (n.kind === "card") {
    const col = C[n.color];
    rr(g, n.x, n.y, n.w, n.h, 10).attr("fill", "url(#cardGrad)")
      .attr("stroke", col).attr("stroke-opacity", 0.45).attr("stroke-width", 1.2)
      .style("filter", "drop-shadow(0 3px 10px rgba(3,8,20,.5))");
    rr(g, n.x + 1, n.y, n.w - 2, 3.5, 1.75).attr("fill", `url(#acc-${n.color})`);
    g.append("text").attr("x", n.x + 12).attr("y", n.y + 21)
      .style("font-size", "11px").style("font-weight", 700).style("fill", col)
      .text(n.title + (n.inv ? " " + n.inv : ""));
    const mono = n.id === "skillFiles" || n.id === "conf";
    lines(g, n.sub, n.x + 12, n.y + 38, 13.2, "")
      .style("font-family", mono ? MONO : null)
      .style("font-size", mono ? "8.1px" : "8.8px").style("fill", T.sub);

  } else if (n.kind === "cyl") {
    const ry = 9, col = C.learn;
    g.append("path")
      .attr("d", `M${n.x},${n.y + ry} a${n.w / 2},${ry} 0 0 1 ${n.w},0 V${n.y + n.h - ry} a${n.w / 2},${ry} 0 0 1 ${-n.w},0 Z`)
      .attr("fill", "url(#cylGrad)").attr("stroke", col)
      .attr("stroke-opacity", 0.7).attr("stroke-width", 1.3)
      .style("filter", "drop-shadow(0 3px 12px rgba(13,148,136,.25))");
    g.append("ellipse").attr("cx", n.x + n.w / 2).attr("cy", n.y + ry)
      .attr("rx", n.w / 2).attr("ry", ry)
      .attr("fill", "rgba(45,212,191,.16)").attr("stroke", col)
      .attr("stroke-opacity", 0.7).attr("stroke-width", 1.3);
    g.append("text").attr("x", n.x + n.w / 2).attr("y", n.y + 33).attr("text-anchor", "middle")
      .style("font-size", "11px").style("font-weight", 700).style("fill", "#7ce8d9").text(n.title);
    lines(g, n.sub, n.x + n.w / 2, n.y + 50, 13, "", "middle")
      .style("font-size", "8.6px").style("fill", T.sub)
      .selectAll("tspan").each(function (d, i) {
        if (i < 2) d3.select(this).style("font-family", MONO).style("font-size", "7.8px");
      });
  }
});

// per-stage repair arc inside the stage loop (Verify → Generate)
(function repairArc() {
  const g = layers.nodes.append("g").attr("class", "node n").attr("data-id", "stageLoop");
  g.append("path").attr("d", path([[718, 318], [718, 328], [651, 328], [630, 318]]))
    .attr("fill", "none").attr("stroke", C.gate).attr("stroke-opacity", 0.85)
    .attr("stroke-width", 1.2).attr("stroke-dasharray", "4 3")
    .attr("marker-end", "url(#arr-gateflow)");
  g.append("text").attr("x", 644).attr("y", 331).attr("text-anchor", "end")
    .style("font-size", "8px").style("font-weight", 700).style("fill", "#6ee7b7")
    .text("repair ≤3");
})();

// ---- legend (header) ----
const lg = d3.select("#legend");
LEGEND.forEach(it => {
  const s = lg.append("span").attr("class", "lg-item");
  s.append("span").attr("class", "sw")
    .style("background", it.swatch)
    .style("box-shadow", `0 0 7px ${it.swatch}99`);
  s.append("span").text(it.label);
});
const le = lg.append("span").attr("class", "lg-item lg-edges");
le.html(`<svg width="24" height="10"><line x1="0" y1="5" x2="18" y2="5" stroke="#94a3b8" stroke-width="1.5"/><path d="M18,1.5L24,5L18,8.5z" fill="#94a3b8"/></svg> flow / artifact
 &nbsp; <svg width="24" height="10"><line x1="0" y1="5" x2="18" y2="5" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="3 3"/><path d="M18,1.5L24,5L18,8.5z" fill="#94a3b8"/></svg> advisory / delegated`);

// ---- interactions ----
const panel = d3.select("#panel");
let selected = null;

function glow(sel, color, strong) {
  sel.style("filter", color
    ? `drop-shadow(0 0 ${strong ? 9 : 6}px ${color}${strong ? "cc" : "88"})`
    : null);
}

function setFocus(id) {
  if (!id) {
    d3.selectAll(".node, .edge, .edgelabel").classed("dim", false);
    return;
  }
  const adj = ADJ[id] || { nodes: new Set(), edges: new Set() };
  d3.selectAll(".node").classed("dim", function () {
    const nid = this.getAttribute("data-id");
    return !(nid === id || adj.nodes.has(nid));
  });
  d3.selectAll(".edge, .edgelabel").classed("dim", function () {
    return !adj.edges.has(+this.getAttribute("data-i"));
  });
}

function openPanel(n) {
  selected = n.id;
  const col = layerColor(n);
  d3.selectAll(".node").each(function () {
    const me = this.getAttribute("data-id") === n.id;
    d3.select(this).classed("selected", me);
    if (!this.classList.contains("container")) glow(d3.select(this), me ? col : null, true);
  });
  panel.classed("open", true);
  d3.select("body").classed("panel-open", true);
  d3.select("#panel-accent")
    .style("background", `linear-gradient(90deg, ${col}, ${col}55)`);
  panel.select("#panel-title").text(
    (n.num ? n.num + " — " : "") + n.title.replace(/\n/g, " "))
    .style("color", col);
  panel.select("#panel-body").html(n.details || "<p>(no detail)</p>");
  panel.select("#panel-src").text(n.src ? "SOURCE · " + n.src : "");
  setFocus(n.id);
}
function closePanel() {
  selected = null;
  panel.classed("open", false);
  d3.select("body").classed("panel-open", false);
  d3.selectAll(".node").classed("selected", false).each(function () {
    if (!this.classList.contains("container")) glow(d3.select(this), null);
  });
  setFocus(null);
}
d3.select("#panel-close").on("click", closePanel);

d3.selectAll(".node")
  .style("cursor", "pointer")
  .on("mouseenter", function () {
    if (selected) return;
    const id = this.getAttribute("data-id");
    setFocus(id);
    if (!this.classList.contains("container"))
      glow(d3.select(this), layerColor(byId[id]));
  })
  .on("mouseleave", function () {
    if (selected) return;
    setFocus(null);
    if (!this.classList.contains("container")) glow(d3.select(this), null);
  })
  .on("click", function (ev) {
    ev.stopPropagation();
    const n = byId[this.getAttribute("data-id")];
    if (n) openPanel(n);
  });
svg.on("click", closePanel);

// ---- entrance animation (one-time) ----
layers.bands.selectAll(".node").style("opacity", 0)
  .transition().duration(500).style("opacity", 1);
layers.nodes.selectAll(".node").style("opacity", 0)
  .transition()
  .delay(d => 120 + ((d ? d.x : 600) / W) * 520 + ((d ? d.y : 300) / H) * 140)
  .duration(420).style("opacity", 1);
d3.selectAll(".edge, .edgelabel").style("opacity", 0)
  .transition().delay(820).duration(550).style("opacity", 1)
  .on("end", function () { this.style.opacity = null; });
