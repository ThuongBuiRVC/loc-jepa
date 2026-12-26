"use strict";
/* The two drives of a route, and the driving AI. Uses $, choose, sign and ARROW of app.js. */

/* 2. First drive, then a later drive of the same route. The first frames store places, the rest recognize them. */
{
  const NAME = ["Go straight", "Turn left", "Turn right"], COLOR = ["#2f9e44", "#1f8fe0", "#e2482d"], NEAR = 25;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const go = $("ride-go"), bar = $("ride-at"), way = $("way");
  const file = (folder, kind, n) => `media/${folder}/${kind}${String(n).padStart(3, "0")}.webp`;
  const node = (tag, set) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in set) e.setAttribute(k, set[k]); return e; };
  const smooth = (line, h) => line.map((_, k) => { const p = line.slice(Math.max(0, k - h), k + h + 1); return [0, 1].map((a) => p.reduce((s, q) => s + q[a], 0) / p.length); });

  const street = (name, title, small) => {
    const r = CITY.routes.find((v) => v.name === name), q = r.result, right = Math.round(q.within_25 * r.true.length / 100);
    return { title, small, folder: `city/${name}`, geo: true, turns: true, line: r.line, command: r.command, live: r.true.map((_, n) => n), found: r.found, given: r.given, wanted: r.wanted,
      stored: r.places.map((s) => [r.line[Math.min(s, r.line.length - 1)], r.command[s]]), off: r.found.map((f, n) => Math.abs(r.places[f] - r.true[n])),
      says: `The car recognized the right place in ${right} of ${r.true.length} photos and had the right command at ${q.turns_right} of ${q.turns} turns`,
      note: "We tested five routes in this city and show two of them here, while on the other three the car recognized the right place in 74% to 95% of the photos" };
  };
  const bench = (name, title, small) => {
    const d = BENCH.drives.find((v) => v.name === name), stored = [];
    d.map.forEach((f, n) => { stored[f] ??= [d.at[n], d.given[n]]; });
    return { title, small, folder: `bench/${name}`, turns: d.turns, line: d.turns ? d.line : smooth(d.line, 8), command: d.command, live: d.live, found: d.map, given: d.given, wanted: d.wanted, stored,
      off: d.at.map(([x, y], n) => Math.hypot(x - d.true[n][0], y - d.true[n][1])),
      says: `Over the whole ${d.km} km drive, the car recognized the right place in ${Math.round(d.right)}% of ${d.photos.toLocaleString("en")} photos`,
      note: d.turns ? "Shown is a stretch with many turns" : "The position labels of this drive are too noisy to derive commands, so only the place is shown" };
  };
  const PLACES = [street("ton_duc_thang", "Ho Chi Minh City", "by day"), street("khanh_hoi", "Ho Chi Minh City", "after sunset"), bench("oxford", "Oxford", "at night"),
    bench("toronto", "Toronto", "in a snowstorm"), bench("germany", "Germany", "in winter"), bench("brisbane", "Brisbane", "at sunset")];

  const map = L.map("map", { scrollWheelZoom: false, zoomControl: false, zoomSnap: 0.25 });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }).addTo(map);
  map.attributionControl.setPrefix("");
  const drawn = L.layerGroup().addTo(map), dots = L.layerGroup().addTo(map);
  const car = L.marker([0, 0], { interactive: false, icon: L.divIcon({ className: "", iconSize: [24, 24], html: '<div class="pin"></div>' }) });
  let p, first, last, timer = 0, seen = false, spots, dot;

  function pieces(draw) {
    for (let a = 0, b; a < p.line.length - 1; a = b) {
      for (b = a + 1; b < p.line.length - 1 && p.command[b] === p.command[a];) b++;
      draw(p.line.slice(a, b + 1), p.turns ? COLOR[p.command[a]] : "#0f5bff");
    }
  }
  function route() {
    $("map").hidden = !p.geo; way.toggleAttribute("hidden", !!p.geo);
    drawn.clearLayers(); dots.clearLayers(); car.remove();
    if (p.geo) {
      map.invalidateSize();
      const flip = (l) => l.map(([x, y]) => [y, x]);
      L.polyline(flip(p.line), { color: "#fff", weight: 11 }).addTo(drawn);
      pieces((l, color) => L.polyline(flip(l), { color, weight: 5 }).addTo(drawn));
      map.fitBounds(L.latLngBounds(flip(p.line)), { padding: [18, 18], animate: false });
      return;
    }
    const xs = p.line.map((q) => q[0]), ys = p.line.map((q) => -q[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), size = Math.max(w, h * 1.5, 60), pad = size * 0.09;
    way.setAttribute("viewBox", [Math.min(...xs) - pad, Math.min(...ys) - pad, w + 2 * pad, h + 2 * pad].join(" "));
    const d = (l) => "M" + l.map(([x, y]) => `${x} ${-y}`).join("L"), wide = size / 60;
    spots = node("g", {}); dot = node("circle", { r: size / 32, fill: "#0b2f4a", stroke: "#fff", "stroke-width": size / 110 });
    way.replaceChildren(node("path", { d: d(p.line), stroke: "#fff", "stroke-width": wide * 2.6 }));
    pieces((l, color) => way.append(node("path", { d: d(l), stroke: color, "stroke-width": wide })));
    way.append(spots, dot);
    p.r = size / 75;
  }
  function mark([x, y], n) {                                // the car, and the places stored so far
    const shown = n < first ? n + 1 : 0;
    if (p.geo) {
      car.setLatLng([y, x]).addTo(map);
      if (!shown) return;
      while (dots.getLayers().length > shown) dots.removeLayer(dots.getLayers().at(-1));
      for (let k = dots.getLayers().length; k < shown; k++) { const [[a, b], e] = p.stored[k]; L.circleMarker([b, a], { radius: 4, weight: 0.8, color: "#fff", fillOpacity: 1, fillColor: COLOR[e], interactive: false }).addTo(dots); }
      return;
    }
    dot.setAttribute("cx", x); dot.setAttribute("cy", -y);
    if (!shown) return;
    while (spots.childElementCount > shown) spots.lastChild.remove();
    for (let k = spots.childElementCount; k < shown; k++) { const [[a, b], e] = p.stored[k]; spots.append(node("circle", { cx: a, cy: -b, r: p.r, fill: p.turns ? COLOR[e] : "#0f5bff", stroke: "#fff", "stroke-width": p.r / 3 })); }
  }
  function show(n) {
    bar.value = n;
    const learn = n < first, k = n - first, c = learn ? p.stored[n][1] : p.given[k];
    $("ride-live").src = learn ? file(p.folder, "m", n) : file(p.folder, "q", p.live[k]);
    $("ride-tag").textContent = learn ? "First drive" : `Later drive, ${p.small}`;
    $("ride-was").classList.toggle("wait", learn);
    $("ride-sign").hidden = !p.turns;
    sign($("ride-sign"), ARROW[c], NAME[c], COLOR[c]);
    if (learn) $("ride-n").textContent = n + 1;
    else {
      const right = p.off[k] < NEAR, ok = $("ride-ok");
      $("ride-map").src = file(p.folder, "m", p.found[k]);
      ok.textContent = !right ? "Wrong place" : p.turns && c !== p.wanted[k] ? "Right place, wrong command" : "Right place";
      ok.className = right && (!p.turns || c === p.wanted[k]) ? "" : "no";
    }
    mark(p.stored[learn ? n : p.found[k]][0], n);
    for (let a = 1; a < 6; a++) {
      const f = n + a;
      if (f < first) new Image().src = file(p.folder, "m", f); else if (f <= last) new Image().src = file(p.folder, "q", p.live[f - first]);
    }
  }
  const text = () => { go.textContent = timer ? "Pause" : +bar.value >= last ? "Play again" : "Play"; };
  function stop() { clearTimeout(timer); timer = 0; text(); }
  function tick() {
    const n = +bar.value, stride = Math.ceil(first / 50);
    if (n >= last) return stop();
    show(n < first ? Math.min(n + stride, first) : n + 1);
    timer = setTimeout(tick, +bar.value < first ? 80 : p.live.length > 100 ? 190 : 330);
  }
  function play() { if (+bar.value >= last) show(0); timer = setTimeout(tick, 80); text(); }

  choose($("places"), PLACES.map((v) => {
    const i = new Image(), t = document.createElement("span"), s = document.createElement("small");
    i.src = file(v.folder, "q", v.live[Math.round(v.live.length * 0.3)]); i.alt = ""; s.textContent = v.small; t.append(v.title, s);
    return [i, t];
  }), (k) => {
    stop();
    p = PLACES[k]; first = p.stored.length; last = first + p.live.length - 1; bar.max = last;
    bar.style.setProperty("--first", `${100 * first / last}%`);
    $("ride-says").textContent = p.says; $("ride-note").textContent = p.note;
    route(); show(0);
    if (seen && !still) play(); else text();
  });
  go.onclick = () => (timer ? stop() : play());
  bar.oninput = () => { if (timer) stop(); show(+bar.value); text(); };
  new ResizeObserver(() => { if (p.geo) map.invalidateSize(); }).observe($("map"));
  new IntersectionObserver(([e]) => {                       // starts by itself the first time it is on screen, stops when it leaves
    if (e.isIntersecting && !seen) { seen = true; if (!still && !timer) play(); } else if (!e.isIntersecting && timer) stop();
  }, { threshold: 0.45 }).observe(document.querySelector(".ride"));
}

