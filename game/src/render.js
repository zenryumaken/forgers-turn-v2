// THE FORGER'S TURN — illustrated scene renderer.
// Every scene is painted fresh on canvas: gradient sky, sun or moon,
// distant silhouette, three large themed set pieces, then 16-18 large
// props at varied depth. No external assets, fully deterministic.
(function () {
  "use strict";

  var W = 500, H = 375; // design space every scene is painted in

  var COLORS = [
    { hex: "#e4572e", name: "ember orange" }, { hex: "#1f9aaa", name: "teal" },
    { hex: "#f2b705", name: "marigold" }, { hex: "#7a2e8a", name: "violet" },
    { hex: "#2e9e5b", name: "leaf green" }, { hex: "#e83e6b", name: "rose pink" },
    { hex: "#2e6fd8", name: "cobalt" }, { hex: "#f7f0e1", name: "cream" },
    { hex: "#8a4a2b", name: "chestnut" }, { hex: "#17b8a6", name: "seafoam" }
  ];

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
    var g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
    var b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  // ---- deterministic prop layout for a scene -----------------------------
  // Returns props sorted back-to-front. The first `diffs` props (after a
  // seeded shuffle of types/positions) carry a difference in the twin.
  function layout(sceneIdx) {
    var scene = window.FT_SCENES[sceneIdx];
    var rng = mulberry32(100003 + sceneIdx * 7919);
    var count = Math.min(18, Math.max(16, scene.diffs + 6));
    var pool = scene.props.slice();
    // seeded shuffle of the prop pool, cycled to fill the scene
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    var props = [], guard = 0;
    while (props.length < count && guard++ < 2600) {
      var type = pool[props.length % pool.length];
      var sky = !!window.FT_SKY_PROPS[type];
      // golden-ratio x sequence spreads props across the whole scene
      // instead of clustering them in one corner
      var x = 42 + ((props.length * 0.6180339887 + rng() * (0.08 + Math.min(0.55, guard / 1600))) % 1) * (W - 84);
      var y = sky ? 58 + rng() * 92 : 252 + rng() * 104;
      // spacing relaxes as attempts mount, so every scene always
      // reaches its full prop count (16-18) without clustering early
      var minDist = guard < 260 ? 52 : guard < 560 ? 44 : 36;
      var ok = true;
      for (var k = 0; k < props.length; k++) {
        var dx = props[k].x - x, dy = props[k].y - y;
        if (dx * dx + dy * dy < minDist * minDist) { ok = false; break; }
      }
      if (!ok) continue;
      var depth = sky ? 0.8 : 0.72 + (y - 252) / 104 * 0.55;
      var color = COLORS[Math.floor(rng() * COLORS.length)];
      var alt = COLORS[Math.floor(rng() * COLORS.length)];
      if (alt.hex === color.hex) alt = COLORS[(COLORS.indexOf(color) + 3) % COLORS.length];
      var swapType = pool[(props.length + 3) % pool.length];
      if (swapType === type) swapType = pool[(props.length + 4) % pool.length];
      props.push({
        type: type, x: x, y: y, size: 46 * depth, color: color, alt: alt,
        swapType: swapType, flip: rng() > 0.5, sky: sky, diff: null
      });
    }
    // assign differences to an evenly spread subset so they are not clustered
    var kinds = window.FT_DIFF_KINDS;
    var step = props.length / scene.diffs;
    for (var d = 0; d < scene.diffs; d++) {
      var p = props[Math.floor(d * step)];
      var kind = kinds[(d + sceneIdx) % kinds.length];
      // a flip must be visible: symmetric props get recoloured instead
      var flipOk = { teapot: 1, fish: 1, umbrella: 1, key: 1, book: 1,
        clock: 1, vase: 1, hat: 1, flower: 1, balloon: 1, bell: 1 };
      if (kind === "flip" && !flipOk[p.type]) kind = "recolour";
      p.diff = { index: d, kind: kind };
    }
    props.sort(function (a, b) { return a.y - b.y; });
    return props;
  }

  function diffLabel(prop) {
    var name = window.FT_PROP_NAMES[prop.type] || prop.type;
    var cap = name.charAt(0).toUpperCase() + name.slice(1);
    switch (prop.diff.kind) {
      case "recolour": return cap + " turned " + prop.alt.name;
      case "vanish": return cap + " vanished from the twin";
      case "shrink": return cap + " shrank in the twin";
      case "flip": return cap + " faces the other way";
      case "swap": return cap + " became a " + (window.FT_PROP_NAMES[prop.swapType] || prop.swapType);
    }
    return cap;
  }

  // ---- small painting helpers --------------------------------------------
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function circle(ctx, x, y, r, fill) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function tri(ctx, x1, y1, x2, y2, x3, y3, fill) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  function line(ctx, x1, y1, x2, y2, stroke, w) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = stroke; ctx.lineWidth = w || 3; ctx.lineCap = "round"; ctx.stroke();
  }

  // ---- set pieces: the large themed architecture of each place -----------
  function drawSet(ctx, kind, x, base, s, accent, rng) {
    var dark = shade(accent, 0.72), light = shade(accent, 1.25);
    ctx.save(); ctx.translate(x, base); ctx.scale(s, s);
    if (kind === "house" || kind === "chapel") {
      ctx.fillStyle = "#fff3dd"; rr(ctx, -52, -96, 104, 96, 4); ctx.fill();
      tri(ctx, -62, -94, 62, -94, 0, kind === "chapel" ? -168 : -140, accent);
      ctx.fillStyle = dark; rr(ctx, -13, -52, 26, 52, 10); ctx.fill();
      ctx.fillStyle = "#ffd166";
      rr(ctx, -42, -78, 22, 26, 3); ctx.fill(); rr(ctx, 20, -78, 22, 26, 3); ctx.fill();
      line(ctx, -31, -78, -31, -52, dark, 3); line(ctx, 31, -78, 31, -52, dark, 3);
      if (kind === "chapel") {
        ctx.fillStyle = "#fff3dd"; rr(ctx, -10, -196, 20, 44, 3); ctx.fill();
        tri(ctx, -14, -194, 14, -194, 0, -222, accent);
        line(ctx, 0, -238, 0, -220, "#8a6a2a", 4); line(ctx, -7, -232, 7, -232, "#8a6a2a", 4);
        circle(ctx, 0, -112, 13, "#7ac8f0"); circle(ctx, 0, -112, 7, "#ffd166");
      } else {
        ctx.fillStyle = dark; rr(ctx, 26, -138, 16, 34, 2); ctx.fill();
        circle(ctx, 34, -146, 8, "rgba(255,255,255,.75)");
        circle(ctx, 42, -158, 11, "rgba(255,255,255,.6)");
      }
    } else if (kind === "tower" || kind === "observatory") {
      ctx.fillStyle = "#e8dcc4"; rr(ctx, -34, -150, 68, 150, 5); ctx.fill();
      ctx.fillStyle = shade("#e8dcc4", 0.85);
      for (var i = 0; i < 5; i++) ctx.fillRect(-34, -128 + i * 28, 68, 4);
      if (kind === "observatory") {
        ctx.beginPath(); ctx.arc(0, -150, 46, Math.PI, 0); ctx.fillStyle = accent; ctx.fill();
        ctx.save(); ctx.rotate(-0.6); ctx.fillStyle = dark; rr(ctx, 6, -196, 74, 17, 8); ctx.fill();
        circle(ctx, 82, -187, 11, "#ffd166"); ctx.restore();
      } else {
        tri(ctx, -44, -148, 44, -148, 0, -206, accent);
        circle(ctx, 0, -118, 21, "#fff8e6");
        ctx.strokeStyle = dark; ctx.lineWidth = 4; ctx.stroke();
        line(ctx, 0, -118, 0, -132, dark, 4); line(ctx, 0, -118, 11, -111, dark, 4);
      }
      ctx.fillStyle = "#ffd166"; rr(ctx, -10, -66, 20, 26, 8); ctx.fill();
      ctx.fillStyle = dark; rr(ctx, -12, -36, 24, 36, 9); ctx.fill();
    } else if (kind === "lighthouse") {
      for (var b = 0; b < 5; b++) {
        ctx.fillStyle = b % 2 ? "#fff6e8" : accent;
        var w0 = 30 - b * 3.4, w1 = 30 - (b + 1) * 3.4;
        ctx.beginPath();
        ctx.moveTo(-w0, -b * 34); ctx.lineTo(w0, -b * 34);
        ctx.lineTo(w1, -(b + 1) * 34); ctx.lineTo(-w1, -(b + 1) * 34);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "#2e3440"; rr(ctx, -24, -196, 48, 10, 3); ctx.fill();
      ctx.fillStyle = "#ffd166"; rr(ctx, -15, -222, 30, 27, 3); ctx.fill();
      tri(ctx, -20, -222, 20, -222, 0, -244, "#2e3440");
      ctx.fillStyle = "rgba(255,209,102,.35)";
      tri(ctx, 14, -212, 118, -238, 118, -186, "rgba(255,209,102,.35)");
      ctx.fillStyle = dark; rr(ctx, -9, -34, 18, 34, 8); ctx.fill();
    } else if (kind === "tree" || kind === "bamboo") {
      if (kind === "bamboo") {
        for (var q = -2; q <= 2; q++) {
          var bx = q * 17, bh = 190 - Math.abs(q) * 22;
          ctx.fillStyle = q % 2 ? "#4a9e57" : "#67b96e";
          rr(ctx, bx - 5, -bh, 10, bh, 5); ctx.fill();
          ctx.fillStyle = "#35704a";
          for (var seg = 1; seg < 5; seg++) ctx.fillRect(bx - 5, -bh + seg * bh / 5, 10, 3);
          for (var lf = 0; lf < 4; lf++) {
            ctx.save(); ctx.translate(bx, -bh + 12 + lf * 26);
            ctx.rotate((lf % 2 ? 1 : -1) * 0.7);
            ctx.beginPath(); ctx.ellipse(16, 0, 17, 5, 0, 0, Math.PI * 2);
            ctx.fillStyle = "#5cb86a"; ctx.fill(); ctx.restore();
          }
        }
      } else {
        ctx.fillStyle = "#7a4a2b";
        ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-5, -92); ctx.lineTo(5, -92);
        ctx.lineTo(10, 0); ctx.closePath(); ctx.fill();
        line(ctx, -3, -70, -34, -104, "#7a4a2b", 8); line(ctx, 3, -80, 36, -112, "#7a4a2b", 8);
        var blobs = [[0, -138, 52], [-42, -108, 36], [42, -110, 38], [-16, -166, 34], [24, -162, 32]];
        for (var bl = 0; bl < blobs.length; bl++)
          circle(ctx, blobs[bl][0], blobs[bl][1], blobs[bl][2], bl % 2 ? "#3f9e57" : "#55b96a");
        for (var fr = 0; fr < 9; fr++)
          circle(ctx, -44 + rng() * 88, -178 + rng() * 74, 5.5, accent);
      }
    } else if (kind === "boat") {
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.moveTo(-72, -34); ctx.lineTo(72, -34); ctx.lineTo(48, 2);
      ctx.lineTo(-48, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = dark; ctx.fillRect(-72, -42, 144, 10);
      line(ctx, 0, -40, 0, -168, "#7a4a2b", 6);
      tri(ctx, 4, -166, 4, -52, 58, -52, "#fff6e8");
      tri(ctx, -4, -150, -4, -52, -46, -52, shade(accent, 1.3));
      tri(ctx, 0, -168, 30, -158, 0, -148, "#ffd166");
      for (var ph = -1; ph <= 1; ph++) circle(ctx, ph * 34, -18, 7, "#ffd166");
    } else if (kind === "stall") {
      ctx.fillStyle = "#a86a42"; rr(ctx, -58, -58, 116, 58, 3); ctx.fill();
      ctx.fillStyle = "#c98a5e"; ctx.fillRect(-58, -58, 116, 12);
      line(ctx, -52, -58, -52, -118, "#7a4a2b", 6); line(ctx, 52, -58, 52, -118, "#7a4a2b", 6);
      for (var st = 0; st < 6; st++) {
        ctx.fillStyle = st % 2 ? "#fff6e8" : accent;
        ctx.beginPath();
        ctx.moveTo(-66 + st * 22, -118); ctx.lineTo(-44 + st * 22, -118);
        ctx.lineTo(-38 + st * 22, -148); ctx.lineTo(-60 + st * 22, -148);
        ctx.closePath(); ctx.fill();
        circle(ctx, -55 + st * 22, -117, 11, st % 2 ? "#fff6e8" : accent);
      }
      var goods = ["#e4572e", "#f2b705", "#2e9e5b", "#e83e6b", "#7a2e8a"];
      for (var gd = 0; gd < 10; gd++)
        circle(ctx, -46 + (gd % 5) * 23, -66 - Math.floor(gd / 5) * 15, 10, goods[gd % 5]);
    } else if (kind === "tent") {
      tri(ctx, -78, 0, 78, 0, 0, -128, accent);
      tri(ctx, -78, 0, 0, 0, 0, -128, shade(accent, 1.18));
      tri(ctx, -24, 0, 24, 0, 0, -72, "#3a2a22");
      tri(ctx, -24, 0, 0, 0, 0, -72, "#57402f");
      line(ctx, 0, -128, 0, -158, "#7a4a2b", 4);
      tri(ctx, 0, -158, 34, -149, 0, -140, "#ffd166");
      for (var tp = 0; tp < 5; tp++) circle(ctx, -52 + tp * 26, -34 - Math.abs(tp - 2) * -8, 4, "#fff6e8");
    } else if (kind === "ferris" || kind === "carousel") {
      if (kind === "ferris") {
        line(ctx, 0, -118, -52, 0, dark, 7); line(ctx, 0, -118, 52, 0, dark, 7);
        ctx.beginPath(); ctx.arc(0, -118, 82, 0, Math.PI * 2);
        ctx.strokeStyle = accent; ctx.lineWidth = 7; ctx.stroke();
        var cab = ["#e4572e", "#f2b705", "#1f9aaa", "#e83e6b", "#7a2e8a", "#2e9e5b", "#2e6fd8", "#f28c28"];
        for (var sp = 0; sp < 8; sp++) {
          var a = sp * Math.PI / 4, cx = Math.cos(a) * 82, cy = -118 + Math.sin(a) * 82;
          line(ctx, 0, -118, cx, cy, shade(accent, 0.85), 3);
          ctx.fillStyle = cab[sp]; rr(ctx, cx - 13, cy - 4, 26, 22, 6); ctx.fill();
          tri(ctx, cx - 15, cy - 3, cx + 15, cy - 3, cx, cy - 17, shade(cab[sp], 0.75));
        }
        circle(ctx, 0, -118, 12, "#ffd166");
      } else {
        ctx.fillStyle = "#fff3dd"; rr(ctx, -64, -66, 128, 66, 4); ctx.fill();
        for (var cp = 0; cp < 6; cp++) {
          var px = -52 + cp * 21;
          line(ctx, px, -64, px, -118, "#c9a24a", 4);
          circle(ctx, px, -42 - (cp % 2) * 14, 11, ["#e4572e", "#1f9aaa", "#e83e6b"][cp % 3]);
          circle(ctx, px + 11, -50 - (cp % 2) * 14, 7, ["#e4572e", "#1f9aaa", "#e83e6b"][cp % 3]);
        }
        for (var cs = 0; cs < 7; cs++) {
          ctx.fillStyle = cs % 2 ? "#fff6e8" : accent;
          tri(ctx, -76 + cs * 22, -116, -54 + cs * 22, -116, 0, -176, cs % 2 ? "#fff6e8" : accent);
        }
        circle(ctx, 0, -182, 8, "#ffd166");
      }
    } else if (kind === "tram") {
      ctx.fillStyle = accent; rr(ctx, -84, -104, 168, 88, 12); ctx.fill();
      ctx.fillStyle = shade(accent, 1.25); rr(ctx, -84, -104, 168, 20, 10); ctx.fill();
      ctx.fillStyle = "#dff3ff";
      for (var wn = 0; wn < 5; wn++) { rr(ctx, -72 + wn * 31, -76, 24, 34, 4); ctx.fill(); }
      ctx.fillStyle = "#fff6e8"; rr(ctx, -40, -100, 80, 15, 4); ctx.fill();
      line(ctx, -30, -104, 0, -140, "#2e3440", 4); line(ctx, 30, -104, 0, -140, "#2e3440", 4);
      line(ctx, -96, -142, 96, -142, "#2e3440", 3);
      circle(ctx, -52, -12, 14, "#2e3440"); circle(ctx, 52, -12, 14, "#2e3440");
      circle(ctx, -52, -12, 6, "#c9d4dd"); circle(ctx, 52, -12, 6, "#c9d4dd");
      circle(ctx, 78, -34, 7, "#ffd166");
    } else if (kind === "mountain" || kind === "volcano") {
      tri(ctx, -96, 0, 96, 0, 0, -168, kind === "volcano" ? "#6e4a42" : "#7a86a8");
      tri(ctx, -96, 0, 0, 0, 0, -168, kind === "volcano" ? "#86604f" : "#93a4c4");
      if (kind === "volcano") {
        ctx.fillStyle = "#3a2a26";
        ctx.beginPath(); ctx.ellipse(0, -166, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ff7a2e";
        ctx.beginPath(); ctx.ellipse(0, -167, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#ff9e3a"; ctx.lineWidth = 7; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-6, -160); ctx.quadraticCurveTo(-26, -104, -14, -52); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(12, -160); ctx.quadraticCurveTo(30, -116, 22, -70); ctx.stroke();
        circle(ctx, -8, -196, 13, "rgba(90,80,80,.65)");
        circle(ctx, 10, -216, 18, "rgba(90,80,80,.5)");
        circle(ctx, 34, -238, 23, "rgba(90,80,80,.38)");
      } else {
        tri(ctx, -30, -116, 30, -116, 0, -168, "#ffffff");
        tri(ctx, -30, -116, -12, -104, 0, -168, "#eaf4ff");
      }
    } else if (kind === "arch" || kind === "dome" || kind === "bridge") {
      if (kind === "bridge") {
        ctx.strokeStyle = accent; ctx.lineWidth = 13;
        ctx.beginPath(); ctx.arc(0, 26, 86, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
        for (var bp = -3; bp <= 3; bp++) line(ctx, bp * 24, -34 + Math.abs(bp) * 7, bp * 24, -58 + Math.abs(bp) * 7, dark, 5);
        ctx.fillStyle = dark; rr(ctx, -92, -66, 184, 9, 4); ctx.fill();
        circle(ctx, -70, -78, 7, "#ffd166"); circle(ctx, 70, -78, 7, "#ffd166");
      } else {
        ctx.fillStyle = "#fff3dd";
        rr(ctx, -66, -118, 22, 118, 3); ctx.fill(); rr(ctx, 44, -118, 22, 118, 3); ctx.fill();
        ctx.fillStyle = accent; rr(ctx, -76, -142, 152, 26, 5); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -116, 44, Math.PI, 0);
        ctx.strokeStyle = accent; ctx.lineWidth = 13; ctx.stroke();
        if (kind === "dome") {
          ctx.beginPath(); ctx.arc(0, -140, 58, Math.PI, 0);
          ctx.fillStyle = "rgba(150,220,235,.75)"; ctx.fill();
          ctx.strokeStyle = shade(accent, 0.8); ctx.lineWidth = 4; ctx.stroke();
          line(ctx, -58, -140, 58, -140, shade(accent, 0.8), 5);
          line(ctx, 0, -198, 0, -140, shade(accent, 0.8), 3);
          circle(ctx, 0, -204, 7, "#ffd166");
        } else {
          circle(ctx, 0, -156, 10, "#ffd166");
          tri(ctx, -76, -142, 76, -142, 0, -178, shade(accent, 0.85));
        }
      }
    } else if (kind === "cactus") {
      ctx.fillStyle = "#2e9e5b"; rr(ctx, -15, -150, 30, 150, 15); ctx.fill();
      rr(ctx, -52, -108, 17, 58, 8); ctx.fill(); rr(ctx, -52, -66, 40, 16, 8); ctx.fill();
      rr(ctx, 36, -126, 17, 66, 8); ctx.fill(); rr(ctx, 12, -78, 40, 16, 8); ctx.fill();
      ctx.strokeStyle = "#1f7a44"; ctx.lineWidth = 3;
      line(ctx, -6, -140, -6, -12, "#1f7a44", 3); line(ctx, 7, -140, 7, -12, "#1f7a44", 3);
      circle(ctx, 0, -156, 9, "#e83e6b"); circle(ctx, 0, -156, 4, "#ffd166");
    } else if (kind === "reef") {
      var corals = ["#ff7a59", "#e83e6b", "#f2b705", "#ff9ec9"];
      for (var co = 0; co < 6; co++) {
        var cx2 = -70 + co * 28, ch = 62 + (co % 3) * 30;
        ctx.strokeStyle = corals[co % 4]; ctx.lineWidth = 11; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(cx2, 0);
        ctx.quadraticCurveTo(cx2 + (co % 2 ? 14 : -14), -ch * 0.6, cx2 + (co % 2 ? 22 : -22), -ch);
        ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx2, -ch * 0.45);
        ctx.quadraticCurveTo(cx2 + (co % 2 ? -16 : 16), -ch * 0.7, cx2 + (co % 2 ? -24 : 24), -ch * 0.92);
        ctx.stroke();
        circle(ctx, cx2 + (co % 2 ? 22 : -22), -ch, 7, corals[(co + 1) % 4]);
      }
      ctx.fillStyle = "rgba(255,255,255,.55)";
      for (var bb = 0; bb < 8; bb++) circle(ctx, -72 + rng() * 144, -30 - rng() * 130, 3 + rng() * 5, "rgba(255,255,255,.5)");
    } else if (kind === "mushroomhouse") {
      ctx.fillStyle = "#fff3dd"; rr(ctx, -40, -86, 80, 86, 16); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -82, 76, Math.PI, 0); ctx.fillStyle = accent; ctx.fill();
      circle(ctx, -38, -118, 11, "#fff6e8"); circle(ctx, 8, -140, 14, "#fff6e8");
      circle(ctx, 44, -110, 9, "#fff6e8"); circle(ctx, -8, -104, 7, "#fff6e8");
      ctx.fillStyle = dark; rr(ctx, -13, -50, 26, 50, 12); ctx.fill();
      ctx.fillStyle = "#ffd166"; rr(ctx, -34, -70, 18, 20, 8); ctx.fill();
      rr(ctx, 18, -70, 18, 20, 8); ctx.fill();
    } else if (kind === "windmill") {
      tri(ctx, -40, 0, 40, 0, 20, -132, "#fff3dd"); tri(ctx, -40, 0, -20, -132, 20, -132, "#e8dcc4");
      tri(ctx, -28, -130, 28, -130, 0, -162, accent);
      for (var bl2 = 0; bl2 < 4; bl2++) {
        ctx.save(); ctx.translate(0, -142); ctx.rotate(bl2 * Math.PI / 2 + 0.4);
        ctx.fillStyle = "#fff6e8"; rr(ctx, -7, -78, 15, 72, 4); ctx.fill();
        ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
      }
      circle(ctx, 0, -142, 9, dark);
    }
    ctx.restore();
  }

  // ---- props: large, readable objects ------------------------------------
  function drawProp(ctx, type, x, y, s, colorHex, flip) {
    var c = colorHex, dark = shade(c, 0.68), light = shade(c, 1.3);
    ctx.save(); ctx.translate(x, y); ctx.scale((flip ? -1 : 1) * s / 50, s / 50);
    // soft shadow so ground props sit in the scene
    ctx.beginPath(); ctx.ellipse(0, 2, 24, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(40,25,15,.22)"; ctx.fill();
    if (type === "lantern") {
      line(ctx, 0, -58, 0, -46, "#4a3525", 4);
      ctx.fillStyle = dark; rr(ctx, -15, -48, 30, 8, 3); ctx.fill();
      ctx.fillStyle = "#ffd166"; rr(ctx, -17, -40, 34, 40, 7); ctx.fill();
      ctx.strokeStyle = c; ctx.lineWidth = 5; rr(ctx, -17, -40, 34, 40, 7); ctx.stroke();
      line(ctx, 0, -40, 0, 0, c, 4);
      circle(ctx, 0, -20, 8, "#fff3c4");
      ctx.fillStyle = dark; rr(ctx, -13, 0, 26, 6, 3); ctx.fill();
    } else if (type === "vase") {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(-10, -52); ctx.lineTo(10, -52);
      ctx.quadraticCurveTo(24, -30, 19, -12); ctx.quadraticCurveTo(15, 0, 8, 0);
      ctx.lineTo(-8, 0); ctx.quadraticCurveTo(-15, 0, -19, -12);
      ctx.quadraticCurveTo(-24, -30, -10, -52); ctx.fill();
      ctx.fillStyle = light; ctx.fillRect(-13, -34, 26, 7);
      circle(ctx, 0, -18, 6, "#fff6e8");
      line(ctx, 0, -52, -13, -70, "#2e9e5b", 4); line(ctx, 0, -52, 12, -72, "#2e9e5b", 4);
      circle(ctx, -15, -73, 8, "#e83e6b"); circle(ctx, 14, -75, 8, "#f2b705");
    } else if (type === "clock") {
      ctx.fillStyle = c; rr(ctx, -13, -8, 26, 8, 3); ctx.fill();
      circle(ctx, 0, -32, 27, c); circle(ctx, 0, -32, 21, "#fff8e6");
      for (var tk = 0; tk < 12; tk++) {
        var a = tk * Math.PI / 6;
        line(ctx, Math.cos(a) * 16, -32 + Math.sin(a) * 16,
             Math.cos(a) * 19, -32 + Math.sin(a) * 19, dark, 3);
      }
      line(ctx, 0, -32, -8, -44, "#2e3440", 4); line(ctx, 0, -32, 12, -26, "#2e3440", 4);
      circle(ctx, 0, -32, 4, dark);
      circle(ctx, -18, -56, 8, light); circle(ctx, 18, -56, 8, light);
    } else if (type === "bell") {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(-22, -6); ctx.quadraticCurveTo(-20, -40, 0, -48);
      ctx.quadraticCurveTo(20, -40, 22, -6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = light; ctx.fillRect(-22, -16, 44, 7);
      circle(ctx, 0, -52, 7, dark); circle(ctx, 0, -2, 7, dark);
      ctx.fillStyle = "rgba(255,255,255,.45)"; rr(ctx, -14, -42, 8, 26, 4); ctx.fill();
    } else if (type === "flower") {
      line(ctx, 0, 0, 0, -38, "#2e9e5b", 5);
      ctx.beginPath(); ctx.ellipse(-11, -16, 12, 6, -0.6, 0, Math.PI * 2);
      ctx.fillStyle = "#3f9e57"; ctx.fill();
      for (var pt = 0; pt < 6; pt++) {
        var pa = pt * Math.PI / 3;
        circle(ctx, Math.cos(pa) * 14, -50 + Math.sin(pa) * 14, 11, c);
      }
      circle(ctx, 0, -50, 10, "#ffd166"); circle(ctx, 0, -50, 5, "#e48a2e");
    } else if (type === "mushroom") {
      ctx.fillStyle = "#fff3dd"; rr(ctx, -11, -30, 22, 30, 8); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -28, 30, Math.PI, 0); ctx.fillStyle = c; ctx.fill();
      circle(ctx, -14, -42, 6, "#fff6e8"); circle(ctx, 10, -50, 8, "#fff6e8");
      circle(ctx, 18, -36, 5, "#fff6e8");
    } else if (type === "bottle") {
      ctx.fillStyle = c; rr(ctx, -14, -42, 28, 42, 7); ctx.fill();
      rr(ctx, -6, -62, 12, 24, 4); ctx.fill();
      ctx.fillStyle = "#c98a5e"; rr(ctx, -7, -70, 14, 10, 3); ctx.fill();
      ctx.fillStyle = "#fff6e8"; rr(ctx, -10, -34, 20, 20, 3); ctx.fill();
      circle(ctx, 0, -24, 6, dark);
      ctx.fillStyle = "rgba(255,255,255,.4)"; rr(ctx, -10, -40, 6, 34, 3); ctx.fill();
    } else if (type === "teapot") {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(0, -20, 26, 20, 0, 0, Math.PI * 2); ctx.fill();
      tri(ctx, 20, -30, 42, -44, 24, -14, c);
      ctx.beginPath(); ctx.arc(-27, -22, 13, Math.PI * 0.5, Math.PI * 1.5);
      ctx.strokeStyle = dark; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = dark; rr(ctx, -12, -44, 24, 7, 3); ctx.fill();
      circle(ctx, 0, -48, 6, "#ffd166");
      circle(ctx, -6, -20, 6, "rgba(255,255,255,.55)");
    } else if (type === "umbrella") {
      ctx.beginPath(); ctx.arc(0, -34, 34, Math.PI, 0); ctx.fillStyle = c; ctx.fill();
      for (var sc = 0; sc < 4; sc++) circle(ctx, -25 + sc * 17, -34, 9, sc % 2 ? light : c);
      line(ctx, 0, -34, 0, -68, dark, 4);
      line(ctx, 0, -34, 0, -4, "#4a3525", 5);
      ctx.beginPath(); ctx.arc(7, -4, 7, Math.PI, 0, true);
      ctx.strokeStyle = "#4a3525"; ctx.lineWidth = 5; ctx.stroke();
      tri(ctx, -34, -34, 0, -68, 0, -34, "rgba(255,255,255,.28)");
    } else if (type === "kite") {
      tri(ctx, 0, -72, 26, -40, 0, -40, c); tri(ctx, 0, -72, -26, -40, 0, -40, light);
      tri(ctx, 0, -8, 26, -40, 0, -40, light); tri(ctx, 0, -8, -26, -40, 0, -40, c);
      ctx.strokeStyle = "rgba(60,45,35,.6)"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -8);
      ctx.quadraticCurveTo(14, 12, -4, 30); ctx.stroke();
      tri(ctx, 6, 8, 18, 14, 4, 18, "#e83e6b"); tri(ctx, -2, 24, 10, 30, -4, 34, "#f2b705");
    } else if (type === "anchor") {
      ctx.strokeStyle = c; ctx.lineWidth = 8; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(0, -58, 9, 0, Math.PI * 2); ctx.stroke();
      line(ctx, 0, -49, 0, -6, c, 8); line(ctx, -20, -42, 20, -42, c, 7);
      ctx.beginPath(); ctx.arc(0, -26, 26, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      tri(ctx, -32, -30, -18, -34, -24, -16, c); tri(ctx, 32, -30, 18, -34, 24, -16, c);
    } else if (type === "candle") {
      ctx.fillStyle = "#fff6e8"; rr(ctx, -11, -44, 22, 44, 4); ctx.fill();
      ctx.fillStyle = c; ctx.fillRect(-11, -44, 22, 8);
      ctx.beginPath(); ctx.ellipse(0, -58, 8, 14, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#ffb33a"; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -54, 4, 8, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#fff3c4"; ctx.fill();
      ctx.fillStyle = dark; rr(ctx, -18, -4, 36, 6, 3); ctx.fill();
    } else if (type === "book") {
      ctx.fillStyle = c; rr(ctx, -20, -52, 40, 52, 4); ctx.fill();
      ctx.fillStyle = "#fff8e6"; rr(ctx, -14, -46, 30, 40, 2); ctx.fill();
      ctx.fillStyle = dark; ctx.fillRect(-20, -52, 7, 52);
      circle(ctx, 2, -32, 9, "#ffd166");
      line(ctx, -8, -16, 12, -16, dark, 3); line(ctx, -8, -10, 8, -10, dark, 3);
    } else if (type === "cupcake") {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(-20, -26); ctx.lineTo(20, -26); ctx.lineTo(14, 0);
      ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill();
      line(ctx, -9, -24, -7, -3, dark, 3); line(ctx, 0, -24, 0, -3, dark, 3);
      line(ctx, 9, -24, 7, -3, dark, 3);
      circle(ctx, -14, -30, 12, "#fff3f8"); circle(ctx, 14, -30, 12, "#fff3f8");
      circle(ctx, 0, -40, 15, "#fff3f8");
      circle(ctx, 0, -56, 8, "#e83e6b"); line(ctx, 0, -62, 6, -70, "#2e9e5b", 3);
      var spr = ["#e4572e", "#1f9aaa", "#f2b705", "#7a2e8a"];
      for (var s2 = 0; s2 < 7; s2++)
        circle(ctx, -14 + (s2 * 5) % 28, -46 + (s2 * 7) % 16, 2.6, spr[s2 % 4]);
    } else if (type === "gear") {
      ctx.fillStyle = c;
      for (var th = 0; th < 8; th++) {
        ctx.save(); ctx.translate(0, -30); ctx.rotate(th * Math.PI / 4);
        rr(ctx, -6, -34, 12, 16, 3); ctx.fill(); ctx.restore();
      }
      circle(ctx, 0, -30, 24, c); circle(ctx, 0, -30, 11, "#fff8e6");
      circle(ctx, 0, -30, 5, dark);
    } else if (type === "starfish") {
      ctx.fillStyle = c; ctx.beginPath();
      for (var sp2 = 0; sp2 < 10; sp2++) {
        var sa = -Math.PI / 2 + sp2 * Math.PI / 5;
        var sr = sp2 % 2 ? 13 : 30;
        var sx = Math.cos(sa) * sr, sy = -28 + Math.sin(sa) * sr;
        if (sp2 === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath(); ctx.fill();
      circle(ctx, 0, -28, 5, light); circle(ctx, -12, -36, 3.4, light);
      circle(ctx, 13, -34, 3.4, light); circle(ctx, 0, -14, 3.4, light);
    } else if (type === "hat") {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(0, -8, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
      rr(ctx, -20, -42, 40, 36, 9); ctx.fill();
      ctx.fillStyle = dark; ctx.fillRect(-20, -18, 40, 9);
      circle(ctx, 14, -14, 6, "#ffd166");
    } else if (type === "balloon") {
      ctx.beginPath(); ctx.ellipse(0, -52, 24, 30, 0, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.fill();
      ctx.beginPath(); ctx.ellipse(-8, -62, 8, 14, -0.4, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fill();
      tri(ctx, -5, -24, 5, -24, 0, -16, dark);
      ctx.strokeStyle = "rgba(60,45,35,.65)"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(10, 2, -2, 18); ctx.stroke();
    } else if (type === "plant") {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(-18, -26); ctx.lineTo(18, -26); ctx.lineTo(13, 0);
      ctx.lineTo(-13, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = dark; ctx.fillRect(-20, -32, 40, 8);
      for (var lv = 0; lv < 6; lv++) {
        ctx.save(); ctx.translate(0, -32); ctx.rotate(-0.9 + lv * 0.36);
        ctx.beginPath(); ctx.ellipse(0, -20, 8, 21, 0, 0, Math.PI * 2);
        ctx.fillStyle = lv % 2 ? "#3f9e57" : "#55b96a"; ctx.fill(); ctx.restore();
      }
    } else if (type === "fish") {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(0, -26, 30, 17, 0, 0, Math.PI * 2); ctx.fill();
      tri(ctx, 24, -26, 44, -44, 44, -8, dark);
      tri(ctx, -4, -40, 10, -56, 16, -38, light);
      circle(ctx, -17, -30, 5, "#ffffff"); circle(ctx, -17, -30, 2.6, "#2e3440");
      ctx.strokeStyle = dark; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(-4, -26, 13, -1.1, 1.1); ctx.stroke();
      circle(ctx, 8, -22, 4, light); circle(ctx, 16, -30, 3.4, light);
    } else if (type === "owl") {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(0, -28, 22, 28, 0, 0, Math.PI * 2); ctx.fill();
      tri(ctx, -20, -48, -8, -48, -18, -64, dark); tri(ctx, 20, -48, 8, -48, 18, -64, dark);
      ctx.beginPath(); ctx.ellipse(0, -18, 14, 17, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#fff3dd"; ctx.fill();
      circle(ctx, -9, -40, 9, "#ffffff"); circle(ctx, 9, -40, 9, "#ffffff");
      circle(ctx, -9, -40, 4, "#2e3440"); circle(ctx, 9, -40, 4, "#2e3440");
      tri(ctx, -5, -32, 5, -32, 0, -25, "#f2a705");
      line(ctx, -20, -30, -28, -12, dark, 7); line(ctx, 20, -30, 28, -12, dark, 7);
    } else if (type === "key") {
      ctx.strokeStyle = "#d9a62e"; ctx.lineWidth = 9; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(-16, -34, 15, 0, Math.PI * 2); ctx.stroke();
      line(ctx, -4, -24, 30, 8, "#d9a62e", 9);
      line(ctx, 18, -3, 28, -13, "#d9a62e", 8); line(ctx, 28, 6, 38, -4, "#d9a62e", 8);
      circle(ctx, -16, -34, 5, c);
    } else if (type === "gem") {
      tri(ctx, -24, -44, 24, -44, 0, -2, c);
      tri(ctx, -24, -44, 0, -44, 0, -2, light);
      tri(ctx, -24, -44, -12, -60, 12, -60, light);
      tri(ctx, 24, -44, 12, -60, 0, -44, c);
      tri(ctx, -12, -60, 12, -60, 0, -44, "#ffffff");
      line(ctx, -24, -44, 24, -44, dark, 3);
      circle(ctx, -8, -36, 3.4, "rgba(255,255,255,.85)");
    }
    ctx.restore();
  }

  // ---- whole scene ---------------------------------------------------------
  // variant: "orig" paints the truth; "twin" applies every difference.
  // found: array of booleans by diff index (rings/badges drawn for found).
  function drawScene(ctx, w, h, sceneIdx, variant, found, hintIdx) {
    var scene = window.FT_SCENES[sceneIdx];
    var rng = mulberry32(555 + sceneIdx * 131);
    ctx.save(); ctx.scale(w / W, h / H);

    var sky = ctx.createLinearGradient(0, 0, 0, 262);
    sky.addColorStop(0, scene.sky[0]); sky.addColorStop(1, scene.sky[1]);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // sun or moon with a halo
    var bx = 64 + (sceneIdx % 5) * 88, by = 58 + (sceneIdx % 3) * 16;
    if (scene.body === "moon") {
      circle(ctx, bx, by, 40, "rgba(255,240,200,.22)");
      circle(ctx, bx, by, 27, "#fdf3d0");
      circle(ctx, bx + 12, by - 7, 23, scene.sky[0]);
      for (var st = 0; st < 42; st++)
        circle(ctx, rng() * W, rng() * 190, 1.6, "rgba(255,255,255,.85)");
    } else {
      circle(ctx, bx, by, 46, "rgba(255,220,120,.35)");
      for (var ray = 0; ray < 12; ray++) {
        var ra = ray * Math.PI / 6;
        line(ctx, bx + Math.cos(ra) * 36, by + Math.sin(ra) * 36,
             bx + Math.cos(ra) * 48, by + Math.sin(ra) * 48, "#ffd166", 5);
      }
      circle(ctx, bx, by, 30, "#ffd94a"); circle(ctx, bx, by, 24, "#ffe98a");
    }
    // clouds
    for (var cl = 0; cl < 4; cl++) {
      var cx = 40 + rng() * 420, cy = 34 + rng() * 84, cs = 0.7 + rng() * 0.7;
      ctx.fillStyle = scene.body === "moon" ? "rgba(200,205,240,.35)" : "rgba(255,255,255,.88)";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 42 * cs, 15 * cs, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 26 * cs, cy + 5 * cs, 27 * cs, 12 * cs, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 28 * cs, cy + 5 * cs, 29 * cs, 12 * cs, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // distant silhouette band
    ctx.fillStyle = scene.hill;
    ctx.beginPath(); ctx.moveTo(0, 262);
    for (var hx = 0; hx <= W; hx += 50)
      ctx.quadraticCurveTo(hx + 25, 196 + rng() * 44, hx + 50, 236 + rng() * 22);
    ctx.lineTo(W, 262); ctx.closePath(); ctx.fill();
    // ground with a lighter path sweeping through
    var gr = ctx.createLinearGradient(0, 252, 0, H);
    gr.addColorStop(0, shade(scene.ground, 1.14)); gr.addColorStop(1, shade(scene.ground, 0.78));
    ctx.fillStyle = gr; ctx.fillRect(0, 252, W, H - 252);
    ctx.fillStyle = "rgba(255,246,220,.35)";
    ctx.beginPath(); ctx.moveTo(196, H); ctx.quadraticCurveTo(240, 300, 262, 254);
    ctx.lineTo(306, 254); ctx.quadraticCurveTo(306, 306, 352, H); ctx.closePath(); ctx.fill();
    for (var tu = 0; tu < 26; tu++)
      circle(ctx, rng() * W, 262 + rng() * 104, 3.4, "rgba(255,255,255,.28)");

    // three large set pieces: left, centre-back, right
    var spots = [[86, 272, 0.92], [256, 262, 0.78], [418, 274, 0.95]];
    for (var si = 0; si < 3; si++)
      drawSet(ctx, scene.sets[si], spots[si][0], spots[si][1], spots[si][2],
              si === 1 ? shade(scene.accent, 1.15) : scene.accent, rng);

    // props (the twin applies its lies)
    var props = layout(sceneIdx);
    for (var pi = 0; pi < props.length; pi++) {
      var p = props[pi];
      var type = p.type, col = p.color.hex, size = p.size, flip = p.flip;
      if (variant === "twin" && p.diff) {
        if (p.diff.kind === "vanish") continue;
        if (p.diff.kind === "recolour") col = p.alt.hex;
        if (p.diff.kind === "shrink") size = p.size * 0.52;
        if (p.diff.kind === "flip") flip = !p.flip;
        if (p.diff.kind === "swap") type = p.swapType;
      }
      drawProp(ctx, type, p.x, p.y, size, col, flip);
    }
    // found rings + numbered badges, and the hint pulse ring
    for (var fi = 0; fi < props.length; fi++) {
      var fp = props[fi];
      if (!fp.diff) continue;
      var cy2 = fp.y - fp.size * 0.55;
      if (hintIdx === fp.diff.index) {
        ctx.beginPath(); ctx.arc(fp.x, cy2, fp.size * 0.85, 0, Math.PI * 2);
        ctx.strokeStyle = "#ff2e88"; ctx.lineWidth = 5;
        ctx.setLineDash([10, 7]); ctx.stroke(); ctx.setLineDash([]);
      }
      if (found && found[fp.diff.index]) {
        ctx.beginPath(); ctx.arc(fp.x, cy2, fp.size * 0.72, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 7; ctx.stroke();
        ctx.strokeStyle = "#1fae5f"; ctx.lineWidth = 4.5; ctx.stroke();
        var badgeX = fp.x + fp.size * 0.62, badgeY = cy2 - fp.size * 0.62;
        circle(ctx, badgeX, badgeY, 13, "#1fae5f");
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = "#ffffff"; ctx.font = "bold 15px Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(String(fp.diff.index + 1), badgeX, badgeY + 1);
      }
    }
    ctx.restore();
  }

  // ---- forger portraits ----------------------------------------------------
  function drawPortrait(ctx, w, h, forger, seed) {
    var rng = mulberry32(seed);
    ctx.save(); ctx.scale(w / 200, h / 240);
    var bg = ctx.createLinearGradient(0, 0, 0, 240);
    bg.addColorStop(0, shade(forger.ink, 1.5)); bg.addColorStop(1, shade(forger.ink, 0.8));
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 200, 240);
    ctx.fillStyle = "rgba(255,246,220,.16)";
    ctx.beginPath(); ctx.arc(100, 108, 82, Math.PI, 0); ctx.lineTo(182, 240);
    ctx.lineTo(18, 240); ctx.closePath(); ctx.fill();
    for (var sp = 0; sp < 14; sp++)
      circle(ctx, rng() * 200, rng() * 240, 2.2, "rgba(255,255,255,.35)");
    // shoulders / coat with collar and buttons
    ctx.fillStyle = forger.coat;
    ctx.beginPath(); ctx.moveTo(18, 240); ctx.quadraticCurveTo(24, 182, 66, 170);
    ctx.lineTo(134, 170); ctx.quadraticCurveTo(176, 182, 182, 240); ctx.closePath(); ctx.fill();
    tri(ctx, 78, 172, 122, 172, 100, 214, "#fff6e8");
    tri(ctx, 78, 172, 100, 214, 84, 240, shade(forger.coat, 0.75));
    tri(ctx, 122, 172, 100, 214, 116, 240, shade(forger.coat, 0.75));
    circle(ctx, 100, 224, 4.5, "#ffd166"); circle(ctx, 100, 236, 4.5, "#ffd166");
    // neck + face
    ctx.fillStyle = shade(forger.skin, 0.88); rr(ctx, 88, 146, 24, 30, 8); ctx.fill();
    circle(ctx, 57, 108, 10, forger.skin); circle(ctx, 143, 108, 10, forger.skin);
    ctx.beginPath(); ctx.ellipse(100, 104, 44, 54, 0, 0, Math.PI * 2);
    ctx.fillStyle = forger.skin; ctx.fill();
    circle(ctx, 74, 124, 9, "rgba(232,110,110,.35)");
    circle(ctx, 126, 124, 9, "rgba(232,110,110,.35)");
    // hair styles
    ctx.fillStyle = forger.hair;
    if (forger.style === "bun") {
      circle(ctx, 100, 34, 19, forger.hair);
      ctx.beginPath(); ctx.ellipse(100, 66, 46, 30, 0, Math.PI, 0); ctx.fill();
      rr(ctx, 54, 62, 12, 52, 6); ctx.fill(); rr(ctx, 134, 62, 12, 52, 6); ctx.fill();
      circle(ctx, 100, 34, 7, "#ffd166");
    } else if (forger.style === "waves") {
      ctx.beginPath(); ctx.ellipse(100, 62, 48, 32, 0, Math.PI, 0); ctx.fill();
      for (var wv = 0; wv < 4; wv++) {
        circle(ctx, 54, 84 + wv * 24, 13, forger.hair);
        circle(ctx, 146, 84 + wv * 24, 13, forger.hair);
      }
    } else if (forger.style === "beard") {
      ctx.beginPath(); ctx.ellipse(100, 60, 46, 28, 0, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.ellipse(100, 138, 38, 34, 0, 0, Math.PI); ctx.fill();
      ctx.beginPath(); ctx.ellipse(100, 128, 30, 22, 0, 0, Math.PI); ctx.fill();
    } else { // bald with side tufts
      circle(ctx, 56, 82, 12, forger.hair); circle(ctx, 144, 82, 12, forger.hair);
      ctx.beginPath(); ctx.ellipse(100, 58, 34, 12, 0, Math.PI, 0);
      ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fill();
    }
    // brows, eyes, nose, mouth
    ctx.strokeStyle = shade(forger.hair, 0.8); ctx.lineWidth = 4.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(70, 92); ctx.quadraticCurveTo(82, 86, 93, 91); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(107, 91); ctx.quadraticCurveTo(118, 86, 130, 92); ctx.stroke();
    circle(ctx, 82, 104, 7.5, "#ffffff"); circle(ctx, 118, 104, 7.5, "#ffffff");
    circle(ctx, 82, 105, 3.8, "#2e3440"); circle(ctx, 118, 105, 3.8, "#2e3440");
    circle(ctx, 83.5, 103.5, 1.4, "#ffffff"); circle(ctx, 119.5, 103.5, 1.4, "#ffffff");
    ctx.strokeStyle = shade(forger.skin, 0.72); ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(100, 108); ctx.quadraticCurveTo(106, 122, 99, 128); ctx.stroke();
    if (forger.style !== "beard") {
      ctx.strokeStyle = "#a63d4e"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(100, 134, 13, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    } else {
      ctx.strokeStyle = "#7a3a3a"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(100, 132, 10, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
    }
    // accessories
    if (forger.accessory === "glasses") {
      ctx.strokeStyle = "#2e3440"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(82, 104, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(118, 104, 15, 0, Math.PI * 2); ctx.stroke();
      line(ctx, 97, 102, 103, 102, "#2e3440", 3.5);
    } else if (forger.accessory === "monocle") {
      ctx.strokeStyle = "#d9a62e"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(118, 104, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(130, 116);
      ctx.quadraticCurveTo(140, 160, 124, 196); ctx.stroke();
    } else if (forger.accessory === "hat") {
      ctx.fillStyle = forger.coat;
      ctx.beginPath(); ctx.ellipse(100, 52, 62, 13, -0.06, 0, Math.PI * 2); ctx.fill();
      rr(ctx, 68, 6, 64, 48, 12); ctx.fill();
      ctx.fillStyle = "#ffd166"; ctx.fillRect(68, 40, 64, 10);
      circle(ctx, 128, 30, 9, "#e83e6b"); circle(ctx, 138, 20, 7, "#ff9ec9");
    } else if (forger.accessory === "earring") {
      circle(ctx, 143, 124, 6, "#ffd166");
      ctx.strokeStyle = "#d9a62e"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(143, 118, 7, 0, Math.PI * 2); ctx.stroke();
    }
    // ink splodge signature in the corner
    circle(ctx, 172, 214, 11, forger.ink);
    circle(ctx, 160, 226, 5, forger.ink); circle(ctx, 184, 228, 4, forger.ink);
    ctx.restore();
  }

  function drawFingerprint(ctx, w, h, ink) {
    ctx.save(); ctx.translate(w / 2, h / 2);
    ctx.strokeStyle = ink; ctx.lineCap = "round";
    for (var i = 1; i <= 7; i++) {
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 2, i * w * 0.062, i * h * 0.062, 0.12,
                  Math.PI * (-0.12 + i * 0.03), Math.PI * (1.88 - i * 0.03));
      ctx.stroke();
    }
    ctx.restore();
  }

  window.FT_RENDER = {
    W: W, H: H, COLORS: COLORS, mulberry32: mulberry32, shade: shade,
    layout: layout, diffLabel: diffLabel, drawScene: drawScene,
    drawPortrait: drawPortrait, drawFingerprint: drawFingerprint,
    drawProp: drawProp
  };
})();
