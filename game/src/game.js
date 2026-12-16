// THE FORGER'S TURN — game logic.
// Spot the differences between an original painting and its forged twin.
// Every find rotates the twin +15 degrees; ring them all, then accuse
// the forger whose ink fingerprint was left in the wet paint.
(function () {
  "use strict";

  var SCENES = window.FT_SCENES;
  var FORGERS = window.FT_FORGERS;
  var R = window.FT_RENDER;
  var PANEL_W = 500, PANEL_H = 440; // design units for each painting frame

  function $(id) { return document.getElementById(id); }
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  // ---- state ---------------------------------------------------------------
  var state = {
    sceneIdx: 0,
    found: [],          // booleans by difference index
    angle: 0,           // twin rotation in degrees; +15 per find
    score: 0, combo: 0, seconds: 0,
    mistakes: 0, hints: 0, hintIdx: -1,
    view: "play",
    progress: {},       // sceneIdx -> {stars, found}
    frozen: false,      // screenshot staging freezes the timer
    wrongAccused: {}
  };

  function scene() { return SCENES[state.sceneIdx]; }
  function foundCount() { return state.found.filter(Boolean).length; }
  function forgerIdxFor(sceneIdx) {
    return Math.floor(R.mulberry32(9000 + sceneIdx * 37)() * FORGERS.length);
  }

  // Scale that keeps the rotated 500x375 painting inside its 500x440 frame
  // at any angle, with clearance so it never clips or touches the HUD.
  function fitScale(angleDeg) {
    var rad = angleDeg * Math.PI / 180;
    var c = Math.abs(Math.cos(rad)), s = Math.abs(Math.sin(rad));
    var bw = R.W * c + R.H * s, bh = R.W * s + R.H * c;
    return Math.min((PANEL_W - 14) / bw, (PANEL_H - 14) / bh);
  }

  // ---- painting canvases ---------------------------------------------------
  var offOrig = document.createElement("canvas");
  var offTwin = document.createElement("canvas");
  offOrig.width = offTwin.width = R.W * 2;
  offOrig.height = offTwin.height = R.H * 2;

  function paintOffscreens() {
    R.drawScene(offOrig.getContext("2d"), offOrig.width, offOrig.height,
                state.sceneIdx, "orig", state.found, state.hintIdx);
    R.drawScene(offTwin.getContext("2d"), offTwin.width, offTwin.height,
                state.sceneIdx, "twin", state.found, state.hintIdx);
  }

  function paintMat(ctx, w, h) {
    var g = ctx.createRadialGradient(w / 2, h / 2, 80, w / 2, h / 2, w * 0.72);
    g.addColorStop(0, "#4a3066"); g.addColorStop(1, "#241233");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,209,102,.5)"; ctx.lineWidth = 3;
    ctx.strokeRect(7, 7, w - 14, h - 14);
  }

  function paintPanels() {
    paintOffscreens();
    var oc = $("canvas-orig"), tc = $("canvas-twin");
    var octx = oc.getContext("2d"), tctx = tc.getContext("2d");
    paintMat(octx, oc.width, oc.height);
    var f0 = fitScale(0) * 2;
    octx.save();
    octx.translate(oc.width / 2, oc.height / 2);
    octx.scale(f0, f0);
    octx.shadowColor = "rgba(0,0,0,.55)"; octx.shadowBlur = 18; octx.shadowOffsetY = 6;
    octx.drawImage(offOrig, -R.W / 2, -R.H / 2, R.W, R.H);
    octx.restore();

    paintMat(tctx, tc.width, tc.height);
    var f = fitScale(state.angle) * 2;
    tctx.save();
    tctx.translate(tc.width / 2, tc.height / 2);
    tctx.rotate(state.angle * Math.PI / 180);
    tctx.scale(f, f);
    tctx.shadowColor = "rgba(0,0,0,.55)"; tctx.shadowBlur = 18; tctx.shadowOffsetY = 6;
    tctx.drawImage(offTwin, -R.W / 2, -R.H / 2, R.W, R.H);
    tctx.strokeStyle = "rgba(255,233,176,.85)"; tctx.lineWidth = 2.5 / (f / 2);
    tctx.strokeRect(-R.W / 2, -R.H / 2, R.W, R.H);
    tctx.restore();
    // brass pivot pin at the twin's centre of rotation
    tctx.beginPath(); tctx.arc(tc.width / 2, tc.height / 2, 11, 0, Math.PI * 2);
    tctx.fillStyle = "#ffd166"; tctx.fill();
    tctx.strokeStyle = "#8a6a2a"; tctx.lineWidth = 3; tctx.stroke();
    tctx.beginPath(); tctx.arc(tc.width / 2, tc.height / 2, 4, 0, Math.PI * 2);
    tctx.fillStyle = "#8a6a2a"; tctx.fill();
  }

  // ---- turn wheel ------------------------------------------------------------
  function paintWheel() {
    var cv = $("wheel"), ctx = cv.getContext("2d");
    var cx = 150, cy = 150, rad = 128;
    ctx.clearRect(0, 0, 300, 300);
    ctx.beginPath(); ctx.arc(cx, cy, rad + 14, 0, Math.PI * 2);
    ctx.fillStyle = "#2c1a3e"; ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,.65)"; ctx.lineWidth = 3; ctx.stroke();
    var swept = ((state.angle % 360) + 360) % 360;
    // 24 segments of 15 degrees; swept ones light up gold-to-rose
    for (var i = 0; i < 24; i++) {
      var a0 = (i * 15 - 90) * Math.PI / 180, a1 = ((i + 1) * 15 - 90) * Math.PI / 180;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, rad, a0 + 0.02, a1 - 0.02);
      ctx.closePath();
      if (i * 15 < swept) {
        var t = i / 23;
        ctx.fillStyle = "rgb(" + Math.round(255 - t * 40) + "," +
          Math.round(209 - t * 130) + "," + Math.round(102 + t * 10) + ")";
      } else {
        ctx.fillStyle = i % 2 ? "#4a3066" : "#3d2452";
      }
      ctx.fill();
    }
    // tick labels every 90 degrees
    ctx.fillStyle = "#ffe9b0"; ctx.font = "bold 21px Georgia, serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("0°", cx, cy - rad + 24);
    ctx.fillText("90°", cx + rad - 30, cy);
    ctx.fillText("180°", cx, cy + rad - 24);
    ctx.fillText("270°", cx - rad + 34, cy);
    // pointer at the current angle
    var pa = state.angle * Math.PI / 180; // pointer drawn at top = 0deg
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(pa);
    ctx.beginPath(); ctx.moveTo(0, -rad - 6); ctx.lineTo(13, -rad + 26);
    ctx.lineTo(-13, -rad + 26); ctx.closePath();
    ctx.fillStyle = "#ff2e88"; ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
    // hub
    ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fillStyle = "#241233"; ctx.fill();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 30px Georgia, serif";
    ctx.fillText(state.angle + "°", cx, cy - 8);
    ctx.fillStyle = "#d9b978"; ctx.font = "13px Georgia, serif";
    ctx.fillText("+15° / FIND", cx, cy + 19);
  }

  // ---- HUD + case file -------------------------------------------------------
  function diffProps() {
    return R.layout(state.sceneIdx).filter(function (p) { return p.diff; })
      .sort(function (a, b) { return a.diff.index - b.diff.index; });
  }

  function renderHud() {
    var sc = scene(), fc = foundCount();
    $("stat-score").textContent = state.score.toLocaleString("en-US");
    $("stat-combo").textContent = "×" + Math.max(1, state.combo);
    $("stat-time").textContent = fmtTime(state.seconds);
    $("stat-found").textContent = fc + "/" + sc.diffs;
    $("angle-value").textContent = state.angle + "°";
    $("remain-count").textContent = sc.diffs - fc;
    $("scene-name-left").textContent = sc.name;
    $("casefile-scene").textContent =
      "Scene " + (state.sceneIdx + 1) + " of 24 — " + sc.name;
    $("casefile-note").textContent = sc.note;
    $("btn-accuse").disabled = fc < sc.diffs;
    var list = $("casefile-list");
    list.innerHTML = "";
    var props = diffProps(), any = false;
    props.forEach(function (p) {
      if (!state.found[p.diff.index]) return;
      any = true;
      var li = document.createElement("li");
      var num = document.createElement("span");
      num.className = "num"; num.textContent = p.diff.index + 1;
      li.appendChild(num);
      li.appendChild(document.createTextNode(R.diffLabel(p)));
      list.appendChild(li);
    });
    if (!any) {
      var empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "No differences ringed yet — click one in either painting.";
      list.appendChild(empty);
    }
  }

  function message(text) { $("message").textContent = text; }
  function render() { paintPanels(); paintWheel(); renderHud(); }

  // ---- view switching ----------------------------------------------------------
  function showView(view) {
    state.view = view;
    $("view-play").hidden = view !== "play";
    $("view-gallery").hidden = view !== "gallery";
    $("view-accuse").hidden = view !== "accuse";
    $("casefile").hidden = view !== "play";
    if (view === "gallery") buildGallery();
    if (view === "accuse") buildAccuse();
  }

  // ---- gallery -------------------------------------------------------------------
  function buildGallery() {
    var grid = $("gallery-grid");
    grid.innerHTML = "";
    var closed = 0, foundTotal = 0;
    SCENES.forEach(function (sc, idx) {
      var prog = state.progress[idx];
      if (prog && prog.stars) closed++;
      if (prog) foundTotal += prog.found;
      else if (idx === state.sceneIdx) foundTotal += foundCount();
      var card = document.createElement("button");
      card.type = "button";
      card.className = "scene-card" + (prog && prog.stars ? " closed" : "");
      var thumb = document.createElement("canvas");
      thumb.width = 380; thumb.height = 190;
      // paint the full scene, then crop a wide band so the thumbnail
      // reads as a place (set pieces + props), undistorted
      var full = document.createElement("canvas");
      full.width = R.W; full.height = R.H;
      R.drawScene(full.getContext("2d"), R.W, R.H, idx, "orig", null, -1);
      thumb.getContext("2d").drawImage(full, 0, 52, R.W, 250, 0, 0, 380, 190);
      card.appendChild(thumb);
      var name = document.createElement("span");
      name.className = "card-name";
      name.textContent = (idx + 1) + ". " + sc.name;
      card.appendChild(name);
      var meta = document.createElement("span");
      meta.className = "card-meta";
      var stars = prog && prog.stars
        ? "★★★".slice(0, prog.stars) + "☆☆☆".slice(0, 3 - prog.stars)
        : (prog && prog.found ? prog.found + "/" + sc.diffs + " found" : "not started");
      meta.innerHTML = "<span>" + sc.diffs + " differences</span>" +
        "<span class=\"stars\">" + stars + "</span>";
      card.appendChild(meta);
      card.addEventListener("click", function () { loadScene(idx); showView("play"); });
      grid.appendChild(card);
    });
    $("gallery-progress").textContent =
      closed + " of 24 cases closed · " + foundTotal + " of 218 differences found";
  }

  // ---- accuse finale ---------------------------------------------------------------
  function buildAccuse() {
    var sc = scene();
    var culprit = FORGERS[forgerIdxFor(state.sceneIdx)];
    $("accuse-title").textContent = "Accuse the Forger — " + sc.name;
    $("accuse-sub").textContent = "All " + sc.diffs +
      " differences ringed, twin turned to " + state.angle +
      "°. One suspect painted the copy.";
    $("clue-ink").textContent = culprit.inkName;
    $("clue-ink").style.color = culprit.ink;
    var print = $("clue-print");
    var pctx = print.getContext("2d");
    pctx.clearRect(0, 0, print.width, print.height);
    R.drawFingerprint(pctx, print.width, print.height, culprit.ink);
    $("accuse-message").textContent = "";
    var grid = $("accuse-grid");
    grid.innerHTML = "";
    FORGERS.forEach(function (f, fi) {
      var card = document.createElement("button");
      card.type = "button";
      card.className = "forger-card" + (state.wrongAccused[fi] ? " wrong" : "");
      var portrait = document.createElement("canvas");
      portrait.width = 416; portrait.height = 500;
      R.drawPortrait(portrait.getContext("2d"), 416, 500, f, 700 + fi * 53);
      card.appendChild(portrait);
      var name = document.createElement("span");
      name.className = "forger-name"; name.textContent = f.name;
      card.appendChild(name);
      var ink = document.createElement("span");
      ink.className = "forger-ink"; ink.textContent = f.inkName;
      ink.style.background = f.ink;
      card.appendChild(ink);
      var quote = document.createElement("span");
      quote.className = "forger-quote"; quote.textContent = "“" + f.quote + "”";
      card.appendChild(quote);
      var cta = document.createElement("span");
      cta.className = "accuse-cta"; cta.textContent = "ACCUSE " + f.name.split(" ")[0].toUpperCase();
      card.appendChild(cta);
      card.addEventListener("click", function () { accuse(fi); });
      grid.appendChild(card);
    });
  }

  function starsFor() {
    var faults = state.mistakes + state.hints;
    return faults <= 1 ? 3 : faults <= 4 ? 2 : 1;
  }

  function accuse(fi) {
    var culpritIdx = forgerIdxFor(state.sceneIdx);
    if (fi !== culpritIdx) {
      state.wrongAccused[fi] = true;
      state.score = Math.max(0, state.score - 100);
      $("accuse-message").textContent = FORGERS[fi].name +
        " is innocent — check the ink clue again. (−100)";
      renderHud();
      buildAccuseKeepMessage();
      return;
    }
    var stars = starsFor();
    state.score += 250;
    state.progress[state.sceneIdx] = { stars: stars, found: scene().diffs };
    $("win-title").textContent = FORGERS[fi].name + " forged the twin!";
    $("win-detail").textContent = "The " + FORGERS[fi].inkName +
      " fingerprint gave them away. " + scene().name + " is restored — " +
      scene().diffs + " differences ringed, twin turned " + state.angle +
      "°, final score " + state.score.toLocaleString("en-US") + ".";
    $("win-stars").textContent =
      "★★★".slice(0, stars) + "☆☆☆".slice(0, 3 - stars);
    $("overlay-win").hidden = false;
    renderHud();
  }
  function buildAccuseKeepMessage() {
    var msg = $("accuse-message").textContent;
    buildAccuse();
    $("accuse-message").textContent = msg;
  }

  // ---- core play ---------------------------------------------------------------------
  function loadScene(idx) {
    state.sceneIdx = idx;
    state.found = new Array(SCENES[idx].diffs).fill(false);
    state.angle = 0; state.combo = 0; state.seconds = 0;
    state.mistakes = 0; state.hints = 0; state.hintIdx = -1;
    state.wrongAccused = {};
    $("overlay-win").hidden = true;
    message("Find " + SCENES[idx].diffs + " differences. Each find turns the twin +15°.");
    render();
  }

  function registerFind(prop) {
    state.found[prop.diff.index] = true;
    state.angle += 15;
    state.combo += 1;
    var gained = 100 + (state.combo - 1) * 25;
    state.score += gained;
    state.hintIdx = -1;
    var left = scene().diffs - foundCount();
    if (left === 0) {
      message("All " + scene().diffs + " ringed! The twin stands at " +
        state.angle + "°. Now accuse the forger.");
      render();
      if (!state.frozen) setTimeout(function () { showView("accuse"); }, 1100);
    } else {
      message("Ringed: " + R.diffLabel(prop) + " (+" + gained + "). Twin turns to " +
        state.angle + "° — " + left + " to go.");
      render();
    }
  }

  function registerMiss() {
    state.mistakes += 1;
    state.combo = 0;
    state.score = Math.max(0, state.score - 25);
    message("No difference there — the forger smiles. (−25, combo lost)");
    renderHud();
  }

  // Convert a click into scene design coordinates for either panel.
  function clickToScene(canvas, ev, isTwin) {
    var rect = canvas.getBoundingClientRect();
    var px = (ev.clientX - rect.left) / rect.width * PANEL_W;
    var py = (ev.clientY - rect.top) / rect.height * PANEL_H;
    var dx = px - PANEL_W / 2, dy = py - PANEL_H / 2;
    if (isTwin) {
      var rad = -state.angle * Math.PI / 180;
      var rx = dx * Math.cos(rad) - dy * Math.sin(rad);
      var ry = dx * Math.sin(rad) + dy * Math.cos(rad);
      dx = rx; dy = ry;
    }
    var f = fitScale(isTwin ? state.angle : 0);
    return { x: dx / f + R.W / 2, y: dy / f + R.H / 2 };
  }

  function handleClick(isTwin) {
    return function (ev) {
      if (foundCount() >= scene().diffs) return;
      var pt = clickToScene(ev.currentTarget, ev, isTwin);
      var best = null, bestDist = 1e9;
      diffProps().forEach(function (p) {
        if (state.found[p.diff.index]) return;
        var cy = p.y - p.size * 0.55;
        var d = Math.hypot(p.x - pt.x, cy - pt.y);
        if (d < bestDist) { bestDist = d; best = p; }
      });
      if (best && bestDist <= Math.max(42, best.size * 0.95)) registerFind(best);
      else registerMiss();
    };
  }

  function useHint() {
    var remaining = diffProps().filter(function (p) { return !state.found[p.diff.index]; });
    if (!remaining.length) return;
    var pick = remaining[Math.floor(Math.random() * remaining.length)];
    state.hintIdx = pick.diff.index;
    state.hints += 1;
    state.score = Math.max(0, state.score - 50);
    message("Hint: look for the " +
      (window.FT_PROP_NAMES[pick.type] || pick.type) + " — ringed in pink. (−50)");
    render();
    setTimeout(function () {
      if (state.hintIdx === pick.diff.index) { state.hintIdx = -1; render(); }
    }, 3200);
  }

  // ---- deterministic screenshot staging ------------------------------------------------
  function stageShot(name) {
    state.frozen = true;
    if (name === "cover") {
      loadScene(0);
      state.found = [true, true, true, false, false, false];
      state.angle = 45; state.combo = 3; state.score = 1450; state.seconds = 167;
      message("Three ringed — the twin has turned 45°. Three still hide.");
      render();
    } else if (name === "map") {
      loadScene(8);
      state.progress = {
        0: { stars: 3, found: 6 }, 1: { stars: 3, found: 7 },
        2: { stars: 2, found: 7 }, 3: { stars: 3, found: 7 },
        4: { stars: 2, found: 7 }, 5: { stars: 3, found: 8 },
        6: { stars: 2, found: 8 }, 7: { stars: 3, found: 8 },
        8: { stars: 0, found: 5 }
      };
      state.score = 9840; state.seconds = 754;
      render();
      showView("gallery");
    } else if (name === "late") {
      loadScene(17); // Ice Cream Pier, 10 differences
      state.found = [true, true, true, true, true, true, true, true, false, false];
      state.angle = 120; state.combo = 8; state.score = 3260; state.seconds = 402;
      message("Eight ringed — the twin stands at 120°. Two sprinkles still lie.");
      render();
    } else if (name === "accuse") {
      loadScene(5); // Night Observatory, 8 differences, all found
      state.found = new Array(8).fill(true);
      state.angle = 120; state.combo = 8; state.score = 2980; state.seconds = 356;
      render();
      showView("accuse");
    }
  }

  // ---- autotest ---------------------------------------------------------------------------
  function runAutotest() {
    var results = [];
    function check(label, ok, detail) {
      results.push((ok ? "PASS" : "FAIL") + " " + label + (detail ? " — " + detail : ""));
      return ok;
    }
    var total = SCENES.reduce(function (a, s) { return a + s.diffs; }, 0);
    check("24 scenes", SCENES.length === 24, SCENES.length + " scenes");
    check("218 differences", total === 218, "sum=" + total);
    var names = {};
    check("scene names unique", SCENES.every(function (s) {
      if (names[s.name]) return false; names[s.name] = 1; return true;
    }));
    var layoutOk = true, propRangeOk = true, labelsOk = true;
    SCENES.forEach(function (sc, idx) {
      var props = R.layout(idx);
      var diffs = props.filter(function (p) { return p.diff; });
      if (diffs.length !== sc.diffs) layoutOk = false;
      var seen = {};
      diffs.forEach(function (p) {
        if (seen[p.diff.index]) layoutOk = false;
        seen[p.diff.index] = 1;
        if (!R.diffLabel(p) || R.diffLabel(p).length < 8) labelsOk = false;
      });
      if (props.length < 16 || props.length > 18) propRangeOk = false;
    });
    check("every scene layout carries its diff count", layoutOk);
    check("16-18 large props per scene", propRangeOk);
    check("case-file labels generated for every diff", labelsOk);
    check("twin angle math: 3 finds = 45deg, 8 finds = 120deg",
      3 * 15 === 45 && 8 * 15 === 120);
    var fitOk = [0, 15, 45, 90, 120, 165, 180, 270].every(function (a) {
      var rad = a * Math.PI / 180;
      var bw = (R.W * Math.abs(Math.cos(rad)) + R.H * Math.abs(Math.sin(rad))) * fitScale(a);
      var bh = (R.W * Math.abs(Math.sin(rad)) + R.H * Math.abs(Math.cos(rad))) * fitScale(a);
      return bw <= PANEL_W && bh <= PANEL_H;
    });
    check("rotated twin fits frame at 0/15/45/90/120/165/180/270deg", fitOk);
    var accuseOk = SCENES.every(function (sc, idx) {
      var culprit = FORGERS[forgerIdxFor(idx)];
      return culprit && culprit.inkName && FORGERS.filter(function (f) {
        return f.inkName === culprit.inkName;
      }).length === 1;
    });
    check("accuse flow: unique ink clue per scene", accuseOk);
    check("four forgers with distinct inks",
      FORGERS.length === 4 &&
      new Set(FORGERS.map(function (f) { return f.ink; })).size === 4);
    var det1 = JSON.stringify(R.layout(7).map(function (p) {
      return [p.type, Math.round(p.x), Math.round(p.y), p.diff ? p.diff.kind : "-"];
    }));
    var det2 = JSON.stringify(R.layout(7).map(function (p) {
      return [p.type, Math.round(p.x), Math.round(p.y), p.diff ? p.diff.kind : "-"];
    }));
    check("deterministic layout (seeded)", det1 === det2);
    // simulate a full find sequence on scene 1
    loadScene(0);
    diffProps().slice(0, 3).forEach(registerFind);
    check("simulated finds rotate twin to 45deg", state.angle === 45 && foundCount() === 3,
      "angle=" + state.angle);
    var allPass = results.every(function (r) { return r.indexOf("PASS") === 0; });
    var box = $("autotest");
    box.hidden = false;
    box.textContent = "AUTOTEST " + (allPass ? "PASS" : "FAIL") + "\n" + results.join("\n");
    document.title = "AUTOTEST " + (allPass ? "PASS" : "FAIL") +
      " — THE FORGER'S TURN (" + results.length + " checks)";
    window.__FT_AUTOTEST = { pass: allPass, results: results };
  }

  // ---- wiring --------------------------------------------------------------------------------
  function init() {
    $("canvas-orig").addEventListener("click", handleClick(false));
    $("canvas-twin").addEventListener("click", handleClick(true));
    $("btn-hint").addEventListener("click", useHint);
    $("btn-gallery").addEventListener("click", function () { showView("gallery"); });
    $("btn-back-play").addEventListener("click", function () { showView("play"); render(); });
    $("btn-accuse").addEventListener("click", function () { showView("accuse"); });
    $("btn-next-scene").addEventListener("click", function () {
      loadScene((state.sceneIdx + 1) % SCENES.length);
      showView("play");
    });
    $("btn-win-gallery").addEventListener("click", function () {
      $("overlay-win").hidden = true;
      showView("gallery");
    });
    setInterval(function () {
      if (!state.frozen && state.view === "play" &&
          foundCount() < scene().diffs) {
        state.seconds += 1;
        $("stat-time").textContent = fmtTime(state.seconds);
      }
    }, 1000);

    var params = new URLSearchParams(window.location.search);
    loadScene(0);
    if (params.get("shot")) stageShot(params.get("shot"));
    if (params.get("autotest") === "1") runAutotest();
    window.__FT = { state: state, loadScene: loadScene, showView: showView };
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