/* 3a. The path the driving AI plans for one image under each command, computed by drive.what_if. */
{
  const ORDER = [[1, "Turn left", "#28aaff"], [3, "Go straight", "#50dc50"], [2, "Turn right", "#ff5a3c"]], [under, line] = $("ask-path").children;
  choose($("orders"), ORDER.map(([c, name]) => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), q = document.createElementNS("http://www.w3.org/2000/svg", "path");
    s.setAttribute("viewBox", "0 0 48 48"); q.setAttribute("d", ARROW[c]); s.append(q);
    return [s, name];
  }), (k) => {
    const [c, , color] = ORDER[k], d = "M" + PILOT.paths[c].map(([x, y]) => `${(x * 960).toFixed(1)} ${(y * 540).toFixed(1)}`).join("L");
    under.setAttribute("d", d); line.setAttribute("d", d); line.setAttribute("stroke", color);
    $("orders").style.setProperty("--c", color); $("arch").style.setProperty("--c", color);
    $("arch-icon").setAttribute("d", ARROW[c]); $("arch-word").textContent = ORDER[k][1];
    $("arch-path").setAttribute("d", "M" + PILOT.paths[c].map(([x, y]) => `${(x * 1059.6 - 49.8).toFixed(1)} ${(y * 596).toFixed(1)}`).join("L"));   // the picture is cut to 960 x 596
    for (const e of [under, line]) { const n = e.getTotalLength(); e.style.transition = "none"; e.style.strokeDasharray = n; e.style.strokeDashoffset = n; e.getBoundingClientRect(); e.style.transition = "stroke-dashoffset .7s ease-out"; e.style.strokeDashoffset = 0; }
  });
}

/* 3b. Replay of the closed-loop drives. Add a drive with drive.page_data and a title here. */
{
  const TITLE = { route0_cloudy_locjepa: "Route 1, heavy cloud" };
  const NAME = ["Follow the lane", "Turn left", "Turn right", "Go straight"];
  const COLOR = ["#aab4b9", "#28aaff", "#ff5a3c", "#50dc50"];
  const LANE = "M24 38V29M24 24V20M24 38M17 18l7-8 7 8";
  const DEEP = ["", "#1f8fe0", "#e2482d", "#2f9e44"];
  const RATE = 20;                                          // frames per second of the videos made by drive.show
  const film = $("film"), play = $("play"), plan = $("plan");
  const cam = $("cam").getContext("2d"), ref = $("ref").getContext("2d");
  let d, dot;

  const node = (tag, set) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in set) e.setAttribute(k, set[k]); return e; };
  const at = (s) => d.line[Math.max(0, Math.min(d.line.length - 1, Math.round(s / d.step)))];
  const path = (a, b) => "M" + d.line.slice(a, b).join("L");
  const frame = () => Math.min(d.true.length - 1, Math.round(film.currentTime * RATE));
  const go = (k) => { film.currentTime = (k + 0.5) / RATE; show(k); };

  function picture() {                                      // the video holds camera, map image and plan side by side
    if (film.readyState < 2) return;
    const u = film.videoWidth / 1440, bar = 40, strip = 28;
    cam.drawImage(film, 0, bar * u, 960 * u, 500 * u, 0, 0, 853, 444);
    ref.drawImage(film, 960 * u, strip * u, 480 * u, (270 - strip) * u, 0, 0, 427, 215);
  }
  function show(k) {
    const c = d.command[k], [x, y] = at(d.estimate[k]);
    sign($("sign"), c ? ARROW[c] : LANE, NAME[c], c ? DEEP[c] : "#5d7486");
    dot.setAttribute("cx", x); dot.setAttribute("cy", y);
  }
  function loop() { show(frame()); picture(); if (!film.paused && !film.ended) requestAnimationFrame(loop); }

  function load(n) {
    d = DATA.drives[n];
    const last = d.true.length - 1, r = d.result;
    film.poster = "";
    film.src = `media/drives/${d.name}.mp4`;

    const xs = d.line.map((p) => p[0]), ys = d.line.map((p) => p[1]), pad = 24;
    const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad;
    plan.setAttribute("viewBox", [x, y, Math.max(...xs) + pad - x, Math.max(...ys) + pad - y].join(" "));
    dot = node("circle", { r: 13, fill: "#ffd23c", stroke: "#fff", "stroke-width": 5 });
    plan.replaceChildren(node("path", { class: "r", d: path(0) }),
      ...d.junctions.map((j) => node("path", { class: "j", stroke: COLOR[j.command], d: path(Math.floor(j.entry / d.step), Math.ceil(j.leave / d.step) + 1) })), dot);

    const b1 = document.createElement("b");
    b1.textContent = `The car drove ${(d.true[last] / 1000).toFixed(1)} km, passed ${r.passed} of ${r.junctions} junctions and hit nothing`;
    $("drive-says").replaceChildren(b1, r.failures.length ? "At the junction it missed, the command was right but the driving AI left its lane" : "");
    go(d.true.findIndex((s) => s >= d.junctions[0].entry - 12));     // open at the first turn, not on an empty road
  }

  film.onloadeddata = film.onseeked = () => { picture(); show(frame()); };
  film.onplay = () => { play.textContent = "Pause"; loop(); };
  film.onpause = film.onended = () => { play.textContent = "Play"; };
  let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
  play.onclick = () => { paused = !film.paused; if (paused) film.pause(); else film.play(); };
  new IntersectionObserver(([e]) => {                       // plays while it is on screen, until somebody pauses it
    if (!e.isIntersecting) film.pause(); else if (!paused) film.play().catch(() => {});
  }, { threshold: 0.4 }).observe(document.querySelector(".chain"));
  choose($("drive-tabs"), DATA.drives.map((v) => TITLE[v.name] ?? v.name), load);
}
